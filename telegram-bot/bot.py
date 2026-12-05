"""Точка входу: python bot.py"""
import asyncio
import logging
import sys

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.types import BotCommand

import db
from config import ADMIN_ID, BOT_TOKEN
from handlers import get_routers
from handlers.common import booking_text

log = logging.getLogger("blade")


async def reminder_loop(bot: Bot) -> None:
    """Раз на хвилину перевіряє, кому пора нагадати про візит."""
    while True:
        try:
            for b in db.due_reminders():
                try:
                    await bot.send_message(
                        b["user_id"],
                        f"⏰ <b>Нагадування:</b> чекаємо вас сьогодні!\n\n{booking_text(b)}",
                    )
                except Exception as e:
                    log.warning("Не вдалося надіслати нагадування #%s: %s", b["id"], e)
                db.mark_reminded(b["id"])
        except Exception:
            log.exception("Помилка в нагадуваннях")
        await asyncio.sleep(60)


async def main() -> None:
    if not BOT_TOKEN:
        print("Немає BOT_TOKEN. Скопіюйте .env.example у .env і вставте токен від @BotFather.")
        sys.exit(1)
    if not ADMIN_ID:
        log.warning("ADMIN_ID не задано — сповіщення адміну вимкнені.")

    db.init_db()
    bot = Bot(BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher()
    dp.include_routers(*get_routers())

    await bot.set_my_commands([
        BotCommand(command="start", description="Головне меню"),
        BotCommand(command="cancel", description="Скасувати дію"),
    ])
    me = await bot.get_me()
    log.info("Бот @%s запущено", me.username)

    reminders = asyncio.create_task(reminder_loop(bot))
    try:
        await dp.start_polling(bot)
    finally:
        reminders.cancel()
        await bot.session.close()


if __name__ == "__main__":
    # Консоль Windows інколи не вміє в українські літери — вмикаємо UTF-8.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass

"""Спільні тексти і допоміжні функції."""
import html
import logging
from datetime import date

from aiogram import Bot
from aiogram.exceptions import TelegramBadRequest
from aiogram.types import CallbackQuery, InlineKeyboardMarkup

from config import ADMIN_ID, SERVICES, SHOP_NAME
from keyboards import format_day

log = logging.getLogger(__name__)

WELCOME = (
    f"Вітаємо в барбершопі <b>{SHOP_NAME}</b> 💈\n\n"
    "Тут можна записатися на стрижку за хвилину, подивитися ціни і майстрів.\n"
    "Оберіть, що вас цікавить:"
)


def esc(text) -> str:
    return html.escape(str(text))


def booking_text(b) -> str:
    """Опис запису для повідомлень."""
    name = SERVICES.get(b["service_id"], (b["service_id"],))[0]
    day = format_day(date.fromisoformat(b["day"]))
    return (
        f"✂️ {esc(name)}\n"
        f"👨‍🦱 Майстер: {esc(b['master'])}\n"
        f"📅 {day} о {b['time']}\n"
        f"💰 {b['price']}₴ · {b['duration']} хв"
    )


async def notify_admin(bot: Bot, text: str) -> None:
    if not ADMIN_ID:
        return
    try:
        await bot.send_message(ADMIN_ID, text)
    except Exception as e:  # адмін міг не запустити бота — запис від цього не має ламатися
        log.warning("Не вдалося написати адміну: %s", e)


async def show(call: CallbackQuery, text: str, markup: InlineKeyboardMarkup | None = None) -> None:
    """Замінити текст повідомлення з кнопками, а якщо не вийде — надіслати нове."""
    try:
        await call.message.edit_text(text, reply_markup=markup)
    except TelegramBadRequest:
        await call.message.answer(text, reply_markup=markup)
    await call.answer()

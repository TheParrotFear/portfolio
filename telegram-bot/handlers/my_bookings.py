"""«Мої записи»: перегляд і скасування."""
from aiogram import F, Router
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery

import db
import keyboards as kb

from .common import booking_text, esc, notify_admin, show

router = Router(name="my_bookings")


@router.callback_query(F.data == "menu:my")
async def my_bookings(call: CallbackQuery, state: FSMContext) -> None:
    await state.clear()
    bookings = db.user_bookings(call.from_user.id)
    if not bookings:
        await show(call, "📋 У вас поки немає майбутніх записів.", kb.info_with_booking())
        return
    parts = ["📋 <b>Ваші записи:</b>"]
    for b in bookings:
        parts.append(f"<b>#{b['id']}</b>\n{booking_text(b)}")
    await show(call, "\n\n".join(parts), kb.my_bookings_kb(bookings))


def _parse_id(data: str) -> int | None:
    tail = data.rsplit(":", 1)[-1]
    return int(tail) if tail.isdigit() else None


@router.callback_query(F.data.startswith("my:ask:"))
async def ask_cancel(call: CallbackQuery) -> None:
    booking_id = _parse_id(call.data)
    b = db.get_booking(booking_id) if booking_id else None
    if not b or b["user_id"] != call.from_user.id or b["status"] != "active":
        await call.answer("Запис не знайдено.", show_alert=True)
        return
    await show(call, f"Скасувати запис?\n\n{booking_text(b)}", kb.cancel_confirm_kb(b["id"]))


@router.callback_query(F.data.startswith("my:yes:"))
async def do_cancel(call: CallbackQuery) -> None:
    booking_id = _parse_id(call.data)
    b = db.cancel_booking(booking_id, call.from_user.id) if booking_id else None
    if not b:
        await call.answer("Запис уже скасовано або не знайдено.", show_alert=True)
        return
    await show(call, f"❌ Запис скасовано.\n\n{booking_text(b)}", kb.back_to_menu())
    await notify_admin(
        call.bot,
        f"🚫 <b>Скасовано запис #{b['id']}</b>\n\n{booking_text(b)}\n"
        f"🙍 {esc(b['client_name'])}, {esc(b['phone'])}",
    )

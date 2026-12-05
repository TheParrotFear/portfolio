"""Запис по кроках: послуга → майстер → дата → час → ім'я → телефон → підтвердження."""
import re
from datetime import date

from aiogram import F, Router
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message, ReplyKeyboardRemove

import db
import keyboards as kb
from config import BOOKING_DAYS, MASTERS, SERVICES

from .common import WELCOME, booking_text, esc, notify_admin, show

router = Router(name="booking")

PHONE_RE = re.compile(r"^\+?\d{10,13}$")
EXPIRED = "Сесія запису застаріла. Почніть, будь ласка, знову 🙂"


class Booking(StatesGroup):
    choosing = State()  # послуга, майстер, дата, час — через кнопки
    name = State()
    phone = State()
    confirm = State()


def _master_label(master: str | None) -> str:
    return master or "будь-який вільний"


def _summary(data: dict) -> str:
    name, price, dur = SERVICES[data["service_id"]]
    lines = [f"✂️ {name} · {price}₴ · {dur} хв", f"👨‍🦱 Майстер: {_master_label(data.get('master'))}"]
    if data.get("day"):
        lines.append(f"📅 {kb.format_day(date.fromisoformat(data['day']))}"
                     + (f" о {data['time']}" if data.get("time") else ""))
    return "\n".join(lines)


# ---------- крок 1: послуга ----------

async def _ask_service(call: CallbackQuery) -> None:
    await show(call, "<b>Крок 1/5.</b> Оберіть послугу:", kb.services_kb())


@router.callback_query(F.data == "menu:book")
async def start_booking(call: CallbackQuery, state: FSMContext) -> None:
    await state.clear()
    await state.set_state(Booking.choosing)
    await _ask_service(call)


@router.callback_query(Booking.choosing, F.data == "back:services")
async def back_services(call: CallbackQuery) -> None:
    await _ask_service(call)


# ---------- крок 2: майстер ----------

async def _ask_master(call: CallbackQuery, data: dict) -> None:
    await show(call, f"{_summary(data)}\n\n<b>Крок 2/5.</b> Оберіть майстра:", kb.masters_kb())


@router.callback_query(Booking.choosing, F.data.startswith("svc:"))
async def pick_service(call: CallbackQuery, state: FSMContext) -> None:
    service_id = call.data.split(":", 1)[1]
    if service_id not in SERVICES:
        await call.answer("Невідома послуга", show_alert=True)
        return
    await state.update_data(service_id=service_id, master=None, day=None, time=None)
    await _ask_master(call, await state.get_data())


@router.callback_query(Booking.choosing, F.data == "back:masters")
async def back_masters(call: CallbackQuery, state: FSMContext) -> None:
    await _ask_master(call, await state.get_data())


# ---------- крок 3: дата ----------

async def _ask_date(call: CallbackQuery, data: dict) -> None:
    days = db.booking_days(count=BOOKING_DAYS)
    await show(call, f"{_summary(data)}\n\n<b>Крок 3/5.</b> Оберіть дату:", kb.dates_kb(days))


@router.callback_query(Booking.choosing, F.data.startswith("mst:"))
async def pick_master(call: CallbackQuery, state: FSMContext) -> None:
    data = await state.get_data()
    if "service_id" not in data:
        await call.answer(EXPIRED, show_alert=True)
        return
    value = call.data.split(":", 1)[1]
    if value == "any":
        master = None
    elif value.isdigit() and int(value) < len(MASTERS):
        master = MASTERS[int(value)]
    else:
        await call.answer("Невідомий майстер", show_alert=True)
        return
    await state.update_data(master=master, day=None, time=None)
    await _ask_date(call, await state.get_data())


@router.callback_query(Booking.choosing, F.data == "back:dates")
async def back_dates(call: CallbackQuery, state: FSMContext) -> None:
    await _ask_date(call, await state.get_data())


# ---------- крок 4: час ----------

@router.callback_query(Booking.choosing, F.data.startswith("day:"))
async def pick_day(call: CallbackQuery, state: FSMContext) -> None:
    data = await state.get_data()
    if "service_id" not in data:
        await call.answer(EXPIRED, show_alert=True)
        return
    day = call.data.split(":", 1)[1]
    allowed = {d.isoformat() for d in db.booking_days(count=BOOKING_DAYS)}
    if day not in allowed:
        await call.answer("Ця дата вже недоступна, оберіть іншу.", show_alert=True)
        await _ask_date(call, data)
        return
    await state.update_data(day=day, time=None)
    data = await state.get_data()
    duration = SERVICES[data["service_id"]][2]
    slots = db.free_slots(day, data.get("master"), duration)
    if not slots:
        await show(call, f"{_summary(data)}\n\n😔 На цей день вільного часу немає. Оберіть іншу дату.",
                   kb.times_kb([]))
        return
    await show(call, f"{_summary(data)}\n\n<b>Крок 4/5.</b> Оберіть час:", kb.times_kb(slots))


# ---------- крок 5: ім'я і телефон ----------

@router.callback_query(Booking.choosing, F.data.startswith("tm:"))
async def pick_time(call: CallbackQuery, state: FSMContext) -> None:
    data = await state.get_data()
    if not data.get("day"):
        await call.answer(EXPIRED, show_alert=True)
        return
    time = call.data.split(":", 1)[1]
    duration = SERVICES[data["service_id"]][2]
    if time not in db.free_slots(data["day"], data.get("master"), duration):
        await call.answer("Цей час щойно зайняли, оберіть інший.", show_alert=True)
        return
    await state.update_data(time=time)
    await state.set_state(Booking.name)
    await show(call, f"{_summary(await state.get_data())}\n\n<b>Крок 5/5.</b> Як до вас звертатися?")
    await call.message.answer("Напишіть ваше ім'я:", reply_markup=kb.cancel_reply_kb())


@router.message(F.text == kb.CANCEL_TEXT)
async def abort_by_text(message: Message, state: FSMContext) -> None:
    await state.clear()
    await message.answer("Запис скасовано.", reply_markup=ReplyKeyboardRemove())
    await message.answer(WELCOME, reply_markup=kb.main_menu())


@router.message(Booking.name, F.text)
async def enter_name(message: Message, state: FSMContext) -> None:
    name = message.text.strip()
    if not 2 <= len(name) <= 40 or name.startswith("/"):
        await message.answer("Ім'я має бути від 2 до 40 символів. Спробуйте ще раз:")
        return
    await state.update_data(client_name=name)
    await state.set_state(Booking.phone)
    await message.answer(
        f"Дякуємо, {esc(name)}! Тепер надішліть номер телефону — натисніть кнопку нижче "
        "або введіть вручну у форматі +380XXXXXXXXX.",
        reply_markup=kb.phone_kb(),
    )


@router.message(Booking.name)
async def enter_name_wrong(message: Message) -> None:
    await message.answer("Будь ласка, напишіть ім'я текстом.")


async def _ask_confirm(message: Message, state: FSMContext, phone: str) -> None:
    await state.update_data(phone=phone)
    await state.set_state(Booking.confirm)
    data = await state.get_data()
    await message.answer("Майже готово!", reply_markup=ReplyKeyboardRemove())
    await message.answer(
        f"<b>Перевірте запис:</b>\n\n{_summary(data)}\n"
        f"🙍 {esc(data['client_name'])}, {esc(phone)}",
        reply_markup=kb.confirm_kb(),
    )


@router.message(Booking.phone, F.contact)
async def enter_contact(message: Message, state: FSMContext) -> None:
    if message.contact.user_id and message.contact.user_id != message.from_user.id:
        await message.answer("Будь ласка, надішліть свій контакт кнопкою нижче.")
        return
    phone = message.contact.phone_number
    if not phone.startswith("+"):
        phone = "+" + phone
    await _ask_confirm(message, state, phone)


@router.message(Booking.phone, F.text)
async def enter_phone_text(message: Message, state: FSMContext) -> None:
    phone = re.sub(r"[\s\-()]", "", message.text)
    if not PHONE_RE.match(phone):
        await message.answer("Не схоже на номер телефону. Приклад: +380671234567")
        return
    await _ask_confirm(message, state, phone)


# ---------- підтвердження ----------

@router.callback_query(F.data == "book:abort")
async def abort(call: CallbackQuery, state: FSMContext) -> None:
    await state.clear()
    await show(call, "Запис скасовано.\n\n" + WELCOME, kb.main_menu())


@router.callback_query(Booking.confirm, F.data == "book:confirm")
async def confirm(call: CallbackQuery, state: FSMContext) -> None:
    data = await state.get_data()
    name, price, duration = SERVICES[data["service_id"]]
    booking = db.create_booking(
        user_id=call.from_user.id,
        client_name=data["client_name"],
        phone=data["phone"],
        service_id=data["service_id"],
        master=data.get("master"),
        day=data["day"],
        time=data["time"],
        duration=duration,
        price=price,
    )
    if booking is None:
        await state.set_state(Booking.choosing)
        await state.update_data(time=None)
        await call.answer()
        await call.message.edit_text(
            "😔 На жаль, цей час щойно зайняли. Оберіть, будь ласка, інший.",
            reply_markup=kb.times_kb(db.free_slots(data["day"], data.get("master"), duration)),
        )
        return

    await state.clear()
    await show(
        call,
        f"✅ <b>Ви записані!</b>\n\n{booking_text(booking)}\n\n"
        "Нагадаємо за 2 години до візиту. Скасувати запис можна в розділі «Мої записи».",
        kb.back_to_menu(),
    )
    user = call.from_user
    username = f" (@{esc(user.username)})" if user.username else ""
    await notify_admin(
        call.bot,
        f"🆕 <b>Новий запис #{booking['id']}</b>\n\n{booking_text(booking)}\n"
        f"🙍 {esc(booking['client_name'])}, {esc(booking['phone'])}{username}",
    )


@router.callback_query(F.data.startswith(("svc:", "mst:", "day:", "tm:", "back:", "book:confirm")))
async def stale_button(call: CallbackQuery) -> None:
    """Кнопка зі старого повідомлення, коли запис уже не триває."""
    await call.answer(EXPIRED, show_alert=True)

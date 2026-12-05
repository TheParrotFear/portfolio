"""Усі клавіатури бота."""
from datetime import date

from aiogram.types import (
    InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup,
)

from config import MASTERS, SERVICES

WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"]
CANCEL_TEXT = "❌ Скасувати"


def _btn(text: str, data: str) -> InlineKeyboardButton:
    return InlineKeyboardButton(text=text, callback_data=data)


def main_menu() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [_btn("✂️ Записатися", "menu:book")],
        [_btn("💈 Послуги та ціни", "menu:services"), _btn("👨‍🦱 Майстри", "menu:masters")],
        [_btn("📋 Мої записи", "menu:my"), _btn("📍 Контакти", "menu:contacts")],
    ])


def back_to_menu() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[[_btn("⬅️ До меню", "menu:main")]])


def info_with_booking() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [_btn("✂️ Записатися", "menu:book")],
        [_btn("⬅️ До меню", "menu:main")],
    ])


def services_kb() -> InlineKeyboardMarkup:
    rows = [
        [_btn(f"{name} · {price}₴ · {dur} хв", f"svc:{sid}")]
        for sid, (name, price, dur) in SERVICES.items()
    ]
    rows.append([_btn("❌ Скасувати", "book:abort")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def masters_kb() -> InlineKeyboardMarkup:
    rows = [[_btn("🎲 Будь-який вільний", "mst:any")]]
    pair = []
    for i, name in enumerate(MASTERS):
        pair.append(_btn(name, f"mst:{i}"))
        if len(pair) == 2:
            rows.append(pair)
            pair = []
    if pair:
        rows.append(pair)
    rows.append([_btn("⬅️ Назад", "back:services")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def format_day(d: date) -> str:
    return f"{WEEKDAYS[d.weekday()]}, {d:%d.%m}"


def dates_kb(days: list[date]) -> InlineKeyboardMarkup:
    rows, row = [], []
    for i, d in enumerate(days):
        label = "Сьогодні" if i == 0 else "Завтра" if i == 1 else format_day(d)
        row.append(_btn(label, f"day:{d.isoformat()}"))
        if len(row) == 3:
            rows.append(row)
            row = []
    if row:
        rows.append(row)
    rows.append([_btn("⬅️ Назад", "back:masters")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def times_kb(slots: list[str]) -> InlineKeyboardMarkup:
    rows, row = [], []
    for t in slots:
        row.append(_btn(t, f"tm:{t}"))
        if len(row) == 4:
            rows.append(row)
            row = []
    if row:
        rows.append(row)
    rows.append([_btn("⬅️ Інша дата", "back:dates")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def phone_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="📱 Поділитися контактом", request_contact=True)],
            [KeyboardButton(text=CANCEL_TEXT)],
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
        input_field_placeholder="+380...",
    )


def cancel_reply_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=CANCEL_TEXT)]],
        resize_keyboard=True,
        input_field_placeholder="Ваше ім'я",
    )


def confirm_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [_btn("✅ Підтвердити", "book:confirm")],
        [_btn("❌ Скасувати", "book:abort")],
    ])


def my_bookings_kb(bookings) -> InlineKeyboardMarkup:
    rows = [
        [_btn(f"❌ Скасувати {b['day'][8:10]}.{b['day'][5:7]} {b['time']}", f"my:ask:{b['id']}")]
        for b in bookings
    ]
    rows.append([_btn("⬅️ До меню", "menu:main")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def cancel_confirm_kb(booking_id: int) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [_btn("Так, скасувати", f"my:yes:{booking_id}")],
        [_btn("Ні, залишити", "menu:my")],
    ])

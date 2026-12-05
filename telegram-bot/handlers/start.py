"""/start, головне меню та інформаційні розділи."""
from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message, ReplyKeyboardRemove

import keyboards as kb
from config import ADDRESS, CLOSE_HOUR, INSTAGRAM, MASTERS, OPEN_HOUR, PHONE, SERVICES, SHOP_NAME

from .common import WELCOME, show

router = Router(name="start")


@router.message(CommandStart())
@router.message(Command("menu"))
async def cmd_start(message: Message, state: FSMContext) -> None:
    await state.clear()
    await message.answer(WELCOME, reply_markup=kb.main_menu())


@router.message(Command("cancel"))
async def cmd_cancel(message: Message, state: FSMContext) -> None:
    await state.clear()
    await message.answer("Дію скасовано.", reply_markup=ReplyKeyboardRemove())
    await message.answer(WELCOME, reply_markup=kb.main_menu())


@router.callback_query(F.data == "menu:main")
async def menu_main(call: CallbackQuery, state: FSMContext) -> None:
    await state.clear()
    await show(call, WELCOME, kb.main_menu())


@router.callback_query(F.data == "menu:services")
async def menu_services(call: CallbackQuery) -> None:
    lines = [f"💈 <b>Послуги та ціни {SHOP_NAME}</b>\n"]
    for name, price, dur in SERVICES.values():
        lines.append(f"• {name} — <b>{price}₴</b> <i>({dur} хв)</i>")
    await show(call, "\n".join(lines), kb.info_with_booking())


@router.callback_query(F.data == "menu:masters")
async def menu_masters(call: CallbackQuery) -> None:
    text = (
        "👨‍🦱 <b>Наші майстри</b>\n\n"
        + "\n".join(f"• {m}" for m in MASTERS)
        + "\n\nПри записі можна обрати конкретного майстра або «Будь-який вільний»."
    )
    await show(call, text, kb.info_with_booking())


@router.callback_query(F.data == "menu:contacts")
async def menu_contacts(call: CallbackQuery) -> None:
    text = (
        f"📍 <b>{SHOP_NAME}</b>\n\n"
        f"Адреса: {ADDRESS}\n"
        f"Графік: щодня {OPEN_HOUR:02d}:00–{CLOSE_HOUR:02d}:00\n"
        f"Телефон: {PHONE}\n"
        f"Instagram: {INSTAGRAM}\n\n"
        "<i>Демо-проєкт: барбершоп вигаданий.</i>"
    )
    await show(call, text, kb.info_with_booking())

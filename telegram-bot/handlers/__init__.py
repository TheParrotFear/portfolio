from aiogram import Router

from . import booking, my_bookings, start


def get_routers() -> list[Router]:
    # start іде першим: /start і /cancel мають працювати навіть посеред запису.
    return [start.router, booking.router, my_bookings.router]

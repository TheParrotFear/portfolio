"""Налаштування бота і дані барбершопу BLADE (демо)."""
import os
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# Секрети беруться тільки з .env, у коді їх немає.
BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
_admin = os.getenv("ADMIN_ID", "").strip()
ADMIN_ID = int(_admin) if _admin.lstrip("-").isdigit() else 0

DB_PATH = BASE_DIR / "blade.db"
TZ = ZoneInfo("Europe/Kyiv")

# Дані такі ж, як на сайті-лендингу.
SHOP_NAME = "BLADE"
ADDRESS = "вул. Прикладна, 1, Київ"
PHONE = "+380 00 000 00 00"
INSTAGRAM = "@blade.demo"

OPEN_HOUR = 9     # 09:00
CLOSE_HOUR = 21   # 21:00
SLOT_STEP_MIN = 30
BOOKING_DAYS = 7
REMIND_BEFORE_MIN = 120

# id: (назва, ціна в грн, тривалість у хв)
SERVICES = {
    "haircut": ("Чоловіча стрижка", 450, 45),
    "beard": ("Моделювання бороди", 350, 30),
    "shave": ("Королівське гоління", 400, 40),
    "combo": ("Комплекс", 700, 75),
    "kids": ("Дитяча стрижка", 300, 30),
    "gray": ("Камуфляж сивини", 400, 30),
}

MASTERS = ["Олег", "Андрій", "Денис", "Максим"]

"""Робота з базою SQLite: записи клієнтів і пошук вільного часу."""
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime, timedelta

from config import (
    CLOSE_HOUR, DB_PATH, MASTERS, OPEN_HOUR, REMIND_BEFORE_MIN, SLOT_STEP_MIN, TZ,
)

_db_path = str(DB_PATH)


def set_db_path(path: str) -> None:
    """Для тестів: працювати з іншим файлом бази."""
    global _db_path
    _db_path = path


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(_db_path)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def _db():
    """Відкрити базу, зберегти зміни і обов'язково закрити з'єднання."""
    conn = _connect()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with _db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id     INTEGER NOT NULL,
                client_name TEXT    NOT NULL,
                phone       TEXT    NOT NULL,
                service_id  TEXT    NOT NULL,
                master      TEXT    NOT NULL,
                day         TEXT    NOT NULL,  -- YYYY-MM-DD
                time        TEXT    NOT NULL,  -- HH:MM
                duration    INTEGER NOT NULL,  -- хвилини
                price       INTEGER NOT NULL,
                status      TEXT    NOT NULL DEFAULT 'active',
                reminded    INTEGER NOT NULL DEFAULT 0,
                created_at  TEXT    NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_bookings_day ON bookings(day, master, status)"
        )


def now() -> datetime:
    return datetime.now(TZ)


def start_dt(day: str, time: str) -> datetime:
    return datetime.strptime(f"{day} {time}", "%Y-%m-%d %H:%M").replace(tzinfo=TZ)


def _to_min(time: str) -> int:
    h, m = time.split(":")
    return int(h) * 60 + int(m)


def _busy_intervals(conn: sqlite3.Connection, day: str, master: str) -> list[tuple[int, int]]:
    rows = conn.execute(
        "SELECT time, duration FROM bookings WHERE day=? AND master=? AND status='active'",
        (day, master),
    ).fetchall()
    return [(_to_min(r["time"]), _to_min(r["time"]) + r["duration"]) for r in rows]


def _is_free(busy: list[tuple[int, int]], start: int, end: int) -> bool:
    return all(end <= b_start or start >= b_end for b_start, b_end in busy)


def _candidate_starts(day: str, duration: int, current: datetime) -> list[int]:
    """Усі можливі початки візиту в цей день (послуга має закінчитися до 21:00)."""
    starts = []
    t = OPEN_HOUR * 60
    while t + duration <= CLOSE_HOUR * 60:
        starts.append(t)
        t += SLOT_STEP_MIN
    if day == current.strftime("%Y-%m-%d"):
        now_min = current.hour * 60 + current.minute
        starts = [s for s in starts if s > now_min]
    return starts


def free_slots(day: str, master: str | None, duration: int, current: datetime | None = None) -> list[str]:
    """Вільний час. master=None означає «будь-який майстер»."""
    current = current or now()
    masters = [master] if master else MASTERS
    with _db() as conn:
        busy = {m: _busy_intervals(conn, day, m) for m in masters}
    result = []
    for s in _candidate_starts(day, duration, current):
        if any(_is_free(busy[m], s, s + duration) for m in masters):
            result.append(f"{s // 60:02d}:{s % 60:02d}")
    return result


def create_booking(
    user_id: int, client_name: str, phone: str, service_id: str, master: str | None,
    day: str, time: str, duration: int, price: int,
) -> sqlite3.Row | None:
    """Створює запис, якщо час ще вільний. Повертає запис або None, якщо час уже зайняли."""
    start = _to_min(time)
    current = now()
    if start_dt(day, time) <= current:
        return None
    conn = _connect()
    try:
        conn.execute("BEGIN IMMEDIATE")  # щоб двоє не забронювали один слот одночасно
        candidates = [master] if master else MASTERS
        chosen = next(
            (m for m in candidates
             if _is_free(_busy_intervals(conn, day, m), start, start + duration)),
            None,
        )
        if chosen is None:
            conn.rollback()
            return None
        # Якщо до візиту менше 2 годин, нагадування вже не потрібне.
        reminded = int(start_dt(day, time) - current <= timedelta(minutes=REMIND_BEFORE_MIN))
        cur = conn.execute(
            """INSERT INTO bookings
               (user_id, client_name, phone, service_id, master, day, time,
                duration, price, reminded, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (user_id, client_name, phone, service_id, chosen, day, time,
             duration, price, reminded, current.isoformat(timespec="seconds")),
        )
        conn.commit()
        return conn.execute("SELECT * FROM bookings WHERE id=?", (cur.lastrowid,)).fetchone()
    finally:
        conn.close()


def user_bookings(user_id: int) -> list[sqlite3.Row]:
    """Майбутні активні записи клієнта."""
    current = now()
    with _db() as conn:
        rows = conn.execute(
            "SELECT * FROM bookings WHERE user_id=? AND status='active' ORDER BY day, time",
            (user_id,),
        ).fetchall()
    return [r for r in rows if start_dt(r["day"], r["time"]) > current]


def get_booking(booking_id: int) -> sqlite3.Row | None:
    with _db() as conn:
        return conn.execute("SELECT * FROM bookings WHERE id=?", (booking_id,)).fetchone()


def cancel_booking(booking_id: int, user_id: int) -> sqlite3.Row | None:
    """Скасовує запис, тільки якщо він належить цьому клієнту і ще активний."""
    with _db() as conn:
        cur = conn.execute(
            "UPDATE bookings SET status='cancelled' WHERE id=? AND user_id=? AND status='active'",
            (booking_id, user_id),
        )
        if cur.rowcount == 0:
            return None
        return conn.execute("SELECT * FROM bookings WHERE id=?", (booking_id,)).fetchone()


def due_reminders() -> list[sqlite3.Row]:
    """Записи, до яких лишилося не більше 2 годин і нагадування ще не надсилали."""
    current = now()
    window = timedelta(minutes=REMIND_BEFORE_MIN)
    today = current.strftime("%Y-%m-%d")
    tomorrow = (current + timedelta(days=1)).strftime("%Y-%m-%d")
    with _db() as conn:
        rows = conn.execute(
            "SELECT * FROM bookings WHERE status='active' AND reminded=0 AND day IN (?, ?)",
            (today, tomorrow),
        ).fetchall()
    return [r for r in rows if timedelta(0) < start_dt(r["day"], r["time"]) - current <= window]


def mark_reminded(booking_id: int) -> None:
    with _db() as conn:
        conn.execute("UPDATE bookings SET reminded=1 WHERE id=?", (booking_id,))


def booking_days(current: datetime | None = None, count: int = 7) -> list[date]:
    current = current or now()
    return [current.date() + timedelta(days=i) for i in range(count)]

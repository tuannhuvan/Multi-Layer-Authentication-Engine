from getpass import getpass
from sqlalchemy import select
from app.db import SessionLocal
from app import models as m
from app.security import hash_password

username = "admin-local"
password = getpass("Nhap mat khau Admin moi (12-128 ky tu): ")
confirm = getpass("Nhap lai mat khau: ")

if not 12 <= len(password) <= 128:
    raise SystemExit("Mat khau phai tu 12 den 128 ky tu.")

if password != confirm:
    raise SystemExit("Hai mat khau khong khop.")

with SessionLocal.begin() as db:
    user = db.scalar(
        select(m.Users).where(m.Users.username == username).with_for_update()
    )
    if not user:
        raise SystemExit("Khong tim thay tai khoan admin-local.")

    user.password_hash = hash_password(password)
    user.failed_login_count = 0
    user.locked_until = None

print("Da dat lai mat khau Admin thanh cong.")

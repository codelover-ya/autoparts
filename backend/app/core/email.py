"""Email sending via SMTP. Falls back to console logging in dev mode."""
import os, random, string
from datetime import datetime, timedelta
from typing import Optional
from app.core.config import settings

# In-memory store for reset codes: {email: {code, expires_at}}
_reset_codes: dict = {}

CODE_TTL_SECONDS = 120  # 2 минуты


def generate_code() -> str:
    return ''.join(random.choices(string.digits, k=6))


def store_code(email: str, code: str) -> None:
    _reset_codes[email.lower()] = {
        "code": code,
        "expires_at": datetime.utcnow() + timedelta(seconds=CODE_TTL_SECONDS),
    }


def verify_code(email: str, code: str) -> bool:
    entry = _reset_codes.get(email.lower())
    if not entry:
        return False
    if datetime.utcnow() > entry["expires_at"]:
        _reset_codes.pop(email.lower(), None)
        return False
    return entry["code"] == code


def consume_code(email: str) -> None:
    _reset_codes.pop(email.lower(), None)


async def send_reset_code(email: str, code: str) -> bool:
    """Send reset code. Uses SMTP if configured, else prints to console."""
    subject = "JapanParts — код для сброса пароля"
    body = f"""Здравствуйте!

Вы запросили сброс пароля на сайте JapanParts.

Ваш код подтверждения: {code}

Код действителен в течение 2 минут.

Если вы не запрашивали сброс пароля — проигнорируйте это письмо.

С уважением,
Команда JapanParts
"""

    smtp_host = getattr(settings, 'SMTP_HOST', '') or os.getenv('SMTP_HOST', '')
    smtp_user = getattr(settings, 'SMTP_USER', '') or os.getenv('SMTP_USER', '')
    smtp_pass = getattr(settings, 'SMTP_PASSWORD', '') or os.getenv('SMTP_PASSWORD', '')
    smtp_port = int(getattr(settings, 'SMTP_PORT', 587) or os.getenv('SMTP_PORT', 587))
    smtp_from = getattr(settings, 'SMTP_FROM', '') or os.getenv('SMTP_FROM', 'noreply@japanparts.ru')

    if smtp_host and smtp_user and smtp_pass:
        try:
            import smtplib
            from email.mime.text import MIMEText
            from email.mime.multipart import MIMEMultipart

            msg = MIMEMultipart()
            msg['From'] = smtp_from
            msg['To'] = email
            msg['Subject'] = subject
            msg.attach(MIMEText(body, 'plain', 'utf-8'))

            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.ehlo()
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.sendmail(smtp_from, email, msg.as_string())
            return True
        except Exception as e:
            print(f"[EMAIL ERROR] {e}")
            # Fallback to console
            _print_code(email, code)
            return True
    else:
        # Dev mode: print to console
        _print_code(email, code)
        return True


def _print_code(email: str, code: str) -> None:
    print(f"\n{'='*50}")
    print(f"  📧 RESET CODE (dev mode — no SMTP configured)")
    print(f"  Email : {email}")
    print(f"  Code  : {code}")
    print(f"  Valid : 2 minutes")
    print(f"{'='*50}\n")

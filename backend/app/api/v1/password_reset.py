"""Password reset endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from app.core.database import get_db
from app.core.email import generate_code, store_code, verify_code, consume_code, send_reset_code
from app.core.security import get_password_hash
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["auth"])


class SendCodeRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str
    new_password: str


@router.post("/forgot-password")
async def forgot_password(data: SendCodeRequest, db: Session = Depends(get_db)):
    """Check if user exists, generate and send reset code."""
    user = db.query(User).filter(
        User.email == data.email.lower(),
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Аккаунт с таким email не найден"
        )

    code = generate_code()
    store_code(data.email, code)
    await send_reset_code(data.email, code)

    return {"message": "Код отправлен на email", "email": data.email}


@router.post("/verify-reset-code")
def verify_reset_code(data: SendCodeRequest, code: str, db: Session = Depends(get_db)):
    """Verify that a code is valid (optional pre-check)."""
    if not verify_code(data.email, code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный или устаревший код"
        )
    return {"valid": True}


@router.post("/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Verify code and set new password."""
    if len(data.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пароль должен быть не менее 6 символов"
        )

    if not verify_code(data.email, data.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный или устаревший код. Запросите новый."
        )

    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    user.hashed_password = get_password_hash(data.new_password)
    db.commit()
    consume_code(data.email)

    return {"message": "Пароль успешно изменён"}

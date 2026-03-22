from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.models.user import User, Role, RefreshToken
from app.schemas.user import UserCreate, LoginRequest, TokenResponse
from app.core.security import (
    verify_password, get_password_hash, create_access_token,
    create_refresh_token, decode_token
)
from app.core.exceptions import ConflictError, UnauthorizedError, BadRequestError
from app.core.config import settings


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def register(self, data: UserCreate) -> User:
        if self.db.query(User).filter(User.email == data.email).first():
            raise ConflictError("Email already registered")
        customer_role = self.db.query(Role).filter(Role.name == "customer").first()
        user = User(
            email=data.email,
            hashed_password=get_password_hash(data.password),
            first_name=data.first_name,
            last_name=data.last_name,
            phone=data.phone,
        )
        if customer_role:
            user.roles.append(customer_role)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def login(self, data: LoginRequest) -> TokenResponse:
        user = self.db.query(User).filter(User.email == data.email).first()
        if not user or not verify_password(data.password, user.hashed_password):
            raise UnauthorizedError("Invalid credentials")
        if not user.is_active:
            raise UnauthorizedError("Account is deactivated")

        role_names = [r.name for r in user.roles]
        access_token = create_access_token({"sub": str(user.id), "roles": role_names})
        refresh_token_str = create_refresh_token({"sub": str(user.id)})

        expires_at = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        rt = RefreshToken(user_id=user.id, token=refresh_token_str, expires_at=expires_at)
        self.db.add(rt)
        self.db.commit()
        return TokenResponse(access_token=access_token, refresh_token=refresh_token_str)

    def refresh(self, refresh_token: str) -> TokenResponse:
        payload = decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise UnauthorizedError("Invalid refresh token")

        rt = self.db.query(RefreshToken).filter(
            RefreshToken.token == refresh_token,
            RefreshToken.revoked == False,
        ).first()
        if not rt or rt.expires_at < datetime.utcnow():
            raise UnauthorizedError("Refresh token expired or revoked")

        user = self.db.query(User).filter(User.id == rt.user_id).first()
        if not user or not user.is_active:
            raise UnauthorizedError()

        rt.revoked = True
        self.db.commit()

        role_names = [r.name for r in user.roles]
        access_token = create_access_token({"sub": str(user.id), "roles": role_names})
        new_refresh = create_refresh_token({"sub": str(user.id)})
        expires_at = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        new_rt = RefreshToken(user_id=user.id, token=new_refresh, expires_at=expires_at)
        self.db.add(new_rt)
        self.db.commit()
        return TokenResponse(access_token=access_token, refresh_token=new_refresh)

    def logout(self, refresh_token: str) -> None:
        rt = self.db.query(RefreshToken).filter(RefreshToken.token == refresh_token).first()
        if rt:
            rt.revoked = True
            self.db.commit()

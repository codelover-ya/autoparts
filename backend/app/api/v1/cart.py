from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.schemas.order import CartItemCreate, CartItemUpdate, CartResponse
from app.services.cart_service import CartService
from app.models.user import User
from decimal import Decimal


router = APIRouter(prefix="/cart", tags=["cart"])


def cart_with_total(cart, service):
    total = service.calculate_total(cart)
    result = CartResponse.model_validate(cart)
    result.total_amount = total
    return result


@router.get("", response_model=CartResponse)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = CartService(db)
    cart = service.get_or_create_cart(current_user)
    return cart_with_total(cart, service)


@router.post("/items", response_model=CartResponse)
def add_item(
    data: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = CartService(db)
    cart = service.add_item(current_user, data)
    return cart_with_total(cart, service)


@router.put("/items/{item_id}", response_model=CartResponse)
def update_item(
    item_id: int,
    data: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = CartService(db)
    cart = service.update_item(current_user, item_id, data)
    return cart_with_total(cart, service)


@router.delete("/items/{item_id}", response_model=CartResponse)
def remove_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = CartService(db)
    cart = service.remove_item(current_user, item_id)
    return cart_with_total(cart, service)

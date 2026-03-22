from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from app.schemas.catalog import ProductListResponse


class CartItemBase(BaseModel):
    product_id: int
    quantity: int

    @field_validator('quantity')
    @classmethod
    def quantity_must_be_positive(cls, v):
        v = int(v)
        if v < 1:
            raise ValueError('quantity must be at least 1')
        return v


class CartItemCreate(CartItemBase):
    pass


class CartItemUpdate(BaseModel):
    quantity: int

    @field_validator('quantity')
    @classmethod
    def quantity_must_be_positive(cls, v):
        return int(v)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    product: Optional[ProductListResponse] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CartResponse(BaseModel):
    id: int
    user_id: int
    items: List[CartItemResponse] = []
    total_amount: Optional[Decimal] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    product_name: Optional[str] = None
    product_sku: Optional[str] = None

    model_config = {"from_attributes": True}


class OrderStatusHistoryResponse(BaseModel):
    id: int
    status: str
    comment: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderCreate(BaseModel):
    address_id: Optional[int] = None
    shipping_address: Optional[str] = None
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    id: int
    user_id: int
    status: str
    total_amount: Decimal
    currency: str
    shipping_address: Optional[str] = None
    notes: Optional[str] = None
    items: List[OrderItemResponse] = []
    status_history: List[OrderStatusHistoryResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    id: int
    user_id: int
    status: str
    total_amount: Decimal
    currency: str
    created_at: datetime
    items_count: Optional[int] = None

    model_config = {"from_attributes": True}


class OrderStatusUpdate(BaseModel):
    status: str
    comment: Optional[str] = None

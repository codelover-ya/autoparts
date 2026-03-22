from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    parent_id: Optional[int] = None
    is_active: Optional[bool] = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(CategoryBase):
    name: Optional[str] = None


class CategoryResponse(CategoryBase):
    id: int
    slug: str
    created_at: datetime

    model_config = {"from_attributes": True}


class BrandBase(BaseModel):
    name: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = True


class BrandCreate(BrandBase):
    pass


class BrandUpdate(BrandBase):
    name: Optional[str] = None


class BrandResponse(BrandBase):
    id: int
    slug: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CarBrandBase(BaseModel):
    name: str
    logo_url: Optional[str] = None
    is_active: Optional[bool] = True


class CarBrandCreate(CarBrandBase):
    pass


class CarBrandUpdate(CarBrandBase):
    name: Optional[str] = None


class CarBrandResponse(CarBrandBase):
    id: int
    slug: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CarModelBase(BaseModel):
    car_brand_id: int
    name: str
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    logo_url: Optional[str] = None
    is_active: Optional[bool] = True


class CarModelCreate(CarModelBase):
    pass


class CarModelUpdate(CarModelBase):
    car_brand_id: Optional[int] = None
    name: Optional[str] = None


class CarModelResponse(CarModelBase):
    id: int
    slug: str
    car_brand: Optional[CarBrandResponse] = None

    model_config = {"from_attributes": True}


class ProductImageResponse(BaseModel):
    id: int
    url: str
    alt_text: Optional[str] = None
    is_primary: bool

    model_config = {"from_attributes": True}


class CompatibilityResponse(BaseModel):
    id: int
    car_model_id: int
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    engine_type: Optional[str] = None
    car_model: Optional[CarModelResponse] = None

    model_config = {"from_attributes": True}


class ProductBase(BaseModel):
    name: str
    sku: str
    article_number: Optional[str] = None
    vin_code: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    price: Decimal
    currency: Optional[str] = "KZT"
    stock_quantity: Optional[int] = 0
    brand_id: Optional[int] = None
    category_id: Optional[int] = None
    is_active: Optional[bool] = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    article_number: Optional[str] = None
    vin_code: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    price: Optional[Decimal] = None
    stock_quantity: Optional[int] = None
    brand_id: Optional[int] = None
    category_id: Optional[int] = None
    is_active: Optional[bool] = None


class ProductListResponse(BaseModel):
    id: int
    sku: str
    article_number: Optional[str] = None
    vin_code: Optional[str] = None
    name: str
    slug: str
    short_description: Optional[str] = None
    price: Decimal
    currency: str
    stock_quantity: int
    is_active: bool
    brand: Optional[BrandResponse] = None
    category: Optional[CategoryResponse] = None
    images: List[ProductImageResponse] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductDetailResponse(ProductListResponse):
    full_description: Optional[str] = None
    compatibilities: List[CompatibilityResponse] = []
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProductCompatibilityCreate(BaseModel):
    car_model_id: int
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    engine_type: Optional[str] = None
    notes: Optional[str] = None

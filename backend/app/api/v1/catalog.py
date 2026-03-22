from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.schemas.catalog import (
    CategoryResponse, BrandResponse, CarBrandResponse, CarModelResponse,
    ProductListResponse, ProductDetailResponse,
)
from app.schemas.pagination import paginate
from app.services.catalog_service import CategoryService, BrandService, CarBrandService, CarModelService
from app.services.product_service import ProductService
from app.models.catalog import CarModification

router = APIRouter(tags=["catalog"])


@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    return CategoryService(db).get_all()


@router.get("/brands", response_model=list[BrandResponse])
def list_brands(db: Session = Depends(get_db)):
    return BrandService(db).get_all()


@router.get("/car-brands", response_model=list[CarBrandResponse])
def list_car_brands(db: Session = Depends(get_db)):
    return CarBrandService(db).get_all()


@router.get("/car-models", response_model=list[CarModelResponse])
def list_car_models(
    car_brand_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    return CarModelService(db).get_all(car_brand_id=car_brand_id)


@router.get("/car-models/{model_id}/modifications")
def list_modifications(model_id: int, db: Session = Depends(get_db)):
    mods = db.query(CarModification).filter(
        CarModification.car_model_id == model_id,
        CarModification.is_active == True
    ).order_by(CarModification.name).all()
    return [
        {
            "id": m.id,
            "name": m.name,
            "year_from": m.year_from,
            "year_to": m.year_to,
            "fuel_type": m.fuel_type,
            "power_hp": m.power_hp,
            "engine_code": m.engine_code,
            "engine_volume_cc": m.engine_volume_cc,
            "body_type": m.body_type,
        }
        for m in mods
    ]


@router.get("/products")
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    brand_id: Optional[int] = Query(None),
    car_brand_id: Optional[int] = Query(None),
    car_model_id: Optional[int] = Query(None),
    year: Optional[int] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    in_stock: Optional[bool] = Query(None),
    sort: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    service = ProductService(db)
    items, total = service.get_list(
        page=page, page_size=page_size, search=search,
        category_id=category_id, brand_id=brand_id,
        car_brand_id=car_brand_id, car_model_id=car_model_id,
        year=year, min_price=min_price, max_price=max_price,
        in_stock=in_stock, sort=sort,
    )
    return paginate(
        [ProductListResponse.model_validate(p) for p in items],
        total, page, page_size,
    )


@router.get("/products/slug/{slug}", response_model=ProductDetailResponse)
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    return ProductService(db).get_by_slug(slug)


@router.get("/products/{product_id}", response_model=ProductDetailResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return ProductService(db).get_by_id(product_id)

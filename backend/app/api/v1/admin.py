from fastapi import APIRouter, Depends, Query, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.models.user import User
from app.models.catalog import Product
from app.models.order import Order
from app.schemas.catalog import (
    CategoryCreate, CategoryUpdate, CategoryResponse,
    BrandCreate, BrandUpdate, BrandResponse,
    CarBrandCreate, CarBrandUpdate, CarBrandResponse,
    CarModelCreate, CarModelUpdate, CarModelResponse,
    ProductCreate, ProductUpdate, ProductListResponse, ProductDetailResponse,
    ProductCompatibilityCreate,
)
from app.schemas.order import OrderResponse, OrderStatusUpdate
from app.schemas.user import UserResponse
from app.schemas.pagination import paginate
from app.services.catalog_service import CategoryService, BrandService, CarBrandService, CarModelService
from app.services.product_service import ProductService
from app.services.order_service import OrderService
from app.services.storage_service import storage_service

router = APIRouter(prefix="/admin", tags=["admin"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/upload/car-brands", status_code=201)
async def upload_car_brand_photo(
    file: UploadFile = File(...),
    admin: User = Depends(get_current_admin),
):
    """Upload photo for car brand. Returns public URL."""
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail=f"File type not allowed: {file.content_type}")
    meta = await storage_service.save(file, "car-brands")
    if meta["size"] > MAX_IMAGE_SIZE:
        storage_service.delete("car-brands", meta["filename"])
        raise HTTPException(status_code=400, detail="File too large (max 10 MB)")
    return {
        "url":           meta["public_url"],
        "filename":      meta["filename"],
        "original_name": meta["original_name"],
        "content_type":  meta["content_type"],
        "size":          meta["size"],
    }


@router.post("/upload/car-models", status_code=201)
async def upload_car_model_photo(
    file: UploadFile = File(...),
    admin: User = Depends(get_current_admin),
):
    """Upload photo for car model. Returns public URL."""
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail=f"File type not allowed: {file.content_type}")
    meta = await storage_service.save(file, "car-models")
    if meta["size"] > MAX_IMAGE_SIZE:
        storage_service.delete("car-models", meta["filename"])
        raise HTTPException(status_code=400, detail="File too large (max 10 MB)")
    return {
        "url":           meta["public_url"],
        "filename":      meta["filename"],
        "original_name": meta["original_name"],
        "content_type":  meta["content_type"],
        "size":          meta["size"],
    }


# ── Dashboard ──────────────────────────────────────────────────────────────────
@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    total_users = db.query(User).count()
    total_products = db.query(Product).filter(Product.is_deleted == False).count()
    total_orders = db.query(Order).count()
    pending_orders = db.query(Order).filter(Order.status == "new").count()
    low_stock = db.query(Product).filter(
        Product.is_deleted == False, Product.stock_quantity <= 5, Product.stock_quantity >= 0
    ).count()
    return {
        "total_users": total_users,
        "total_products": total_products,
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "low_stock_products": low_stock,
    }


# ── Categories ─────────────────────────────────────────────────────────────────
@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CategoryService(db).get_all(active_only=False)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(data: CategoryCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CategoryService(db).create(data)

@router.put("/categories/{cat_id}", response_model=CategoryResponse)
def update_category(cat_id: int, data: CategoryUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CategoryService(db).update(cat_id, data)

@router.delete("/categories/{cat_id}", status_code=204)
def delete_category(cat_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    CategoryService(db).delete(cat_id)


# ── Brands ─────────────────────────────────────────────────────────────────────
@router.get("/brands", response_model=list[BrandResponse])
def list_brands(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return BrandService(db).get_all(active_only=False)

@router.post("/brands", response_model=BrandResponse, status_code=201)
def create_brand(data: BrandCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return BrandService(db).create(data)

@router.put("/brands/{brand_id}", response_model=BrandResponse)
def update_brand(brand_id: int, data: BrandUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return BrandService(db).update(brand_id, data)

@router.delete("/brands/{brand_id}", status_code=204)
def delete_brand(brand_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    BrandService(db).delete(brand_id)


# ── Car Brands ─────────────────────────────────────────────────────────────────
@router.get("/car-brands", response_model=list[CarBrandResponse])
def list_car_brands(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CarBrandService(db).get_all()

@router.post("/car-brands", response_model=CarBrandResponse, status_code=201)
def create_car_brand(data: CarBrandCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CarBrandService(db).create(data)

@router.put("/car-brands/{cb_id}", response_model=CarBrandResponse)
def update_car_brand(cb_id: int, data: CarBrandUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CarBrandService(db).update(cb_id, data)

@router.delete("/car-brands/{cb_id}", status_code=204)
def delete_car_brand(cb_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    CarBrandService(db).delete(cb_id)


# ── Car Models ─────────────────────────────────────────────────────────────────
@router.get("/car-models", response_model=list[CarModelResponse])
def list_car_models(
    car_brand_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return CarModelService(db).get_all(car_brand_id=car_brand_id)

@router.post("/car-models", response_model=CarModelResponse, status_code=201)
def create_car_model(data: CarModelCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CarModelService(db).create(data)

@router.put("/car-models/{model_id}", response_model=CarModelResponse)
def update_car_model(model_id: int, data: CarModelUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return CarModelService(db).update(model_id, data)

@router.delete("/car-models/{model_id}", status_code=204)
def delete_car_model(model_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    CarModelService(db).delete(model_id)


# ── Products ───────────────────────────────────────────────────────────────────
@router.get("/products")
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    brand_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    items, total = ProductService(db).get_list(
        page=page, page_size=page_size, search=search,
        category_id=category_id, brand_id=brand_id,
        include_inactive=True,
    )
    return paginate([ProductListResponse.model_validate(p) for p in items], total, page, page_size)

@router.get("/products/{product_id}", response_model=ProductDetailResponse)
def get_product(product_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return ProductService(db).get_by_id(product_id)

@router.post("/products", response_model=ProductDetailResponse, status_code=201)
def create_product(data: ProductCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return ProductService(db).create(data)

@router.put("/products/{product_id}", response_model=ProductDetailResponse)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return ProductService(db).update(product_id, data)

@router.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    ProductService(db).soft_delete(product_id)

@router.post("/products/{product_id}/compatibility", status_code=201)
def add_compatibility(product_id: int, data: ProductCompatibilityCreate, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return ProductService(db).add_compatibility(product_id, data)

@router.post("/products/{product_id}/images", status_code=201)
def add_image(
    product_id: int,
    url: str,
    is_primary: bool = False,
    alt_text: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return ProductService(db).add_image(product_id, url, is_primary, alt_text)


@router.get("/products/{product_id}/compatibility")
def get_compatibility(product_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from app.models.catalog import ProductCompatibility, CarModel, CarBrand
    rows = db.query(ProductCompatibility).filter(
        ProductCompatibility.product_id == product_id
    ).all()
    result = []
    for r in rows:
        cm = db.query(CarModel).filter(CarModel.id == r.car_model_id).first()
        cb = db.query(CarBrand).filter(CarBrand.id == cm.car_brand_id).first() if cm else None
        result.append({
            "id": r.id,
            "car_model_id": r.car_model_id,
            "car_model_name": cm.name if cm else "",
            "car_brand_id": cb.id if cb else None,
            "car_brand_name": cb.name if cb else "",
            "year_from": r.year_from,
            "year_to": r.year_to,
        })
    return result

@router.post("/products/{product_id}/compatibility/bulk", status_code=201)
def set_compatibility(product_id: int, data: dict, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    """Replace all compatibility for a product with a new list of car_model_ids."""
    from app.models.catalog import ProductCompatibility, CarModel
    # Delete all existing
    db.query(ProductCompatibility).filter(ProductCompatibility.product_id == product_id).delete()
    model_ids = data.get("car_model_ids", [])
    added = []
    for mid in model_ids:
        cm = db.query(CarModel).filter(CarModel.id == mid).first()
        if cm:
            pc = ProductCompatibility(
                product_id=product_id,
                car_model_id=mid,
                year_from=cm.year_from,
                year_to=cm.year_to,
            )
            db.add(pc)
            added.append(mid)
    db.commit()
    return {"product_id": product_id, "added": len(added)}

@router.delete("/products/{product_id}/compatibility/{compat_id}", status_code=204)
def delete_compatibility(product_id: int, compat_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from app.models.catalog import ProductCompatibility
    db.query(ProductCompatibility).filter(
        ProductCompatibility.id == compat_id,
        ProductCompatibility.product_id == product_id,
    ).delete()
    db.commit()

@router.delete("/products/{product_id}/images/{image_id}", status_code=204)
def delete_image(product_id: int, image_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from app.models.catalog import ProductImage
    db.query(ProductImage).filter(
        ProductImage.id == image_id,
        ProductImage.product_id == product_id,
    ).delete()
    db.commit()

@router.patch("/inventory/{product_id}")
def update_inventory(
    product_id: int,
    stock_quantity: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    p = ProductService(db).get_by_id(product_id)
    p.stock_quantity = stock_quantity
    db.commit()
    return {"product_id": product_id, "stock_quantity": stock_quantity}

@router.get("/inventory")
def list_inventory(
    low_stock: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.models.catalog import Product as P
    q = db.query(P).filter(P.is_deleted == False)
    if low_stock:
        q = q.filter(P.stock_quantity <= 5)
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return paginate(
        [{"id": p.id, "sku": p.sku, "name": p.name, "stock_quantity": p.stock_quantity, "is_active": p.is_active} for p in items],
        total, page, page_size,
    )


# ── Orders ─────────────────────────────────────────────────────────────────────
@router.get("/orders")
def list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.schemas.order import OrderListResponse
    items, total = OrderService(db).admin_get_list(page, page_size, status, user_id)
    return paginate([OrderListResponse.model_validate(o) for o in items], total, page, page_size)

@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    return OrderService(db).get_by_id(order_id)

@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return OrderService(db).update_status(order_id, data, admin)


# ── Users ──────────────────────────────────────────────────────────────────────
@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from sqlalchemy import or_
    q = db.query(User)
    if search:
        q = q.filter(or_(User.email.ilike(f"%{search}%"), User.first_name.ilike(f"%{search}%")))
    total = q.count()
    users = q.offset((page - 1) * page_size).limit(page_size).all()
    return paginate([UserResponse.model_validate(u) for u in users], total, page, page_size)

@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    from app.core.exceptions import NotFoundError
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise NotFoundError("User not found")
    return u

@router.patch("/users/{user_id}/status")
def toggle_user_status(
    user_id: int,
    is_active: bool,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.core.exceptions import NotFoundError
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise NotFoundError("User not found")
    u.is_active = is_active
    db.commit()
    return {"user_id": user_id, "is_active": is_active}


# ── Модификации автомобилей ────────────────────────────────────────────────────
@router.get("/car-models/{model_id}/modifications")
def admin_list_modifications(
    model_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.models.catalog import CarModification
    mods = db.query(CarModification).filter(
        CarModification.car_model_id == model_id
    ).order_by(CarModification.name).all()
    return [
        {
            "id": m.id, "car_model_id": m.car_model_id,
            "name": m.name, "year_from": m.year_from, "year_to": m.year_to,
            "fuel_type": m.fuel_type, "power_hp": m.power_hp,
            "engine_code": m.engine_code, "engine_volume_cc": m.engine_volume_cc,
            "body_type": m.body_type, "is_active": m.is_active,
        }
        for m in mods
    ]


@router.post("/car-models/{model_id}/modifications", status_code=201)
def admin_create_modification(
    model_id: int,
    data: dict,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.models.catalog import CarModification
    mod = CarModification(
        car_model_id=model_id,
        name=data.get("name"),
        year_from=data.get("year_from"),
        year_to=data.get("year_to"),
        fuel_type=data.get("fuel_type"),
        power_hp=data.get("power_hp"),
        engine_code=data.get("engine_code"),
        engine_volume_cc=data.get("engine_volume_cc"),
        body_type=data.get("body_type"),
    )
    db.add(mod)
    db.commit()
    db.refresh(mod)
    return {"id": mod.id, "name": mod.name, "car_model_id": mod.car_model_id,
            "year_from": mod.year_from, "year_to": mod.year_to,
            "fuel_type": mod.fuel_type, "power_hp": mod.power_hp,
            "engine_code": mod.engine_code, "engine_volume_cc": mod.engine_volume_cc,
            "body_type": mod.body_type}


@router.put("/car-models/{model_id}/modifications/{mod_id}")
def admin_update_modification(
    model_id: int,
    mod_id: int,
    data: dict,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.models.catalog import CarModification
    from app.core.exceptions import NotFoundError
    mod = db.query(CarModification).filter(
        CarModification.id == mod_id,
        CarModification.car_model_id == model_id
    ).first()
    if not mod:
        raise NotFoundError("Modification not found")
    for field in ["name", "year_from", "year_to", "fuel_type", "power_hp",
                  "engine_code", "engine_volume_cc", "body_type"]:
        if field in data:
            setattr(mod, field, data[field])
    db.commit()
    return {"id": mod.id, "name": mod.name, "car_model_id": mod.car_model_id,
            "year_from": mod.year_from, "year_to": mod.year_to,
            "fuel_type": mod.fuel_type, "power_hp": mod.power_hp,
            "engine_code": mod.engine_code, "engine_volume_cc": mod.engine_volume_cc,
            "body_type": mod.body_type}


@router.delete("/car-models/{model_id}/modifications/{mod_id}", status_code=204)
def admin_delete_modification(
    model_id: int,
    mod_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    from app.models.catalog import CarModification
    from app.core.exceptions import NotFoundError
    mod = db.query(CarModification).filter(
        CarModification.id == mod_id,
        CarModification.car_model_id == model_id
    ).first()
    if not mod:
        raise NotFoundError("Modification not found")
    db.delete(mod)
    db.commit()

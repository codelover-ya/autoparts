from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_
from typing import Optional, List, Tuple
from slugify import slugify
from app.models.catalog import Product, Category, Brand, CarBrand, CarModel, ProductCompatibility, ProductImage
from app.schemas.catalog import ProductCreate, ProductUpdate, ProductCompatibilityCreate
from app.core.exceptions import NotFoundError, ConflictError
import random
import string


def generate_unique_slug(db: Session, name: str, existing_id: Optional[int] = None) -> str:
    base = slugify(name)
    slug = base
    counter = 1
    while True:
        q = db.query(Product).filter(Product.slug == slug)
        if existing_id:
            q = q.filter(Product.id != existing_id)
        if not q.first():
            return slug
        slug = f"{base}-{counter}"
        counter += 1


class ProductService:
    def __init__(self, db: Session):
        self.db = db

    def get_list(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        category_id: Optional[int] = None,
        brand_id: Optional[int] = None,
        car_brand_id: Optional[int] = None,
        car_model_id: Optional[int] = None,
        year: Optional[int] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        in_stock: Optional[bool] = None,
        sort: Optional[str] = None,
        include_inactive: bool = False,
    ) -> Tuple[List[Product], int]:
        q = self.db.query(Product).options(
            joinedload(Product.brand),
            joinedload(Product.category),
            joinedload(Product.images),
        ).filter(Product.is_deleted == False)

        if not include_inactive:
            q = q.filter(Product.is_active == True)

        if search:
            q = q.filter(or_(
                Product.name.ilike(f"%{search}%"),
                Product.sku.ilike(f"%{search}%"),
                Product.article_number.ilike(f"%{search}%"),
                Product.vin_code.ilike(f"%{search}%"),
            ))
        if category_id:
            q = q.filter(Product.category_id == category_id)
        if brand_id:
            q = q.filter(Product.brand_id == brand_id)
        if car_brand_id or car_model_id or year:
            q = q.join(Product.compatibilities)
            if car_model_id:
                q = q.filter(ProductCompatibility.car_model_id == car_model_id)
            elif car_brand_id:
                q = q.join(ProductCompatibility.car_model).filter(CarModel.car_brand_id == car_brand_id)
            if year:
                q = q.filter(
                    or_(
                        ProductCompatibility.year_from == None,
                        ProductCompatibility.year_from <= year,
                    ),
                    or_(
                        ProductCompatibility.year_to == None,
                        ProductCompatibility.year_to >= year,
                    ),
                )
        if min_price is not None:
            q = q.filter(Product.price >= min_price)
        if max_price is not None:
            q = q.filter(Product.price <= max_price)
        if in_stock:
            q = q.filter(Product.stock_quantity > 0)

        if sort == "price_asc":
            q = q.order_by(Product.price.asc())
        elif sort == "price_desc":
            q = q.order_by(Product.price.desc())
        elif sort == "newest":
            q = q.order_by(Product.created_at.desc())
        else:
            q = q.order_by(Product.created_at.desc())

        total = q.count()
        items = q.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def get_by_id(self, product_id: int) -> Product:
        product = self.db.query(Product).options(
            joinedload(Product.brand),
            joinedload(Product.category),
            joinedload(Product.images),
            joinedload(Product.compatibilities).joinedload(ProductCompatibility.car_model).joinedload(CarModel.car_brand),
        ).filter(Product.id == product_id, Product.is_deleted == False).first()
        if not product:
            raise NotFoundError("Product not found")
        return product

    def get_by_slug(self, slug: str) -> Product:
        product = self.db.query(Product).options(
            joinedload(Product.brand),
            joinedload(Product.category),
            joinedload(Product.images),
            joinedload(Product.compatibilities).joinedload(ProductCompatibility.car_model).joinedload(CarModel.car_brand),
        ).filter(Product.slug == slug, Product.is_deleted == False, Product.is_active == True).first()
        if not product:
            raise NotFoundError("Product not found")
        return product

    def create(self, data: ProductCreate) -> Product:
        if self.db.query(Product).filter(Product.sku == data.sku).first():
            raise ConflictError(f"SKU '{data.sku}' already exists")
        slug = generate_unique_slug(self.db, data.name)
        product = Product(**data.model_dump(), slug=slug)
        self.db.add(product)
        self.db.commit()
        self.db.refresh(product)
        return self.get_by_id(product.id)

    def update(self, product_id: int, data: ProductUpdate) -> Product:
        product = self.get_by_id(product_id)
        updates = data.model_dump(exclude_unset=True)
        if "name" in updates and updates["name"] != product.name:
            updates["slug"] = generate_unique_slug(self.db, updates["name"], existing_id=product_id)
        for k, v in updates.items():
            setattr(product, k, v)
        self.db.commit()
        return self.get_by_id(product_id)

    def soft_delete(self, product_id: int) -> None:
        product = self.get_by_id(product_id)
        product.is_deleted = True
        product.is_active = False
        self.db.commit()

    def add_compatibility(self, product_id: int, data: ProductCompatibilityCreate) -> ProductCompatibility:
        self.get_by_id(product_id)
        compat = ProductCompatibility(product_id=product_id, **data.model_dump())
        self.db.add(compat)
        self.db.commit()
        self.db.refresh(compat)
        return compat

    def add_image(self, product_id: int, url: str, is_primary: bool = False, alt_text: str = None) -> ProductImage:
        self.get_by_id(product_id)
        if is_primary:
            self.db.query(ProductImage).filter(ProductImage.product_id == product_id).update({"is_primary": False})
        img = ProductImage(product_id=product_id, url=url, is_primary=is_primary, alt_text=alt_text)
        self.db.add(img)
        self.db.commit()
        self.db.refresh(img)
        return img

from sqlalchemy.orm import Session
from typing import List, Optional, Tuple
from slugify import slugify
from app.models.catalog import Category, Brand, CarBrand, CarModel
from app.schemas.catalog import (
    CategoryCreate, CategoryUpdate,
    BrandCreate, BrandUpdate,
    CarBrandCreate, CarBrandUpdate,
    CarModelCreate, CarModelUpdate,
)
from app.core.exceptions import NotFoundError, ConflictError


def make_unique_slug(db, model, name, existing_id=None):
    base = slugify(name)
    slug = base
    counter = 1
    while True:
        q = db.query(model).filter(model.slug == slug)
        if existing_id:
            q = q.filter(model.id != existing_id)
        if not q.first():
            return slug
        slug = f"{base}-{counter}"
        counter += 1


class CategoryService:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self, active_only=True) -> List[Category]:
        q = self.db.query(Category)
        if active_only:
            q = q.filter(Category.is_active == True)
        return q.order_by(Category.name).all()

    def get_by_id(self, cat_id: int) -> Category:
        cat = self.db.query(Category).filter(Category.id == cat_id).first()
        if not cat:
            raise NotFoundError("Category not found")
        return cat

    def create(self, data: CategoryCreate) -> Category:
        slug = make_unique_slug(self.db, Category, data.name)
        cat = Category(**data.model_dump(), slug=slug)
        self.db.add(cat)
        self.db.commit()
        self.db.refresh(cat)
        return cat

    def update(self, cat_id: int, data: CategoryUpdate) -> Category:
        cat = self.get_by_id(cat_id)
        updates = data.model_dump(exclude_unset=True)
        if "name" in updates:
            updates["slug"] = make_unique_slug(self.db, Category, updates["name"], cat_id)
        for k, v in updates.items():
            setattr(cat, k, v)
        self.db.commit()
        self.db.refresh(cat)
        return cat

    def delete(self, cat_id: int) -> None:
        cat = self.get_by_id(cat_id)
        self.db.delete(cat)
        self.db.commit()


class BrandService:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self, active_only=True) -> List[Brand]:
        q = self.db.query(Brand)
        if active_only:
            q = q.filter(Brand.is_active == True)
        return q.order_by(Brand.name).all()

    def get_by_id(self, brand_id: int) -> Brand:
        b = self.db.query(Brand).filter(Brand.id == brand_id).first()
        if not b:
            raise NotFoundError("Brand not found")
        return b

    def create(self, data: BrandCreate) -> Brand:
        if self.db.query(Brand).filter(Brand.name == data.name).first():
            raise ConflictError("Brand already exists")
        slug = make_unique_slug(self.db, Brand, data.name)
        b = Brand(**data.model_dump(), slug=slug)
        self.db.add(b)
        self.db.commit()
        self.db.refresh(b)
        return b

    def update(self, brand_id: int, data: BrandUpdate) -> Brand:
        b = self.get_by_id(brand_id)
        updates = data.model_dump(exclude_unset=True)
        if "name" in updates:
            updates["slug"] = make_unique_slug(self.db, Brand, updates["name"], brand_id)
        for k, v in updates.items():
            setattr(b, k, v)
        self.db.commit()
        self.db.refresh(b)
        return b

    def delete(self, brand_id: int) -> None:
        b = self.get_by_id(brand_id)
        self.db.delete(b)
        self.db.commit()


class CarBrandService:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self) -> List[CarBrand]:
        return self.db.query(CarBrand).filter(CarBrand.is_active == True).order_by(CarBrand.name).all()

    def get_by_id(self, cb_id: int) -> CarBrand:
        cb = self.db.query(CarBrand).filter(CarBrand.id == cb_id).first()
        if not cb:
            raise NotFoundError("Car brand not found")
        return cb

    def create(self, data: CarBrandCreate) -> CarBrand:
        slug = make_unique_slug(self.db, CarBrand, data.name)
        cb = CarBrand(**data.model_dump(), slug=slug)
        self.db.add(cb)
        self.db.commit()
        self.db.refresh(cb)
        return cb

    def update(self, cb_id: int, data: CarBrandUpdate) -> CarBrand:
        cb = self.get_by_id(cb_id)
        updates = data.model_dump(exclude_unset=True)
        if "name" in updates:
            updates["slug"] = make_unique_slug(self.db, CarBrand, updates["name"], cb_id)
        for k, v in updates.items():
            setattr(cb, k, v)
        self.db.commit()
        self.db.refresh(cb)
        return cb

    def delete(self, cb_id: int) -> None:
        cb = self.get_by_id(cb_id)
        self.db.delete(cb)
        self.db.commit()


class CarModelService:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self, car_brand_id: Optional[int] = None) -> List[CarModel]:
        q = self.db.query(CarModel).filter(CarModel.is_active == True)
        if car_brand_id:
            q = q.filter(CarModel.car_brand_id == car_brand_id)
        return q.order_by(CarModel.name).all()

    def get_by_id(self, model_id: int) -> CarModel:
        m = self.db.query(CarModel).filter(CarModel.id == model_id).first()
        if not m:
            raise NotFoundError("Car model not found")
        return m

    def create(self, data: CarModelCreate) -> CarModel:
        slug = make_unique_slug(self.db, CarModel, data.name)
        m = CarModel(**data.model_dump(), slug=slug)
        self.db.add(m)
        self.db.commit()
        self.db.refresh(m)
        return m

    def update(self, model_id: int, data: CarModelUpdate) -> CarModel:
        m = self.get_by_id(model_id)
        updates = data.model_dump(exclude_unset=True)
        if "name" in updates:
            updates["slug"] = make_unique_slug(self.db, CarModel, updates["name"], model_id)
        for k, v in updates.items():
            setattr(m, k, v)
        self.db.commit()
        self.db.refresh(m)
        return m

    def delete(self, model_id: int) -> None:
        m = self.get_by_id(model_id)
        self.db.delete(m)
        self.db.commit()

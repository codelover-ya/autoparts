from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Numeric, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    description = Column(Text)
    image_url = Column(String(500))
    parent_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    parent = relationship("Category", remote_side=[id], back_populates="children")
    children = relationship("Category", back_populates="parent")
    products = relationship("Product", back_populates="category")


class Brand(Base):
    __tablename__ = "brands"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    slug = Column(String(120), unique=True, nullable=False)
    logo_url = Column(String(500))
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    products = relationship("Product", back_populates="brand")


class CarBrand(Base):
    __tablename__ = "car_brands"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    slug = Column(String(120), unique=True, nullable=False)
    logo_url = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    models = relationship("CarModel", back_populates="car_brand")


class CarModel(Base):
    __tablename__ = "car_models"
    id = Column(Integer, primary_key=True, index=True)
    car_brand_id = Column(Integer, ForeignKey("car_brands.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    slug = Column(String(120), nullable=False)
    year_from = Column(Integer)
    year_to = Column(Integer)
    logo_url = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    car_brand = relationship("CarBrand", back_populates="models")
    compatibilities = relationship("ProductCompatibility", back_populates="car_model")
    modifications = relationship("CarModification", back_populates="car_model", cascade="all, delete-orphan")

    __table_args__ = (UniqueConstraint("car_brand_id", "slug", name="uq_car_model_brand_slug"),)


class CarModification(Base):
    __tablename__ = "car_modifications"
    id = Column(Integer, primary_key=True, index=True)
    car_model_id = Column(Integer, ForeignKey("car_models.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(200), nullable=False)
    year_from = Column(String(20))
    year_to = Column(String(20))
    fuel_type = Column(String(50))
    power_hp = Column(Integer)
    engine_code = Column(String(50))
    engine_volume_cc = Column(Integer)
    body_type = Column(String(50))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    car_model = relationship("CarModel", back_populates="modifications")


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    article_number = Column(String(100), index=True)
    vin_code = Column(String(200), nullable=True)
    name = Column(String(300), nullable=False)
    slug = Column(String(350), unique=True, nullable=False, index=True)
    short_description = Column(String(500))
    full_description = Column(Text)
    price = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(10), default="KZT")
    stock_quantity = Column(Integer, default=0)
    brand_id = Column(Integer, ForeignKey("brands.id"), nullable=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    brand = relationship("Brand", back_populates="products")
    category = relationship("Category", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    compatibilities = relationship("ProductCompatibility", back_populates="product", cascade="all, delete-orphan")
    cart_items = relationship("CartItem", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")


class ProductImage(Base):
    __tablename__ = "product_images"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    url = Column(String(500), nullable=False)
    alt_text = Column(String(255))
    is_primary = Column(Boolean, default=False)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    product = relationship("Product", back_populates="images")


class ProductCompatibility(Base):
    __tablename__ = "product_compatibility"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    car_model_id = Column(Integer, ForeignKey("car_models.id", ondelete="CASCADE"), nullable=False)
    year_from = Column(Integer)
    year_to = Column(Integer)
    engine_type = Column(String(100))
    notes = Column(String(255))

    product = relationship("Product", back_populates="compatibilities")
    car_model = relationship("CarModel", back_populates="compatibilities")

    __table_args__ = (UniqueConstraint("product_id", "car_model_id", name="uq_product_compatibility"),)

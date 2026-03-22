from sqlalchemy.orm import Session, joinedload
from app.models.order import Cart, CartItem
from app.models.catalog import Product
from app.models.user import User
from app.schemas.order import CartItemCreate, CartItemUpdate
from app.core.exceptions import NotFoundError, BadRequestError
from decimal import Decimal


class CartService:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create_cart(self, user: User) -> Cart:
        cart = self.db.query(Cart).options(
            joinedload(Cart.items).joinedload(CartItem.product).joinedload(Product.images),
            joinedload(Cart.items).joinedload(CartItem.product).joinedload(Product.brand),
            joinedload(Cart.items).joinedload(CartItem.product).joinedload(Product.category),
        ).filter(Cart.user_id == user.id).first()
        if not cart:
            cart = Cart(user_id=user.id)
            self.db.add(cart)
            self.db.commit()
            self.db.refresh(cart)
            cart = self.get_or_create_cart(user)
        return cart

    def add_item(self, user: User, data: CartItemCreate) -> Cart:
        product = self.db.query(Product).filter(
            Product.id == data.product_id, Product.is_active == True, Product.is_deleted == False
        ).first()
        if not product:
            raise NotFoundError("Product not found or not available")
        if product.stock_quantity < data.quantity:
            raise BadRequestError(f"Only {product.stock_quantity} items in stock")

        cart = self.get_or_create_cart(user)
        existing = self.db.query(CartItem).filter(
            CartItem.cart_id == cart.id, CartItem.product_id == data.product_id
        ).first()
        if existing:
            new_qty = existing.quantity + data.quantity
            if new_qty > product.stock_quantity:
                raise BadRequestError(f"Cannot add more. Only {product.stock_quantity} items in stock")
            existing.quantity = new_qty
        else:
            item = CartItem(cart_id=cart.id, product_id=data.product_id, quantity=data.quantity)
            self.db.add(item)
        self.db.commit()
        return self.get_or_create_cart(user)

    def update_item(self, user: User, item_id: int, data: CartItemUpdate) -> Cart:
        cart = self.get_or_create_cart(user)
        item = self.db.query(CartItem).filter(CartItem.id == item_id, CartItem.cart_id == cart.id).first()
        if not item:
            raise NotFoundError("Cart item not found")
        if data.quantity <= 0:
            self.db.delete(item)
        else:
            product = self.db.query(Product).filter(Product.id == item.product_id).first()
            if product and data.quantity > product.stock_quantity:
                raise BadRequestError(f"Only {product.stock_quantity} items in stock")
            item.quantity = data.quantity
        self.db.commit()
        return self.get_or_create_cart(user)

    def remove_item(self, user: User, item_id: int) -> Cart:
        cart = self.get_or_create_cart(user)
        item = self.db.query(CartItem).filter(CartItem.id == item_id, CartItem.cart_id == cart.id).first()
        if not item:
            raise NotFoundError("Cart item not found")
        self.db.delete(item)
        self.db.commit()
        return self.get_or_create_cart(user)

    def clear_cart(self, user: User) -> None:
        cart = self.db.query(Cart).filter(Cart.user_id == user.id).first()
        if cart:
            self.db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
            self.db.commit()

    def calculate_total(self, cart: Cart) -> Decimal:
        total = Decimal("0.00")
        for item in cart.items:
            if item.product:
                total += item.product.price * item.quantity
        return total

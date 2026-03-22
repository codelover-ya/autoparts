from sqlalchemy.orm import Session, joinedload
from typing import List, Tuple, Optional
from app.models.order import Order, OrderItem, OrderStatusHistory, Cart, CartItem, OrderStatus
from app.models.catalog import Product
from app.models.user import User, Address
from app.schemas.order import OrderCreate, OrderStatusUpdate
from app.core.exceptions import NotFoundError, BadRequestError, InsufficientStockError
from decimal import Decimal


VALID_STATUS_TRANSITIONS = {
    "new": ["confirmed", "cancelled"],
    "confirmed": ["processing", "cancelled"],
    "processing": ["shipped", "cancelled"],
    "shipped": ["delivered"],
    "delivered": [],
    "cancelled": [],
}


class OrderService:
    def __init__(self, db: Session):
        self.db = db

    def create_order(self, user: User, data: OrderCreate) -> Order:
        cart = self.db.query(Cart).options(
            joinedload(Cart.items).joinedload(CartItem.product)
        ).filter(Cart.user_id == user.id).first()

        if not cart or not cart.items:
            raise BadRequestError("Cart is empty")

        shipping_addr = data.shipping_address
        if data.address_id and not shipping_addr:
            addr = self.db.query(Address).filter(Address.id == data.address_id, Address.user_id == user.id).first()
            if addr:
                shipping_addr = f"{addr.full_name}, {addr.street}, {addr.city}, {addr.state} {addr.postal_code}, {addr.country}"

        total = Decimal("0.00")
        order_items_data = []
        for item in cart.items:
            product = self.db.query(Product).filter(Product.id == item.product_id).with_for_update().first()
            if not product or not product.is_active:
                raise BadRequestError(f"Product '{item.product_id}' is unavailable")
            if product.stock_quantity < item.quantity:
                raise InsufficientStockError(product.name)
            unit_price = product.price
            total_price = unit_price * item.quantity
            total += total_price
            order_items_data.append({
                "product": product,
                "quantity": item.quantity,
                "unit_price": unit_price,
                "total_price": total_price,
            })

        order = Order(
            user_id=user.id,
            status=OrderStatus.new,
            total_amount=total,
            shipping_address=shipping_addr,
            notes=data.notes,
        )
        self.db.add(order)
        self.db.flush()

        for od in order_items_data:
            oi = OrderItem(
                order_id=order.id,
                product_id=od["product"].id,
                quantity=od["quantity"],
                unit_price=od["unit_price"],
                total_price=od["total_price"],
                product_name=od["product"].name,
                product_sku=od["product"].sku,
            )
            self.db.add(oi)
            od["product"].stock_quantity -= od["quantity"]

        history = OrderStatusHistory(order_id=order.id, status=OrderStatus.new, comment="Order placed")
        self.db.add(history)

        self.db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        self.db.commit()
        self.db.refresh(order)
        return self.get_by_id(order.id, user_id=user.id)

    def get_list(self, user_id: int, page: int = 1, page_size: int = 20) -> Tuple[List[Order], int]:
        q = self.db.query(Order).filter(Order.user_id == user_id).order_by(Order.created_at.desc())
        total = q.count()
        items = q.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def get_by_id(self, order_id: int, user_id: Optional[int] = None) -> Order:
        q = self.db.query(Order).options(
            joinedload(Order.items),
            joinedload(Order.status_history),
        ).filter(Order.id == order_id)
        if user_id:
            q = q.filter(Order.user_id == user_id)
        order = q.first()
        if not order:
            raise NotFoundError("Order not found")
        return order

    def admin_get_list(
        self,
        page: int = 1,
        page_size: int = 20,
        status: Optional[str] = None,
        user_id: Optional[int] = None,
    ) -> Tuple[List[Order], int]:
        q = self.db.query(Order).order_by(Order.created_at.desc())
        if status:
            q = q.filter(Order.status == status)
        if user_id:
            q = q.filter(Order.user_id == user_id)
        total = q.count()
        items = q.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def update_status(self, order_id: int, data: OrderStatusUpdate, admin: User) -> Order:
        order = self.get_by_id(order_id)
        allowed = VALID_STATUS_TRANSITIONS.get(order.status, [])
        if data.status not in allowed:
            raise BadRequestError(f"Cannot transition from '{order.status}' to '{data.status}'")
        order.status = data.status
        history = OrderStatusHistory(
            order_id=order.id,
            status=data.status,
            comment=data.comment,
            changed_by_id=admin.id,
        )
        self.db.add(history)
        self.db.commit()
        return self.get_by_id(order_id)

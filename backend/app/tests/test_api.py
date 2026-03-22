"""Integration tests for critical flows."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db
from app.models.user import Role

TEST_DB_URL = "sqlite:///./test.db"

engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="session", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    for name in ["guest", "customer", "admin"]:
        if not db.query(Role).filter(Role.name == name).first():
            db.add(Role(name=name))
    db.commit()
    db.close()
    app.dependency_overrides[get_db] = override_get_db
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def registered_user(client):
    client.post("/api/v1/auth/register", json={
        "email": "testuser@example.com",
        "password": "Test1234!",
        "first_name": "Test",
        "last_name": "User",
    })
    resp = client.post("/api/v1/auth/login", json={
        "email": "testuser@example.com",
        "password": "Test1234!",
    })
    return resp.json()


@pytest.fixture
def auth_headers(registered_user):
    return {"Authorization": f"Bearer {registered_user['access_token']}"}


# ── Auth tests ─────────────────────────────────────────────────────────────────

def test_register(client):
    resp = client.post("/api/v1/auth/register", json={
        "email": "newuser@example.com",
        "password": "Password1!",
        "first_name": "New",
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == "newuser@example.com"


def test_register_duplicate(client):
    payload = {"email": "dup@example.com", "password": "Password1!"}
    client.post("/api/v1/auth/register", json=payload)
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 409


def test_login_success(client, registered_user):
    assert "access_token" in registered_user
    assert "refresh_token" in registered_user


def test_login_bad_password(client):
    client.post("/api/v1/auth/register", json={"email": "x@x.com", "password": "pass123"})
    resp = client.post("/api/v1/auth/login", json={"email": "x@x.com", "password": "wrong"})
    assert resp.status_code == 401


def test_me_authenticated(client, auth_headers):
    resp = client.get("/api/v1/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["email"] == "testuser@example.com"


def test_me_unauthenticated(client):
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401


def test_refresh_token(client, registered_user):
    resp = client.post("/api/v1/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


# ── Catalog tests ──────────────────────────────────────────────────────────────

def test_list_categories(client):
    resp = client.get("/api/v1/categories")
    assert resp.status_code == 200


def test_list_products(client):
    resp = client.get("/api/v1/products")
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert "total" in data


def test_product_search(client):
    resp = client.get("/api/v1/products?search=filter")
    assert resp.status_code == 200


# ── Cart tests ─────────────────────────────────────────────────────────────────

def test_get_cart_requires_auth(client):
    resp = client.get("/api/v1/cart")
    assert resp.status_code == 401


def test_get_cart_authenticated(client, auth_headers):
    resp = client.get("/api/v1/cart", headers=auth_headers)
    assert resp.status_code == 200
    assert "items" in resp.json()


def test_add_to_cart_invalid_product(client, auth_headers):
    resp = client.post("/api/v1/cart/items", json={"product_id": 99999, "quantity": 1}, headers=auth_headers)
    assert resp.status_code == 404


# ── Admin tests ────────────────────────────────────────────────────────────────

def _create_admin(client):
    """Create admin user directly in DB for tests."""
    db = TestingSessionLocal()
    from app.core.security import get_password_hash
    from app.models.user import User, Role
    existing = db.query(User).filter(User.email == "admin@test.com").first()
    if not existing:
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        u = User(email="admin@test.com", hashed_password=get_password_hash("Admin123!"), first_name="Admin", is_active=True)
        u.roles.append(admin_role)
        db.add(u)
        db.commit()
    db.close()


def test_admin_dashboard_forbidden_for_customer(client, auth_headers):
    resp = client.get("/api/v1/admin/dashboard", headers=auth_headers)
    assert resp.status_code == 403


def test_admin_dashboard_accessible(client):
    _create_admin(client)
    resp = client.post("/api/v1/auth/login", json={"email": "admin@test.com", "password": "Admin123!"})
    token = resp.json()["access_token"]
    resp = client.get("/api/v1/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert "total_users" in data


def test_admin_create_product(client):
    _create_admin(client)
    resp = client.post("/api/v1/auth/login", json={"email": "admin@test.com", "password": "Admin123!"})
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    product_data = {
        "name": "Test Brake Pad",
        "sku": "TEST-001",
        "price": "29.99",
        "stock_quantity": 50,
    }
    resp = client.post("/api/v1/admin/products", json=product_data, headers=headers)
    assert resp.status_code == 201
    assert resp.json()["sku"] == "TEST-001"


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

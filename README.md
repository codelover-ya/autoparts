# 🚗 AutoParts Store

A full-stack e-commerce platform for auto parts built with **FastAPI**, **AngularJS 1.x**, **PostgreSQL**, and **Docker**.

---

## 📦 Tech Stack

| Layer       | Technology                       |
|-------------|----------------------------------|
| Backend     | Python 3.12, FastAPI, SQLAlchemy 2.x, Alembic |
| Frontend    | AngularJS 1.8, UI-Router, Bootstrap 5 |
| Database    | PostgreSQL 16                   |
| Cache       | Redis 7                         |
| Web Server  | Nginx (reverse proxy + static)  |
| Auth        | JWT (access + refresh tokens)   |
| Containers  | Docker + Docker Compose         |

---

## 🚀 Quick Start

### Prerequisites
- Docker 24+
- Docker Compose v2+

### 1. Clone and configure

```bash
git clone <repo-url>
cd autoparts
cp .env.example .env
```

### 2. Start everything

```bash
docker compose up --build
```

This will:
- Start PostgreSQL, Redis, backend, frontend, and Nginx
- Run database migrations automatically
- Seed demo data (users, products, categories, brands, vehicles)

### 3. Access the app

| Service         | URL                                         |
|-----------------|---------------------------------------------|
| Storefront      | http://localhost                            |
| API Docs        | http://localhost/api/docs                   |
| API (ReDoc)     | http://localhost/api/redoc                  |
| Backend direct  | http://localhost:8000                       |

---

## 👤 Demo Credentials

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Admin    | admin@example.com      | Admin123!   |
| Customer | user@example.com       | User123!    |

The admin panel is available at: **http://localhost/admin/dashboard**

---

## 🏗️ Project Structure

```
autoparts/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # Route handlers (auth, catalog, cart, orders, admin)
│   │   ├── core/            # Config, DB, security, dependencies, exceptions
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic v2 schemas
│   │   ├── services/        # Business logic layer
│   │   └── tests/           # Pytest integration tests
│   ├── alembic/             # Database migrations
│   ├── scripts/seed.py      # Seed data script
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── core/            # Services, interceptors
│   │   └── modules/         # auth, catalog, product, cart, orders, profile, admin
│   ├── assets/css/main.css
│   └── index.html
├── nginx/
│   └── default.conf         # Reverse proxy config
├── docker-compose.yml
├── Makefile
└── .env.example
```

---

## 🔧 Development Commands

```bash
# Start with live reload
make up

# View logs
make logs

# Backend logs only
make logs-backend

# Run migrations manually
make migrate

# Re-seed data
make seed

# Run tests
make test

# Open backend shell
make shell-backend

# Open database shell
make shell-db

# Full cleanup (removes volumes)
make clean
```

---

## 🗄️ Database Migrations

```bash
# Apply all migrations
docker compose exec backend alembic upgrade head

# Roll back one step
docker compose exec backend alembic downgrade -1

# Generate a new migration after model changes
docker compose exec backend alembic revision --autogenerate -m "description"
```

---

## 🌱 Seed Data

The seed script creates:
- **Roles**: guest, customer, admin
- **Users**: admin@example.com, user@example.com
- **8 Categories**: Brake System, Engine, Filters, Suspension, Electrical, Transmission, Exhaust, Cooling System
- **8 Part Brands**: Bosch, NGK, Mann Filter, Monroe, ACDelco, Denso, Brembo, Gates
- **8 Car Makes**: Toyota, Honda, Ford, BMW, Mercedes-Benz, Volkswagen, Chevrolet, Nissan
- **12 Car Models** with year ranges
- **25 Auto Parts** with images, descriptions, and compatibility mappings

---

## 🔌 API Overview

All endpoints are prefixed with `/api/v1/`.

### Public Endpoints

| Method | Endpoint                     | Description          |
|--------|------------------------------|----------------------|
| POST   | /auth/register               | Register new user    |
| POST   | /auth/login                  | Login (get tokens)   |
| POST   | /auth/refresh                | Refresh access token |
| POST   | /auth/logout                 | Revoke refresh token |
| GET    | /auth/me                     | Current user info    |
| GET    | /categories                  | List categories      |
| GET    | /brands                      | List part brands     |
| GET    | /car-brands                  | List car makes       |
| GET    | /car-models                  | List car models      |
| GET    | /products                    | List/search products |
| GET    | /products/{id}               | Product detail       |
| GET    | /products/slug/{slug}        | Product by slug      |

### Customer Endpoints (JWT required)

| Method | Endpoint                     | Description          |
|--------|------------------------------|----------------------|
| GET    | /cart                        | Get cart             |
| POST   | /cart/items                  | Add to cart          |
| PUT    | /cart/items/{id}             | Update quantity      |
| DELETE | /cart/items/{id}             | Remove from cart     |
| POST   | /orders                      | Place order          |
| GET    | /orders                      | Order history        |
| GET    | /orders/{id}                 | Order detail         |
| PUT    | /users/me                    | Update profile       |
| GET    | /users/me/addresses          | List addresses       |
| POST   | /users/me/addresses          | Add address          |

### Admin Endpoints (admin role required)

| Method | Endpoint                          | Description            |
|--------|-----------------------------------|------------------------|
| GET    | /admin/dashboard                  | Stats overview         |
| CRUD   | /admin/categories                 | Manage categories      |
| CRUD   | /admin/brands                     | Manage brands          |
| CRUD   | /admin/car-brands                 | Manage car makes       |
| CRUD   | /admin/car-models                 | Manage car models      |
| CRUD   | /admin/products                   | Manage products        |
| GET    | /admin/orders                     | All orders (filtered)  |
| PATCH  | /admin/orders/{id}/status         | Update order status    |
| GET    | /admin/users                      | List users             |
| PATCH  | /admin/users/{id}/status          | Toggle user active     |
| GET    | /admin/inventory                  | Inventory list         |
| PATCH  | /admin/inventory/{product_id}     | Update stock           |

Full interactive API docs: **http://localhost/api/docs**

---

## 🔐 Environment Variables

| Variable                    | Description                          | Default                    |
|-----------------------------|--------------------------------------|----------------------------|
| `DATABASE_URL`              | PostgreSQL connection string         | postgres://autoparts@...   |
| `REDIS_URL`                 | Redis connection string              | redis://redis:6379/0       |
| `SECRET_KEY`                | JWT signing secret (change this!)    | dev-secret-key-...         |
| `DEBUG`                     | Enable debug mode                    | false                      |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime              | 30                         |
| `REFRESH_TOKEN_EXPIRE_DAYS`  | Refresh token lifetime              | 7                          |
| `ALLOWED_ORIGINS`           | CORS allowed origins (JSON array)    | ["http://localhost"]       |

---

## ✅ Implemented Features

### Authentication & Security
- [x] JWT access + refresh token flow
- [x] Refresh token rotation (old token revoked on use)
- [x] Bcrypt password hashing
- [x] Role-based access control (guest / customer / admin)
- [x] Admin route protection on backend and frontend

### Public Storefront
- [x] Homepage with hero, categories, featured products
- [x] Product catalog with pagination
- [x] Full-text search (name, SKU, article number)
- [x] Filters: category, brand, car make, car model, year, price range, in-stock
- [x] Sort: price asc/desc, newest
- [x] Product detail page with images and compatibility table

### Customer Features
- [x] Registration and login
- [x] Profile management
- [x] Address management (multiple saved addresses)
- [x] Shopping cart (add, update qty, remove)
- [x] Cart item count badge in navbar
- [x] Checkout with address selection
- [x] Order placement with stock validation
- [x] Stock reduction on order creation
- [x] Order history and detail view
- [x] Status history timeline

### Admin Panel
- [x] Dashboard with key stats and recent orders
- [x] Low stock alert
- [x] Product management (create, edit, soft delete, images)
- [x] Category management (CRUD)
- [x] Brand management (CRUD)
- [x] Vehicle make/model management
- [x] Product compatibility mapping
- [x] Order management (list, filter, detail, status updates)
- [x] Enforced valid order status transitions
- [x] User management (list, activate/deactivate)
- [x] Inventory management with inline stock editing

### Infrastructure
- [x] Docker Compose single-command startup
- [x] Nginx reverse proxy
- [x] Auto-run migrations on startup
- [x] Auto-seed on startup
- [x] OpenAPI/Swagger docs
- [x] Health check endpoint
- [x] Soft delete for products
- [x] Slug generation for products, categories, brands
- [x] Transactional order creation

---

## 🔮 Future Enhancements

- [ ] Email notifications (order confirmation, status updates)
- [ ] Product reviews and ratings
- [ ] Wishlist / favorites
- [ ] Payment gateway integration (Stripe)
- [ ] Product image file upload
- [ ] Advanced analytics dashboard (charts)
- [ ] Discount codes and promotions
- [ ] Bulk CSV product import
- [ ] Full-text search with PostgreSQL FTS or Elasticsearch
- [ ] Rate limiting on auth endpoints
- [ ] Two-factor authentication

---

## 🧪 Running Tests

```bash
# Run all tests inside container
make test

# Or locally (requires Python env)
cd backend
pip install -r requirements.txt
pytest app/tests/ -v
```

Tests cover:
- User registration
- Duplicate registration rejection
- Login success and failure
- Token refresh
- Authenticated /me endpoint
- Unauthenticated access rejection
- Cart access requires auth
- Admin dashboard access control
- Admin product creation
- Health check endpoint

---

## 📄 License

MIT License. Built for demonstration and educational purposes.

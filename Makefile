.PHONY: up down build logs migrate seed test shell-backend shell-db clean

# ── Docker ────────────────────────────────────────────────────────────────────
up:
	docker compose up --build -d

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f

logs-backend:
	docker compose logs -f backend

# ── Database ──────────────────────────────────────────────────────────────────
migrate:
	docker compose exec backend alembic upgrade head

migrate-down:
	docker compose exec backend alembic downgrade -1

seed:
	docker compose exec backend python scripts/seed.py

# ── Testing ───────────────────────────────────────────────────────────────────
test:
	docker compose exec backend python -m pytest app/tests/ -v --tb=short

test-local:
	cd backend && pip install -r requirements.txt && python -m pytest app/tests/ -v

# ── Dev shells ────────────────────────────────────────────────────────────────
shell-backend:
	docker compose exec backend bash

shell-db:
	docker compose exec postgres psql -U autoparts -d autoparts

# ── Cleanup ───────────────────────────────────────────────────────────────────
clean:
	docker compose down -v --remove-orphans
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -name "*.pyc" -delete 2>/dev/null || true

# ── Generate secret key ───────────────────────────────────────────────────────
gen-secret:
	python3 -c "import secrets; print(secrets.token_hex(32))"

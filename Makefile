.PHONY: install up down web psql logs ai-log db-reset db-reset-remote

# PHP dependencies are installed with the Composer image, since PHP isn't on the host.
install:
	docker run --rm -v "$(CURDIR)/api:/app" -w /app composer:2 install --no-interaction
	cd web && npm install

up:
	docker compose up -d --build
	@echo "API: http://localhost:8080/api/health"

down:
	docker compose down

web:
	cd web && npm run dev

psql:
	docker compose exec db psql -U eneba -d eneba

logs:
	docker compose logs -f api

ai-log:
	node scripts/ai-log.mjs

# Rebuild the local database from api/sql (drops all data).
db-reset:
	cat api/sql/schema.sql api/sql/seed.sql | docker compose exec -T db psql -q -U eneba -d eneba -v ON_ERROR_STOP=1

# Same for a remote database (Neon). Needs DATABASE_URL in your shell; never
# paste it into the AI chat.
db-reset-remote:
	@test -n "$$DATABASE_URL" || (echo "Set DATABASE_URL first" && exit 1)
	cat api/sql/schema.sql api/sql/seed.sql | docker run --rm -i -e DATABASE_URL postgres:16 sh -c 'psql -q "$$DATABASE_URL" -v ON_ERROR_STOP=1'

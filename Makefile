.PHONY: install up down web psql logs ai-log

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

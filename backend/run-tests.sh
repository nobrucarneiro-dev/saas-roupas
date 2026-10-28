#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

# As variáveis explícitas impedem que os testes usem o PostgreSQL ou o Redis
# locais quando o Laravel já tiver sido inicializado pelo Artisan.
docker compose -f docker-compose.dev.yml exec -T --user www-data \
    -e APP_ENV=testing \
    -e DB_CONNECTION=sqlite \
    -e DB_DATABASE=:memory: \
    -e CACHE_STORE=array \
    -e SESSION_DRIVER=array \
    -e QUEUE_CONNECTION=sync \
    -e MAIL_MAILER=array \
    laravel php vendor/bin/phpunit --do-not-cache-result "$@"

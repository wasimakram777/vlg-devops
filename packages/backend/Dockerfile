# Backend - PHP Swoole (+ Composer vendor via multi-stage)
# Build vendors with Composer image to avoid curl install issues
FROM composer:2 AS vendor
WORKDIR /app
COPY packages/backend/composer.json /app/composer.json
# Copy lock if present (won't fail if missing)
COPY packages/backend/composer.lock /app/composer.lock
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts

# Final runtime image
FROM phpswoole/swoole:php8.3-alpine
RUN apk add --no-cache bash

WORKDIR /app
# Copy app source
COPY packages/backend/ /app/
# Copy pre-built vendor deps
COPY --from=vendor /app/vendor /app/vendor

ENV HTTP_HOST=0.0.0.0
ENV HTTP_PORT=8080
EXPOSE 8080

CMD ["php", "bin/server.php"]

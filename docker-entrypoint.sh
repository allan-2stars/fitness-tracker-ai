#!/bin/sh
set -e

echo "=== Fitness-Pega Startup ==="

# Prisma client was generated during the Docker build stage.
# Use npx with pinned version — caches after first download (~30s cold start on RPi).
# Standalone Next.js output strips devDependencies including prisma CLI.
echo "Syncing database schema..."
npx prisma@5.22.0 db push --skip-generate

echo "Starting Next.js server..."
exec node server.js

#!/bin/sh
# Build used by Vercel: set up the database, load courses/questions, build the site.
# Neon provides a pooled DATABASE_URL and a direct DATABASE_URL_UNPOOLED; migrations need the direct one.
set -e
npx prisma generate
(
  if [ -n "$DATABASE_URL_UNPOOLED" ]; then export DATABASE_URL="$DATABASE_URL_UNPOOLED"; fi
  npx prisma migrate deploy
  npx tsx prisma/seed.ts
)
npx next build

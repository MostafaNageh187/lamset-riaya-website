# Lamset Riaya API (`backend/`)

Bilingual (AR/EN) REST API for **Lamset Riaya (لمسة رعاية)** built with Node.js, TypeScript (strict), Express 5, MongoDB/Mongoose, Zod, Pino, and Argon2.

## Requirements

- Node.js 22+
- `pnpm` (or `corepack pnpm`)
- MongoDB 7+ (local instance or Atlas connection string)

## Setup

1. Install dependencies:

   ```bash
   corepack pnpm --dir backend install
   ```

2. Create `backend/.env` from `backend/.env.example`:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. Seed the initial 5 nursing services (from the front-end copy) and the first admin account:

   ```bash
   corepack pnpm --dir backend seed
   ```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `4000` | HTTP port |
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `CLIENT_ORIGIN` | Yes | — | Allowed CORS / CSRF `Origin` URL(s), comma-separated |
| `JWT_SECRET` | Yes | — | Signing secret (minimum 32 characters) |
| `JWT_EXPIRES_IN` | No | `15m` | Short-lived admin JWT expiration (`15m`, `1h`, etc.) |
| `COOKIE_NAME` | No | `lr_admin_token` | `httpOnly` auth cookie name |
| `COOKIE_SECURE` | No | `true` in production, `false` otherwise | Cookie `Secure` flag |
| `COOKIE_SAME_SITE` | No | `lax` | Cookie `SameSite` attribute (`strict`, `lax`, `none`) |
| `LOG_LEVEL` | No | `info` | Pino log level |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate-limit window in milliseconds |
| `BOOKING_RATE_LIMIT_MAX` | No | `10` | Max `POST /api/v1/bookings` requests per window |
| `LOGIN_RATE_LIMIT_MAX` | No | `10` | Max `POST /api/v1/auth/login` attempts per window |
| `ADMIN_SEED_EMAIL` | For `seed` | — | Initial admin email |
| `ADMIN_SEED_PASSWORD` | For `seed` | — | Initial admin password (min 12 chars) |

## Scripts

- `corepack pnpm --dir backend dev` — Run API in watch mode with `tsx`
- `corepack pnpm --dir backend build` — Compile TypeScript to `dist/`
- `corepack pnpm --dir backend start` — Run compiled server (`node dist/server.js`)
- `corepack pnpm --dir backend typecheck` — Run `tsc --noEmit`
- `corepack pnpm --dir backend test` — Run Vitest + Supertest suite against `mongodb-memory-server`
- `corepack pnpm --dir backend seed` — Seed initial services and admin user

## API Endpoints (`/api/v1`)

All successful responses follow `{ "data": ..., "meta"?: ... }`.
All error responses follow `{ "error": { "code": "...", "message": "...", "fields"?: { ... } } }`.

### Public

- `GET /api/v1/health` — Service & database health check
- `GET /api/v1/services` — List active services ordered by `order`
- `POST /api/v1/bookings` — Submit a booking request (rate-limited, honeypot-protected)

```bash
curl -X POST http://localhost:4000/api/v1/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "name": "أحمد محمد",
    "phone": "٠١٠١٢٣٤٥٦٧٨",
    "serviceSlug": "home-lab-sample-collection",
    "notes": "الدور الثالث",
    "locale": "ar",
    "website": ""
  }'
```

### Auth

- `POST /api/v1/auth/login` — Sign in with `{ email, password }` (sets `httpOnly` cookie)
- `POST /api/v1/auth/logout` — Clear auth cookie
- `GET /api/v1/auth/me` — Current authenticated admin

```bash
curl -i -c cookies.txt -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@lamsetriaya.example","password":"ChangeMe123!Strong"}'
```

### Admin (requires auth cookie + matching `Origin` on `POST`/`PATCH`/`DELETE`)

- `GET /api/v1/bookings?page=1&limit=20&status=new&from=2026-12-01&to=2026-12-31`
- `GET /api/v1/bookings/:id`
- `PATCH /api/v1/bookings/:id` — `{ "status": "contacted" | "scheduled" | "done" | "cancelled" | "new" }`
- `DELETE /api/v1/bookings/:id`
- `GET /api/v1/admin/services`
- `POST /api/v1/admin/services`
- `PATCH /api/v1/admin/services/:id`
- `DELETE /api/v1/admin/services/:id`

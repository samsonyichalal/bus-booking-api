# Decisions

Frozen unless a dated "Revised" line is added under the item.

## Scope

- Backend only. The React frontend is cut (time).
- Docker, CI and API docs come last. If behind, cut in this order: Docker, CI, API docs.
- Never cut: double-booking protection, webhook verification, tests on those two, deploy, README.
- An endpoint exists only if the booking flow calls it, or it has a concrete, realistic use that can be named in one sentence.

## Stack

- Node 24, TypeScript 7, ESM (`module: nodenext`), so relative imports end in `.js`.
- Express 5, Zod 4, Prisma 7 (pinned, no upgrade to 8), PostgreSQL 18 locally.
- Feature folders: `src/modules/<feature>/<feature>.<layer>.ts`. `app.ts` has no listen, `server.ts` does.
- Shared Prisma error helpers (`isUniqueViolation`, `isRecordNotFound`) live in `src/db/prisma-errors.ts`.
- `req.query` is read-only in Express 5, so `validate` handles body and params only. Query strings are parsed in the controller.
- try/catch only where a specific response is wanted (e.g. `/health/db` -> 503, unique violation -> 409). Everything else flows to `errorHandler`.
- `prisma/seed.ts` and `prisma7.config.ts` are run by tools (`tsx`, the Prisma CLI), not compiled to `dist/`.

## Database (Design B, frozen)

- Seven tables: users, stations, buses, seats, trips, bookings, payments.
- UUID primary keys, TIMESTAMPTZ, NUMERIC(12,2), ON DELETE RESTRICT everywhere.
- `bookings` keeps `bus_id`. Composite FKs (seat_id, bus_id) -> seats and (trip_id, bus_id) -> trips make "seat's bus = trip's bus" a DB rule.
- Rule of thumb: a rule that needs only data in the tables goes in the DB, with a code check first for a friendly error.
- Booking hold time: 15 minutes. `bookings.amount` is a copy of the trip price at booking time.

### Hand-written SQL (not declared in schema.prisma)

- Six CHECK constraints.
- Four partial indexes. Three enforce invariants: active seat per trip, one scheduled trip per bus and departure time, one paid payment per booking. The fourth (`idx_bookings_expires`) is a performance index for the expiry job.
- One expression index: unique on `lower(city)` for stations (added 2026-12-16).
- Prisma does not know these, so `migrate dev` may propose to drop the indexes. Every future migration: `migrate dev --create-only`, read the generated SQL, remove only the lines that drop these indexes, keep everything else, and never apply a migration unread.
- Whether Prisma 7 can declare partial indexes in the schema was not verified. Prisma 8 (release candidate) documents `where` and expression indexes. Not adopted, because there is no upgrade.

## Domain

- One station per city. Terminals inside a city are out of scope for v1.
- Station city: trimmed, original capitalization kept for display, unique ignoring letter case.
  Revised 2026-12-16: unique index on `lower(city)` replaces the earlier case-sensitive limit.
- Stations: create (admin), list (public), rename (admin). No get-by-id, no delete.
  Revised 2026-12-16: PATCH added to fix city typos. Past bookings display the new name.
- Buses: create (admin, seats are created with the bus in one nested write), list (admin). No get-by-id, no delete.
- Bus plate numbers are trimmed and upper-cased in code. Plate numbers are unique.
- Bus capacity is 1 to 100 (Zod). The database enforces only `> 0`. Seats are numbered 1 to capacity.
- Bus capacity is immutable after creation: seat rows exist and bookings reference them through RESTRICT foreign keys, so shrinking would delete sold seats.

## Trips

- Admin creates trips one at a time and can cancel a trip that has no confirmed bookings.
- Customers search trips publicly by origin, destination and date.
- `GET /trips/:id/seats` (public) returns each seat of the trip with its availability, because a customer must see which seats are free to book one.
- Dates are interpreted in `Africa/Addis_Ababa` (fixed UTC+3, no daylight saving) and stored as UTC. "2026-12-20" means from 2026-12-19T21:00Z up to but not including 2026-12-20T21:00Z. Never parse a bare date with `new Date("2026-12-20")`, because the server runs in UTC.
- A bus cannot have two scheduled trips at the exact same departure time (DB). Overlapping trips are not detected (no arrival times).

## Bookings

- A booking holds one seat for 15 minutes (`expires_at`).
- Expiry is a status change, not a clock comparison. The scheduled job is cleanup, not the source of truth:
  - Inside the booking transaction, overdue pending holds for the requested trip and seat are marked `expired` first, then the new booking is inserted.
  - Seat availability treats a pending hold with `expires_at <= now()` as free.
- Concurrent requests for one seat are decided by the active-seat unique index. The loser gets 409. This is tested with two simultaneous requests.

## Payments

- A booking may have several payment attempts (after failed ones). At most one can be `paid` (DB partial unique index).
- The webhook is verified by signature, then the payment is verified with Chapa. The redirect URL is never trusted. Handling is idempotent by `tx_ref`.
- A verified payment for a booking that is no longer `pending_payment` is stored as `needs_review` and the admin handles it manually.
- Double-clicking Pay can create two pending payments. If both get paid, the one-paid index rejects the second, which is stored as `needs_review` (manual refund). Known limit. No extra index, because it would block retries after an abandoned checkout.

## Auth

- Passwords: argon2id. Min 15, max 128 chars on register, min 1 on login.
- JWT via jose, HS256, access token only, 1 hour (`JWT_EXPIRES_IN_SECONDS`). Payload is `sub` and `role`. No refresh tokens, no revocation.
- Register always creates `customer`. Public registration can never assign the admin role.
- The first admin is created by `npx prisma db seed`, which is manual in Prisma 7. Another admin: run the seed again with a different `ADMIN_EMAIL`. There is no admin-creation endpoint.
- Login failure is always "Invalid email or password" (no account enumeration). Register says 409 "Email already registered" (usability tradeoff, README).
- 401 = not authenticated. 403 = authenticated but not allowed.

## API conventions

- Lists return `{ items: [...] }`. Single resources are returned directly.
- Plate numbers and emails are normalized in the schema (trimmed, upper/lower-cased).
- Creating a resource is `POST /<plural>`, not `POST /<plural>/create`.

## Before deploy (security)

- HTTPS comes from the hosting platform.
- Helmet on all routes.
- No CORS: there is no browser client. If one is added later, allow an explicit origin list only.
- Rate limiting on login and register.
- Request body limit of 10 kb (`express.json({ limit: "10kb" })`).
- Never log passwords, tokens, the Authorization header or webhook secrets.
- JWT secret of at least 32 random characters, validated in `env.ts`, different from the local one. Secrets live only in the platform's environment settings. `.env` stays gitignored.
- Before the repo goes public, `git log --all --oneline -- .env` must print nothing.

## Test priorities

Real Postgres test database (`busbooking_test`), Vitest and Supertest. In this order:

1. Double-booking protection and booking concurrency (two simultaneous requests, one 201 and one 409).
2. Booking expiry, including an overdue hold when the job has not run.
3. Trip cancellation rules.
4. Chapa verification.
5. Webhook idempotency.
6. Late payments and `needs_review`.

## Deployment

- Admin seeding is a separately invoked operation, never part of Express startup.
- The Prisma CLI and `tsx` are dev dependencies. `prisma migrate deploy` and the seed need them, so either install dev dependencies in that environment or run both from the laptop against the production database.
- One-time admin credentials: set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the single seed run, then remove them. Changing `ADMIN_PASSWORD` afterwards has no effect, because the admin already exists.

## Unresolved (needs approval before it is built)

- A verified payment arrives after `expires_at`, but the booking is still `pending_payment` (nobody took the seat). Proposal: expiry is a status change, so confirm it. If the status is already `expired`, store the payment as `needs_review`.

## Deferred

Nothing here is built in v1.

- Refresh tokens: later. A 1-hour access token with re-login is accepted.
- Password reset: later. It needs email sending and a token table.
- Admin-creation endpoint, user listing, staff roles: later. No step of the booking flow needs them.
- Plate-correction PATCH for buses: optional, same terms as stations.
- Database CHECK that plates are upper-cased (`plate_number = upper(btrim(plate_number))`): optional, mirrors the email CHECK.
- Station terminals inside a city: later (add a `name` column, unique on city + name).
- Arrival times and overlapping-trip detection: later.
- Recurring schedules, refund workflows, multiple seats per booking, seat classes, dynamic pricing: later.
- Pino structured logging: optional. The rule against logging secrets applies either way.
- Docker, CI, API docs: last, planned, cut in the order listed in Scope.

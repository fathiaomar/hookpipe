# HookPipe

Reliable webhook delivery engine backed by a PostgreSQL job queue (`SKIP LOCKED`), HMAC signature verification, exponential backoff retries, and dead-letter inspection.

## Focus Areas
- **Webhook Delivery & Retries:** Exponential backoff scheduling with configurable max attempts.
- **Signature Verification:** HMAC-SHA256 signing and payload verification.
- **Postgres Worker Throughput:** Benchmarking concurrent `FOR UPDATE SKIP LOCKED` polling performance.
- **Dead-Letter Queue (DLQ):** Inspecting and replaying failed deliveries.

## Quick Start
1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Run `psql $DATABASE_URL -f sql/schema.sql`.
3. Start the worker: `npm run dev`

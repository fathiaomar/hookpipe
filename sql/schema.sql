CREATE TABLE IF NOT EXISTS webhook_jobs (
  id BIGSERIAL PRIMARY KEY,
  endpoint_url TEXT NOT NULL,
  payload JSONB NOT NULL,
  signature TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | processing | delivered | dead
  attempts INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 5,
  next_run_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_jobs_poll
  ON webhook_jobs (status, next_run_at)
  WHERE status = 'pending';

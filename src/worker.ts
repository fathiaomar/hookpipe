import crypto from 'node:crypto';
import { Pool } from 'pg';
import 'dotenv/config';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

async function claimNextBatch(batchSize = 10) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(
      `UPDATE webhook_jobs
       SET status = 'processing'
       WHERE id IN (
         SELECT id FROM webhook_jobs
         WHERE status = 'pending' AND next_run_at <= NOW()
         ORDER BY next_run_at ASC
         FOR UPDATE SKIP LOCKED
         LIMIT $1
       )
       RETURNING *`,
      [batchSize]
    );
    await client.query('COMMIT');
    return res.rows;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function runWorker() {
  console.log('HookPipe worker polling...');
  setInterval(async () => {
    const jobs = await claimNextBatch(10);
    for (const job of jobs) {
      try {
        const res = await fetch(job.endpoint_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-HookPipe-Signature': job.signature,
          },
          body: JSON.stringify(job.payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        await pool.query(`UPDATE webhook_jobs SET status = 'delivered' WHERE id = $1`, [job.id]);
      } catch (err: any) {
        const nextAttempts = job.attempts + 1;
        const isDead = nextAttempts >= job.max_attempts;
        const backoffSeconds = Math.pow(2, nextAttempts) * 5;

        await pool.query(
          `UPDATE webhook_jobs
           SET status = $1,
               attempts = $2,
               last_error = $3,
               next_run_at = NOW() + ($4 || ' seconds')::INTERVAL
           WHERE id = $5`,
          [isDead ? 'dead' : 'pending', nextAttempts, err.message, backoffSeconds, job.id]
        );
      }
    }
  }, 1000);
}

runWorker();

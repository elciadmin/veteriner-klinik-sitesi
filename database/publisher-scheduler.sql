-- Durable publisher scheduler ledger. Apply only to a database explicitly dedicated
-- to this site, after configuring a restricted DATABASE_URL in Netlify.
CREATE TABLE IF NOT EXISTS publisher_jobs (
  id uuid PRIMARY KEY,
  payload jsonb NOT NULL,
  channels text[] NOT NULL CHECK (cardinality(channels)>0),
  publish_at timestamptz NOT NULL,
  actor text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','running','completed','partial','cancelled','review')),
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS publisher_jobs_due_idx
  ON publisher_jobs (publish_at) WHERE status='pending';
CREATE TABLE IF NOT EXISTS publisher_deliveries (
  job_id uuid NOT NULL REFERENCES publisher_jobs(id),
  channel text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','attempting','succeeded','failed','review')),
  attempted_at timestamptz,
  finished_at timestamptz,
  result jsonb,
  PRIMARY KEY (job_id,channel)
);
-- Atomic claim; an interrupted attempt remains 'attempting' for manual
-- reconciliation, never automatically retries an ambiguous external post.
-- Worker executes the following in a transaction:
-- UPDATE publisher_jobs SET status='running',started_at=now()
-- WHERE id=$1 AND status='pending' AND publish_at<=now()
-- RETURNING *;
-- UPDATE publisher_deliveries SET status='attempting',attempted_at=now()
-- WHERE job_id=$1 AND channel=$2 AND status='pending' RETURNING *;
-- Cancellation is equally conditional:
-- UPDATE publisher_jobs SET status='cancelled'
-- WHERE id=$1 AND status='pending' RETURNING id;

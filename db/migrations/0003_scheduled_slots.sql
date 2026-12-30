-- Adds 1-month multi-slot scheduling support to service_requests.
-- Safe to run repeatedly on existing PostgreSQL / Cloud SQL databases.

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS scheduled_slots JSONB NOT NULL DEFAULT '[]'::jsonb;

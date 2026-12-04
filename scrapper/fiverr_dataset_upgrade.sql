-- Migration to upgrade harvested_gigs table to support orchestrator status tracking

-- 1. Drop index if it exists (so we can drop the column it depends on)
DROP INDEX IF EXISTS idx_harvested_gigs_scraped;

-- 2. Add status column
ALTER TABLE harvested_gigs 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' 
CHECK (status IN ('pending', 'in_progress', 'scraped', 'failed_retryable', 'failed_permanent'));

-- 3. Set status based on existing scraped column if status is still default
UPDATE harvested_gigs 
SET status = 'scraped' 
WHERE scraped = TRUE AND status = 'pending';

-- 4. Drop the old scraped boolean column
ALTER TABLE harvested_gigs DROP COLUMN IF EXISTS scraped;

-- 5. Add scraped column back as a generated column
ALTER TABLE harvested_gigs 
ADD COLUMN scraped BOOLEAN GENERATED ALWAYS AS (status = 'scraped') STORED;

-- 6. Recreate index on the generated scraped column
CREATE INDEX IF NOT EXISTS idx_harvested_gigs_scraped ON harvested_gigs(scraped);

-- 7. Add orchestration columns
ALTER TABLE harvested_gigs ADD COLUMN IF NOT EXISTS attempts INT DEFAULT 0;
ALTER TABLE harvested_gigs ADD COLUMN IF NOT EXISTS last_attempted_at TIMESTAMPTZ;
ALTER TABLE harvested_gigs ADD COLUMN IF NOT EXISTS last_error TEXT;

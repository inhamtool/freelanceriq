-- Real profiles use canonical URLs and 768-dimensional Gemini embeddings.
-- Synthetic writing examples use stable URNs and local full-text search.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.upwork_benchmarks (
    profile_url TEXT PRIMARY KEY,
    headline TEXT,
    overview TEXT,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(skills) = 'array'),
    embedding vector(768)
);

-- Also support an existing installation of the original vector-only table.
ALTER TABLE public.upwork_benchmarks
    ADD COLUMN IF NOT EXISTS is_synthetic BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS profile_id TEXT,
    ADD COLUMN IF NOT EXISTS main_skill_id TEXT,
    ADD COLUMN IF NOT EXISTS main_skill TEXT,
    ADD COLUMN IF NOT EXISTS subskill_id TEXT,
    ADD COLUMN IF NOT EXISTS subskill TEXT,
    ADD COLUMN IF NOT EXISTS source_dataset TEXT,
    ADD COLUMN IF NOT EXISTS source_version TEXT,
    ADD COLUMN IF NOT EXISTS raw_json JSONB,
    ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_constraint
        WHERE conrelid = 'public.upwork_benchmarks'::regclass
          AND conname = 'upwork_reference_origin'
    ) THEN
        ALTER TABLE public.upwork_benchmarks ADD CONSTRAINT upwork_reference_origin CHECK (
            (NOT is_synthetic AND embedding IS NOT NULL AND profile_url NOT LIKE 'urn:freelanceriq:synthetic:%')
            OR (is_synthetic AND profile_id IS NOT NULL
                AND profile_url = 'urn:freelanceriq:synthetic:upwork:' || profile_id
                AND main_skill IS NOT NULL AND subskill IS NOT NULL
                AND (raw_json -> 'is_synthetic' = 'true'::jsonb) IS TRUE)
        );
    END IF;
END $$;

ALTER TABLE public.upwork_benchmarks
    ALTER COLUMN embedding DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS search_document TSVECTOR GENERATED ALWAYS AS (
        CASE WHEN is_synthetic THEN
            setweight(to_tsvector('simple', coalesce(headline, '')), 'A') ||
            setweight(jsonb_to_tsvector('simple', skills, '["string"]'::jsonb), 'A') ||
            setweight(to_tsvector('simple', main_skill || ' ' || subskill), 'B')
        END
    ) STORED;

CREATE INDEX IF NOT EXISTS upwork_benchmarks_embedding_idx
    ON public.upwork_benchmarks USING hnsw (embedding vector_cosine_ops);
CREATE UNIQUE INDEX IF NOT EXISTS upwork_synthetic_id_idx
    ON public.upwork_benchmarks (profile_id) WHERE is_synthetic;
CREATE INDEX IF NOT EXISTS upwork_examples_search_idx
    ON public.upwork_benchmarks USING gin (search_document) WHERE is_synthetic;
CREATE INDEX IF NOT EXISTS upwork_examples_skills_idx
    ON public.upwork_benchmarks USING gin (skills) WHERE is_synthetic;
CREATE INDEX IF NOT EXISTS upwork_examples_category_idx
    ON public.upwork_benchmarks (main_skill, subskill) WHERE is_synthetic;

-- Use services.upwork_analysis.embedding_text(headline, overview, skills)
-- and the project's Gemini embedding model to produce each 768-component vector.
-- Store canonical URLs using services.upwork_analysis.upwork_url.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.upwork_benchmarks (
    profile_url TEXT PRIMARY KEY,
    headline TEXT,
    overview TEXT,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(skills) = 'array'),
    embedding vector(768) NOT NULL
);

CREATE INDEX IF NOT EXISTS upwork_benchmarks_embedding_idx
    ON public.upwork_benchmarks USING hnsw (embedding vector_cosine_ops);

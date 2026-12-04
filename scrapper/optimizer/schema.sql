-- Fiverr Gig Optimizer schema
-- Run: python -m optimizer.init_db

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- TABLE 1: sellers
CREATE TABLE IF NOT EXISTS sellers (
  seller_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_username     TEXT UNIQUE NOT NULL,
  seller_display_name TEXT,
  seller_level        TEXT CHECK (seller_level IN ('New Seller','Level 1','Level 2','Top Rated','Pro')),
  member_since_year   INT,
  country             TEXT,
  languages           TEXT[],
  profile_photo_url   TEXT,
  profile_photo_present BOOLEAN DEFAULT FALSE,
  bio_text            TEXT,
  bio_word_count      INT,
  bio_has_keywords    BOOLEAN DEFAULT FALSE,
  bio_tone_score      FLOAT,
  skills              TEXT[],
  skills_count        INT,
  certifications      TEXT[],
  education           TEXT[],
  industry_experience TEXT[],
  portfolio_items_count INT DEFAULT 0,
  video_intro_present BOOLEAN DEFAULT FALSE,
  social_links_count  INT DEFAULT 0,
  website_linked      BOOLEAN DEFAULT FALSE,
  response_time_hours FLOAT,
  response_rate_percent FLOAT,
  online_status       TEXT CHECK (online_status IN ('online','recently_active','offline')),
  total_reviews_on_profile INT DEFAULT 0,
  avg_rating_profile  FLOAT CHECK (avg_rating_profile BETWEEN 0 AND 5),
  total_gigs_count    INT DEFAULT 0,
  scraped_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE 2: gigs
CREATE TABLE IF NOT EXISTS gigs (
  gig_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fiverr_gig_id       BIGINT UNIQUE,
  gig_url             TEXT UNIQUE NOT NULL,
  seller_id           UUID REFERENCES sellers(seller_id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  title_word_count    INT,
  title_keyword_list  TEXT[],
  description_full    TEXT,
  description_word_count INT,
  description_has_bullets BOOLEAN DEFAULT FALSE,
  description_keyword_density JSONB,
  faq_count           INT DEFAULT 0,
  faq_pairs           JSONB,
  category            TEXT,
  subcategory         TEXT,
  niche_tag           TEXT,
  tags                TEXT[],
  tags_count          INT,
  tags_match_title    BOOLEAN DEFAULT FALSE,
  tags_match_desc     BOOLEAN DEFAULT FALSE,
  gig_metadata_score  FLOAT,
  is_featured         BOOLEAN DEFAULT FALSE,
  is_pro              BOOLEAN DEFAULT FALSE,
  is_choice_badge     BOOLEAN DEFAULT FALSE,
  gig_rank_position   INT,
  gig_page_number     INT,
  search_keyword      TEXT,
  completion_rate     FLOAT,
  cancellation_rate   FLOAT,
  orders_in_queue     INT DEFAULT 0,
  total_orders        INT DEFAULT 0,
  repeat_buyer_percent FLOAT,
  image_count         INT DEFAULT 0,
  has_video           BOOLEAN DEFAULT FALSE,
  video_length_seconds INT,
  thumbnail_url       TEXT,
  thumbnail_has_text  BOOLEAN,
  thumbnail_has_face  BOOLEAN,
  thumbnail_dominant_color TEXT,
  thumbnail_quality_score FLOAT,
  total_reviews       INT DEFAULT 0,
  avg_rating          FLOAT CHECK (avg_rating BETWEEN 0 AND 5),
  rating_dist_5       INT DEFAULT 0,
  rating_dist_4       INT DEFAULT 0,
  rating_dist_3       INT DEFAULT 0,
  rating_dist_2       INT DEFAULT 0,
  rating_dist_1       INT DEFAULT 0,
  avg_review_length_words FLOAT,
  top_positive_phrases TEXT[],
  top_negative_phrases TEXT[],
  sentiment_score     FLOAT,
  recency_score       FLOAT,
  seller_responds_to_reviews BOOLEAN DEFAULT FALSE,
  avg_seller_response_len INT,
  price_tier          TEXT CHECK (price_tier IN ('budget','mid','premium')),
  price_ratio_std_basic FLOAT,
  price_ratio_prem_std  FLOAT,
  gig_created_at      DATE,
  gig_last_updated    DATE,
  scrape_timestamp    TIMESTAMPTZ DEFAULT NOW(),
  data_source         TEXT DEFAULT 'fiverr_scraper',
  raw_json            JSONB
  -- TODO: add gig_embedding vector(1536) when pgvector is enabled
);

-- TABLE 3: gig_packages
CREATE TABLE IF NOT EXISTS gig_packages (
  package_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id              UUID REFERENCES gigs(gig_id) ON DELETE CASCADE,
  tier                TEXT CHECK (tier IN ('basic','standard','premium')),
  package_label       TEXT,
  price_usd           NUMERIC(10,2),
  delivery_days       INT,
  revisions           INT,
  features            TEXT[],
  word_count          INT,
  is_most_popular     BOOLEAN DEFAULT FALSE,
  UNIQUE(gig_id, tier)
);

-- TABLE 4: gig_extras
CREATE TABLE IF NOT EXISTS gig_extras (
  extra_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id              UUID REFERENCES gigs(gig_id) ON DELETE CASCADE,
  extra_name          TEXT,
  extra_price_usd     NUMERIC(10,2)
);

-- TABLE 5: reviews
CREATE TABLE IF NOT EXISTS reviews (
  review_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id              UUID REFERENCES gigs(gig_id) ON DELETE CASCADE,
  reviewer_name       TEXT,
  rating              INT CHECK (rating BETWEEN 1 AND 5),
  review_text         TEXT,
  review_date         DATE,
  seller_response_text TEXT,
  seller_responded    BOOLEAN DEFAULT FALSE,
  sentiment_score     FLOAT,
  UNIQUE(gig_id, reviewer_name, review_date)
);

-- TABLE 6: category_benchmarks
CREATE TABLE IF NOT EXISTS category_benchmarks (
  benchmark_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category            TEXT NOT NULL,
  subcategory         TEXT,
  benchmark_date      DATE DEFAULT CURRENT_DATE,
  sample_size         INT,
  top10_avg_price_basic     NUMERIC(10,2),
  top10_avg_price_standard  NUMERIC(10,2),
  top10_avg_price_premium   NUMERIC(10,2),
  top10_median_price_basic  NUMERIC(10,2),
  top10_avg_rating          FLOAT,
  top10_avg_reviews         FLOAT,
  top10_avg_delivery_days   FLOAT,
  top10_common_tags         TEXT[],
  top10_title_patterns      TEXT[],
  top10_avg_tag_count       FLOAT,
  top10_has_video_percent   FLOAT,
  top10_has_badge_percent   FLOAT,
  top10_response_time_avg   FLOAT,
  top10_desc_avg_words      INT,
  top10_faq_avg_count       FLOAT,
  top10_extras_avg_count    FLOAT,
  top10_avg_metadata_score  FLOAT,
  UNIQUE(category, subcategory, benchmark_date)
);

-- TABLE 7: harvested_gigs
CREATE TABLE IF NOT EXISTS harvested_gigs (
  gig_url             TEXT PRIMARY KEY,
  category            TEXT,
  subcategory         TEXT,
  category_name       TEXT,
  rank_page           INT,
  rank_position       INT,
  status              TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'scraped', 'failed_retryable', 'failed_permanent')),
  scraped             BOOLEAN GENERATED ALWAYS AS (status = 'scraped') STORED,
  attempts            INT DEFAULT 0,
  last_attempted_at   TIMESTAMPTZ,
  last_error          TEXT,
  harvested_at        DOUBLE PRECISION
);


CREATE INDEX IF NOT EXISTS idx_gigs_seller ON gigs(seller_id);
CREATE INDEX IF NOT EXISTS idx_gigs_category ON gigs(category, subcategory);
CREATE INDEX IF NOT EXISTS idx_gigs_rank ON gigs(gig_rank_position);
CREATE INDEX IF NOT EXISTS idx_reviews_gig ON reviews(gig_id);
CREATE INDEX IF NOT EXISTS idx_packages_gig ON gig_packages(gig_id);
CREATE INDEX IF NOT EXISTS idx_benchmarks_cat ON category_benchmarks(category, subcategory);
CREATE INDEX IF NOT EXISTS idx_harvested_gigs_scraped ON harvested_gigs(scraped);


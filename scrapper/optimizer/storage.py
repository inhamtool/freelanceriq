import json
from datetime import date
from typing import Any
from uuid import UUID

import psycopg2.extras

from optimizer.connection import fetch_one


class FiverrStorageService:
    def __init__(self, conn):
        self.conn = conn
        self.cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    def upsert_seller(self, seller: dict) -> UUID:
        row = fetch_one(
            self.cur,
            """
            INSERT INTO sellers (
                seller_username, seller_display_name, seller_level, member_since_year,
                country, languages, profile_photo_url, profile_photo_present,
                bio_text, bio_word_count, bio_has_keywords, bio_tone_score,
                skills, skills_count, certifications, education,
                portfolio_items_count, video_intro_present, response_time_hours,
                total_reviews_on_profile, avg_rating_profile, total_gigs_count,
                scraped_at, updated_at
            ) VALUES (
                %(seller_username)s, %(seller_display_name)s, %(seller_level)s, %(member_since_year)s,
                %(country)s, %(languages)s, %(profile_photo_url)s, %(profile_photo_present)s,
                %(bio_text)s, %(bio_word_count)s, %(bio_has_keywords)s, %(bio_tone_score)s,
                %(skills)s, %(skills_count)s, %(certifications)s, %(education)s,
                %(portfolio_items_count)s, %(video_intro_present)s, %(response_time_hours)s,
                %(total_reviews_on_profile)s, %(avg_rating_profile)s, %(total_gigs_count)s,
                NOW(), NOW()
            )
            ON CONFLICT (seller_username) DO UPDATE SET
                seller_display_name = EXCLUDED.seller_display_name,
                seller_level = EXCLUDED.seller_level,
                member_since_year = EXCLUDED.member_since_year,
                country = EXCLUDED.country,
                languages = EXCLUDED.languages,
                profile_photo_url = EXCLUDED.profile_photo_url,
                profile_photo_present = EXCLUDED.profile_photo_present,
                bio_text = EXCLUDED.bio_text,
                bio_word_count = EXCLUDED.bio_word_count,
                bio_has_keywords = EXCLUDED.bio_has_keywords,
                bio_tone_score = EXCLUDED.bio_tone_score,
                skills = EXCLUDED.skills,
                skills_count = EXCLUDED.skills_count,
                certifications = EXCLUDED.certifications,
                education = EXCLUDED.education,
                portfolio_items_count = EXCLUDED.portfolio_items_count,
                video_intro_present = EXCLUDED.video_intro_present,
                response_time_hours = EXCLUDED.response_time_hours,
                total_reviews_on_profile = EXCLUDED.total_reviews_on_profile,
                avg_rating_profile = EXCLUDED.avg_rating_profile,
                total_gigs_count = EXCLUDED.total_gigs_count,
                updated_at = NOW()
            RETURNING seller_id
            """,
            {
                "seller_username": seller["seller_username"],
                "seller_display_name": seller.get("seller_display_name"),
                "seller_level": seller.get("seller_level"),
                "member_since_year": seller.get("member_since_year"),
                "country": seller.get("country"),
                "languages": seller.get("languages") or [],
                "profile_photo_url": seller.get("profile_photo_url"),
                "profile_photo_present": seller.get("profile_photo_present", False),
                "bio_text": seller.get("bio_text"),
                "bio_word_count": seller.get("bio_word_count"),
                "bio_has_keywords": seller.get("bio_has_keywords", False),
                "bio_tone_score": seller.get("bio_tone_score"),
                "skills": seller.get("skills") or [],
                "skills_count": seller.get("skills_count"),
                "certifications": seller.get("certifications") or [],
                "education": seller.get("education") or [],
                "portfolio_items_count": seller.get("portfolio_items_count") or 0,
                "video_intro_present": seller.get("video_intro_present", False),
                "response_time_hours": seller.get("response_time_hours"),
                "total_reviews_on_profile": seller.get("total_reviews_on_profile") or 0,
                "avg_rating_profile": seller.get("avg_rating_profile"),
                "total_gigs_count": seller.get("total_gigs_count") or 0,
            },
        )
        return row["seller_id"]

    def upsert_gig(self, data: dict, seller_id: UUID) -> UUID:
        row = fetch_one(
            self.cur,
            """
            INSERT INTO gigs (
                fiverr_gig_id, gig_url, seller_id, title, title_word_count, title_keyword_list,
                description_full, description_word_count, description_has_bullets,
                description_keyword_density, faq_count, faq_pairs, category, subcategory,
                niche_tag, tags, tags_count, tags_match_title, tags_match_desc,
                gig_metadata_score, is_featured, is_pro, is_choice_badge,
                gig_rank_position, gig_page_number, search_keyword,
                orders_in_queue, image_count, has_video, thumbnail_url,
                thumbnail_has_text, thumbnail_has_face, thumbnail_quality_score,
                total_reviews, avg_rating, rating_dist_5, rating_dist_4, rating_dist_3,
                rating_dist_2, rating_dist_1, avg_review_length_words,
                top_positive_phrases, top_negative_phrases, sentiment_score,
                recency_score, seller_responds_to_reviews, avg_seller_response_len,
                price_tier, price_ratio_std_basic, price_ratio_prem_std,
                scrape_timestamp, data_source, raw_json
            ) VALUES (
                %(fiverr_gig_id)s, %(gig_url)s, %(seller_id)s, %(title)s, %(title_word_count)s, %(title_keyword_list)s,
                %(description_full)s, %(description_word_count)s, %(description_has_bullets)s,
                %(description_keyword_density)s, %(faq_count)s, %(faq_pairs)s, %(category)s, %(subcategory)s,
                %(niche_tag)s, %(tags)s, %(tags_count)s, %(tags_match_title)s, %(tags_match_desc)s,
                %(gig_metadata_score)s, %(is_featured)s, %(is_pro)s, %(is_choice_badge)s,
                %(gig_rank_position)s, %(gig_page_number)s, %(search_keyword)s,
                %(orders_in_queue)s, %(image_count)s, %(has_video)s, %(thumbnail_url)s,
                %(thumbnail_has_text)s, %(thumbnail_has_face)s, %(thumbnail_quality_score)s,
                %(total_reviews)s, %(avg_rating)s, %(rating_dist_5)s, %(rating_dist_4)s, %(rating_dist_3)s,
                %(rating_dist_2)s, %(rating_dist_1)s, %(avg_review_length_words)s,
                %(top_positive_phrases)s, %(top_negative_phrases)s, %(sentiment_score)s,
                %(recency_score)s, %(seller_responds_to_reviews)s, %(avg_seller_response_len)s,
                %(price_tier)s, %(price_ratio_std_basic)s, %(price_ratio_prem_std)s,
                NOW(), %(data_source)s, %(raw_json)s
            )
            ON CONFLICT (gig_url) DO UPDATE SET
                fiverr_gig_id = EXCLUDED.fiverr_gig_id,
                seller_id = EXCLUDED.seller_id,
                title = EXCLUDED.title,
                title_word_count = EXCLUDED.title_word_count,
                title_keyword_list = EXCLUDED.title_keyword_list,
                description_full = EXCLUDED.description_full,
                description_word_count = EXCLUDED.description_word_count,
                description_has_bullets = EXCLUDED.description_has_bullets,
                description_keyword_density = EXCLUDED.description_keyword_density,
                faq_count = EXCLUDED.faq_count,
                faq_pairs = EXCLUDED.faq_pairs,
                category = EXCLUDED.category,
                subcategory = EXCLUDED.subcategory,
                niche_tag = EXCLUDED.niche_tag,
                tags = EXCLUDED.tags,
                tags_count = EXCLUDED.tags_count,
                tags_match_title = EXCLUDED.tags_match_title,
                tags_match_desc = EXCLUDED.tags_match_desc,
                gig_metadata_score = EXCLUDED.gig_metadata_score,
                is_featured = EXCLUDED.is_featured,
                is_pro = EXCLUDED.is_pro,
                is_choice_badge = EXCLUDED.is_choice_badge,
                gig_rank_position = EXCLUDED.gig_rank_position,
                gig_page_number = EXCLUDED.gig_page_number,
                search_keyword = EXCLUDED.search_keyword,
                orders_in_queue = EXCLUDED.orders_in_queue,
                image_count = EXCLUDED.image_count,
                has_video = EXCLUDED.has_video,
                thumbnail_url = EXCLUDED.thumbnail_url,
                thumbnail_has_text = EXCLUDED.thumbnail_has_text,
                thumbnail_has_face = EXCLUDED.thumbnail_has_face,
                thumbnail_quality_score = EXCLUDED.thumbnail_quality_score,
                total_reviews = EXCLUDED.total_reviews,
                avg_rating = EXCLUDED.avg_rating,
                rating_dist_5 = EXCLUDED.rating_dist_5,
                rating_dist_4 = EXCLUDED.rating_dist_4,
                rating_dist_3 = EXCLUDED.rating_dist_3,
                rating_dist_2 = EXCLUDED.rating_dist_2,
                rating_dist_1 = EXCLUDED.rating_dist_1,
                avg_review_length_words = EXCLUDED.avg_review_length_words,
                top_positive_phrases = EXCLUDED.top_positive_phrases,
                top_negative_phrases = EXCLUDED.top_negative_phrases,
                sentiment_score = EXCLUDED.sentiment_score,
                recency_score = EXCLUDED.recency_score,
                seller_responds_to_reviews = EXCLUDED.seller_responds_to_reviews,
                avg_seller_response_len = EXCLUDED.avg_seller_response_len,
                price_tier = EXCLUDED.price_tier,
                price_ratio_std_basic = EXCLUDED.price_ratio_std_basic,
                price_ratio_prem_std = EXCLUDED.price_ratio_prem_std,
                scrape_timestamp = NOW(),
                raw_json = EXCLUDED.raw_json
            RETURNING gig_id
            """,
            {
                "fiverr_gig_id": data.get("fiverr_gig_id"),
                "gig_url": data["gig_url"],
                "seller_id": seller_id,
                "title": data.get("title"),
                "title_word_count": data.get("title_word_count"),
                "title_keyword_list": data.get("title_keyword_list") or [],
                "description_full": data.get("description_full"),
                "description_word_count": data.get("description_word_count"),
                "description_has_bullets": data.get("description_has_bullets", False),
                "description_keyword_density": json.dumps(data.get("description_keyword_density") or {}),
                "faq_count": data.get("faq_count") or 0,
                "faq_pairs": json.dumps(data.get("faq_pairs") or []),
                "category": data.get("category"),
                "subcategory": data.get("subcategory"),
                "niche_tag": data.get("niche_tag"),
                "tags": data.get("tags") or [],
                "tags_count": data.get("tags_count") or 0,
                "tags_match_title": data.get("tags_match_title", False),
                "tags_match_desc": data.get("tags_match_desc", False),
                "gig_metadata_score": data.get("gig_metadata_score"),
                "is_featured": data.get("is_featured", False),
                "is_pro": data.get("is_pro", False),
                "is_choice_badge": data.get("is_choice_badge", False),
                "gig_rank_position": data.get("gig_rank_position"),
                "gig_page_number": data.get("gig_page_number"),
                "search_keyword": data.get("search_keyword"),
                "orders_in_queue": data.get("orders_in_queue") or 0,
                "image_count": data.get("image_count") or 0,
                "has_video": data.get("has_video", False),
                "thumbnail_url": data.get("thumbnail_url"),
                "thumbnail_has_text": data.get("thumbnail_has_text"),
                "thumbnail_has_face": data.get("thumbnail_has_face"),
                "thumbnail_quality_score": data.get("thumbnail_quality_score"),
                "total_reviews": data.get("total_reviews") or 0,
                "avg_rating": data.get("avg_rating"),
                "rating_dist_5": data.get("rating_dist_5") or 0,
                "rating_dist_4": data.get("rating_dist_4") or 0,
                "rating_dist_3": data.get("rating_dist_3") or 0,
                "rating_dist_2": data.get("rating_dist_2") or 0,
                "rating_dist_1": data.get("rating_dist_1") or 0,
                "avg_review_length_words": data.get("avg_review_length_words"),
                "top_positive_phrases": data.get("top_positive_phrases") or [],
                "top_negative_phrases": data.get("top_negative_phrases") or [],
                "sentiment_score": data.get("sentiment_score"),
                "recency_score": data.get("recency_score"),
                "seller_responds_to_reviews": data.get("seller_responds_to_reviews", False),
                "avg_seller_response_len": data.get("avg_seller_response_len"),
                "price_tier": data.get("price_tier"),
                "price_ratio_std_basic": data.get("price_ratio_std_basic"),
                "price_ratio_prem_std": data.get("price_ratio_prem_std"),
                "data_source": "fiverr_scraper",
                "raw_json": json.dumps(data.get("raw_gig") or {}),
            },
        )
        return row["gig_id"]

    def replace_packages(self, gig_id: UUID, packages: list[dict]) -> None:
        self.cur.execute("DELETE FROM gig_packages WHERE gig_id = %s", (str(gig_id),))
        for package in packages:
            self.cur.execute(
                """
                INSERT INTO gig_packages (
                    gig_id, tier, package_label, price_usd, delivery_days,
                    revisions, features, word_count, is_most_popular
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    str(gig_id),
                    package.get("tier"),
                    package.get("package_label"),
                    package.get("price_usd"),
                    package.get("delivery_days"),
                    package.get("revisions"),
                    package.get("features") or [],
                    package.get("word_count"),
                    package.get("is_most_popular", False),
                ),
            )

    def replace_extras(self, gig_id: UUID, extras: list[dict]) -> None:
        self.cur.execute("DELETE FROM gig_extras WHERE gig_id = %s", (str(gig_id),))
        for extra in extras:
            self.cur.execute(
                """
                INSERT INTO gig_extras (gig_id, extra_name, extra_price_usd)
                VALUES (%s, %s, %s)
                """,
                (str(gig_id), extra.get("extra_name"), extra.get("extra_price_usd")),
            )

    def upsert_reviews(self, gig_id: UUID, reviews: list[dict]) -> None:
        for review in reviews:
            self.cur.execute(
                """
                INSERT INTO reviews (
                    gig_id, reviewer_name, rating, review_text, review_date,
                    seller_response_text, seller_responded, sentiment_score
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (gig_id, reviewer_name, review_date) DO NOTHING
                """,
                (
                    str(gig_id),
                    review.get("reviewer_name"),
                    review.get("rating"),
                    review.get("review_text"),
                    review.get("review_date"),
                    review.get("seller_response_text"),
                    review.get("seller_responded", False),
                    review.get("sentiment_score"),
                ),
            )

    def get_category_median_basic(self, category: str | None, subcategory: str | None) -> float | None:
        if not category:
            return None
        row = fetch_one(
            self.cur,
            """
            SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY p.price_usd) AS median_price
            FROM gigs g
            JOIN gig_packages p ON p.gig_id = g.gig_id AND p.tier = 'basic'
            WHERE g.category = %s AND (%s IS NULL OR g.subcategory = %s)
            """,
            (category, subcategory, subcategory),
        )
        return float(row["median_price"]) if row and row.get("median_price") is not None else None

    def update_category_benchmarks(self, category: str | None, subcategory: str | None) -> None:
        if not category:
            return
        row = fetch_one(
            self.cur,
            """
            WITH top_gigs AS (
                SELECT g.*, p_basic.price_usd AS basic_price, p_std.price_usd AS std_price
                FROM gigs g
                LEFT JOIN gig_packages p_basic ON p_basic.gig_id = g.gig_id AND p_basic.tier = 'basic'
                LEFT JOIN gig_packages p_std ON p_std.gig_id = g.gig_id AND p_std.tier = 'standard'
                WHERE g.category = %s
                  AND (%s IS NULL OR g.subcategory = %s)
                  AND g.gig_rank_position IS NOT NULL
                ORDER BY g.gig_rank_position ASC
                LIMIT 10
            )
            SELECT
                AVG(basic_price) AS top10_avg_price_basic,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY basic_price) AS top10_median_price_basic,
                AVG(g.avg_rating) AS top10_avg_rating,
                AVG(g.total_reviews) AS top10_avg_reviews,
                AVG(g.description_word_count) AS top10_desc_avg_words,
                AVG(g.faq_count) AS top10_faq_avg_count,
                AVG(g.has_video::int) * 100 AS top10_has_video_percent,
                AVG(g.gig_metadata_score) AS top10_avg_metadata_score,
                COUNT(*) AS sample_size
            FROM top_gigs g
            """,
            (category, subcategory, subcategory),
        )
        if not row or not row.get("sample_size"):
            return
        self.cur.execute(
            """
            INSERT INTO category_benchmarks (
                category, subcategory, benchmark_date, sample_size,
                top10_avg_price_basic, top10_median_price_basic,
                top10_avg_rating, top10_avg_reviews, top10_desc_avg_words,
                top10_faq_avg_count, top10_has_video_percent, top10_avg_metadata_score
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (category, subcategory, benchmark_date) DO UPDATE SET
                sample_size = EXCLUDED.sample_size,
                top10_avg_price_basic = EXCLUDED.top10_avg_price_basic,
                top10_median_price_basic = EXCLUDED.top10_median_price_basic,
                top10_avg_rating = EXCLUDED.top10_avg_rating,
                top10_avg_reviews = EXCLUDED.top10_avg_reviews,
                top10_desc_avg_words = EXCLUDED.top10_desc_avg_words,
                top10_faq_avg_count = EXCLUDED.top10_faq_avg_count,
                top10_has_video_percent = EXCLUDED.top10_has_video_percent,
                top10_avg_metadata_score = EXCLUDED.top10_avg_metadata_score
            """,
            (
                category,
                subcategory,
                date.today(),
                row.get("sample_size"),
                row.get("top10_avg_price_basic"),
                row.get("top10_median_price_basic"),
                row.get("top10_avg_rating"),
                row.get("top10_avg_reviews"),
                row.get("top10_desc_avg_words"),
                row.get("top10_faq_avg_count"),
                row.get("top10_has_video_percent"),
                row.get("top10_avg_metadata_score"),
            ),
        )

    def get_gig_full(self, gig_id: UUID) -> dict | None:
        gig = fetch_one(self.cur, "SELECT * FROM gigs WHERE gig_id = %s", (str(gig_id),))
        if not gig:
            return None
        seller = fetch_one(self.cur, "SELECT * FROM sellers WHERE seller_id = %s", (str(gig["seller_id"]),))
        self.cur.execute("SELECT * FROM gig_packages WHERE gig_id = %s ORDER BY tier", (str(gig_id),))
        packages = self.cur.fetchall()
        self.cur.execute("SELECT * FROM gig_extras WHERE gig_id = %s", (str(gig_id),))
        extras = self.cur.fetchall()
        self.cur.execute("SELECT * FROM reviews WHERE gig_id = %s ORDER BY review_date DESC NULLS LAST", (str(gig_id),))
        reviews = self.cur.fetchall()
        return {"gig": gig, "seller": seller, "packages": packages, "extras": extras, "reviews": reviews}

    def get_latest_benchmark(self, category: str, subcategory: str | None) -> dict | None:
        return fetch_one(
            self.cur,
            """
            SELECT * FROM category_benchmarks
            WHERE category = %s AND (%s IS NULL OR subcategory = %s)
            ORDER BY benchmark_date DESC
            LIMIT 1
            """,
            (category, subcategory, subcategory),
        )

    def list_tables(self) -> list[str]:
        self.cur.execute(
            """
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
            """
        )
        return [row["table_name"] for row in self.cur.fetchall()]

    def upsert_harvested_gigs(self, gigs: list[dict]) -> int:
        inserted_count = 0
        for gig in gigs:
            self.cur.execute(
                """
                INSERT INTO harvested_gigs (
                    gig_url, category, subcategory, category_name,
                    rank_page, rank_position, scraped, harvested_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (gig_url) DO UPDATE SET
                    category = EXCLUDED.category,
                    subcategory = EXCLUDED.subcategory,
                    category_name = EXCLUDED.category_name,
                    rank_page = EXCLUDED.rank_page,
                    rank_position = EXCLUDED.rank_position,
                    harvested_at = EXCLUDED.harvested_at
                """,
                (
                    gig["gig_url"],
                    gig.get("category"),
                    gig.get("subcategory"),
                    gig.get("category_name"),
                    gig.get("rank_page"),
                    gig.get("rank_position"),
                    gig.get("scraped", False),
                    gig.get("harvested_at")
                )
            )
            inserted_count += 1
        return inserted_count


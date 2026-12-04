"""
Production-ready embeddings generation script.
Fetches records from PostgreSQL, extracts embedding_text from gig_knowledge (JSONB),
generates vectors via Google GenAI SDK (gemini-embedding-2) using batching, and stores them.
"""
import sys
import os
import time
import random
import logging
import argparse
from pathlib import Path
import psycopg2
from tqdm import tqdm
from datetime import datetime
from dotenv import load_dotenv

# Adjust path to find config and database connections from fiverr_rag
current_dir = Path(__file__).resolve().parent
project_root = current_dir.parent if current_dir.name == "knowledge" else current_dir
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

# Load .env file explicitly
dotenv_path = project_root / ".env"
if dotenv_path.exists():
    load_dotenv(dotenv_path=dotenv_path)
else:
    load_dotenv()

from config import config
from database.connection import connection_manager
from google import genai
from google.genai import types
from google.genai.errors import APIError

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='[%(asctime)s] %(levelname)s [%(name)s:%(lineno)d] - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler(current_dir / "embeddings_run.log", encoding="utf-8")
    ]
)
logger = logging.getLogger("embeddings_generator")

def get_embeddings_batch(
    client: genai.Client, 
    texts: list[str], 
    model: str, 
    dimension: int = None, 
    retries: int = 5, 
    initial_delay: float = 2.0
) -> list[list[float]] | None:
    """
    Sends a batch of texts to Google GenAI API to generate embeddings.
    Implements retries with exponential backoff and random jitter.
    """
    config_dict = {}
    if dimension is not None:
        config_dict["output_dimensionality"] = dimension

    # Wrap each text into a Content object so that the SDK processes them as a batch of documents
    contents_list = [types.Content(parts=[types.Part.from_text(text=t)]) for t in texts]

    for attempt in range(retries):
        try:
            response = client.models.embed_content(
                model=model,
                contents=contents_list,
                config=config_dict if config_dict else None
            )
            if response and response.embeddings:
                # Return the list of list of floats
                return [emb.values for emb in response.embeddings]
            else:
                logger.warning(
                    f"Google GenAI response missing embeddings or empty. "
                    f"Attempt {attempt + 1}/{retries}"
                )
        except APIError as e:
            logger.warning(f"Google GenAI API Error: {e}. Attempt {attempt + 1}/{retries}")
        except Exception as e:
            logger.warning(f"Unexpected connection or SDK error during embedding request: {e}. Attempt {attempt + 1}/{retries}")
        
        # Exponential backoff with jitter
        if attempt < retries - 1:
            sleep_time = (initial_delay * (2 ** attempt)) + random.uniform(0.1, 0.5)
            logger.info(f"Retrying embedding request in {sleep_time:.2f} seconds...")
            time.sleep(sleep_time)
            
    return None

def detect_schema_columns(conn, vector_col_default: str = "embedding") -> tuple[str | None, str | None, str | None, str | None]:
    """
    Queries database schema catalog to locate table and column names dynamically.
    Checks for the existence of required table and columns.
    
    Returns:
       tuple: (schema_name, table_name, jsonb_col_name, vector_col_name)
    """
    table_candidates = [
        ("ai", "gig_knowledge"),
        ("public", "gig_knowledge")
    ]
    
    selected_schema = None
    selected_table = None
    json_col = None
    emb_col = None
    
    with conn.cursor() as cur:
        for schema, table in table_candidates:
            try:
                cur.execute("""
                    SELECT column_name, data_type 
                    FROM information_schema.columns 
                    WHERE table_schema = %s AND table_name = %s;
                """, (schema, table))
                cols = {row[0]: row[1] for row in cur.fetchall()}
                
                if cols:
                    selected_schema = schema
                    selected_table = table
                    
                    if "knowledge_json" in cols:
                        json_col = "knowledge_json"
                    elif "gig_knowledge" in cols:
                        json_col = "gig_knowledge"
                    else:
                        for col_name, data_type in cols.items():
                            if data_type == "jsonb":
                                json_col = col_name
                                break
                    
                    if vector_col_default in cols:
                        emb_col = vector_col_default
                    elif "embedding" in cols:
                        emb_col = "embedding"
                    else:
                        emb_col = vector_col_default
                    
                    break
            except Exception as e:
                logger.warning(f"Error checking schema columns for {schema}.{table}: {e}")
                
    if selected_table:
        logger.info(
            f"Database Schema Auto-Detected: Table='{selected_schema}.{selected_table}', "
            f"JSONB Column='{json_col}', Embedding Column='{emb_col}'"
        )
    return selected_schema, selected_table, json_col, emb_col

def main() -> None:
    parser = argparse.ArgumentParser(description="Production-ready Google GenAI embeddings generator for Fiverr gigs.")
    parser.add_argument("--dry-run", action="store_true", help="Dry run mode. Fetch and embed but do not write to DB.")
    parser.add_argument("--limit", type=int, default=None, help="Limit the number of records to process.")
    parser.add_argument("--batch-size", type=int, default=100, help="Google GenAI batch size (50-100 recommended).")
    parser.add_argument("--model", type=str, default="gemini-embedding-2", help="Google GenAI embedding model name.")
    parser.add_argument("--dimension", type=int, default=768, help="Embedding dimension size (768, 1536, or 3072).")
    args = parser.parse_args()

    # Read API Key from environment (which loads it from fiverr_rag/.env)
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "YOUR_GEMINI_API_KEY":
        logger.critical(
            "GEMINI_API_KEY is not set or has placeholder value in .env. "
            "Please configure the actual API key in fiverr_rag/.env."
        )
        print("\n[ERROR] GEMINI_API_KEY is not set. Please check your fiverr_rag/.env file.")
        sys.exit(1)

    logger.info("Initializing Google GenAI client...")
    try:
        client = genai.Client(api_key=api_key)
    except Exception as sdk_err:
        logger.critical(f"Failed to initialize Google GenAI SDK client: {sdk_err}")
        sys.exit(1)

    logger.info("Initializing connection pool...")
    try:
        connection_manager.initialize_pool()
    except Exception as pool_err:
        logger.critical(f"Failed to initialize PostgreSQL pool: {pool_err}")
        sys.exit(1)
        
    failed_log_path = current_dir / "failed_gigs.log"
    
    total_processed = 0
    successful_count = 0
    failed_count = 0
    
    logger.info(f"Embedding pipeline configured. Model: {args.model} | Dimension: {args.dimension}")
    if args.dry_run:
        logger.info("DRY RUN MODE ENABLED. No changes will be written to the database.")
        
    conn = None
    try:
        conn = connection_manager.get_connection()
        conn.autocommit = False
        
        schema_name, table_name, json_col, emb_col = detect_schema_columns(conn)
        
        if not schema_name or not table_name:
            logger.error("CRITICAL: Could not find 'gig_knowledge' table in 'ai' or 'public' schemas.")
            print("\n[ERROR] Table 'gig_knowledge' not found.")
            return
            
        # Verify columns exist
        with conn.cursor() as cur:
            cur.execute("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_schema = %s AND table_name = %s AND column_name = %s;
            """, (schema_name, table_name, emb_col))
            if not cur.fetchone():
                logger.error(
                    f"CRITICAL: Vector column '{emb_col}' does not exist in '{schema_name}.{table_name}'. "
                    f"Please run the following SQL command in your database to add pgvector column:\n"
                    f"ALTER TABLE {schema_name}.{table_name} ADD COLUMN {emb_col} vector;"
                )
                print(f"\n[ERROR] Schema verification failed. Column '{emb_col}' not found.")
                return
                
        # Fetch rows where embedding IS NULL
        select_query = f"""
            SELECT knowledge_id, {json_col} ->> 'embedding_text' AS embedding_text
            FROM {schema_name}.{table_name}
            WHERE {emb_col} IS NULL
            ORDER BY knowledge_id
        """
        
        params = []
        if args.limit is not None:
            select_query += " LIMIT %s"
            params.append(args.limit)
            
        with conn.cursor() as cur:
            cur.execute(select_query, params)
            records = cur.fetchall()
            
        total_records = len(records)
        logger.info(f"Found {total_records} rows requiring embeddings generation.")
        
        if total_records == 0:
            logger.info("No rows require embeddings generation. Execution completed.")
            return
            
        # SQL query to update vector embeddings
        update_query = f"""
            UPDATE {schema_name}.{table_name}
            SET {emb_col} = %s, updated_at = NOW()
            WHERE knowledge_id = %s;
        """
        
        failed_gig_ids = []
        
        with tqdm(total=total_records, desc="Processing embeddings", unit="gig") as pbar:
            idx = 0
            while idx < total_records:
                chunk_records = records[idx : idx + args.batch_size]
                current_batch_size = len(chunk_records)
                idx += args.batch_size
                
                # Check for empty embedding texts
                valid_batch_records = []
                for row in chunk_records:
                    knowledge_id = str(row[0])
                    emb_text = row[1]
                    
                    if not emb_text or not emb_text.strip():
                        # Do not generate fake embeddings, but mark as skipped/failed to avoid inf-loop
                        logger.warning(f"Empty embedding text found for knowledge_id {knowledge_id}")
                        failed_count += 1
                        total_processed += 1
                        failed_gig_ids.append(knowledge_id)
                        pbar.update(1)
                    else:
                        valid_batch_records.append({"knowledge_id": knowledge_id, "text": emb_text})
                
                if not valid_batch_records:
                    # Update status logs
                    remaining = total_records - total_processed
                    logger.info(
                        f"Batch completed (skipped all empty). "
                        f"Total processed: {total_processed}, "
                        f"Successful: {successful_count}, "
                        f"Failed: {failed_count}, "
                        f"Remaining: {remaining}"
                    )
                    continue
                
                # Attempt batch embedding generation
                texts_to_embed = [item["text"] for item in valid_batch_records]
                embeddings = get_embeddings_batch(
                    client, 
                    texts_to_embed, 
                    model=args.model, 
                    dimension=args.dimension
                )
                
                if embeddings:
                    # Batch embedding call succeeded
                    if args.dry_run:
                        for item in valid_batch_records:
                            logger.debug(f"[Dry Run] Generated embedding for knowledge_id {item['knowledge_id']}")
                        successful_count += len(valid_batch_records)
                        total_processed += len(valid_batch_records)
                        pbar.update(len(valid_batch_records))
                    else:
                        try:
                            with conn.cursor() as update_cur:
                                for i, item in enumerate(valid_batch_records):
                                    knowledge_id = item["knowledge_id"]
                                    vector = embeddings[i]
                                    update_cur.execute(update_query, (str(vector), knowledge_id))
                            conn.commit()
                            successful_count += len(valid_batch_records)
                            total_processed += len(valid_batch_records)
                            pbar.update(len(valid_batch_records))
                        except Exception as db_err:
                            logger.error(f"Database error during batch update: {db_err}. Rolling back transaction.")
                            conn.rollback()
                            
                            # Fallback: process individually
                            logger.info("Falling back to row-by-row updates for this batch due to DB error.")
                            for i, item in enumerate(valid_batch_records):
                                knowledge_id = item["knowledge_id"]
                                vector = embeddings[i]
                                try:
                                    with conn.cursor() as cur_single:
                                        cur_single.execute(update_query, (str(vector), knowledge_id))
                                    conn.commit()
                                    successful_count += 1
                                    total_processed += 1
                                except Exception as db_single_err:
                                    logger.error(f"Database error on individual update for knowledge_id {knowledge_id}: {db_single_err}")
                                    conn.rollback()
                                    failed_count += 1
                                    total_processed += 1
                                    failed_gig_ids.append(knowledge_id)
                            pbar.update(len(valid_batch_records))
                else:
                    # Batch embedding call failed (e.g. timeout, API issue). Roll back/fallback to row-by-row API calls.
                    logger.warning("Batch embedding API request failed. Falling back to individual requests.")
                    for item in valid_batch_records:
                        knowledge_id = item["knowledge_id"]
                        text = item["text"]
                        
                        # Request single embedding
                        single_emb = get_embeddings_batch(
                            client, 
                            [text], 
                            model=args.model, 
                            dimension=args.dimension
                        )
                        if single_emb and len(single_emb) > 0:
                            vector = single_emb[0]
                            if args.dry_run:
                                logger.debug(f"[Dry Run] Generated embedding (individual fallback) for knowledge_id {knowledge_id}")
                                successful_count += 1
                                total_processed += 1
                            else:
                                try:
                                    with conn.cursor() as cur_single:
                                        cur_single.execute(update_query, (str(vector), knowledge_id))
                                    conn.commit()
                                    successful_count += 1
                                    total_processed += 1
                                except Exception as db_single_err:
                                    logger.error(f"Database update failed for knowledge_id {knowledge_id}: {db_single_err}")
                                    conn.rollback()
                                    failed_count += 1
                                    total_processed += 1
                                    failed_gig_ids.append(knowledge_id)
                        else:
                            logger.error(f"Failed to generate embedding for knowledge_id {knowledge_id}")
                            failed_count += 1
                            total_processed += 1
                            failed_gig_ids.append(knowledge_id)
                    pbar.update(len(valid_batch_records))
                
                # Output stats log for this batch
                remaining = total_records - total_processed
                logger.info(
                    f"Batch completed. "
                    f"Total processed: {total_processed}, "
                    f"Successful: {successful_count}, "
                    f"Failed: {failed_count}, "
                    f"Remaining: {remaining}"
                )
                
        # Log failed knowledge IDs to file if any
        if failed_gig_ids:
            with open(failed_log_path, "a", encoding="utf-8") as f_log:
                f_log.write(f"--- Run timestamp: {datetime.now().isoformat()} ---\n")
                for fid in failed_gig_ids:
                    f_log.write(f"{fid}\n")
            logger.info(f"Logged failed gig/knowledge IDs to {failed_log_path}")
            
    except Exception as main_err:
        logger.critical(f"Critical execution error: {main_err}", exc_info=True)
    finally:
        if conn:
            try:
                connection_manager.put_connection(conn)
            except Exception as e:
                logger.error(f"Error returning connection to pool: {e}")
        connection_manager.close_all()
        logger.info("Database resource cleanups completed.")
        
    # Print final summary stats
    print("\n" + "=" * 40)
    print("EMBEDDINGS GENERATION SUMMARY")
    print("=" * 40)
    print(f"Total Processed:           {total_processed}")
    print(f"Successful (Saved):        {successful_count}")
    print(f"Failed (Errors):           {failed_count}")
    print(f"Remaining (To run):        {total_records - total_processed}")
    print("=" * 40)

if __name__ == "__main__":
    main()

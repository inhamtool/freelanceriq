"""
Updater module for inserting or updating records in ai.gig_knowledge using UPSERT.
"""
import uuid
import json
from datetime import datetime
from typing import Any, List, Dict, Tuple, Optional
import psycopg2
from database.postgres import PostgreSQLClient
from utils.helper import setup_logger, safe_json_dumps
from config import config

logger = setup_logger(__name__, config.log_level)
db_client = PostgreSQLClient()

def upsert_single(
    gig_id: str,
    seller_id: Optional[str],
    category: str,
    subcategory: str,
    knowledge_json: Dict[str, Any]
) -> str:
    """
    Upserts a single gig knowledge record.

    Args:
        gig_id (str): UUID/String of the gig.
        seller_id (Optional[str]): UUID/String of the seller.
        category (str): Main category.
        subcategory (str): Subcategory.
        knowledge_json (Dict[str, Any]): The merged knowledge JSON document.

    Returns:
        str: 'INSERTED' or 'UPDATED'.
    """
    # Check if record exists to distinguish between INSERT and UPDATE metrics
    check_query = "SELECT knowledge_json FROM ai.gig_knowledge WHERE gig_id = %s;"
    try:
        row = db_client.fetch_one(check_query, (gig_id,))
    except Exception:
        row = None

    if row and row.get("knowledge_json"):
        existing_json = row["knowledge_json"]
        if isinstance(existing_json, str):
            try:
                existing_json = json.loads(existing_json)
            except:
                existing_json = None
        if isinstance(existing_json, dict):
            old_created = existing_json.get("embedding_metadata", {}).get("created_at")
            if old_created and "embedding_metadata" in knowledge_json:
                knowledge_json["embedding_metadata"]["created_at"] = old_created

    # Ensure metadata timestamps are updated
    if "embedding_metadata" in knowledge_json:
        knowledge_json["embedding_metadata"]["updated_at"] = datetime.now().isoformat()

    query = """
        INSERT INTO ai.gig_knowledge (
            knowledge_id, gig_id, seller_id, category, subcategory, knowledge_json, created_at, updated_at
        )
        VALUES (%s, %s, %s, %s, %s, %s, NOW(), NOW())
        ON CONFLICT (gig_id) DO UPDATE SET
            seller_id = EXCLUDED.seller_id,
            category = EXCLUDED.category,
            subcategory = EXCLUDED.subcategory,
            knowledge_json = EXCLUDED.knowledge_json,
            updated_at = NOW();
    """
    
    knowledge_id = str(uuid.uuid4())
    json_str = safe_json_dumps(knowledge_json)
    
    db_client.execute(query, (
        knowledge_id,
        gig_id,
        seller_id if seller_id else None,
        category,
        subcategory,
        json_str
    ))
    
    return "UPDATED" if row else "INSERTED"

def upsert_batch(batch_records: List[Dict[str, Any]]) -> Tuple[int, int, int, int]:
    """
    Upserts a batch of gig knowledge records in a single transactional batch.
    If the batch execution fails, falls back to processing records one-by-one.

    Args:
        batch_records (List[Dict[str, Any]]): List of dicts, each with keys:
            - gig_id
            - seller_id
            - category
            - subcategory
            - knowledge_json

    Returns:
        Tuple[int, int, int, int]: Counts of (inserted, updated, skipped, errors).
    """
    if not batch_records:
        return 0, 0, 0, 0

    gig_ids = [rec["gig_id"] for rec in batch_records]
    
    # Pre-fetch existing records to preserve created_at and calculate metrics
    existing_knowledge_map = {}
    existing_query = "SELECT gig_id, knowledge_json FROM ai.gig_knowledge WHERE gig_id = ANY(%s);"
    try:
        existing_rows = db_client.fetch_all(existing_query, (gig_ids,))
        existing_knowledge_map = {str(row["gig_id"]): row["knowledge_json"] for row in existing_rows}
    except Exception as e:
        logger.warning(f"Failed to fetch existing records for timing preservation: {e}")

    # Preserve timing and update metadata
    for rec in batch_records:
        g_id_str = str(rec["gig_id"])
        knowledge_json = rec["knowledge_json"]
        
        existing_json = existing_knowledge_map.get(g_id_str)
        if existing_json:
            if isinstance(existing_json, str):
                try:
                    existing_json = json.loads(existing_json)
                except:
                    existing_json = None
            if isinstance(existing_json, dict):
                old_created = existing_json.get("embedding_metadata", {}).get("created_at")
                if old_created and "embedding_metadata" in knowledge_json:
                    knowledge_json["embedding_metadata"]["created_at"] = old_created
                    
        if "embedding_metadata" in knowledge_json:
            knowledge_json["embedding_metadata"]["updated_at"] = datetime.now().isoformat()

    query = """
        INSERT INTO ai.gig_knowledge (
            knowledge_id, gig_id, seller_id, category, subcategory, knowledge_json, created_at, updated_at
        )
        VALUES (%s, %s, %s, %s, %s, %s, NOW(), NOW())
        ON CONFLICT (gig_id) DO UPDATE SET
            seller_id = EXCLUDED.seller_id,
            category = EXCLUDED.category,
            subcategory = EXCLUDED.subcategory,
            knowledge_json = EXCLUDED.knowledge_json,
            updated_at = NOW();
    """

    inserted = 0
    updated = 0
    skipped = 0
    errors = 0

    params_list = []
    for rec in batch_records:
        knowledge_id = str(uuid.uuid4())
        json_str = safe_json_dumps(rec["knowledge_json"])
        params_list.append((
            knowledge_id,
            rec["gig_id"],
            rec["seller_id"] if rec["seller_id"] else None,
            rec["category"],
            rec["subcategory"],
            json_str
        ))

    try:
        # Try batch execution
        db_client.execute_many(query, params_list)
        
        # Calculate insert vs update stats
        for rec in batch_records:
            if str(rec["gig_id"]) in existing_knowledge_map:
                updated += 1
            else:
                inserted += 1
                
    except Exception as batch_err:
        logger.warning(f"Batch upsert failed: {batch_err}. Falling back to row-by-row processing.")
        
        # Process records one-by-one to isolate failures
        for rec in batch_records:
            try:
                status = upsert_single(
                    rec["gig_id"],
                    rec["seller_id"],
                    rec["category"],
                    rec["subcategory"],
                    rec["knowledge_json"]
                )
                if status == "INSERTED":
                    inserted += 1
                else:
                    updated += 1
            except Exception as single_err:
                logger.error(f"Failed to upsert gig ID: {rec['gig_id']}. Error: {single_err}", exc_info=True)
                errors += 1

    return inserted, updated, skipped, errors

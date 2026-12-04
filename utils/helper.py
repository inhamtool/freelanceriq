"""
Utility helper functions and logging configuration for Fiverr RAG system.
"""
import logging
import sys
from typing import Any
import json
from decimal import Decimal
from datetime import datetime

def setup_logger(name: str, log_level: str = "INFO") -> logging.Logger:
    """
    Sets up a standardized logger with a clean format.

    Args:
        name (str): Name of the logger, typically __name__.
        log_level (str): Logging level as string (e.g., 'INFO', 'DEBUG').

    Returns:
        logging.Logger: Configured logger instance.
    """
    logger = logging.getLogger(name)
    # Set numeric level
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    logger.setLevel(numeric_level)
    
    # Avoid duplicate handlers if logger is fetched multiple times
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        formatter = logging.Formatter(
            '[%(asctime)s] %(levelname)s [%(name)s:%(lineno)d] - %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
        logger.propagate = False
        
    return logger

class CustomJSONEncoder(json.JSONEncoder):
    """
    Custom JSON encoder to handle types like Decimals and Datetime.
    Converts Decimal to float or int, and datetime to ISO format strings.
    """
    def default(self, obj: Any) -> Any:
        if isinstance(obj, Decimal):
            # Check if it has a decimal part or is integer
            if obj % 1 == 0:
                return int(obj)
            return float(obj)
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

def safe_json_dumps(data: Any) -> str:
    """
    Serialize data to a JSON string using the CustomJSONEncoder.

    Args:
        data (Any): Python structure to serialize.

    Returns:
        str: Serialized JSON string.
    """
    return json.dumps(data, cls=CustomJSONEncoder)

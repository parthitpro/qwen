import os
import redis
from functools import lru_cache

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

@lru_cache()
def get_redis_client():
    return redis.from_url(REDIS_URL, decode_responses=True)

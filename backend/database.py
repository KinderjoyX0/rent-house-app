import os
from dotenv import load_dotenv
from mysql.connector import pooling

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

db_pool = None

def init_pool():
    global db_pool
    if db_pool is None:
        db_pool = pooling.MySQLConnectionPool(
            pool_name="renthouse_pool",
            pool_size=int(os.getenv("DB_POOL_SIZE", 20)),
            pool_reset_session=True,
            host=os.getenv("DB_HOST", "127.0.0.1"),
            port=int(os.getenv("DB_PORT", 3306)),
            database=os.getenv("DB_NAME", "db_penyewaan"),
            user=os.getenv("DB_USER", "app_sewa"),
            password=os.getenv("DB_PASS", ""),
            autocommit=False
        )
    return db_pool

def get_db_connection():
    pool = init_pool()
    return pool.get_connection()
from app.database import engine
from sqlalchemy import text

def force_drop():
    print("Force dropping schema...")
    with engine.connect() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"))
        conn.commit()
    print("Schema dropped and recreated.")

if __name__ == "__main__":
    force_drop()

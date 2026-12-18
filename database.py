from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

db_url =  "postgresql+psycopg2://postgres:1234567890@localhost:5432/inventory_db"
engine = create_engine(db_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
from sqlalchemy import Column, Date, Float, Index, Integer, String, func
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class Product(Base):

    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(40), nullable=False)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False)
    total_price = Column(Float, nullable=True)
    date_added = Column(Date, nullable=True)

Index("uq_products_product_id_lower", func.lower(Product.product_id), unique=True)


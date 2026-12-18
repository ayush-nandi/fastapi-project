from pydantic import BaseModel
from datetime import date

class Product(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    date_added: date

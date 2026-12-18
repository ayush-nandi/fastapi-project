from pydantic import BaseModel
from datetime import date

class Product(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    date_added: date

class ProductResponse(Product):
    id: int
    date_added: date | None
    total_price: float | None = None

    model_config = {"from_attributes": True}

from fastapi import FastAPI
from models import Product

app = FastAPI()

@app.get("/")
def greet():
    return "Welcome to My FastAPI Application!"

products = [
    Product(id=1, name="Product 1", price=10.0, quantity=5, total_price=50.0),
    Product(id=2, name="Product 2", price=15.0, quantity=3, total_price=45.0),
    Product(id=3, name="Product 3", price=7.0, quantity=10, total_price=70.0),
    Product(id=4, name="Product 4", price=20.0, quantity=2, total_price=40.0),
]

@app.get("/products")
def get_products():
    return products

@app.get("/product/{id}")
def get_by_id(id: int):
    for product in products:
        if product.id == id:
            return product
    return {"error": "Product not found"}

@app.post("/product")
def add_product(product: Product):
    products.append(product)
    return product

@app.put("/product/{id}")
def update_product(id: int, updated_product: Product):
    for i in range(len(products)):
        if products[i].id == id:
            products[i] = updated_product
            return updated_product
    return {"error": "Product not found"}

@app.delete("/product/{id}")
def delete_product(id: int):
    for i in range(len(products)):
        if products[i].id == id:
            products.pop(i)
            return "Product deleted successfully"
    return {"error": "Product not found"}


from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.responses import Response
from models import Product, ProductResponse
from database import SessionLocal, engine
import database_models
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

database_models.Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def greet():
    return "Welcome to My FastAPI Application!"

@app.get("/products", response_model=list[ProductResponse])
def get_products(db: Session = Depends(get_db)):
    db_products = (
        db.query(database_models.Product)
        .order_by(
            database_models.Product.date_added.desc().nulls_last(),
            database_models.Product.id.desc(),
        )
        .all()
    )
    return db_products

@app.get("/product/{id}", response_model=ProductResponse)
def get_by_id(id: int, db: Session = Depends(get_db)):
    db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return db_product

@app.post("/product", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def add_product(product: Product, db: Session = Depends(get_db)):
    db_product = database_models.Product(
        **product.model_dump(),
        total_price=product.price * product.quantity,
    )
    db.add(db_product)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with this product ID already exists",
        ) from error
    db.refresh(db_product)
    return db_product

@app.put("/product/{id}", response_model=ProductResponse)
def update_product(id: int, updated_product: Product, db: Session = Depends(get_db)):
    db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    for field, value in updated_product.model_dump().items():
        setattr(db_product, field, value)
    db_product.total_price = updated_product.price * updated_product.quantity
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with this product ID already exists",
        ) from error
    db.refresh(db_product)
    return db_product

@app.delete("/product/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(id: int, db: Session = Depends(get_db)):
    db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    db.delete(db_product)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


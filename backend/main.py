from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel

import models
from models import SessionLocal, engine
from auth import verify_jwt, require_catalog_admin

app = FastAPI(title="Catalog Management API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Pydantic models for request/response
class CatalogBase(BaseModel):
    name: str
    description: str | None = None


class CatalogCreate(CatalogBase):
    pass


class CatalogResponse(CatalogBase):
    id: int

    class Config:
        from_attributes = True


class CategoryBase(BaseModel):
    name: str
    description: str | None = None


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True


class ProductBase(BaseModel):
    name: str
    description: str | None = None
    price: float
    category_id: int
    catalog_id: int


class ProductCreate(ProductBase):
    pass


class ProductResponse(ProductBase):
    id: int

    class Config:
        from_attributes = True


@app.get("/health")
def health():
    return {"status": "ok"}


# --- Public Endpoints ---
@app.get("/catalogs", response_model=List[CatalogResponse])
def get_catalogs(db: Session = Depends(get_db)):
    return db.query(models.Catalog).all()


@app.get("/catalogs/{catalog_id}", response_model=CatalogResponse)
def get_catalog(catalog_id: int, db: Session = Depends(get_db)):
    catalog = db.query(models.Catalog).filter(models.Catalog.id == catalog_id).first()
    if catalog is None:
        raise HTTPException(status_code=404, detail="Catalog not found")
    return catalog


@app.get("/products", response_model=List[ProductResponse])
def get_products(db: Session = Depends(get_db)):
    return db.query(models.Product).all()


@app.get("/categories", response_model=List[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).all()


# --- Protected Endpoints ---


# Catalogs
@app.post(
    "/catalogs",
    response_model=CatalogResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def create_catalog(catalog: CatalogCreate, db: Session = Depends(get_db)):
    db_catalog = models.Catalog(**catalog.model_dump())
    db.add(db_catalog)
    db.commit()
    db.refresh(db_catalog)
    return db_catalog


@app.put(
    "/catalogs/{catalog_id}",
    response_model=CatalogResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def update_catalog(
    catalog_id: int, catalog: CatalogCreate, db: Session = Depends(get_db)
):
    db_catalog = (
        db.query(models.Catalog).filter(models.Catalog.id == catalog_id).first()
    )
    if db_catalog is None:
        raise HTTPException(status_code=404, detail="Catalog not found")
    for key, value in catalog.model_dump().items():
        setattr(db_catalog, key, value)
    db.commit()
    db.refresh(db_catalog)
    return db_catalog


@app.delete("/catalogs/{catalog_id}", dependencies=[Depends(require_catalog_admin)])
def delete_catalog(catalog_id: int, db: Session = Depends(get_db)):
    db_catalog = (
        db.query(models.Catalog).filter(models.Catalog.id == catalog_id).first()
    )
    if db_catalog is None:
        raise HTTPException(status_code=404, detail="Catalog not found")
    db.delete(db_catalog)
    db.commit()
    return {"ok": True}


# Products
@app.post(
    "/products",
    response_model=ProductResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    db_product = models.Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


@app.put(
    "/products/{product_id}",
    response_model=ProductResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def update_product(
    product_id: int, product: ProductCreate, db: Session = Depends(get_db)
):
    db_product = (
        db.query(models.Product).filter(models.Product.id == product_id).first()
    )
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in product.model_dump().items():
        setattr(db_product, key, value)
    db.commit()
    db.refresh(db_product)
    return db_product


@app.delete("/products/{product_id}", dependencies=[Depends(require_catalog_admin)])
def delete_product(product_id: int, db: Session = Depends(get_db)):
    db_product = (
        db.query(models.Product).filter(models.Product.id == product_id).first()
    )
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(db_product)
    db.commit()
    return {"ok": True}


# Categories
@app.post(
    "/categories",
    response_model=CategoryResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def create_category(category: CategoryCreate, db: Session = Depends(get_db)):
    db_category = models.Category(**category.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


@app.put(
    "/categories/{category_id}",
    response_model=CategoryResponse,
    dependencies=[Depends(require_catalog_admin)],
)
def update_category(
    category_id: int, category: CategoryCreate, db: Session = Depends(get_db)
):
    db_category = (
        db.query(models.Category).filter(models.Category.id == category_id).first()
    )
    if db_category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    for key, value in category.model_dump().items():
        setattr(db_category, key, value)
    db.commit()
    db.refresh(db_category)
    return db_category


@app.delete("/categories/{category_id}", dependencies=[Depends(require_catalog_admin)])
def delete_category(category_id: int, db: Session = Depends(get_db)):
    db_category = (
        db.query(models.Category).filter(models.Category.id == category_id).first()
    )
    if db_category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(db_category)
    db.commit()
    return {"ok": True}

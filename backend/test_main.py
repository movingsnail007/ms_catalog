import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from main import app, get_db
from models import Base
from auth import verify_jwt

SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


def override_verify_jwt():
    return {"realm_access": {"roles": ["catalog-admin"]}}


app.dependency_overrides[get_db] = override_get_db
app.dependency_overrides[verify_jwt] = override_verify_jwt

client = TestClient(app)


@pytest.fixture(autouse=True)
def run_around_tests():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_and_get_catalog():
    response = client.post(
        "/catalogs",
        json={"name": "Test Catalog", "description": "Test Desc"},
        headers={"Authorization": "Bearer fake"},
    )
    assert response.status_code == 200
    catalog = response.json()
    assert catalog["name"] == "Test Catalog"
    assert catalog["id"] == 1

    response = client.get("/catalogs")
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_create_category():
    response = client.post(
        "/categories",
        json={"name": "Test Category", "description": "Desc"},
        headers={"Authorization": "Bearer fake"},
    )
    assert response.status_code == 200
    assert response.json()["name"] == "Test Category"


def test_create_product():
    # Setup catalog and category
    client.post(
        "/catalogs", json={"name": "Cat"}, headers={"Authorization": "Bearer fake"}
    )
    client.post(
        "/categories", json={"name": "Categ"}, headers={"Authorization": "Bearer fake"}
    )

    response = client.post(
        "/products",
        json={
            "name": "Test Product",
            "description": "Desc",
            "price": 10.5,
            "catalog_id": 1,
            "category_id": 1,
        },
        headers={"Authorization": "Bearer fake"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Test Product"


def test_public_access_no_auth():
    response = client.get("/catalogs")
    assert response.status_code == 200

    response = client.get("/products")
    assert response.status_code == 200


def test_protected_access_without_token():
    app.dependency_overrides.pop(
        verify_jwt, None
    )  # Remove override to test real auth flow failure
    response = client.post("/catalogs", json={"name": "Fail"})
    assert response.status_code == 401  # Unauthorized because no token

    app.dependency_overrides[verify_jwt] = override_verify_jwt  # Restore override

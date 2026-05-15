"""MotoElite Backend API tests"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://motoelite-my.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@motoelite.my"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_token(session):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.text}"
    data = r.json()
    assert data["role"] == "admin"
    assert "token" in data
    return data["token"]


@pytest.fixture(scope="module")
def auth_session(session, admin_token):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "Authorization": f"Bearer {admin_token}"})
    return s


# ---- Public motorcycle listing ----
class TestMotorcycleListing:
    def test_list_all(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles")
        assert r.status_code == 200
        bikes = r.json()
        assert isinstance(bikes, list)
        assert len(bikes) >= 15, f"Expected ~15 seeded bikes, got {len(bikes)}"

    def test_filter_below_250cc(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles", params={"category": "below_250cc"})
        assert r.status_code == 200
        for b in r.json():
            assert b["category"] == "below_250cc"

    def test_filter_above_250cc(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles", params={"category": "above_250cc"})
        assert r.status_code == 200
        for b in r.json():
            assert b["category"] == "above_250cc"

    def test_filter_electric(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles", params={"category": "electric"})
        assert r.status_code == 200
        bikes = r.json()
        assert len(bikes) > 0
        for b in bikes:
            assert b["category"] == "electric"

    def test_filter_brand_search_price(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles", params={"brand": "Yamaha"})
        assert r.status_code == 200
        for b in r.json(): assert b["brand"] == "Yamaha"

        r = session.get(f"{BASE_URL}/api/motorcycles", params={"search": "Honda"})
        assert r.status_code == 200

        r = session.get(f"{BASE_URL}/api/motorcycles", params={"min_price": 10000, "max_price": 20000})
        assert r.status_code == 200
        for b in r.json():
            assert 10000 <= b["cash_price"] <= 20000

        r = session.get(f"{BASE_URL}/api/motorcycles", params={"featured": True})
        assert r.status_code == 200
        for b in r.json(): assert b["is_featured"] is True

        r = session.get(f"{BASE_URL}/api/motorcycles", params={"promotion": True})
        assert r.status_code == 200
        for b in r.json(): assert b["is_promotion"] is True

    def test_brands(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles/brands")
        assert r.status_code == 200
        brands = r.json()
        assert isinstance(brands, list)
        assert "Yamaha" in brands

        r2 = session.get(f"{BASE_URL}/api/motorcycles/brands", params={"category": "electric"})
        assert r2.status_code == 200

    def test_get_one(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles")
        bike_id = r.json()[0]["id"]
        r2 = session.get(f"{BASE_URL}/api/motorcycles/{bike_id}")
        assert r2.status_code == 200
        assert r2.json()["id"] == bike_id

    def test_get_not_found(self, session):
        r = session.get(f"{BASE_URL}/api/motorcycles/nonexistent-id")
        assert r.status_code == 404


# ---- Auth ----
class TestAuth:
    def test_login_invalid(self, session):
        r = session.post(f"{BASE_URL}/api/auth/login", json={"email": "x@x.com", "password": "wrong"})
        assert r.status_code == 401

    def test_me_no_token(self, session):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL
        assert r.json()["role"] == "admin"


# ---- Admin CRUD ----
class TestAdminCRUD:
    payload = {
        "name": "TEST_Bike", "brand": "TestBrand", "category": "below_250cc", "type": "naked",
        "engine_cc": 150, "cash_price": 9999, "monthly_installment": 180,
        "description": "Test bike", "colors": ["Hitam"], "images": [], "primary_image": None,
    }

    def test_create_requires_auth(self):
        r = requests.post(f"{BASE_URL}/api/motorcycles", json=self.payload)
        assert r.status_code in (401, 403)

    def test_full_crud_cycle(self, auth_session, session):
        # CREATE
        r = auth_session.post(f"{BASE_URL}/api/motorcycles", json=self.payload)
        assert r.status_code == 200, f"Create failed: {r.text}"
        bike = r.json()
        bike_id = bike["id"]
        assert bike["name"] == "TEST_Bike"

        # GET verify
        rg = session.get(f"{BASE_URL}/api/motorcycles/{bike_id}")
        assert rg.status_code == 200
        assert rg.json()["brand"] == "TestBrand"

        # UPDATE
        upd = {**self.payload, "name": "TEST_Bike_Updated", "cash_price": 11111}
        ru = auth_session.put(f"{BASE_URL}/api/motorcycles/{bike_id}", json=upd)
        assert ru.status_code == 200
        assert ru.json()["name"] == "TEST_Bike_Updated"

        # GET verify update
        rg2 = session.get(f"{BASE_URL}/api/motorcycles/{bike_id}")
        assert rg2.json()["cash_price"] == 11111

        # DELETE
        rd = auth_session.delete(f"{BASE_URL}/api/motorcycles/{bike_id}")
        assert rd.status_code == 200

        # GET verify delete
        rg3 = session.get(f"{BASE_URL}/api/motorcycles/{bike_id}")
        assert rg3.status_code == 404

    def test_update_requires_auth(self):
        r = requests.put(f"{BASE_URL}/api/motorcycles/x", json=self.payload)
        assert r.status_code in (401, 403)

    def test_delete_requires_auth(self):
        r = requests.delete(f"{BASE_URL}/api/motorcycles/x")
        assert r.status_code in (401, 403)

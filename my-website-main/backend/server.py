from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import bcrypt
import jwt
import requests
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Query, Header
from fastapi.responses import Response as FastAPIResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict

# ---------- Config ----------
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
APP_NAME = os.environ.get("APP_NAME", "motoelite")
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

storage_key: Optional[str] = None

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ---------- Models ----------
class LoginInput(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str

class MotorcycleIn(BaseModel):
    name: str
    brand: str
    category: str  # below_250cc | above_250cc | electric
    type: str  # sportbike | naked | scooter | touring | adventure | superbike | electric
    images: List[str] = []
    primary_image: Optional[str] = None
    engine_cc: int = 0
    horsepower: str = ""
    fuel_tank: str = ""
    transmission: str = ""
    seat_height: str = ""
    weight: str = ""
    abs: str = ""
    colors: List[str] = []
    cash_price: float = 0
    monthly_installment: float = 0
    is_featured: bool = False
    is_promotion: bool = False
    description: str = ""

class Motorcycle(MotorcycleIn):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    views_count: int = 0
    wa_clicks_count: int = 0

# ---------- Auth helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=8), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user

# ---------- Storage helpers ----------
def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ---------- Auth routes ----------
@api_router.post("/auth/login")
async def login(payload: LoginInput, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email atau kata laluan salah")
    token = create_access_token(user["id"], user["email"])
    response.set_cookie(key="access_token", value=token, httponly=True, secure=True, samesite="none", max_age=28800, path="/")
    return {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"], "token": token}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ---------- Motorcycle routes ----------
@api_router.get("/motorcycles")
async def list_motorcycles(
    category: Optional[str] = None,
    brand: Optional[str] = None,
    type: Optional[str] = None,
    min_cc: Optional[int] = None,
    max_cc: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    search: Optional[str] = None,
    featured: Optional[bool] = None,
    promotion: Optional[bool] = None,
):
    query = {}
    if category: query["category"] = category
    if brand: query["brand"] = brand
    if type: query["type"] = type
    if min_cc is not None or max_cc is not None:
        cc_q = {}
        if min_cc is not None: cc_q["$gte"] = min_cc
        if max_cc is not None: cc_q["$lte"] = max_cc
        query["engine_cc"] = cc_q
    if min_price is not None or max_price is not None:
        p_q = {}
        if min_price is not None: p_q["$gte"] = min_price
        if max_price is not None: p_q["$lte"] = max_price
        query["cash_price"] = p_q
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}},
        ]
    if featured is not None: query["is_featured"] = featured
    if promotion is not None: query["is_promotion"] = promotion

    bikes = await db.motorcycles.find(query, {"_id": 0}).to_list(1000)
    return bikes

@api_router.get("/motorcycles/brands")
async def list_brands(category: Optional[str] = None):
    query = {}
    if category: query["category"] = category
    brands = await db.motorcycles.distinct("brand", query)
    return sorted(brands)

@api_router.get("/motorcycles/{bike_id}")
async def get_motorcycle(bike_id: str):
    bike = await db.motorcycles.find_one({"id": bike_id}, {"_id": 0})
    if not bike:
        raise HTTPException(status_code=404, detail="Motorcycle not found")
    return bike

@api_router.post("/motorcycles", dependencies=[Depends(require_admin)])
async def create_motorcycle(payload: MotorcycleIn):
    bike = Motorcycle(**payload.model_dump())
    doc = bike.model_dump()
    await db.motorcycles.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/motorcycles/{bike_id}", dependencies=[Depends(require_admin)])
async def update_motorcycle(bike_id: str, payload: MotorcycleIn):
    result = await db.motorcycles.update_one({"id": bike_id}, {"$set": payload.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Motorcycle not found")
    updated = await db.motorcycles.find_one({"id": bike_id}, {"_id": 0})
    return updated

@api_router.delete("/motorcycles/{bike_id}", dependencies=[Depends(require_admin)])
async def delete_motorcycle(bike_id: str):
    result = await db.motorcycles.delete_one({"id": bike_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Motorcycle not found")
    return {"ok": True}

@api_router.post("/motorcycles/{bike_id}/track-view")
async def track_view(bike_id: str):
    result = await db.motorcycles.update_one({"id": bike_id}, {"$inc": {"views_count": 1}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Motorcycle not found")
    return {"ok": True}

@api_router.post("/motorcycles/{bike_id}/track-wa-click")
async def track_wa_click(bike_id: str):
    result = await db.motorcycles.update_one({"id": bike_id}, {"$inc": {"wa_clicks_count": 1}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Motorcycle not found")
    return {"ok": True}

# ---------- Upload routes ----------
@api_router.post("/upload", dependencies=[Depends(require_admin)])
async def upload_file(file: UploadFile = File(...)):
    ext = (file.filename or "img.jpg").split(".")[-1].lower()
    fid = str(uuid.uuid4())
    path = f"{APP_NAME}/motorcycles/{fid}.{ext}"
    data = await file.read()
    content_type = file.content_type or "image/jpeg"
    result = put_object(path, data, content_type)
    await db.files.insert_one({
        "id": fid,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", 0),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"id": fid, "path": result["path"], "url": f"/api/files/{result['path']}"}

@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    data, content_type = get_object(path)
    return FastAPIResponse(content=data, media_type=record.get("content_type", content_type))

# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"message": "MotoElite API"}

# ---------- Sample Data ----------
SAMPLE_MOTORCYCLES = [
    # ===== Below 250cc =====
    {
        "name": "Y15ZR V2", "brand": "Yamaha", "category": "below_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85",
            "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85",
        ],
        "engine_cc": 150, "horsepower": "15.4 hp @ 8,500 rpm", "fuel_tank": "4.2 L",
        "transmission": "5-Speed Manual", "seat_height": "785 mm", "weight": "118 kg",
        "abs": "Single Channel ABS", "colors": ["Hitam", "Biru", "Merah"],
        "cash_price": 8868, "monthly_installment": 165, "is_featured": True, "is_promotion": False,
        "description": "Motosikal kapcai berprestasi tinggi dengan reka bentuk sporty.",
    },
    {
        "name": "RS150R", "brand": "Honda", "category": "below_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 150, "horsepower": "16.0 hp @ 9,000 rpm", "fuel_tank": "4.5 L",
        "transmission": "6-Speed Manual", "seat_height": "778 mm", "weight": "119 kg",
        "abs": "ABS", "colors": ["Hitam", "Putih", "Merah"],
        "cash_price": 8999, "monthly_installment": 168, "is_featured": True, "is_promotion": True,
        "description": "Underbone sport dengan enjin DOHC.",
    },
    {
        "name": "Kriss 110", "brand": "Modenas", "category": "below_250cc", "type": "scooter",
        "primary_image": "https://images.unsplash.com/photo-1599179110897-2e0afe4a8b35?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1599179110897-2e0afe4a8b35?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 110, "horsepower": "8.5 hp @ 7,500 rpm", "fuel_tank": "4.0 L",
        "transmission": "4-Speed Manual", "seat_height": "770 mm", "weight": "98 kg",
        "abs": "Drum Brake", "colors": ["Biru", "Merah"],
        "cash_price": 4499, "monthly_installment": 85, "is_featured": False, "is_promotion": False,
        "description": "Kapcai mampu milik untuk kegunaan harian.",
    },
    {
        "name": "VF3i 185", "brand": "SYM", "category": "below_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1609630875171-b1321377ee65?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1609630875171-b1321377ee65?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 183, "horsepower": "18.5 hp @ 8,000 rpm", "fuel_tank": "5.5 L",
        "transmission": "6-Speed Manual", "seat_height": "780 mm", "weight": "128 kg",
        "abs": "ABS", "colors": ["Hitam", "Merah", "Putih"],
        "cash_price": 9588, "monthly_installment": 178, "is_featured": False, "is_promotion": True,
        "description": "Underbone enjin terbesar dalam kelasnya.",
    },
    {
        "name": "RFS150i", "brand": "Benelli", "category": "below_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1611241443322-b5c8aaf2d97e?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1611241443322-b5c8aaf2d97e?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 150, "horsepower": "15.0 hp @ 9,000 rpm", "fuel_tank": "4.5 L",
        "transmission": "5-Speed Manual", "seat_height": "780 mm", "weight": "115 kg",
        "abs": "ABS", "colors": ["Hijau", "Hitam"],
        "cash_price": 8688, "monthly_installment": 160, "is_featured": False, "is_promotion": False,
        "description": "Reka bentuk Itali dengan sentuhan agresif.",
    },
    # ===== 250cc and Above =====
    {
        "name": "YZF-R15 V4", "brand": "Yamaha", "category": "above_250cc", "type": "sportbike",
        "primary_image": "https://images.unsplash.com/photo-1558981852-426c6c22a060?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1558981852-426c6c22a060?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85",
            "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85",
        ],
        "engine_cc": 155, "horsepower": "18.4 hp @ 10,000 rpm", "fuel_tank": "11 L",
        "transmission": "6-Speed Manual", "seat_height": "815 mm", "weight": "141 kg",
        "abs": "Dual Channel ABS", "colors": ["Biru Yamaha", "Hitam", "MotoGP Edition"],
        "cash_price": 13388, "monthly_installment": 248, "is_featured": True, "is_promotion": False,
        "description": "Supersport gaya MotoGP untuk pengendara muda.",
    },
    {
        "name": "CBR250RR", "brand": "Honda", "category": "above_250cc", "type": "sportbike",
        "primary_image": "https://images.unsplash.com/photo-1547549082-6bc09f2049ae?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1547549082-6bc09f2049ae?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 249, "horsepower": "38.0 hp @ 12,500 rpm", "fuel_tank": "14.5 L",
        "transmission": "6-Speed Manual", "seat_height": "790 mm", "weight": "168 kg",
        "abs": "Dual Channel ABS", "colors": ["Tricolor", "Hitam Matte", "Merah"],
        "cash_price": 25999, "monthly_installment": 478, "is_featured": True, "is_promotion": True,
        "description": "Sportbike twin-cylinder premium dengan teknologi balap.",
    },
    {
        "name": "250NK", "brand": "CFMOTO", "category": "above_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 249, "horsepower": "27.5 hp @ 9,000 rpm", "fuel_tank": "13 L",
        "transmission": "6-Speed Manual", "seat_height": "780 mm", "weight": "151 kg",
        "abs": "Dual Channel ABS", "colors": ["Hitam Nardo", "Putih", "Kelabu"],
        "cash_price": 15888, "monthly_installment": 295, "is_featured": False, "is_promotion": False,
        "description": "Naked streetfighter agresif buatan China.",
    },
    {
        "name": "MT-25", "brand": "Yamaha", "category": "above_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1606147463842-9bbc0c2f4cee?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1606147463842-9bbc0c2f4cee?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 249, "horsepower": "35.5 hp @ 12,000 rpm", "fuel_tank": "14 L",
        "transmission": "6-Speed Manual", "seat_height": "780 mm", "weight": "166 kg",
        "abs": "Dual Channel ABS", "colors": ["Hitam Cyan", "Biru Yamaha"],
        "cash_price": 21500, "monthly_installment": 398, "is_featured": False, "is_promotion": True,
        "description": "Naked sport twin-cylinder yang lincah.",
    },
    {
        "name": "CB650R", "brand": "Honda", "category": "above_250cc", "type": "naked",
        "primary_image": "https://images.unsplash.com/photo-1635073908681-b4dfb1e3c9a3?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1635073908681-b4dfb1e3c9a3?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 649, "horsepower": "94.0 hp @ 12,000 rpm", "fuel_tank": "15.4 L",
        "transmission": "6-Speed Manual", "seat_height": "810 mm", "weight": "202 kg",
        "abs": "Dual Channel ABS", "colors": ["Hitam Mat", "Merah Honda"],
        "cash_price": 45999, "monthly_installment": 850, "is_featured": True, "is_promotion": False,
        "description": "Neo Sports Cafe dengan enjin 4-silinder yang berkuasa.",
    },
    {
        "name": "302R", "brand": "Benelli", "category": "above_250cc", "type": "sportbike",
        "primary_image": "https://images.unsplash.com/photo-1571068316344-75bc76f77890?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1571068316344-75bc76f77890?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 300, "horsepower": "38.0 hp @ 11,500 rpm", "fuel_tank": "14 L",
        "transmission": "6-Speed Manual", "seat_height": "795 mm", "weight": "183 kg",
        "abs": "Dual Channel ABS", "colors": ["Putih", "Merah Italia"],
        "cash_price": 22999, "monthly_installment": 425, "is_featured": False, "is_promotion": False,
        "description": "Twin-sport buatan Itali pada harga yang berbaloi.",
    },
    # ===== Electric =====
    {
        "name": "AE8 S", "brand": "Zeeho", "category": "electric", "type": "electric",
        "primary_image": "https://images.unsplash.com/photo-1558981859-30b1d3a40c8b?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1558981859-30b1d3a40c8b?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 0, "horsepower": "10 kW (Setara 125cc)", "fuel_tank": "Bateri 75V 40Ah",
        "transmission": "Direct Drive", "seat_height": "760 mm", "weight": "112 kg",
        "abs": "CBS", "colors": ["Putih", "Hitam", "Kelabu"],
        "cash_price": 13888, "monthly_installment": 258, "is_featured": True, "is_promotion": True,
        "description": "Skuter elektrik premium dari subsidiari CFMOTO.",
    },
    {
        "name": "Cyber", "brand": "Zeeho", "category": "electric", "type": "electric",
        "primary_image": "https://images.unsplash.com/photo-1609630875171-b1321377ee65?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1609630875171-b1321377ee65?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 0, "horsepower": "6.2 kW", "fuel_tank": "Bateri Boleh Tukar",
        "transmission": "Direct Drive", "seat_height": "750 mm", "weight": "95 kg",
        "abs": "CBS", "colors": ["Putih", "Hitam"],
        "cash_price": 9888, "monthly_installment": 185, "is_featured": False, "is_promotion": False,
        "description": "Skuter elektrik bandar yang ringan dan stylish.",
    },
    {
        "name": "Voltguard", "brand": "Yadea", "category": "electric", "type": "electric",
        "primary_image": "https://images.unsplash.com/photo-1612278675615-7b093b07772d?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1612278675615-7b093b07772d?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 0, "horsepower": "3 kW", "fuel_tank": "Bateri Litium 72V",
        "transmission": "Direct Drive", "seat_height": "740 mm", "weight": "85 kg",
        "abs": "Drum", "colors": ["Putih", "Hitam", "Merah"],
        "cash_price": 6888, "monthly_installment": 128, "is_featured": False, "is_promotion": True,
        "description": "Skuter elektrik mampu milik untuk komuting harian.",
    },
    {
        "name": "EV1", "brand": "QJMOTOR", "category": "electric", "type": "electric",
        "primary_image": "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85",
        "images": ["https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85"],
        "engine_cc": 0, "horsepower": "7.5 kW", "fuel_tank": "Bateri 72V 60Ah",
        "transmission": "Direct Drive", "seat_height": "760 mm", "weight": "108 kg",
        "abs": "CBS", "colors": ["Hitam", "Putih"],
        "cash_price": 10888, "monthly_installment": 202, "is_featured": True, "is_promotion": False,
        "description": "Skuter elektrik berkuasa dengan jangkauan jauh.",
    },
]

# ---------- Startup ----------
@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.motorcycles.create_index("id", unique=True)
    await db.motorcycles.create_index("category")
    await db.motorcycles.create_index("brand")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@motoelite.my").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin MotoElite",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    # Seed motorcycles
    count = await db.motorcycles.count_documents({})
    if count == 0:
        docs = []
        for m in SAMPLE_MOTORCYCLES:
            bike = Motorcycle(**m)
            docs.append(bike.model_dump())
        await db.motorcycles.insert_many(docs)
        logger.info(f"Seeded {len(docs)} motorcycles")

    # Init storage (non-blocking)
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.warning(f"Storage init failed (will retry on first upload): {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

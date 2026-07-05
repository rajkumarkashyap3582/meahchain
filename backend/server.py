from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
import string
import hmac
import hashlib
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Any
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# ============================================================
# CONFIG
# ============================================================
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXP_HOURS = 24 * 7

ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@example.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'Admin@123')

RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
OTP_DEV_MODE = os.environ.get('OTP_DEV_MODE', 'true').lower() == 'true'

security = HTTPBearer(auto_error=False)

app = FastAPI(title="Course Platform API")
api_router = APIRouter(prefix="/api")


# ============================================================
# HELPERS
# ============================================================
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(payload: dict) -> str:
    data = payload.copy()
    data['exp'] = datetime.now(timezone.utc) + timedelta(hours=JWT_EXP_HOURS)
    return jwt.encode(data, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except Exception:
        return None

def gen_otp() -> str:
    return ''.join(random.choices(string.digits, k=6))

def gen_id() -> str:
    return str(uuid.uuid4())

def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop('_id', None)
    return doc

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if not payload or payload.get('role') != 'student':
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    if not user or user.get('blocked'):
        raise HTTPException(status_code=401, detail="User not found or blocked")
    return user

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if not payload or payload.get('role') != 'admin':
        raise HTTPException(status_code=401, detail="Admin only")
    admin = await db.admins.find_one({"id": payload['sub']}, {"_id": 0})
    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")
    return admin


# ============================================================
# MODELS
# ============================================================
class RegisterRequest(BaseModel):
    full_name: str
    mobile: str
    email: EmailStr
    password: str
    confirm_password: str

class OtpVerifyRequest(BaseModel):
    user_id: str
    email_otp: str
    mobile_otp: str

class LoginRequest(BaseModel):
    identifier: str  # email or mobile
    password: str
    remember_me: Optional[bool] = False

class ForgotRequest(BaseModel):
    identifier: str

class ResetRequest(BaseModel):
    user_id: str
    otp: str
    new_password: str

class AdminLoginRequest(BaseModel):
    email: str
    password: str

class CourseIn(BaseModel):
    title: str
    slug: Optional[str] = None
    short_description: str
    description: str
    price: float
    original_price: Optional[float] = 0
    thumbnail: str
    banner: Optional[str] = ""
    demo_video: Optional[str] = ""
    category_id: Optional[str] = ""
    instructor_name: Optional[str] = "Instructor"
    instructor_bio: Optional[str] = ""
    instructor_avatar: Optional[str] = ""
    benefits: Optional[List[str]] = []
    curriculum_summary: Optional[str] = ""
    published: Optional[bool] = True

class VideoIn(BaseModel):
    course_id: str
    title: str
    description: Optional[str] = ""
    video_url: str
    duration: Optional[str] = "10:00"
    order: Optional[int] = 0
    download_enabled: Optional[bool] = False
    is_free_preview: Optional[bool] = False

class ProgressUpdate(BaseModel):
    video_id: str
    watched_seconds: float
    completed: Optional[bool] = False

class PaymentOrderRequest(BaseModel):
    course_id: str

class PaymentVerifyRequest(BaseModel):
    course_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: Optional[str] = ""

class SettingsUpdate(BaseModel):
    site_name: Optional[str] = None
    site_logo: Optional[str] = None
    site_favicon: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_address: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[str] = None
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    razorpay_key_id: Optional[str] = None
    razorpay_key_secret: Optional[str] = None
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    theme_accent: Optional[str] = None

class CategoryIn(BaseModel):
    name: str
    slug: Optional[str] = None


# ============================================================
# AUTH ROUTES
# ============================================================
@api_router.post("/auth/register")
async def register(payload: RegisterRequest):
    if payload.password != payload.confirm_password:
        raise HTTPException(400, "Passwords do not match")
    if len(payload.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    if await db.users.find_one({"email": payload.email.lower()}):
        raise HTTPException(400, "Email already registered")
    if await db.users.find_one({"mobile": payload.mobile}):
        raise HTTPException(400, "Mobile already registered")

    user_id = gen_id()
    email_otp = gen_otp()
    mobile_otp = gen_otp()
    now = datetime.now(timezone.utc).isoformat()

    user_doc = {
        "id": user_id,
        "full_name": payload.full_name,
        "email": payload.email.lower(),
        "mobile": payload.mobile,
        "password": hash_password(payload.password),
        "email_verified": False,
        "mobile_verified": False,
        "blocked": False,
        "role": "student",
        "created_at": now,
    }
    await db.users.insert_one(user_doc)
    await db.otp_verifications.insert_one({
        "id": gen_id(),
        "user_id": user_id,
        "email_otp": email_otp,
        "mobile_otp": mobile_otp,
        "purpose": "signup",
        "created_at": now,
    })

    resp = {"user_id": user_id, "message": "OTP sent to email & mobile"}
    if OTP_DEV_MODE:
        resp["dev_email_otp"] = email_otp
        resp["dev_mobile_otp"] = mobile_otp
    return resp

@api_router.post("/auth/verify-otp")
async def verify_otp(payload: OtpVerifyRequest):
    rec = await db.otp_verifications.find_one(
        {"user_id": payload.user_id, "purpose": "signup"}, {"_id": 0}
    )
    if not rec:
        raise HTTPException(400, "OTP not found or expired")
    if rec['email_otp'] != payload.email_otp:
        raise HTTPException(400, "Invalid email OTP")
    if rec['mobile_otp'] != payload.mobile_otp:
        raise HTTPException(400, "Invalid mobile OTP")

    await db.users.update_one(
        {"id": payload.user_id},
        {"$set": {"email_verified": True, "mobile_verified": True}}
    )
    await db.otp_verifications.delete_many({"user_id": payload.user_id, "purpose": "signup"})
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0, "password": 0})
    token = create_token({"sub": payload.user_id, "role": "student"})
    return {"token": token, "user": user, "message": "Verified successfully"}

@api_router.post("/auth/login")
async def login(payload: LoginRequest):
    user = await db.users.find_one({
        "$or": [
            {"email": payload.identifier.lower()},
            {"mobile": payload.identifier}
        ]
    }, {"_id": 0})
    if not user:
        raise HTTPException(401, "Invalid credentials")
    if user.get('blocked'):
        raise HTTPException(403, "Account is blocked")
    if not verify_password(payload.password, user['password']):
        raise HTTPException(401, "Invalid credentials")
    if not user.get('email_verified'):
        raise HTTPException(403, "Please verify your account first")
    token = create_token({"sub": user['id'], "role": "student"})
    user.pop('password', None)
    return {"token": token, "user": user}

@api_router.post("/auth/forgot-password")
async def forgot_password(payload: ForgotRequest):
    user = await db.users.find_one({
        "$or": [
            {"email": payload.identifier.lower()},
            {"mobile": payload.identifier}
        ]
    }, {"_id": 0})
    if not user:
        raise HTTPException(404, "Account not found")
    otp = gen_otp()
    await db.otp_verifications.insert_one({
        "id": gen_id(),
        "user_id": user['id'],
        "email_otp": otp,
        "mobile_otp": otp,
        "purpose": "reset",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    resp = {"user_id": user['id'], "message": "Reset OTP sent"}
    if OTP_DEV_MODE:
        resp["dev_otp"] = otp
    return resp

@api_router.post("/auth/reset-password")
async def reset_password(payload: ResetRequest):
    rec = await db.otp_verifications.find_one(
        {"user_id": payload.user_id, "purpose": "reset"}, {"_id": 0}
    )
    if not rec or rec['email_otp'] != payload.otp:
        raise HTTPException(400, "Invalid OTP")
    if len(payload.new_password) < 6:
        raise HTTPException(400, "Password too short")
    await db.users.update_one(
        {"id": payload.user_id},
        {"$set": {"password": hash_password(payload.new_password)}}
    )
    await db.otp_verifications.delete_many({"user_id": payload.user_id, "purpose": "reset"})
    return {"message": "Password reset successful"}

@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    user.pop('password', None)
    return user


# ============================================================
# ADMIN AUTH
# ============================================================
@api_router.post("/admin/login")
async def admin_login(payload: AdminLoginRequest):
    admin = await db.admins.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not admin or not verify_password(payload.password, admin['password']):
        raise HTTPException(401, "Invalid admin credentials")
    token = create_token({"sub": admin['id'], "role": "admin"})
    admin.pop('password', None)
    return {"token": token, "admin": admin}

@api_router.get("/admin/me")
async def admin_me(admin=Depends(get_current_admin)):
    admin.pop('password', None)
    return admin


# ============================================================
# PUBLIC - COURSES
# ============================================================
@api_router.get("/courses")
async def list_courses():
    courses = await db.courses.find({"published": True}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return courses

@api_router.get("/courses/{course_id}")
async def get_course(course_id: str):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(404, "Course not found")
    videos = await db.videos.find({"course_id": course_id}, {"_id": 0}).sort("order", 1).to_list(500)
    course['videos'] = videos
    course['total_lessons'] = len(videos)
    return course

@api_router.get("/testimonials")
async def list_testimonials():
    return await db.testimonials.find({}, {"_id": 0}).to_list(50)

@api_router.get("/faqs")
async def list_faqs():
    return await db.faqs.find({}, {"_id": 0}).sort("order", 1).to_list(50)

@api_router.get("/settings")
async def public_settings():
    s = await db.settings.find_one({"id": "main"}, {"_id": 0})
    if not s:
        return {}
    # Never expose secrets
    for key in ['smtp_password', 'razorpay_key_secret']:
        s.pop(key, None)
    return s


# ============================================================
# STUDENT - ENROLLMENTS / VIDEOS / PROGRESS
# ============================================================
@api_router.get("/my/enrollments")
async def my_enrollments(user=Depends(get_current_user)):
    enrolls = await db.enrollments.find({"user_id": user['id'], "status": "active"}, {"_id": 0}).to_list(100)
    course_ids = [e['course_id'] for e in enrolls]
    courses = await db.courses.find({"id": {"$in": course_ids}}, {"_id": 0}).to_list(100)
    course_map = {c['id']: c for c in courses}
    for e in enrolls:
        e['course'] = course_map.get(e['course_id'])
    return enrolls

@api_router.get("/my/course/{course_id}/library")
async def get_video_library(course_id: str, user=Depends(get_current_user)):
    enroll = await db.enrollments.find_one({
        "user_id": user['id'], "course_id": course_id, "status": "active"
    }, {"_id": 0})
    if not enroll:
        raise HTTPException(403, "You are not enrolled in this course")
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(404, "Course not found")
    videos = await db.videos.find({"course_id": course_id}, {"_id": 0}).sort("order", 1).to_list(500)
    progress_docs = await db.progress_tracking.find(
        {"user_id": user['id'], "course_id": course_id}, {"_id": 0}
    ).to_list(500)
    progress_map = {p['video_id']: p for p in progress_docs}
    for v in videos:
        v['progress'] = progress_map.get(v['id'], {"watched_seconds": 0, "completed": False})
    completed = sum(1 for v in videos if v['progress'].get('completed'))
    return {
        "course": course,
        "videos": videos,
        "total": len(videos),
        "completed": completed,
        "percent": round((completed / len(videos)) * 100) if videos else 0
    }

@api_router.post("/my/progress")
async def update_progress(payload: ProgressUpdate, user=Depends(get_current_user)):
    video = await db.videos.find_one({"id": payload.video_id}, {"_id": 0})
    if not video:
        raise HTTPException(404, "Video not found")
    enroll = await db.enrollments.find_one({
        "user_id": user['id'], "course_id": video['course_id'], "status": "active"
    })
    if not enroll:
        raise HTTPException(403, "Not enrolled")
    existing = await db.progress_tracking.find_one({
        "user_id": user['id'], "video_id": payload.video_id
    }, {"_id": 0})
    doc = {
        "user_id": user['id'],
        "course_id": video['course_id'],
        "video_id": payload.video_id,
        "watched_seconds": payload.watched_seconds,
        "completed": payload.completed or (existing and existing.get('completed', False)),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    if existing:
        await db.progress_tracking.update_one(
            {"user_id": user['id'], "video_id": payload.video_id},
            {"$set": doc}
        )
    else:
        doc['id'] = gen_id()
        doc['created_at'] = doc['updated_at']
        await db.progress_tracking.insert_one(doc)
    doc.pop('_id', None)
    return doc


# ============================================================
# PAYMENTS (RAZORPAY)
# ============================================================
@api_router.post("/payments/create-order")
async def create_order(payload: PaymentOrderRequest, user=Depends(get_current_user)):
    course = await db.courses.find_one({"id": payload.course_id}, {"_id": 0})
    if not course:
        raise HTTPException(404, "Course not found")
    existing = await db.enrollments.find_one({
        "user_id": user['id'], "course_id": payload.course_id, "status": "active"
    })
    if existing:
        raise HTTPException(400, "Already enrolled")

    amount_paise = int(float(course['price']) * 100)
    order_id = f"order_{gen_id().replace('-', '')[:20]}"
    keys_configured = bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)

    # If real keys are configured, create real order
    if keys_configured:
        try:
            import razorpay
            rzp = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
            rzp_order = rzp.order.create({
                "amount": amount_paise,
                "currency": "INR",
                "payment_capture": 1,
                "notes": {"course_id": payload.course_id, "user_id": user['id']}
            })
            order_id = rzp_order['id']
        except Exception as e:
            logging.exception("Razorpay order creation failed, falling back to mock")
            keys_configured = False

    now = datetime.now(timezone.utc).isoformat()
    await db.payments.insert_one({
        "id": gen_id(),
        "order_id": order_id,
        "user_id": user['id'],
        "course_id": payload.course_id,
        "amount": course['price'],
        "currency": "INR",
        "status": "created",
        "mock": not keys_configured,
        "created_at": now,
    })
    return {
        "order_id": order_id,
        "amount": amount_paise,
        "currency": "INR",
        "key_id": RAZORPAY_KEY_ID,
        "mock_mode": not keys_configured,
        "course_title": course['title'],
        "user_name": user.get('full_name'),
        "user_email": user.get('email'),
        "user_mobile": user.get('mobile'),
    }

@api_router.post("/payments/verify")
async def verify_payment(payload: PaymentVerifyRequest, user=Depends(get_current_user)):
    payment = await db.payments.find_one({"order_id": payload.razorpay_order_id}, {"_id": 0})
    if not payment:
        raise HTTPException(404, "Order not found")
    if payment['user_id'] != user['id']:
        raise HTTPException(403, "Not your order")

    # Signature verification (only when real keys configured & not mock)
    if not payment.get('mock') and RAZORPAY_KEY_SECRET and payload.razorpay_signature:
        expected = hmac.new(
            RAZORPAY_KEY_SECRET.encode(),
            f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode(),
            hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected, payload.razorpay_signature):
            await db.payments.update_one(
                {"order_id": payload.razorpay_order_id},
                {"$set": {"status": "failed", "reason": "signature mismatch"}}
            )
            raise HTTPException(400, "Invalid signature")

    now = datetime.now(timezone.utc).isoformat()
    await db.payments.update_one(
        {"order_id": payload.razorpay_order_id},
        {"$set": {
            "status": "captured",
            "payment_id": payload.razorpay_payment_id,
            "signature": payload.razorpay_signature,
            "captured_at": now,
        }}
    )
    await db.transactions.insert_one({
        "id": gen_id(),
        "user_id": user['id'],
        "course_id": payload.course_id,
        "amount": payment['amount'],
        "currency": "INR",
        "payment_id": payload.razorpay_payment_id,
        "order_id": payload.razorpay_order_id,
        "status": "success",
        "mock": payment.get('mock', False),
        "created_at": now,
    })
    # Enrollment
    exists = await db.enrollments.find_one({
        "user_id": user['id'], "course_id": payload.course_id
    })
    if exists:
        await db.enrollments.update_one(
            {"id": exists['id']},
            {"$set": {"status": "active", "activated_at": now}}
        )
    else:
        await db.enrollments.insert_one({
            "id": gen_id(),
            "user_id": user['id'],
            "course_id": payload.course_id,
            "status": "active",
            "source": "purchase",
            "created_at": now,
        })
    return {"success": True, "message": "Payment successful, course unlocked"}


# ============================================================
# ADMIN - DASHBOARD & MANAGEMENT
# ============================================================
@api_router.get("/admin/dashboard")
async def admin_dashboard(admin=Depends(get_current_admin)):
    total_users = await db.users.count_documents({})
    total_courses = await db.courses.count_documents({})
    total_sales = await db.transactions.count_documents({"status": "success"})
    revenue_docs = await db.transactions.find({"status": "success"}, {"_id": 0, "amount": 1}).to_list(10000)
    total_revenue = sum(float(t.get('amount', 0)) for t in revenue_docs)
    recent_purchases = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(10)
    for p in recent_purchases:
        u = await db.users.find_one({"id": p['user_id']}, {"_id": 0, "full_name": 1, "email": 1})
        c = await db.courses.find_one({"id": p['course_id']}, {"_id": 0, "title": 1})
        p['user'] = u
        p['course'] = c
    recent_users = await db.users.find({}, {"_id": 0, "password": 0}).sort("created_at", -1).to_list(10)
    return {
        "total_users": total_users,
        "total_courses": total_courses,
        "total_sales": total_sales,
        "total_revenue": total_revenue,
        "recent_purchases": recent_purchases,
        "recent_users": recent_users,
    }

# Courses
@api_router.get("/admin/courses")
async def admin_list_courses(admin=Depends(get_current_admin)):
    return await db.courses.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)

@api_router.post("/admin/courses")
async def admin_create_course(payload: CourseIn, admin=Depends(get_current_admin)):
    now = datetime.now(timezone.utc).isoformat()
    doc = payload.model_dump()
    doc['id'] = gen_id()
    doc['created_at'] = now
    doc['updated_at'] = now
    if not doc.get('slug'):
        doc['slug'] = doc['title'].lower().replace(' ', '-')[:60]
    await db.courses.insert_one(doc)
    doc.pop('_id', None)
    return doc

@api_router.put("/admin/courses/{course_id}")
async def admin_update_course(course_id: str, payload: CourseIn, admin=Depends(get_current_admin)):
    doc = payload.model_dump()
    doc['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.courses.update_one({"id": course_id}, {"$set": doc})
    return await db.courses.find_one({"id": course_id}, {"_id": 0})

@api_router.delete("/admin/courses/{course_id}")
async def admin_delete_course(course_id: str, admin=Depends(get_current_admin)):
    await db.courses.delete_one({"id": course_id})
    await db.videos.delete_many({"course_id": course_id})
    return {"deleted": True}

# Videos
@api_router.get("/admin/videos")
async def admin_list_videos(course_id: Optional[str] = None, admin=Depends(get_current_admin)):
    q = {}
    if course_id:
        q['course_id'] = course_id
    return await db.videos.find(q, {"_id": 0}).sort("order", 1).to_list(1000)

@api_router.post("/admin/videos")
async def admin_create_video(payload: VideoIn, admin=Depends(get_current_admin)):
    now = datetime.now(timezone.utc).isoformat()
    doc = payload.model_dump()
    doc['id'] = gen_id()
    doc['created_at'] = now
    await db.videos.insert_one(doc)
    doc.pop('_id', None)
    return doc

@api_router.put("/admin/videos/{video_id}")
async def admin_update_video(video_id: str, payload: VideoIn, admin=Depends(get_current_admin)):
    doc = payload.model_dump()
    doc['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.videos.update_one({"id": video_id}, {"$set": doc})
    return await db.videos.find_one({"id": video_id}, {"_id": 0})

@api_router.delete("/admin/videos/{video_id}")
async def admin_delete_video(video_id: str, admin=Depends(get_current_admin)):
    await db.videos.delete_one({"id": video_id})
    return {"deleted": True}

# Users
@api_router.get("/admin/users")
async def admin_list_users(q: Optional[str] = None, admin=Depends(get_current_admin)):
    query = {}
    if q:
        query = {"$or": [
            {"full_name": {"$regex": q, "$options": "i"}},
            {"email": {"$regex": q, "$options": "i"}},
            {"mobile": {"$regex": q, "$options": "i"}},
        ]}
    users = await db.users.find(query, {"_id": 0, "password": 0}).sort("created_at", -1).to_list(500)
    for u in users:
        u['enrollments_count'] = await db.enrollments.count_documents({"user_id": u['id'], "status": "active"})
    return users

@api_router.get("/admin/users/{user_id}")
async def admin_user_detail(user_id: str, admin=Depends(get_current_admin)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(404, "Not found")
    enrolls = await db.enrollments.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    course_ids = [e['course_id'] for e in enrolls]
    courses = await db.courses.find({"id": {"$in": course_ids}}, {"_id": 0}).to_list(100)
    course_map = {c['id']: c for c in courses}
    for e in enrolls:
        e['course'] = course_map.get(e['course_id'])
    user['enrollments'] = enrolls
    return user

@api_router.post("/admin/users/{user_id}/block")
async def admin_block_user(user_id: str, admin=Depends(get_current_admin)):
    await db.users.update_one({"id": user_id}, {"$set": {"blocked": True}})
    return {"blocked": True}

@api_router.post("/admin/users/{user_id}/unblock")
async def admin_unblock_user(user_id: str, admin=Depends(get_current_admin)):
    await db.users.update_one({"id": user_id}, {"$set": {"blocked": False}})
    return {"blocked": False}

@api_router.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, admin=Depends(get_current_admin)):
    await db.users.delete_one({"id": user_id})
    await db.enrollments.delete_many({"user_id": user_id})
    await db.progress_tracking.delete_many({"user_id": user_id})
    return {"deleted": True}

@api_router.post("/admin/enrollments/grant")
async def admin_grant_access(course_id: str, user_id: str, admin=Depends(get_current_admin)):
    exists = await db.enrollments.find_one({"user_id": user_id, "course_id": course_id})
    now = datetime.now(timezone.utc).isoformat()
    if exists:
        await db.enrollments.update_one({"id": exists['id']}, {"$set": {"status": "active"}})
    else:
        await db.enrollments.insert_one({
            "id": gen_id(),
            "user_id": user_id,
            "course_id": course_id,
            "status": "active",
            "source": "manual",
            "created_at": now,
        })
    return {"granted": True}

@api_router.post("/admin/enrollments/revoke")
async def admin_revoke_access(course_id: str, user_id: str, admin=Depends(get_current_admin)):
    await db.enrollments.update_one(
        {"user_id": user_id, "course_id": course_id},
        {"$set": {"status": "revoked"}}
    )
    return {"revoked": True}

# Payments
@api_router.get("/admin/payments")
async def admin_payments(admin=Depends(get_current_admin)):
    txns = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for t in txns:
        u = await db.users.find_one({"id": t['user_id']}, {"_id": 0, "full_name": 1, "email": 1})
        c = await db.courses.find_one({"id": t['course_id']}, {"_id": 0, "title": 1})
        t['user'] = u
        t['course'] = c
    return txns

# Settings
@api_router.get("/admin/settings")
async def admin_get_settings(admin=Depends(get_current_admin)):
    s = await db.settings.find_one({"id": "main"}, {"_id": 0})
    return s or {}

@api_router.put("/admin/settings")
async def admin_update_settings(payload: SettingsUpdate, admin=Depends(get_current_admin)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    update['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.settings.update_one({"id": "main"}, {"$set": update}, upsert=True)
    return await db.settings.find_one({"id": "main"}, {"_id": 0})

# Categories
@api_router.get("/admin/categories")
async def admin_list_categories(admin=Depends(get_current_admin)):
    return await db.course_categories.find({}, {"_id": 0}).to_list(100)

@api_router.post("/admin/categories")
async def admin_create_category(payload: CategoryIn, admin=Depends(get_current_admin)):
    doc = payload.model_dump()
    doc['id'] = gen_id()
    doc['slug'] = doc.get('slug') or doc['name'].lower().replace(' ', '-')
    doc['created_at'] = datetime.now(timezone.utc).isoformat()
    await db.course_categories.insert_one(doc)
    doc.pop('_id', None)
    return doc

@api_router.delete("/admin/categories/{cat_id}")
async def admin_delete_category(cat_id: str, admin=Depends(get_current_admin)):
    await db.course_categories.delete_one({"id": cat_id})
    return {"deleted": True}


# ============================================================
# HEALTH
# ============================================================
@api_router.get("/")
async def root():
    return {"status": "ok", "service": "course-platform-api"}


# ============================================================
# SEED
# ============================================================
async def seed_data():
    # Admin
    if await db.admins.count_documents({}) == 0:
        await db.admins.insert_one({
            "id": gen_id(),
            "email": ADMIN_EMAIL.lower(),
            "password": hash_password(ADMIN_PASSWORD),
            "name": "Super Admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logging.info(f"Seeded admin: {ADMIN_EMAIL}")

    # Categories
    if await db.course_categories.count_documents({}) == 0:
        cats = ["Web Development", "Design", "Marketing", "Business"]
        for name in cats:
            await db.course_categories.insert_one({
                "id": gen_id(),
                "name": name,
                "slug": name.lower().replace(' ', '-'),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })

    # Courses
    if await db.courses.count_documents({}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        courses_seed = [
            {
                "title": "Full-Stack Web Mastery",
                "slug": "full-stack-web-mastery",
                "short_description": "Ship real products with React, Node & databases.",
                "description": "Master modern web development end-to-end. Build 6 production-grade projects covering React, REST APIs, authentication, databases, and deployment. Includes real code reviews and community access.",
                "price": 4999.0,
                "original_price": 12999.0,
                "thumbnail": "https://images.unsplash.com/photo-1753998943228-73470750c597?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTN8MHwxfHNlYXJjaHwzfHxzb2Z0d2FyZSUyMGNvZGUlMjBkYXJrJTIwdGhlbWV8ZW58MHx8fHwxNzgzMjIyMDU0fDA&ixlib=rb-4.1.0&q=85",
                "banner": "https://images.unsplash.com/photo-1650661926447-9efb2610f64c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwxfHxkYXJrJTIwd29ya3NwYWNlJTIwbGFwdG9wJTIweWVsbG93JTIwbGlnaHRzfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "demo_video": "https://www.youtube.com/embed/DHvZLI7Db8E",
                "instructor_name": "Aditya Sharma",
                "instructor_bio": "10+ years engineering leader. Former FAANG, current founder. Taught 20,000+ students.",
                "instructor_avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85",
                "benefits": ["6 real-world projects", "Lifetime access", "Private community", "Placement support", "Weekly live doubts"],
                "curriculum_summary": "24 modules · 120+ lessons · 60 hours",
            },
            {
                "title": "System Design Blueprint",
                "slug": "system-design-blueprint",
                "short_description": "Crack senior interviews with modern architecture patterns.",
                "description": "Decode how Netflix, WhatsApp & Uber scale. Learn to design distributed systems, choose databases, cache strategies, and pass any FAANG-level design interview.",
                "price": 3999.0,
                "original_price": 9999.0,
                "thumbnail": "https://images.unsplash.com/photo-1773349807434-374473797148?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTN8MHwxfHNlYXJjaHwxfHxzb2Z0d2FyZSUyMGNvZGUlMjBkYXJrJTIwdGhlbWV8ZW58MHx8fHwxNzgzMjIyMDU0fDA&ixlib=rb-4.1.0&q=85",
                "banner": "https://images.unsplash.com/photo-1709625862266-014ef072fd93?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjB0ZWNoJTIwYWJzdHJhY3QlMjBkYXJrfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "demo_video": "https://www.youtube.com/embed/xpDnVSmNFX0",
                "instructor_name": "Riya Kapoor",
                "instructor_bio": "Principal engineer with 15 years designing systems at scale.",
                "instructor_avatar": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwzfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85",
                "benefits": ["20 case studies", "Interview mock kit", "Whiteboard templates", "Recorded feedback"],
                "curriculum_summary": "18 modules · 90 lessons · 45 hours",
            },
            {
                "title": "AI Product Builder",
                "slug": "ai-product-builder",
                "short_description": "Turn LLMs into revenue-generating products.",
                "description": "Build production AI products with GPT, Claude & open models. Learn prompt engineering, RAG, agents, vector DBs, and how to price and ship AI SaaS.",
                "price": 5999.0,
                "original_price": 14999.0,
                "thumbnail": "https://images.unsplash.com/photo-1729556744916-9e684b7abdd1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwzfHxkYXJrJTIwd29ya3NwYWNlJTIwbGFwdG9wJTIweWVsbG93JTIwbGlnaHRzfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "banner": "https://images.unsplash.com/photo-1729556744916-9e684b7abdd1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwzfHxkYXJrJTIwd29ya3NwYWNlJTIwbGFwdG9wJTIweWVsbG93JTIwbGlnaHRzfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "demo_video": "https://www.youtube.com/embed/kCc8FmEb1nY",
                "instructor_name": "Kabir Menon",
                "instructor_bio": "AI founder, shipped 4 AI products with $2M ARR combined.",
                "instructor_avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwyfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85",
                "benefits": ["Ship 3 AI SaaS products", "Prompt library", "Founder Q&A", "$500 API credits"],
                "curriculum_summary": "20 modules · 100+ lessons · 50 hours",
            },
            {
                "title": "High-Ticket Sales Machine",
                "slug": "high-ticket-sales-machine",
                "short_description": "Close ₹5L+ deals with a repeatable framework.",
                "description": "The exact playbook used by top consultants to close high-ticket contracts. Positioning, scripts, objection handling, and CRM automation included.",
                "price": 2999.0,
                "original_price": 7999.0,
                "thumbnail": "https://images.unsplash.com/photo-1698151256842-e658014ea99a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwyfHxkYXJrJTIwd29ya3NwYWNlJTIwbGFwdG9wJTIweWVsbG93JTIwbGlnaHRzfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "banner": "https://images.unsplash.com/photo-1698151256842-e658014ea99a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwyfHxkYXJrJTIwd29ya3NwYWNlJTIwbGFwdG9wJTIweWVsbG93JTIwbGlnaHRzfGVufDB8fHx8MTc4MzIyMjA0MXww&ixlib=rb-4.1.0&q=85",
                "demo_video": "https://www.youtube.com/embed/tR6JuUmyKdI",
                "instructor_name": "Nikita Bansal",
                "instructor_bio": "Sales strategist, generated ₹40+ Cr in high-ticket sales.",
                "instructor_avatar": "https://images.pexels.com/photos/31869537/pexels-photo-31869537.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
                "benefits": ["25+ scripts", "CRM templates", "Live cohort calls", "Deal-close guarantee"],
                "curriculum_summary": "12 modules · 60 lessons · 30 hours",
            },
        ]
        for c in courses_seed:
            c['id'] = gen_id()
            c['published'] = True
            c['created_at'] = now
            c['updated_at'] = now
            await db.courses.insert_one(c)

            # 4 videos per course
            sample_videos = [
                {"title": f"Lesson 1 · Getting Started", "duration": "12:24", "url": "https://www.youtube.com/embed/DHvZLI7Db8E"},
                {"title": f"Lesson 2 · Core Foundations", "duration": "18:07", "url": "https://www.youtube.com/embed/xpDnVSmNFX0"},
                {"title": f"Lesson 3 · Building the Project", "duration": "24:51", "url": "https://www.youtube.com/embed/kCc8FmEb1nY"},
                {"title": f"Lesson 4 · Ship & Scale", "duration": "16:32", "url": "https://www.youtube.com/embed/tR6JuUmyKdI"},
            ]
            for idx, v in enumerate(sample_videos):
                await db.videos.insert_one({
                    "id": gen_id(),
                    "course_id": c['id'],
                    "title": v['title'],
                    "description": "Deep-dive video with hands-on demo and downloadable resources.",
                    "video_url": v['url'],
                    "duration": v['duration'],
                    "order": idx,
                    "download_enabled": idx == 0,
                    "is_free_preview": idx == 0,
                    "created_at": now,
                })

    # Testimonials
    if await db.testimonials.count_documents({}) == 0:
        testimonials = [
            {"name": "Sneha M.", "role": "Frontend Engineer", "avatar": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwzfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85", "quote": "Landed a ₹22 LPA role within 5 weeks. The projects alone were worth 10x the price."},
            {"name": "Rahul V.", "role": "Backend Developer", "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85", "quote": "The system design course is the clearest explanation of scale I have ever seen. Recommend to every senior engineer."},
            {"name": "Priya D.", "role": "Product Designer → PM", "avatar": "https://images.pexels.com/photos/31869537/pexels-photo-31869537.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "quote": "Switched from design to product in 3 months. The community and mentorship are unreal."},
            {"name": "Arjun T.", "role": "Founder, TrySpark", "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwyfHxwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdCUyMHBvcnRyYWl0fGVufDB8fHx8MTc4MzE4NTkzNnww&ixlib=rb-4.1.0&q=85", "quote": "Shipped my SaaS in 6 weeks using the AI Builder course. Currently at $4k MRR."},
        ]
        for t in testimonials:
            t['id'] = gen_id()
            t['created_at'] = datetime.now(timezone.utc).isoformat()
            await db.testimonials.insert_one(t)

    # FAQs
    if await db.faqs.count_documents({}) == 0:
        faqs = [
            ("How long do I have access to the courses?", "Lifetime access. Once you enroll, the course is yours forever with all future updates included."),
            ("Do I get a certificate?", "Yes, you receive a verified completion certificate after finishing 100% of the course lessons."),
            ("Is there a refund policy?", "We offer a 7-day no-questions-asked refund policy if the course isn't right for you."),
            ("What if I get stuck?", "Every course includes access to a private community and weekly live doubt-clearing sessions."),
            ("Do I need any prior experience?", "Each course clearly states its prerequisites. Most beginner courses require no prior experience."),
            ("Can I download the videos?", "Selected lessons are downloadable, per instructor's discretion. Streaming access is always available."),
        ]
        for i, (q, a) in enumerate(faqs):
            await db.faqs.insert_one({
                "id": gen_id(),
                "question": q,
                "answer": a,
                "order": i,
                "created_at": datetime.now(timezone.utc).isoformat(),
            })

    # Settings default
    if not await db.settings.find_one({"id": "main"}):
        await db.settings.insert_one({
            "id": "main",
            "site_name": "LearnStack",
            "site_logo": "",
            "site_favicon": "",
            "contact_email": "hello@learnstack.io",
            "contact_phone": "+91 90000 00000",
            "contact_address": "Bangalore, India",
            "seo_title": "LearnStack — Premium Courses to Level Up Your Career",
            "seo_description": "Ship real products. Land dream roles. Learn from operators who've done it.",
            "theme_accent": "#FACC15",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })


# ============================================================
# APP WIRE-UP
# ============================================================
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def on_startup():
    await seed_data()
    logger.info("Startup seed complete.")

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

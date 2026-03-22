from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
import os
import bcrypt
import jwt
import logging
import random

logger = logging.getLogger(__name__)

admin_router = APIRouter(prefix="/api/admin", tags=["admin"])

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'ftc_platform')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'ftc-admin-secret-key-2026')

# Subscription Plans
SUBSCRIPTION_PLANS = {
    "free": {
        "name": "Free Trial",
        "price": 0,
        "duration_hours": 3,
        "features": ["3 hours mining", "Basic FtcCheck", "Limited searches"],
        "mining_power": 1.0,
        "daily_claims": 3
    },
    "starter": {
        "name": "Starter",
        "price": 50,
        "duration_days": 30,
        "features": ["Unlimited mining", "Full FtcCheck", "100 searches/day", "Email support"],
        "mining_power": 2.0,
        "daily_claims": 10
    },
    "basic": {
        "name": "Basic",
        "price": 150,
        "duration_days": 30,
        "features": ["Unlimited mining", "Full FtcCheck", "500 searches/day", "Priority support", "API access"],
        "mining_power": 3.0,
        "daily_claims": 25
    },
    "premium": {
        "name": "Premium",
        "price": 500,
        "duration_days": 30,
        "features": ["Unlimited mining", "Advanced analytics", "Unlimited searches", "24/7 support", "API access", "Custom alerts"],
        "mining_power": 5.0,
        "daily_claims": 50
    },
    "pro": {
        "name": "Pro Enterprise",
        "price": 1000,
        "duration_days": 30,
        "features": ["Unlimited everything", "White-label options", "Dedicated support", "Custom integrations", "Priority processing", "VIP access"],
        "mining_power": 10.0,
        "daily_claims": -1  # Unlimited
    }
}

# Default Admin
DEFAULT_ADMIN = {
    "username": "Fitrudrah",
    "password": "786786",
    "secret_code": "0000",
    "role": "super_admin"
}

# Models
class AdminLogin(BaseModel):
    username: str
    password: str
    secret_code: str

class AdminForgotPassword(BaseModel):
    username: str

class AdminResetPassword(BaseModel):
    username: str
    otp: str
    new_password: str

class SubscriptionRequest(BaseModel):
    user_email: str
    plan_id: str
    transaction_id: str
    payment_method: Optional[str] = "bank_transfer"

class SubscriptionApproval(BaseModel):
    subscription_id: str
    approved: bool
    admin_note: Optional[str] = ""

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_admin_token(admin_id: str, username: str) -> str:
    payload = {
        "admin_id": admin_id,
        "username": username,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
        "type": "admin"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def generate_otp() -> str:
    return str(random.randint(100000, 999999))

# Initialize default admin
async def init_default_admin():
    existing = await db.admins.find_one({"username": DEFAULT_ADMIN["username"]})
    if not existing:
        admin_doc = {
            "username": DEFAULT_ADMIN["username"],
            "password": hash_password(DEFAULT_ADMIN["password"]),
            "secret_code": DEFAULT_ADMIN["secret_code"],
            "role": DEFAULT_ADMIN["role"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_active": True
        }
        await db.admins.insert_one(admin_doc)
        logger.info(f"Default admin created: {DEFAULT_ADMIN['username']}")

# Routes
@admin_router.on_event("startup")
async def startup():
    await init_default_admin()

@admin_router.post("/login")
async def admin_login(data: AdminLogin):
    """Admin login with username, password, and secret code"""
    try:
        # Initialize default admin if not exists
        await init_default_admin()
        
        admin = await db.admins.find_one({"username": data.username})
        
        if not admin:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        if not verify_password(data.password, admin["password"]):
            raise HTTPException(status_code=401, detail="Invalid password")
        
        if admin.get("secret_code") != data.secret_code:
            raise HTTPException(status_code=401, detail="Invalid secret code")
        
        if not admin.get("is_active", True):
            raise HTTPException(status_code=403, detail="Account is disabled")
        
        token = create_admin_token(str(admin["_id"]), admin["username"])
        
        return {
            "success": True,
            "access_token": token,
            "admin": {
                "username": admin["username"],
                "role": admin.get("role", "admin")
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Admin login error: {str(e)}")
        raise HTTPException(status_code=500, detail="Login failed")

@admin_router.post("/forgot-password")
async def admin_forgot_password(data: AdminForgotPassword):
    """Generate OTP for admin password reset"""
    try:
        admin = await db.admins.find_one({"username": data.username})
        
        if not admin:
            # Don't reveal if username exists
            return {"success": True, "message": "If username exists, OTP will be shown"}
        
        otp = generate_otp()
        
        # Store OTP
        await db.admin_otps.update_one(
            {"username": data.username},
            {
                "$set": {
                    "otp": otp,
                    "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
                }
            },
            upsert=True
        )
        
        return {
            "success": True,
            "message": "OTP generated",
            "otp": otp,  # Shown on screen as requested
            "expires_in": "10 minutes"
        }
    except Exception as e:
        logger.error(f"Forgot password error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate OTP")

@admin_router.post("/reset-password")
async def admin_reset_password(data: AdminResetPassword):
    """Reset admin password with OTP"""
    try:
        otp_record = await db.admin_otps.find_one({"username": data.username})
        
        if not otp_record:
            raise HTTPException(status_code=400, detail="No OTP request found")
        
        if otp_record.get("otp") != data.otp:
            raise HTTPException(status_code=400, detail="Invalid OTP")
        
        # Check expiry
        expires_at = datetime.fromisoformat(otp_record["expires_at"].replace('Z', '+00:00'))
        if datetime.now(timezone.utc) > expires_at:
            raise HTTPException(status_code=400, detail="OTP expired")
        
        # Update password
        await db.admins.update_one(
            {"username": data.username},
            {"$set": {"password": hash_password(data.new_password)}}
        )
        
        # Delete OTP
        await db.admin_otps.delete_one({"username": data.username})
        
        return {"success": True, "message": "Password reset successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Reset password error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to reset password")

@admin_router.get("/subscriptions/plans")
async def get_subscription_plans():
    """Get all subscription plans"""
    return {
        "plans": SUBSCRIPTION_PLANS,
        "currency": "USD"
    }

@admin_router.get("/subscriptions/pending")
async def get_pending_subscriptions():
    """Get all pending subscription requests (Admin only)"""
    try:
        pending = await db.subscriptions.find(
            {"status": "pending"}
        ).sort("created_at", -1).to_list(100)
        
        # Convert ObjectId to string
        for sub in pending:
            sub["_id"] = str(sub["_id"])
        
        return {"subscriptions": pending, "total": len(pending)}
    except Exception as e:
        logger.error(f"Get pending subscriptions error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch subscriptions")

@admin_router.get("/subscriptions/all")
async def get_all_subscriptions():
    """Get all subscriptions (Admin only)"""
    try:
        all_subs = await db.subscriptions.find().sort("created_at", -1).to_list(500)
        
        for sub in all_subs:
            sub["_id"] = str(sub["_id"])
        
        return {"subscriptions": all_subs, "total": len(all_subs)}
    except Exception as e:
        logger.error(f"Get all subscriptions error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch subscriptions")

@admin_router.post("/subscriptions/approve")
async def approve_subscription(data: SubscriptionApproval):
    """Approve or reject subscription request"""
    try:
        from bson import ObjectId
        
        subscription = await db.subscriptions.find_one({"_id": ObjectId(data.subscription_id)})
        
        if not subscription:
            raise HTTPException(status_code=404, detail="Subscription not found")
        
        if data.approved:
            # Calculate expiry
            plan = SUBSCRIPTION_PLANS.get(subscription["plan_id"], {})
            if plan.get("duration_days"):
                expires_at = datetime.now(timezone.utc) + timedelta(days=plan["duration_days"])
            else:
                expires_at = datetime.now(timezone.utc) + timedelta(hours=plan.get("duration_hours", 3))
            
            # Update subscription
            await db.subscriptions.update_one(
                {"_id": ObjectId(data.subscription_id)},
                {
                    "$set": {
                        "status": "active",
                        "approved_at": datetime.now(timezone.utc).isoformat(),
                        "expires_at": expires_at.isoformat(),
                        "admin_note": data.admin_note
                    }
                }
            )
            
            # Update user subscription
            await db.users.update_one(
                {"email": subscription["user_email"]},
                {
                    "$set": {
                        "subscription": {
                            "plan_id": subscription["plan_id"],
                            "status": "active",
                            "expires_at": expires_at.isoformat(),
                            "mining_power": plan.get("mining_power", 1.0),
                            "daily_claims": plan.get("daily_claims", 3)
                        }
                    }
                }
            )
            
            return {"success": True, "message": "Subscription approved and activated"}
        else:
            # Reject
            await db.subscriptions.update_one(
                {"_id": ObjectId(data.subscription_id)},
                {
                    "$set": {
                        "status": "rejected",
                        "rejected_at": datetime.now(timezone.utc).isoformat(),
                        "admin_note": data.admin_note
                    }
                }
            )
            
            return {"success": True, "message": "Subscription rejected"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Approve subscription error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to process subscription")

@admin_router.get("/users")
async def get_all_users():
    """Get all users (Admin only)"""
    try:
        users = await db.users.find({}, {"password": 0, "secret_key": 0}).sort("created_at", -1).to_list(500)
        
        for user in users:
            user["_id"] = str(user["_id"])
        
        return {"users": users, "total": len(users)}
    except Exception as e:
        logger.error(f"Get users error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch users")

@admin_router.get("/stats")
async def get_admin_stats():
    """Get dashboard statistics"""
    try:
        total_users = await db.users.count_documents({})
        active_subscriptions = await db.subscriptions.count_documents({"status": "active"})
        pending_subscriptions = await db.subscriptions.count_documents({"status": "pending"})
        total_mining_sessions = await db.mining_sessions.count_documents({})
        
        return {
            "total_users": total_users,
            "active_subscriptions": active_subscriptions,
            "pending_subscriptions": pending_subscriptions,
            "total_mining_sessions": total_mining_sessions
        }
    except Exception as e:
        logger.error(f"Get stats error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch stats")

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

class AdminSendFTC(BaseModel):
    to_address: str
    amount: float
    memo: Optional[str] = ""

class AdminMessage(BaseModel):
    user_email: str
    subject: str
    message: str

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
        total_transactions = await db.transactions.count_documents({})
        total_ftc_supply = 0
        
        # Calculate total FTC in circulation
        pipeline = [{"$group": {"_id": None, "total": {"$sum": "$ftc_balance"}}}]
        async for doc in db.users.aggregate(pipeline):
            total_ftc_supply = doc.get("total", 0)
        
        return {
            "total_users": total_users,
            "active_subscriptions": active_subscriptions,
            "pending_subscriptions": pending_subscriptions,
            "total_mining_sessions": total_mining_sessions,
            "total_transactions": total_transactions,
            "total_ftc_supply": round(total_ftc_supply, 4)
        }
    except Exception as e:
        logger.error(f"Get stats error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch stats")

@admin_router.post("/send-ftc")
async def admin_send_ftc(data: AdminSendFTC):
    """Admin sends FTC to any address in ecosystem"""
    try:
        import secrets
        
        to_address = data.to_address.strip().upper()
        
        # Validate address format
        if not (to_address.startswith('FTC') or to_address.startswith('FW')):
            raise HTTPException(status_code=400, detail="Invalid address format")
        
        if data.amount <= 0 or data.amount > 10000000:
            raise HTTPException(status_code=400, detail="Invalid amount")
        
        # Find recipient
        recipient = await db.users.find_one({
            "$or": [
                {"ftc_address": to_address},
                {"ftc_address": {"$regex": f"^{to_address}$", "$options": "i"}}
            ]
        })
        
        # Create transaction hash
        tx_hash = f"ADMINTX{secrets.token_hex(20).upper()}"
        
        # Create transaction record
        transaction = {
            "hash": tx_hash,
            "from_address": "ADMIN_WALLET",
            "to_address": to_address,
            "amount": data.amount,
            "memo": data.memo or "Admin Transfer",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "completed",
            "blockchain": "fcoin",
            "ecosystem": "FCOIN_GLOBAL",
            "type": "admin_send",
            "fee": 0.0
        }
        
        # Update recipient balance if found
        if recipient:
            await db.users.update_one(
                {"_id": recipient['_id']},
                {
                    "$inc": {"ftc_balance": data.amount},
                    "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
                }
            )
        
        # Save transaction
        await db.transactions.insert_one(transaction)
        await db.global_ledger.insert_one({
            **transaction,
            "confirmed": True,
            "block_number": int(datetime.now(timezone.utc).timestamp())
        })
        
        logger.info(f"Admin sent {data.amount} FTC to {to_address}")
        
        return {
            "success": True,
            "message": f"Successfully sent {data.amount} FTC to {to_address}",
            "transaction": {
                "hash": tx_hash,
                "to": to_address,
                "amount": data.amount,
                "timestamp": transaction['timestamp']
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Admin send FTC error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to send FTC")

@admin_router.post("/message")
async def send_message_to_user(data: AdminMessage):
    """Send message to user"""
    try:
        # Find user
        user = await db.users.find_one({"email": data.user_email.lower()})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Create message record
        message = {
            "from": "Admin",
            "to_email": data.user_email.lower(),
            "to_address": user.get('ftc_address'),
            "subject": data.subject,
            "message": data.message,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "read": False,
            "type": "admin_message"
        }
        
        await db.messages.insert_one(message)
        
        logger.info(f"Admin message sent to {data.user_email}")
        
        return {
            "success": True,
            "message": f"Message sent to {data.user_email}"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Send message error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to send message")

@admin_router.get("/user/{email}")
async def get_user_details(email: str):
    """Get detailed user information with activities"""
    try:
        user = await db.users.find_one(
            {"email": email.lower()},
            {"password": 0, "secret_key": 0}
        )
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        user["_id"] = str(user["_id"])
        
        # Get user's transactions
        transactions = await db.transactions.find({
            "$or": [
                {"from_address": user.get('ftc_address')},
                {"to_address": user.get('ftc_address')}
            ]
        }, {"_id": 0}).sort("timestamp", -1).limit(50).to_list(50)
        
        # Get user's mining sessions
        mining_sessions = await db.mining_sessions.find({
            "wallet_address": user["_id"]
        }, {"_id": 0}).sort("timestamp", -1).limit(20).to_list(20)
        
        # Get user's subscription
        subscription = await db.subscriptions.find_one(
            {"user_email": email.lower()},
            {"_id": 0}
        )
        
        # Get messages
        messages = await db.messages.find({
            "to_email": email.lower()
        }, {"_id": 0}).sort("timestamp", -1).limit(20).to_list(20)
        
        return {
            "user": user,
            "transactions": transactions,
            "mining_sessions": mining_sessions,
            "subscription": subscription,
            "messages": messages,
            "activity_summary": {
                "total_transactions": len(transactions),
                "total_mining_sessions": len(mining_sessions),
                "total_messages": len(messages)
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get user details error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch user details")

@admin_router.get("/transactions")
async def get_all_transactions():
    """Get all transactions in ecosystem"""
    try:
        transactions = await db.transactions.find(
            {},
            {"_id": 0}
        ).sort("timestamp", -1).limit(500).to_list(500)
        
        return {
            "transactions": transactions,
            "total": len(transactions)
        }
    except Exception as e:
        logger.error(f"Get transactions error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch transactions")

@admin_router.get("/global-ledger")
async def get_global_ledger():
    """Get global blockchain ledger for transparency"""
    try:
        ledger = await db.global_ledger.find(
            {},
            {"_id": 0}
        ).sort("timestamp", -1).limit(1000).to_list(1000)
        
        return {
            "ledger": ledger,
            "total_entries": len(ledger),
            "ecosystem": "FCOIN_GLOBAL"
        }
    except Exception as e:
        logger.error(f"Get global ledger error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch ledger")

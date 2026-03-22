from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging

logger = logging.getLogger(__name__)

subscription_router = APIRouter(prefix="/api/subscription", tags=["subscription"])

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'ftc_platform')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Subscription Plans
SUBSCRIPTION_PLANS = {
    "free": {
        "id": "free",
        "name": "Free Trial",
        "price": 0,
        "duration": "3 hours",
        "duration_hours": 3,
        "features": [
            "3 hours mining session",
            "Basic FtcCheck scans (5/day)",
            "Limited AI search (10/day)",
            "Basic support"
        ],
        "mining_power": 1.0,
        "daily_claims": 3,
        "color": "#8B949E",
        "popular": False
    },
    "starter": {
        "id": "starter",
        "name": "Starter",
        "price": 50,
        "duration": "30 days",
        "duration_days": 30,
        "features": [
            "Unlimited mining (24/7)",
            "Full FtcCheck scans (50/day)",
            "AI search (100/day)",
            "Email support",
            "2x Mining power"
        ],
        "mining_power": 2.0,
        "daily_claims": 10,
        "color": "#00E5FF",
        "popular": False
    },
    "basic": {
        "id": "basic",
        "name": "Basic",
        "price": 150,
        "duration": "30 days",
        "duration_days": 30,
        "features": [
            "Unlimited mining (24/7)",
            "Unlimited FtcCheck scans",
            "AI search (500/day)",
            "Priority support",
            "API access",
            "3x Mining power"
        ],
        "mining_power": 3.0,
        "daily_claims": 25,
        "color": "#00FF41",
        "popular": True
    },
    "premium": {
        "id": "premium",
        "name": "Premium",
        "price": 500,
        "duration": "30 days",
        "duration_days": 30,
        "features": [
            "Unlimited everything",
            "Advanced analytics",
            "Unlimited AI search",
            "24/7 priority support",
            "Full API access",
            "Custom price alerts",
            "5x Mining power"
        ],
        "mining_power": 5.0,
        "daily_claims": 50,
        "color": "#B026FF",
        "popular": False
    },
    "pro": {
        "id": "pro",
        "name": "Pro Enterprise",
        "price": 1000,
        "duration": "30 days",
        "duration_days": 30,
        "features": [
            "Everything in Premium",
            "White-label options",
            "Dedicated account manager",
            "Custom integrations",
            "Priority transaction processing",
            "VIP exclusive access",
            "10x Mining power",
            "Unlimited daily claims"
        ],
        "mining_power": 10.0,
        "daily_claims": -1,  # Unlimited
        "color": "#FFB800",
        "popular": False
    }
}

class SubscriptionRequest(BaseModel):
    user_email: str
    plan_id: str
    transaction_id: str
    payment_method: Optional[str] = "bank_transfer"
    payment_proof: Optional[str] = None

class CheckSubscriptionStatus(BaseModel):
    user_email: str

# Routes
@subscription_router.get("/plans")
async def get_plans():
    """Get all subscription plans"""
    return {
        "plans": list(SUBSCRIPTION_PLANS.values()),
        "currency": "USD"
    }

@subscription_router.post("/request")
async def request_subscription(data: SubscriptionRequest):
    """Submit subscription request with transaction ID"""
    try:
        # Validate plan
        if data.plan_id not in SUBSCRIPTION_PLANS:
            raise HTTPException(status_code=400, detail="Invalid plan ID")
        
        plan = SUBSCRIPTION_PLANS[data.plan_id]
        
        # Check if user exists
        user = await db.users.find_one({"email": data.user_email.lower()})
        if not user:
            raise HTTPException(status_code=404, detail="User not found. Please signup first.")
        
        # Check for existing pending request
        existing = await db.subscriptions.find_one({
            "user_email": data.user_email.lower(),
            "status": "pending"
        })
        
        if existing:
            raise HTTPException(status_code=400, detail="You already have a pending subscription request. Please wait for admin approval.")
        
        # Create subscription request
        subscription_doc = {
            "user_email": data.user_email.lower(),
            "plan_id": data.plan_id,
            "plan_name": plan["name"],
            "price": plan["price"],
            "transaction_id": data.transaction_id,
            "payment_method": data.payment_method,
            "payment_proof": data.payment_proof,
            "status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "user_name": user.get("name", "Unknown"),
            "user_ftc_address": user.get("ftc_address", "")
        }
        
        result = await db.subscriptions.insert_one(subscription_doc)
        
        return {
            "success": True,
            "message": "Subscription request submitted! Please wait for admin approval.",
            "request_id": str(result.inserted_id),
            "plan": plan["name"],
            "status": "pending"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Subscription request error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to submit subscription request")

@subscription_router.post("/status")
async def check_subscription_status(data: CheckSubscriptionStatus):
    """Check user's subscription status"""
    try:
        # Get user
        user = await db.users.find_one({"email": data.user_email.lower()})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Get active subscription
        active_sub = await db.subscriptions.find_one({
            "user_email": data.user_email.lower(),
            "status": "active"
        })
        
        # Get pending subscription
        pending_sub = await db.subscriptions.find_one({
            "user_email": data.user_email.lower(),
            "status": "pending"
        })
        
        # Get user's subscription info
        user_subscription = user.get("subscription", {})
        
        response = {
            "has_active_subscription": active_sub is not None,
            "has_pending_request": pending_sub is not None,
            "current_plan": user_subscription.get("plan_id", "free"),
            "expires_at": user_subscription.get("expires_at"),
            "mining_power": user_subscription.get("mining_power", 1.0),
            "daily_claims": user_subscription.get("daily_claims", 3)
        }
        
        if active_sub:
            active_sub["_id"] = str(active_sub["_id"])
            response["active_subscription"] = active_sub
        
        if pending_sub:
            pending_sub["_id"] = str(pending_sub["_id"])
            response["pending_subscription"] = pending_sub
        
        return response
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Check status error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to check subscription status")

@subscription_router.get("/my-subscriptions/{email}")
async def get_user_subscriptions(email: str):
    """Get all subscriptions for a user"""
    try:
        subscriptions = await db.subscriptions.find(
            {"user_email": email.lower()}
        ).sort("created_at", -1).to_list(50)
        
        for sub in subscriptions:
            sub["_id"] = str(sub["_id"])
        
        return {"subscriptions": subscriptions}
    except Exception as e:
        logger.error(f"Get user subscriptions error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch subscriptions")

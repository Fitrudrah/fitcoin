from fastapi import APIRouter, HTTPException, Depends, Header
from fitwallet_service import (
    FitWalletService, UserSignup, UserLogin, 
    ForgotPasswordRequest, ResetPasswordRequest,
    UpdateProfileRequest, SendFTCRequest
)
from motor.motor_asyncio import AsyncIOMotorClient
import os
from datetime import datetime, timezone
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

fitwallet_router = APIRouter(prefix="/api/fitwallet", tags=["FitWallet"])
wallet_service = FitWalletService()

# In-memory OTP storage (use Redis in production)
otp_storage = {}

async def get_current_user(authorization: Optional[str] = Header(None)):
    """Get current user from JWT token"""
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.replace('Bearer ', '')
    user_id = wallet_service.decode_token(token)
    
    user = await db.users.find_one({"_id": user_id}, {"password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user

@fitwallet_router.post("/signup")
async def signup(data: UserSignup):
    """Create new FitWallet account"""
    try:
        # Check if email exists
        existing = await db.users.find_one({"email": data.email})
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Generate FTC wallet address and secret key
        ftc_address = wallet_service.generate_ftc_address()
        secret_key = wallet_service.generate_secret_key()
        
        # Hash password
        hashed_password = wallet_service.hash_password(data.password)
        
        # Create user
        user_doc = {
            "_id": ftc_address,  # Use FTC address as user ID
            "name": data.name,
            "email": data.email,
            "password": hashed_password,
            "ftc_address": ftc_address,
            "secret_key": secret_key,
            "ftc_balance": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.insert_one(user_doc)
        
        # Create access token
        access_token = wallet_service.create_access_token(ftc_address)
        
        return {
            "success": True,
            "message": "FitWallet created successfully",
            "access_token": access_token,
            "user": {
                "name": data.name,
                "email": data.email,
                "ftc_address": ftc_address,
                "secret_key": secret_key,
                "ftc_balance": 0.0
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Signup error: {str(e)}")
        raise HTTPException(status_code=500, detail="Signup failed")

@fitwallet_router.post("/login")
async def login(data: UserLogin):
    """Login to FitWallet"""
    try:
        # Find user by email
        user = await db.users.find_one({"email": data.email})
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Verify password
        if not wallet_service.verify_password(data.password, user['password']):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Create access token
        access_token = wallet_service.create_access_token(user['_id'])
        
        return {
            "success": True,
            "message": "Login successful",
            "access_token": access_token,
            "user": {
                "name": user['name'],
                "email": user['email'],
                "ftc_address": user['ftc_address'],
                "secret_key": user['secret_key'],
                "ftc_balance": user.get('ftc_balance', 0.0)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {str(e)}")
        raise HTTPException(status_code=500, detail="Login failed")

@fitwallet_router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest):
    """Request OTP for password reset"""
    try:
        # Find user
        user = await db.users.find_one({"email": data.email})
        if not user:
            # Don't reveal if email exists
            return {"success": True, "message": "OTP sent to email (if registered)"}
        
        # Generate OTP
        otp = wallet_service.generate_otp()
        
        # Store OTP (expires in 10 minutes)
        otp_storage[data.email] = {
            "otp": otp,
            "expires_at": datetime.now(timezone.utc).timestamp() + 600
        }
        
        # In production, send OTP via email
        # For now, return in response (DEV ONLY)
        logger.info(f"OTP for {data.email}: {otp}")
        
        return {
            "success": True,
            "message": "OTP sent successfully",
            "otp": otp  # DEV ONLY - remove in production
        }
        
    except Exception as e:
        logger.error(f"Forgot password error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to send OTP")

@fitwallet_router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    """Reset password with OTP"""
    try:
        # Verify OTP
        if data.email not in otp_storage:
            raise HTTPException(status_code=400, detail="Invalid or expired OTP")
        
        otp_data = otp_storage[data.email]
        
        if datetime.now(timezone.utc).timestamp() > otp_data['expires_at']:
            del otp_storage[data.email]
            raise HTTPException(status_code=400, detail="OTP expired")
        
        if otp_data['otp'] != data.otp:
            raise HTTPException(status_code=400, detail="Invalid OTP")
        
        # Update password
        new_hash = wallet_service.hash_password(data.new_password)
        
        result = await db.users.update_one(
            {"email": data.email},
            {"$set": {"password": new_hash}}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Remove OTP
        del otp_storage[data.email]
        
        return {
            "success": True,
            "message": "Password reset successful"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Reset password error: {str(e)}")
        raise HTTPException(status_code=500, detail="Password reset failed")

@fitwallet_router.get("/profile")
async def get_profile(user = Depends(get_current_user)):
    """Get user profile"""
    return {
        "name": user['name'],
        "email": user['email'],
        "ftc_address": user['ftc_address'],
        "secret_key": user['secret_key'],
        "ftc_balance": user.get('ftc_balance', 0.0),
        "created_at": user.get('created_at')
    }

@fitwallet_router.put("/profile")
async def update_profile(data: UpdateProfileRequest, user = Depends(get_current_user)):
    """Update user profile"""
    try:
        update_fields = {}
        
        if data.name:
            update_fields['name'] = data.name
        
        if data.ftc_address:
            # Verify FTC address format
            if not data.ftc_address.startswith('FTC') or len(data.ftc_address) != 43:
                raise HTTPException(status_code=400, detail="Invalid FTC address format")
            
            # Check if address already in use
            existing = await db.users.find_one({"ftc_address": data.ftc_address, "_id": {"$ne": user['_id']}})
            if existing:
                raise HTTPException(status_code=400, detail="Address already in use")
            
            update_fields['ftc_address'] = data.ftc_address
        
        if update_fields:
            await db.users.update_one(
                {"_id": user['_id']},
                {"$set": update_fields}
            )
        
        return {
            "success": True,
            "message": "Profile updated successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update profile error: {str(e)}")
        raise HTTPException(status_code=500, detail="Profile update failed")

@fitwallet_router.post("/send")
async def send_ftc(data: SendFTCRequest, user = Depends(get_current_user)):
    """Send FTC to another FitWallet address"""
    try:
        # Validate amount
        if data.amount <= 0:
            raise HTTPException(status_code=400, detail="Amount must be positive")
        
        # Check balance
        if user.get('ftc_balance', 0) < data.amount:
            raise HTTPException(status_code=400, detail="Insufficient balance")
        
        # Find recipient
        recipient = await db.users.find_one({"ftc_address": data.to_address})
        if not recipient:
            raise HTTPException(status_code=404, detail="Recipient address not found")
        
        # Create transaction
        tx_hash = f"FTCTX{wallet_service.generate_secret_key()[:40]}"
        
        transaction = {
            "hash": tx_hash,
            "from_address": user['ftc_address'],
            "to_address": data.to_address,
            "amount": data.amount,
            "memo": data.memo,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "completed",
            "blockchain": "fcoin"
        }
        
        # Update balances
        await db.users.update_one(
            {"_id": user['_id']},
            {"$inc": {"ftc_balance": -data.amount}}
        )
        
        await db.users.update_one(
            {"ftc_address": data.to_address},
            {"$inc": {"ftc_balance": data.amount}}
        )
        
        # Save transaction
        await db.transactions.insert_one(transaction)
        
        return {
            "success": True,
            "message": "FTC sent successfully",
            "transaction": {
                "hash": tx_hash,
                "to": data.to_address,
                "amount": data.amount,
                "timestamp": transaction['timestamp']
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Send FTC error: {str(e)}")
        raise HTTPException(status_code=500, detail="Transaction failed")

@fitwallet_router.get("/balance")
async def get_balance(user = Depends(get_current_user)):
    """Get FTC balance"""
    return {
        "ftc_address": user['ftc_address'],
        "ftc_balance": user.get('ftc_balance', 0.0)
    }

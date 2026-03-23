from fastapi import APIRouter, HTTPException, Depends, Header, BackgroundTasks
from fastapi.responses import JSONResponse
from fitwallet_service import (
    FitWalletService, UserSignup, UserLogin, 
    ForgotPasswordRequest, ResetPasswordRequest,
    UpdateProfileRequest, SendFTCRequest
)
from motor.motor_asyncio import AsyncIOMotorClient
from email_service import EmailService
import os
from datetime import datetime, timezone
import logging
from typing import Optional

logger = logging.getLogger(__name__)

mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'ftc_blockchain_db')]

fitwallet_router = APIRouter(prefix="/api/fitwallet", tags=["FitWallet"])
wallet_service = FitWalletService()

# In-memory OTP storage (use Redis in production)
otp_storage = {}

async def get_current_user(authorization: Optional[str] = Header(None)):
    """Get current user from JWT token"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    if not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Invalid authorization format")
    
    token = authorization.replace('Bearer ', '')
    user_id = wallet_service.decode_token(token)
    
    user = await db.users.find_one({"_id": user_id}, {"password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user

@fitwallet_router.post("/signup")
async def signup(data: UserSignup, background_tasks: BackgroundTasks):
    """Create new FitWallet account with auto-generated address"""
    try:
        # Validate input
        if len(data.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        
        if len(data.name.strip()) < 2:
            raise HTTPException(status_code=400, detail="Name must be at least 2 characters")
        
        # Check if email exists
        existing = await db.users.find_one({"email": data.email.lower()})
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Generate FTC wallet address and secret key
        ftc_address = wallet_service.generate_ftc_address()
        secret_key = wallet_service.generate_secret_key()
        
        # Hash password with bcrypt
        hashed_password = wallet_service.hash_password(data.password)
        
        # Create user document
        user_doc = {
            "_id": ftc_address,
            "name": data.name.strip(),
            "email": data.email.lower(),
            "password": hashed_password,
            "ftc_address": ftc_address,
            "secret_key": secret_key,
            "ftc_balance": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.insert_one(user_doc)
        logger.info(f"New user created: {ftc_address}")
        
        # Send welcome email in background
        background_tasks.add_task(
            EmailService.send_welcome_email,
            data.email.lower(),
            data.name.strip(),
            ftc_address
        )
        
        # Create access token
        access_token = wallet_service.create_access_token(ftc_address)
        
        return {
            "success": True,
            "message": "FitWallet created successfully",
            "access_token": access_token,
            "user": {
                "name": data.name.strip(),
                "email": data.email.lower(),
                "ftc_address": ftc_address,
                "secret_key": secret_key,
                "ftc_balance": 0.0
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Signup error: {str(e)}")
        raise HTTPException(status_code=500, detail="Signup failed. Please try again.")

@fitwallet_router.post("/login")
async def login(data: UserLogin):
    """Login to FitWallet with email and password"""
    try:
        # Find user by email (case-insensitive)
        user = await db.users.find_one({"email": data.email.lower()})
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Verify password
        if not wallet_service.verify_password(data.password, user['password']):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Create access token
        access_token = wallet_service.create_access_token(user['_id'])
        
        logger.info(f"User logged in: {user['_id']}")
        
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
        raise HTTPException(status_code=500, detail="Login failed. Please try again.")

@fitwallet_router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    """Request OTP for password reset"""
    try:
        # Find user
        user = await db.users.find_one({"email": data.email.lower()})
        
        # Always return success (don't reveal if email exists)
        otp = wallet_service.generate_otp()
        email_sent = False
        
        if user:
            # Store OTP (expires in 10 minutes)
            otp_storage[data.email.lower()] = {
                "otp": otp,
                "expires_at": datetime.now(timezone.utc).timestamp() + 600
            }
            
            # Send OTP email in background (mock mode - always succeeds)
            background_tasks.add_task(
                EmailService.send_otp_email,
                data.email.lower(),
                otp,
                user.get('name', 'User')
            )
            
            logger.info(f"OTP generated for {data.email}: {otp}")
        
        response = {
            "success": True,
            "message": "If email exists, OTP has been sent"
        }
        
        # Include OTP in response if email service not configured (DEV MODE)
        import os
        if not os.environ.get('RESEND_API_KEY'):
            response["otp"] = otp
            response["dev_mode"] = True
            response["note"] = "OTP shown because email service not configured"
        
        return response
        
    except Exception as e:
        logger.error(f"Forgot password error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to process request")

@fitwallet_router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    """Reset password with OTP verification"""
    try:
        email = data.email.lower()
        
        # Verify OTP
        if email not in otp_storage:
            raise HTTPException(status_code=400, detail="Invalid or expired OTP")
        
        otp_data = otp_storage[email]
        
        # Check expiry
        if datetime.now(timezone.utc).timestamp() > otp_data['expires_at']:
            del otp_storage[email]
            raise HTTPException(status_code=400, detail="OTP expired")
        
        # Verify OTP
        if otp_data['otp'] != data.otp:
            raise HTTPException(status_code=400, detail="Invalid OTP")
        
        # Validate new password
        if len(data.new_password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        
        # Hash new password
        new_hash = wallet_service.hash_password(data.new_password)
        
        # Update password
        result = await db.users.update_one(
            {"email": email},
            {
                "$set": {
                    "password": new_hash,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Remove OTP
        del otp_storage[email]
        
        logger.info(f"Password reset successful for {email}")
        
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
    """Get user profile information"""
    return {
        "success": True,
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
        update_fields = {"updated_at": datetime.now(timezone.utc).isoformat()}
        
        if data.name:
            if len(data.name.strip()) < 2:
                raise HTTPException(status_code=400, detail="Name must be at least 2 characters")
            update_fields['name'] = data.name.strip()
        
        if data.ftc_address:
            # Verify FTC address format
            if not data.ftc_address.startswith('FTC') or len(data.ftc_address) != 43:
                raise HTTPException(status_code=400, detail="Invalid FTC address format")
            
            # Check if address already in use
            existing = await db.users.find_one({
                "ftc_address": data.ftc_address,
                "_id": {"$ne": user['_id']}
            })
            if existing:
                raise HTTPException(status_code=400, detail="Address already in use")
            
            update_fields['ftc_address'] = data.ftc_address
        
        if len(update_fields) > 1:  # More than just updated_at
            await db.users.update_one(
                {"_id": user['_id']},
                {"$set": update_fields}
            )
            
            logger.info(f"Profile updated for {user['_id']}")
        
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
    """Send FTC to another FitWallet address in FCOIN ecosystem"""
    try:
        # Validate amount
        if data.amount <= 0:
            raise HTTPException(status_code=400, detail="Amount must be positive")
        
        if data.amount > 1000000:
            raise HTTPException(status_code=400, detail="Amount too large")
        
        # Check balance
        current_balance = user.get('ftc_balance', 0)
        if current_balance < data.amount:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient balance. Available: {current_balance} FTC"
            )
        
        # Validate recipient address - support multiple formats
        to_address = data.to_address.strip().upper()
        
        # Accept FTC addresses (32-50 chars) and FW addresses
        is_valid_ftc = (to_address.startswith('FTC') and 32 <= len(to_address) <= 50)
        is_valid_fw = (to_address.startswith('FW') and 30 <= len(to_address) <= 50)
        
        if not (is_valid_ftc or is_valid_fw):
            raise HTTPException(status_code=400, detail="Invalid recipient address format. Must start with FTC or FW")
        
        # Can't send to self
        if to_address == user['ftc_address'].upper():
            raise HTTPException(status_code=400, detail="Cannot send to yourself")
        
        # Find recipient in ecosystem (case-insensitive search)
        recipient = await db.users.find_one({
            "$or": [
                {"ftc_address": to_address},
                {"ftc_address": to_address.lower()},
                {"ftc_address": {"$regex": f"^{to_address}$", "$options": "i"}}
            ]
        })
        
        # If not found locally, create a placeholder for ecosystem transfer
        if not recipient:
            # Store as ecosystem transfer - recipient address recorded for transparency
            logger.info(f"Ecosystem transfer to external address: {to_address}")
        
        # Create transaction hash
        tx_hash = f"FTCTX{wallet_service.generate_secret_key()[:40]}"
        
        # Create transaction record
        transaction = {
            "hash": tx_hash,
            "from_address": user['ftc_address'],
            "to_address": to_address,
            "amount": data.amount,
            "memo": data.memo or "",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "completed",
            "blockchain": "fcoin",
            "ecosystem": "FCOIN_GLOBAL",
            "fee": 0.0,
            "type": "send"
        }
        
        # Update sender balance
        await db.users.update_one(
            {"_id": user['_id']},
            {
                "$inc": {"ftc_balance": -data.amount},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        # Update recipient balance if found locally
        if recipient:
            await db.users.update_one(
                {"_id": recipient['_id']},
                {
                    "$inc": {"ftc_balance": data.amount},
                    "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
                }
            )
        
        # Save transaction to global ledger
        await db.transactions.insert_one(transaction)
        
        # Also save to global_ledger collection for ecosystem transparency
        await db.global_ledger.insert_one({
            **transaction,
            "confirmed": True,
            "block_number": int(datetime.now(timezone.utc).timestamp())
        })
        
        logger.info(f"Transaction {tx_hash}: {data.amount} FTC from {user['ftc_address']} to {to_address}")
        
        return {
            "success": True,
            "message": "FTC sent successfully",
            "transaction": {
                "hash": tx_hash,
                "to": to_address,
                "amount": data.amount,
                "timestamp": transaction['timestamp'],
                "new_balance": current_balance - data.amount,
                "ecosystem": "FCOIN_GLOBAL"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Send FTC error: {str(e)}")
        raise HTTPException(status_code=500, detail="Transaction failed. Please try again.")

@fitwallet_router.get("/balance")
async def get_balance(user = Depends(get_current_user)):
    """Get current FTC balance"""
    return {
        "success": True,
        "ftc_address": user['ftc_address'],
        "ftc_balance": user.get('ftc_balance', 0.0)
    }

@fitwallet_router.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Test database connection
        await db.command('ping')
        return {
            "status": "healthy",
            "service": "FitWallet",
            "database": "connected"
        }
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "error": str(e)
            }
        )

@fitwallet_router.get("/transactions")
async def get_user_transactions(user = Depends(get_current_user)):
    """Get all transactions for the current user"""
    try:
        # Get all transactions where user is sender or receiver
        transactions = await db.transactions.find({
            "$or": [
                {"from_address": user['ftc_address']},
                {"to_address": user['ftc_address']}
            ]
        }, {"_id": 0}).sort("timestamp", -1).to_list(100)
        
        # Also get mining claims
        mining_claims = await db.mining_sessions.find({
            "wallet_address": user['_id'],
            "type": "auto_claim"
        }, {"_id": 0}).sort("timestamp", -1).to_list(100)
        
        # Convert mining claims to transaction format
        for claim in mining_claims:
            transactions.append({
                "hash": f"MINING_{claim.get('id', '')}",
                "from_address": "FTC_MINING_POOL",
                "to_address": user['ftc_address'],
                "amount": claim.get('ftc_mined', 0),
                "timestamp": claim.get('timestamp'),
                "status": "completed",
                "type": "mining",
                "memo": f"Mining reward - {claim.get('mining_power', 0):.2f} MH/s"
            })
        
        # Sort by timestamp
        transactions.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
        
        return {
            "success": True,
            "transactions": transactions[:100]  # Limit to 100
        }
        
    except Exception as e:
        logger.error(f"Get transactions error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch transactions")

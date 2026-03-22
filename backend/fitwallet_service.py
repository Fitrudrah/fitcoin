from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone, timedelta
import secrets
import bcrypt
import random
import string
import jwt
from fastapi import HTTPException
import logging
import os

logger = logging.getLogger(__name__)

# Get JWT secret from environment
JWT_SECRET = os.getenv('JWT_SECRET', 'ftc-secret-key-change-in-production-2026')
JWT_ALGORITHM = 'HS256'

class FitWalletService:
    """FitWallet - Secure custom wallet system for FCOIN BLOCKCHAIN"""
    
    @staticmethod
    def generate_ftc_address() -> str:
        """Generate unique FTC wallet address"""
        random_hex = secrets.token_hex(20)
        return f"FTC{random_hex.upper()}"
    
    @staticmethod
    def generate_secret_key() -> str:
        """Generate universal secret key (never changes)"""
        return secrets.token_hex(32).upper()
    
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash password using bcrypt for secure storage"""
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')
    
    @staticmethod
    def verify_password(password: str, hashed: str) -> bool:
        """Verify password against bcrypt hash"""
        try:
            return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
        except Exception as e:
            logger.error(f"Password verification error: {str(e)}")
            return False
    
    @staticmethod
    def generate_otp() -> str:
        """Generate 6-digit OTP"""
        return ''.join(random.choices(string.digits, k=6))
    
    @staticmethod
    def create_access_token(user_id: str, expires_delta: timedelta = timedelta(days=7)) -> str:
        """Create JWT access token"""
        expire = datetime.now(timezone.utc) + expires_delta
        to_encode = {
            "sub": user_id,
            "exp": expire,
            "iat": datetime.now(timezone.utc)
        }
        return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    @staticmethod
    def decode_token(token: str) -> str:
        """Decode JWT token and return user_id"""
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload.get("sub")
            if not user_id:
                raise HTTPException(status_code=401, detail="Invalid token")
            return user_id
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")

class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    new_password: str

class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    ftc_address: Optional[str] = None

class SendFTCRequest(BaseModel):
    to_address: str
    amount: float
    memo: Optional[str] = None

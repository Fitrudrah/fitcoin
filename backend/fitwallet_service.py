from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone, timedelta
import secrets
import hashlib
import random
import string
import jwt
from fastapi import HTTPException
import logging

logger = logging.getLogger(__name__)

class FitWalletService:
    """FitWallet - Custom wallet system for FCOIN BLOCKCHAIN"""
    
    @staticmethod
    def generate_ftc_address() -> str:
        """Generate unique FTC wallet address"""
        # Format: FTC + 40 hex characters
        random_hex = secrets.token_hex(20)  # 40 chars
        return f"FTC{random_hex.upper()}"
    
    @staticmethod
    def generate_secret_key() -> str:
        """Generate universal secret key (never changes)"""
        # 64 character secret key
        return secrets.token_hex(32).upper()
    
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash password for secure storage"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    @staticmethod
    def verify_password(password: str, hashed: str) -> bool:
        """Verify password against hash"""
        return hashlib.sha256(password.encode()).hexdigest() == hashed
    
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
            "exp": expire
        }
        return jwt.encode(to_encode, "ftc-secret-key-2026", algorithm="HS256")
    
    @staticmethod
    def decode_token(token: str) -> str:
        """Decode JWT token and return user_id"""
        try:
            payload = jwt.decode(token, "ftc-secret-key-2026", algorithms=["HS256"])
            return payload.get("sub")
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

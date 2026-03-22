import os
import logging
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Mock OTP mode - always enabled for this platform
MOCK_OTP_MODE = True
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'noreply@ftcoin.io')

# Store mock OTPs for verification
mock_otp_store = {}

class EmailService:
    """Email service for sending OTP and notifications - MOCK MODE"""
    
    @staticmethod
    async def send_otp_email(recipient_email: str, otp: str, user_name: str = "User") -> bool:
        """Send OTP email for password reset - MOCK MODE: OTP shown on screen"""
        # Store OTP for mock verification
        mock_otp_store[recipient_email.lower()] = otp
        logger.info(f"[MOCK OTP] Email: {recipient_email}, OTP: {otp}")
        
        # Always return True in mock mode - OTP will be shown on screen
        return True
    
    @staticmethod
    async def send_welcome_email(recipient_email: str, user_name: str, ftc_address: str) -> bool:
        """Send welcome email after signup - MOCK MODE"""
        logger.info(f"[MOCK EMAIL] Welcome email for {recipient_email} - FTC Address: {ftc_address}")
        return True
    
    @staticmethod
    def get_mock_otp(email: str) -> str:
        """Get stored mock OTP for email"""
        return mock_otp_store.get(email.lower(), None)

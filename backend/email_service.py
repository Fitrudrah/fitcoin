import os
import asyncio
import logging
import resend
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Initialize Resend
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

class EmailService:
    """Email service for sending OTP and notifications"""
    
    @staticmethod
    async def send_otp_email(recipient_email: str, otp: str, user_name: str = "User") -> bool:
        """Send OTP email for password reset"""
        if not resend.api_key:
            logger.warning("RESEND_API_KEY not configured - OTP will be returned in response")
            return False
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #030303;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #030303; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #0B0C10; border-radius: 16px; border: 1px solid #1A1D24;">
                            <!-- Header -->
                            <tr>
                                <td style="padding: 40px 40px 20px 40px; text-align: center; border-bottom: 1px solid #1A1D24;">
                                    <h1 style="margin: 0; color: #00E5FF; font-size: 28px; font-weight: bold;">
                                        FitWallet
                                    </h1>
                                    <p style="margin: 10px 0 0 0; color: #8B949E; font-size: 14px;">
                                        FutureCoin Blockchain Platform
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px;">
                                    <h2 style="margin: 0 0 20px 0; color: #ffffff; font-size: 24px;">
                                        Password Reset Request
                                    </h2>
                                    <p style="margin: 0 0 20px 0; color: #8B949E; font-size: 16px; line-height: 1.6;">
                                        Hello {user_name},
                                    </p>
                                    <p style="margin: 0 0 30px 0; color: #8B949E; font-size: 16px; line-height: 1.6;">
                                        We received a request to reset your FitWallet password. Use the OTP code below to complete the process:
                                    </p>
                                    
                                    <!-- OTP Box -->
                                    <table width="100%" cellpadding="0" cellspacing="0">
                                        <tr>
                                            <td align="center" style="padding: 30px; background: linear-gradient(135deg, #00E5FF10 0%, #B026FF10 100%); border-radius: 12px; border: 1px solid #00E5FF30;">
                                                <p style="margin: 0 0 10px 0; color: #8B949E; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">
                                                    Your OTP Code
                                                </p>
                                                <p style="margin: 0; color: #00E5FF; font-size: 42px; font-weight: bold; letter-spacing: 8px; font-family: monospace;">
                                                    {otp}
                                                </p>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <p style="margin: 30px 0 0 0; color: #8B949E; font-size: 14px; line-height: 1.6;">
                                        This code will expire in <strong style="color: #ffffff;">10 minutes</strong>.
                                    </p>
                                    <p style="margin: 20px 0 0 0; color: #8B949E; font-size: 14px; line-height: 1.6;">
                                        If you didn't request this, please ignore this email or contact support if you have concerns.
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="padding: 30px 40px; border-top: 1px solid #1A1D24; text-align: center;">
                                    <p style="margin: 0; color: #4B5563; font-size: 12px;">
                                        FutureCoin (FTC) - Web4 Blockchain Platform
                                    </p>
                                    <p style="margin: 10px 0 0 0; color: #4B5563; font-size: 12px;">
                                        Powered by FitWallet Security
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        
        params = {
            "from": SENDER_EMAIL,
            "to": [recipient_email],
            "subject": f"FitWallet Password Reset - OTP: {otp}",
            "html": html_content
        }
        
        try:
            email = await asyncio.to_thread(resend.Emails.send, params)
            logger.info(f"OTP email sent to {recipient_email}, ID: {email.get('id')}")
            return True
        except Exception as e:
            logger.error(f"Failed to send OTP email: {str(e)}")
            return False
    
    @staticmethod
    async def send_welcome_email(recipient_email: str, user_name: str, ftc_address: str) -> bool:
        """Send welcome email after signup"""
        if not resend.api_key:
            logger.warning("RESEND_API_KEY not configured - skipping welcome email")
            return False
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #030303;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #030303; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #0B0C10; border-radius: 16px; border: 1px solid #1A1D24;">
                            <!-- Header -->
                            <tr>
                                <td style="padding: 40px 40px 20px 40px; text-align: center; border-bottom: 1px solid #1A1D24;">
                                    <h1 style="margin: 0; color: #00E5FF; font-size: 28px; font-weight: bold;">
                                        Welcome to FitWallet!
                                    </h1>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px;">
                                    <h2 style="margin: 0 0 20px 0; color: #ffffff; font-size: 24px;">
                                        Hello {user_name}!
                                    </h2>
                                    <p style="margin: 0 0 20px 0; color: #8B949E; font-size: 16px; line-height: 1.6;">
                                        Your FitWallet has been created successfully. Welcome to the FutureCoin ecosystem!
                                    </p>
                                    
                                    <!-- Address Box -->
                                    <table width="100%" cellpadding="0" cellspacing="0">
                                        <tr>
                                            <td style="padding: 20px; background-color: #030303; border-radius: 12px; border: 1px solid #00FF4130;">
                                                <p style="margin: 0 0 10px 0; color: #8B949E; font-size: 12px; text-transform: uppercase; letter-spacing: 2px;">
                                                    Your FTC Address
                                                </p>
                                                <p style="margin: 0; color: #00FF41; font-size: 14px; font-family: monospace; word-break: break-all;">
                                                    {ftc_address}
                                                </p>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <p style="margin: 30px 0 0 0; color: #8B949E; font-size: 14px; line-height: 1.6;">
                                        You can now:
                                    </p>
                                    <ul style="margin: 10px 0 0 0; padding-left: 20px; color: #8B949E; font-size: 14px; line-height: 2;">
                                        <li>Mine FTC tokens</li>
                                        <li>Send and receive FTC</li>
                                        <li>Scan token contracts with FtcCheck</li>
                                        <li>Access the global crypto exchange</li>
                                    </ul>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="padding: 30px 40px; border-top: 1px solid #1A1D24; text-align: center;">
                                    <p style="margin: 0; color: #4B5563; font-size: 12px;">
                                        Keep your secret key safe - never share it with anyone!
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        
        params = {
            "from": SENDER_EMAIL,
            "to": [recipient_email],
            "subject": "Welcome to FitWallet - Your FTC Address is Ready!",
            "html": html_content
        }
        
        try:
            email = await asyncio.to_thread(resend.Emails.send, params)
            logger.info(f"Welcome email sent to {recipient_email}, ID: {email.get('id')}")
            return True
        except Exception as e:
            logger.error(f"Failed to send welcome email: {str(e)}")
            return False

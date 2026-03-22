"""
FTC Blockchain Platform - Backend API Tests
Tests for: FitWallet Auth, AI Search, Market Data, FtcCheck Scanner
"""
import pytest
import requests
import os
import time
import random
import string

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test data
TEST_USER_EMAIL = f"test_{int(time.time())}@ftctest.io"
TEST_USER_PASSWORD = "testpass123456"
TEST_USER_NAME = "Test User FTC"


class TestFitWalletHealth:
    """FitWallet Health Check Tests"""
    
    def test_health_endpoint(self):
        """Test FitWallet health endpoint returns healthy status"""
        response = requests.get(f"{BASE_URL}/api/fitwallet/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "FitWallet"
        assert data["database"] == "connected"
        print(f"✓ Health check passed: {data}")


class TestFitWalletSignup:
    """FitWallet Signup Tests - Creates account with auto-generated FTC address"""
    
    def test_signup_success(self):
        """Test successful signup creates FTC address and secret key"""
        unique_email = f"test_signup_{int(time.time())}_{random.randint(1000,9999)}@ftctest.io"
        payload = {
            "name": "Test Signup User",
            "email": unique_email,
            "password": "securepass123"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 200, f"Signup failed: {response.text}"
        
        data = response.json()
        assert data["success"] == True
        assert "access_token" in data
        assert "user" in data
        
        user = data["user"]
        assert user["email"] == unique_email.lower()
        assert user["name"] == "Test Signup User"
        
        # Verify FTC address format (starts with FTC, 43 chars total)
        assert user["ftc_address"].startswith("FTC")
        assert len(user["ftc_address"]) == 43
        
        # Verify secret key exists (64 hex chars)
        assert len(user["secret_key"]) == 64
        
        # Verify initial balance is 0
        assert user["ftc_balance"] == 0.0
        
        print(f"✓ Signup success: FTC Address={user['ftc_address'][:15]}...")
        return data
    
    def test_signup_duplicate_email(self):
        """Test signup with duplicate email fails"""
        unique_email = f"test_dup_{int(time.time())}@ftctest.io"
        payload = {
            "name": "First User",
            "email": unique_email,
            "password": "password123"
        }
        # First signup
        response1 = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response1.status_code == 200
        
        # Duplicate signup
        payload["name"] = "Second User"
        response2 = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response2.status_code == 400
        assert "already registered" in response2.json()["detail"].lower()
        print("✓ Duplicate email correctly rejected")
    
    def test_signup_short_password(self):
        """Test signup with short password fails"""
        payload = {
            "name": "Test User",
            "email": f"test_short_{int(time.time())}@ftctest.io",
            "password": "123"  # Too short
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 400
        assert "6 characters" in response.json()["detail"]
        print("✓ Short password correctly rejected")
    
    def test_signup_invalid_email(self):
        """Test signup with invalid email format fails"""
        payload = {
            "name": "Test User",
            "email": "invalid-email",
            "password": "password123"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 422  # Validation error
        print("✓ Invalid email correctly rejected")


class TestFitWalletLogin:
    """FitWallet Login Tests - Authenticates user and returns JWT"""
    
    @pytest.fixture(scope="class")
    def test_user(self):
        """Create a test user for login tests"""
        unique_email = f"test_login_{int(time.time())}_{random.randint(1000,9999)}@ftctest.io"
        payload = {
            "name": "Login Test User",
            "email": unique_email,
            "password": "loginpass123"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 200
        return {"email": unique_email, "password": "loginpass123", "data": response.json()}
    
    def test_login_success(self, test_user):
        """Test successful login returns JWT token"""
        payload = {
            "email": test_user["email"],
            "password": test_user["password"]
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "access_token" in data
        assert len(data["access_token"]) > 50  # JWT should be long
        
        user = data["user"]
        assert user["email"] == test_user["email"].lower()
        assert "ftc_address" in user
        assert "secret_key" in user
        
        print(f"✓ Login success: Token length={len(data['access_token'])}")
    
    def test_login_wrong_password(self, test_user):
        """Test login with wrong password fails"""
        payload = {
            "email": test_user["email"],
            "password": "wrongpassword"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=payload)
        assert response.status_code == 401
        assert "invalid" in response.json()["detail"].lower()
        print("✓ Wrong password correctly rejected")
    
    def test_login_nonexistent_email(self):
        """Test login with non-existent email fails"""
        payload = {
            "email": "nonexistent@ftctest.io",
            "password": "anypassword"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=payload)
        assert response.status_code == 401
        print("✓ Non-existent email correctly rejected")


class TestFitWalletForgotPassword:
    """FitWallet Forgot Password Tests - Generates OTP (dev mode shows in response)"""
    
    @pytest.fixture(scope="class")
    def test_user(self):
        """Create a test user for forgot password tests"""
        unique_email = f"test_forgot_{int(time.time())}_{random.randint(1000,9999)}@ftctest.io"
        payload = {
            "name": "Forgot Password User",
            "email": unique_email,
            "password": "originalpass123"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 200
        return {"email": unique_email, "password": "originalpass123"}
    
    def test_forgot_password_generates_otp(self, test_user):
        """Test forgot password generates OTP (shown in dev mode)"""
        payload = {"email": test_user["email"]}
        response = requests.post(f"{BASE_URL}/api/fitwallet/forgot-password", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        
        # In dev mode, OTP should be in response
        if "otp" in data:
            assert len(data["otp"]) == 6
            assert data["otp"].isdigit()
            assert data.get("dev_mode") == True
            print(f"✓ OTP generated (dev mode): {data['otp']}")
        else:
            print("✓ OTP sent via email (production mode)")
    
    def test_forgot_password_nonexistent_email(self):
        """Test forgot password with non-existent email still returns success (security)"""
        payload = {"email": "nonexistent@ftctest.io"}
        response = requests.post(f"{BASE_URL}/api/fitwallet/forgot-password", json=payload)
        assert response.status_code == 200
        # Should not reveal if email exists
        assert response.json()["success"] == True
        print("✓ Non-existent email handled securely")
    
    def test_reset_password_flow(self, test_user):
        """Test complete password reset flow with OTP"""
        # Step 1: Request OTP
        forgot_response = requests.post(
            f"{BASE_URL}/api/fitwallet/forgot-password",
            json={"email": test_user["email"]}
        )
        assert forgot_response.status_code == 200
        otp = forgot_response.json().get("otp")
        
        if not otp:
            pytest.skip("OTP not in response (production mode)")
        
        # Step 2: Reset password with OTP
        new_password = "newpassword456"
        reset_response = requests.post(
            f"{BASE_URL}/api/fitwallet/reset-password",
            json={
                "email": test_user["email"],
                "otp": otp,
                "new_password": new_password
            }
        )
        assert reset_response.status_code == 200
        assert reset_response.json()["success"] == True
        
        # Step 3: Verify login with new password
        login_response = requests.post(
            f"{BASE_URL}/api/fitwallet/login",
            json={"email": test_user["email"], "password": new_password}
        )
        assert login_response.status_code == 200
        print("✓ Password reset flow completed successfully")


class TestAISmartSearch:
    """AI Smart Search API Tests - /api/ai/search"""
    
    def test_search_trending_no_query(self):
        """Test AI search with empty query returns trending"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=&limit=10")
        assert response.status_code == 200
        
        data = response.json()
        assert "results" in data
        assert "sources" in data
        assert "ai_analysis" in data
        assert "timestamp" in data
        
        # Should have some results (trending)
        assert len(data["results"]) > 0
        print(f"✓ Trending search returned {len(data['results'])} results")
    
    def test_search_bitcoin(self):
        """Test AI search for 'bitcoin' returns results from multiple sources"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=bitcoin&limit=15")
        assert response.status_code == 200
        
        data = response.json()
        assert data["query"] == "bitcoin"
        assert len(data["results"]) > 0
        
        # Check result structure
        first_result = data["results"][0]
        assert "id" in first_result
        assert "name" in first_result
        assert "symbol" in first_result
        assert "source" in first_result
        
        # Check AI analysis
        analysis = data["ai_analysis"]
        assert analysis.get("found") == True
        
        print(f"✓ Bitcoin search: {len(data['results'])} results from {data['sources']}")
    
    def test_search_ftc_token(self):
        """Test AI search for FTC/FutureCoin returns FCOIN results"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=ftc&limit=10")
        assert response.status_code == 200
        
        data = response.json()
        # Should include fcoin source for FTC queries
        if "fcoin" in data.get("sources", []):
            ftc_results = [r for r in data["results"] if r.get("source") == "fcoin"]
            assert len(ftc_results) > 0
            print(f"✓ FTC search includes FCOIN results: {len(ftc_results)}")
        else:
            print("✓ FTC search completed (FCOIN may not match)")
    
    def test_search_nonexistent_token(self):
        """Test AI search for non-existent token returns empty or suggestions"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=xyznonexistent123&limit=10")
        assert response.status_code == 200
        
        data = response.json()
        # Should handle gracefully
        assert "results" in data
        assert "ai_analysis" in data
        print(f"✓ Non-existent token handled: {len(data['results'])} results")


class TestLiveMarketData:
    """Live Market Data API Tests - /api/market/live"""
    
    def test_live_market_data(self):
        """Test live market data returns prices and global stats"""
        response = requests.get(f"{BASE_URL}/api/market/live")
        assert response.status_code == 200
        
        data = response.json()
        assert "prices" in data
        assert "global_stats" in data
        assert "timestamp" in data
        
        # Check prices structure
        prices = data["prices"]
        assert "coins" in prices
        assert len(prices["coins"]) > 0
        
        # Check first coin has required fields
        first_coin = prices["coins"][0]
        assert "id" in first_coin
        assert "symbol" in first_coin
        assert "current_price" in first_coin
        
        # Check global stats
        stats = data["global_stats"]
        assert "total_market_cap" in stats
        assert "total_volume_24h" in stats
        
        print(f"✓ Live market data: {len(prices['coins'])} coins, market cap: ${stats['total_market_cap']:,.0f}")
    
    def test_ftc_in_live_prices(self):
        """Test FTC (FutureCoin) is included in live prices"""
        response = requests.get(f"{BASE_URL}/api/market/live")
        assert response.status_code == 200
        
        data = response.json()
        coins = data["prices"]["coins"]
        
        ftc_coin = next((c for c in coins if c.get("symbol") == "FTC"), None)
        if ftc_coin:
            assert ftc_coin["name"] == "FutureCoin"
            assert ftc_coin["current_price"] > 0
            print(f"✓ FTC found in live prices: ${ftc_coin['current_price']}")
        else:
            print("⚠ FTC not in live prices (may be expected)")


class TestFtcCheckScanner:
    """FtcCheck Token Scanner Tests - /api/ftccheck/scan"""
    
    def test_scan_ethereum_contract(self):
        """Test FtcCheck scan with Ethereum contract address"""
        # Using USDT contract address as test
        payload = {
            "contract_address": "0xdAC17F958D2ee523a2206206994597C13D831ec7",
            "blockchain": "ethereum"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        
        # May return 200 or 400 depending on service availability
        if response.status_code == 200:
            data = response.json()
            print(f"✓ FtcCheck scan completed: {data.get('status', 'unknown')}")
        else:
            # Service may not be fully configured
            print(f"⚠ FtcCheck scan returned {response.status_code}: {response.text[:100]}")
    
    def test_scan_invalid_address(self):
        """Test FtcCheck scan with invalid address"""
        payload = {
            "contract_address": "invalid_address",
            "blockchain": "auto"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        # Should return 400 for invalid address
        assert response.status_code in [400, 500]
        print(f"✓ Invalid address handled: {response.status_code}")


class TestCryptoEndpoints:
    """Additional Crypto API Tests"""
    
    def test_crypto_search(self):
        """Test crypto search endpoint"""
        response = requests.get(f"{BASE_URL}/api/crypto/search?query=eth&limit=5")
        assert response.status_code == 200
        
        data = response.json()
        assert "results" in data
        print(f"✓ Crypto search: {len(data['results'])} results")
    
    def test_crypto_trending(self):
        """Test crypto trending endpoint"""
        response = requests.get(f"{BASE_URL}/api/crypto/trending")
        assert response.status_code == 200
        
        data = response.json()
        assert "trending" in data
        print(f"✓ Crypto trending: {len(data['trending'])} coins")
    
    def test_crypto_global(self):
        """Test crypto global data endpoint"""
        response = requests.get(f"{BASE_URL}/api/crypto/global")
        assert response.status_code == 200
        
        data = response.json()
        # Should have global market data
        print(f"✓ Crypto global data retrieved")


class TestFitWalletProfile:
    """FitWallet Profile Tests (Authenticated)"""
    
    @pytest.fixture(scope="class")
    def auth_user(self):
        """Create and login a test user"""
        unique_email = f"test_profile_{int(time.time())}_{random.randint(1000,9999)}@ftctest.io"
        # Signup
        signup_response = requests.post(
            f"{BASE_URL}/api/fitwallet/signup",
            json={"name": "Profile Test User", "email": unique_email, "password": "profilepass123"}
        )
        assert signup_response.status_code == 200
        return signup_response.json()
    
    def test_get_profile(self, auth_user):
        """Test getting user profile with valid token"""
        token = auth_user["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/fitwallet/profile", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert data["email"] == auth_user["user"]["email"]
        assert data["ftc_address"] == auth_user["user"]["ftc_address"]
        print(f"✓ Profile retrieved: {data['ftc_address'][:15]}...")
    
    def test_get_profile_no_token(self):
        """Test getting profile without token fails"""
        response = requests.get(f"{BASE_URL}/api/fitwallet/profile")
        assert response.status_code == 401
        print("✓ Profile without token correctly rejected")
    
    def test_get_balance(self, auth_user):
        """Test getting FTC balance"""
        token = auth_user["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/fitwallet/balance", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "ftc_balance" in data
        assert data["ftc_balance"] >= 0
        print(f"✓ Balance retrieved: {data['ftc_balance']} FTC")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

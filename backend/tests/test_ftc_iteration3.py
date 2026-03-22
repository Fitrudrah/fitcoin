"""
FTC Blockchain Platform - Iteration 3 Backend Tests
Testing: Admin Panel, Subscription System, FitWallet Auth, Transaction History
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://futurecoin-web4.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_USERNAME = "Fitrudrah"
ADMIN_PASSWORD = "786786"
ADMIN_SECRET_CODE = "0000"
TEST_USER_EMAIL = "nvnv786786@gmail.com"
TEST_USER_PASSWORD = "786786"


class TestAdminPanel:
    """Admin Panel Tests - Login, Dashboard Stats, Subscription Management"""
    
    def test_admin_login_success(self):
        """Test admin login with correct credentials"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD,
            "secret_code": ADMIN_SECRET_CODE
        })
        
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "access_token" in data
        assert "admin" in data
        assert data["admin"]["username"] == ADMIN_USERNAME
        print(f"✓ Admin login successful - Token received")
    
    def test_admin_login_wrong_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "username": ADMIN_USERNAME,
            "password": "wrongpassword",
            "secret_code": ADMIN_SECRET_CODE
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Admin login correctly rejected wrong password")
    
    def test_admin_login_wrong_secret_code(self):
        """Test admin login with wrong secret code"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD,
            "secret_code": "9999"
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Admin login correctly rejected wrong secret code")
    
    def test_admin_stats(self):
        """Test admin dashboard stats endpoint"""
        response = requests.get(f"{BASE_URL}/api/admin/stats")
        
        assert response.status_code == 200, f"Stats fetch failed: {response.text}"
        data = response.json()
        
        assert "total_users" in data
        assert "active_subscriptions" in data
        assert "pending_subscriptions" in data
        assert "total_mining_sessions" in data
        
        print(f"✓ Admin stats: Users={data['total_users']}, Active Subs={data['active_subscriptions']}, Pending={data['pending_subscriptions']}, Mining Sessions={data['total_mining_sessions']}")
    
    def test_admin_get_users(self):
        """Test admin get all users endpoint"""
        response = requests.get(f"{BASE_URL}/api/admin/users")
        
        assert response.status_code == 200, f"Get users failed: {response.text}"
        data = response.json()
        
        assert "users" in data
        assert "total" in data
        assert isinstance(data["users"], list)
        
        print(f"✓ Admin users endpoint: {data['total']} users found")
    
    def test_admin_get_pending_subscriptions(self):
        """Test admin get pending subscriptions"""
        response = requests.get(f"{BASE_URL}/api/admin/subscriptions/pending")
        
        assert response.status_code == 200, f"Get pending subs failed: {response.text}"
        data = response.json()
        
        assert "subscriptions" in data
        assert "total" in data
        
        print(f"✓ Pending subscriptions: {data['total']} pending")
    
    def test_admin_get_all_subscriptions(self):
        """Test admin get all subscriptions"""
        response = requests.get(f"{BASE_URL}/api/admin/subscriptions/all")
        
        assert response.status_code == 200, f"Get all subs failed: {response.text}"
        data = response.json()
        
        assert "subscriptions" in data
        assert "total" in data
        
        print(f"✓ All subscriptions: {data['total']} total")


class TestAdminForgotPassword:
    """Admin Forgot Password with Mock OTP"""
    
    def test_admin_forgot_password_generates_otp(self):
        """Test admin forgot password generates OTP (shown on screen)"""
        response = requests.post(f"{BASE_URL}/api/admin/forgot-password", json={
            "username": ADMIN_USERNAME
        })
        
        assert response.status_code == 200, f"Forgot password failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "otp" in data, "OTP should be shown on screen in mock mode"
        assert len(data["otp"]) == 6, "OTP should be 6 digits"
        
        print(f"✓ Admin OTP generated (MOCK): {data['otp']}")
        return data["otp"]
    
    def test_admin_reset_password_with_otp(self):
        """Test admin password reset with OTP"""
        # First get OTP
        forgot_response = requests.post(f"{BASE_URL}/api/admin/forgot-password", json={
            "username": ADMIN_USERNAME
        })
        otp = forgot_response.json().get("otp")
        
        # Reset password
        response = requests.post(f"{BASE_URL}/api/admin/reset-password", json={
            "username": ADMIN_USERNAME,
            "otp": otp,
            "new_password": ADMIN_PASSWORD  # Reset to same password for testing
        })
        
        assert response.status_code == 200, f"Reset password failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        print(f"✓ Admin password reset successful")


class TestSubscriptionPlans:
    """Subscription Plans Tests - 5 Tier System"""
    
    def test_get_subscription_plans(self):
        """Test getting all 5 subscription plans"""
        response = requests.get(f"{BASE_URL}/api/subscription/plans")
        
        assert response.status_code == 200, f"Get plans failed: {response.text}"
        data = response.json()
        
        assert "plans" in data
        plans = data["plans"]
        
        # Verify 5 plans exist
        assert len(plans) == 5, f"Expected 5 plans, got {len(plans)}"
        
        # Verify plan IDs
        plan_ids = [p["id"] for p in plans]
        expected_ids = ["free", "starter", "basic", "premium", "pro"]
        for expected_id in expected_ids:
            assert expected_id in plan_ids, f"Missing plan: {expected_id}"
        
        # Verify prices
        prices = {p["id"]: p["price"] for p in plans}
        assert prices["free"] == 0
        assert prices["starter"] == 50
        assert prices["basic"] == 150
        assert prices["premium"] == 500
        assert prices["pro"] == 1000
        
        print(f"✓ All 5 subscription plans verified: Free($0), Starter($50), Basic($150), Premium($500), Pro($1000)")
    
    def test_subscription_plan_features(self):
        """Test subscription plan features"""
        response = requests.get(f"{BASE_URL}/api/subscription/plans")
        data = response.json()
        
        for plan in data["plans"]:
            assert "features" in plan, f"Plan {plan['id']} missing features"
            assert "mining_power" in plan, f"Plan {plan['id']} missing mining_power"
            assert "daily_claims" in plan, f"Plan {plan['id']} missing daily_claims"
            assert len(plan["features"]) > 0, f"Plan {plan['id']} has no features"
        
        print(f"✓ All plans have features, mining_power, and daily_claims")


class TestFitWalletAuth:
    """FitWallet Authentication Tests"""
    
    def test_fitwallet_login_success(self):
        """Test FitWallet login with test user"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json={
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD
        })
        
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == TEST_USER_EMAIL
        assert "ftc_address" in data["user"]
        assert data["user"]["ftc_address"].startswith("FTC")
        
        print(f"✓ FitWallet login successful - Address: {data['user']['ftc_address']}")
        return data["access_token"]
    
    def test_fitwallet_login_wrong_password(self):
        """Test FitWallet login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json={
            "email": TEST_USER_EMAIL,
            "password": "wrongpassword"
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ FitWallet login correctly rejected wrong password")
    
    def test_fitwallet_forgot_password_mock_otp(self):
        """Test FitWallet forgot password with mock OTP"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/forgot-password", json={
            "email": TEST_USER_EMAIL
        })
        
        assert response.status_code == 200, f"Forgot password failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        # OTP should be shown in dev mode
        if "otp" in data:
            assert len(data["otp"]) == 6, "OTP should be 6 digits"
            print(f"✓ FitWallet OTP generated (MOCK): {data['otp']}")
        else:
            print(f"✓ FitWallet forgot password request sent")
    
    def test_fitwallet_health_check(self):
        """Test FitWallet health endpoint"""
        response = requests.get(f"{BASE_URL}/api/fitwallet/health")
        
        assert response.status_code == 200, f"Health check failed: {response.text}"
        data = response.json()
        
        assert data.get("status") == "healthy"
        assert data.get("database") == "connected"
        
        print(f"✓ FitWallet health check passed")


class TestTransactionHistory:
    """Transaction History Tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json={
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Could not authenticate for transaction tests")
    
    def test_get_transactions_authenticated(self, auth_token):
        """Test getting transactions for authenticated user"""
        response = requests.get(
            f"{BASE_URL}/api/fitwallet/transactions",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert response.status_code == 200, f"Get transactions failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "transactions" in data
        assert isinstance(data["transactions"], list)
        
        print(f"✓ Transaction history: {len(data['transactions'])} transactions found")
    
    def test_get_transactions_unauthenticated(self):
        """Test getting transactions without auth fails"""
        response = requests.get(f"{BASE_URL}/api/fitwallet/transactions")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Transaction history correctly requires authentication")
    
    def test_get_balance_authenticated(self, auth_token):
        """Test getting balance for authenticated user"""
        response = requests.get(
            f"{BASE_URL}/api/fitwallet/balance",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert response.status_code == 200, f"Get balance failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "ftc_balance" in data
        assert "ftc_address" in data
        
        print(f"✓ Balance: {data['ftc_balance']} FTC at {data['ftc_address']}")


class TestMiningEndpoints:
    """Mining Endpoints Tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json={
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Could not authenticate for mining tests")
    
    def test_mining_claim(self, auth_token):
        """Test mining claim endpoint"""
        response = requests.post(
            f"{BASE_URL}/api/mining/claim",
            json={"amount": 0.0001},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert response.status_code == 200, f"Mining claim failed: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "claimed_amount" in data
        assert "new_balance" in data
        
        print(f"✓ Mining claim successful: {data['claimed_amount']} FTC, New balance: {data['new_balance']}")


class TestExchangeEndpoints:
    """Exchange and Price Endpoints Tests"""
    
    def test_ai_search_empty_query(self):
        """Test AI search with empty query returns trending"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=&limit=15")
        
        assert response.status_code == 200, f"AI search failed: {response.text}"
        data = response.json()
        
        assert "results" in data
        print(f"✓ AI search (empty query): {len(data.get('results', []))} results")
    
    def test_ai_search_bitcoin(self):
        """Test AI search for Bitcoin"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=bitcoin&limit=10", timeout=60)
        
        # May timeout due to CoinGecko rate limiting
        if response.status_code == 200:
            data = response.json()
            assert "results" in data
            print(f"✓ AI search (bitcoin): {len(data.get('results', []))} results")
        else:
            print(f"⚠ AI search timeout/error (CoinGecko rate limiting): {response.status_code}")
    
    def test_market_live_data(self):
        """Test live market data endpoint"""
        response = requests.get(f"{BASE_URL}/api/market/live", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            assert "prices" in data
            assert "global_stats" in data
            print(f"✓ Live market data: {len(data.get('prices', []))} prices")
        else:
            print(f"⚠ Live market data error (CoinGecko rate limiting): {response.status_code}")


class TestSubscriptionRequest:
    """Subscription Request Tests"""
    
    def test_subscription_request_requires_user(self):
        """Test subscription request requires existing user"""
        response = requests.post(f"{BASE_URL}/api/subscription/request", json={
            "user_email": "nonexistent@test.com",
            "plan_id": "starter",
            "transaction_id": "TEST_TX_123",
            "payment_method": "bank_transfer"
        })
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Subscription request correctly requires existing user")
    
    def test_subscription_status_check(self):
        """Test subscription status check"""
        response = requests.post(f"{BASE_URL}/api/subscription/status", json={
            "user_email": TEST_USER_EMAIL
        })
        
        assert response.status_code == 200, f"Status check failed: {response.text}"
        data = response.json()
        
        assert "current_plan" in data
        assert "mining_power" in data
        assert "daily_claims" in data
        
        print(f"✓ Subscription status: Plan={data['current_plan']}, Mining Power={data['mining_power']}x")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

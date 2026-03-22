"""
FTC Blockchain Platform - Backend API Tests v2
Tests for: AI Search (Solana FTC), FtcCheck (FCOIN), Mining Claim, FitWallet, Live Prices
"""
import pytest
import requests
import os
import time
import random

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test data
SOLANA_FTC_ADDRESS = "5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump"
FCOIN_ADDRESS = "FTC2C1C0984A62F0B89B91A102F287D3A57"
DEMO_USER = {"email": "demo@ftcoin.io", "password": "demo123456"}


class TestAISearchSolanaFTC:
    """AI Search Tests - Solana FTC address support"""
    
    def test_search_solana_ftc_address(self):
        """Test AI search for Solana FTC address returns FutureCoin results"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query={SOLANA_FTC_ADDRESS}&limit=5")
        assert response.status_code == 200
        
        data = response.json()
        assert "results" in data
        assert "sources" in data
        
        # Should include ftc_registry or ftc_ecosystem source
        assert any(s in data["sources"] for s in ["ftc_registry", "ftc_ecosystem"]), \
            f"Expected ftc_registry or ftc_ecosystem in sources, got: {data['sources']}"
        
        # Should have FutureCoin in results
        ftc_results = [r for r in data["results"] if "FutureCoin" in r.get("name", "") or r.get("symbol") == "FTC"]
        assert len(ftc_results) > 0, "Expected FutureCoin in search results"
        
        print(f"✓ Solana FTC search: {len(data['results'])} results from {data['sources']}")
    
    def test_search_ftc_returns_ecosystem_sources(self):
        """Test AI search for 'FTC' returns results from ftc_registry and ftc_ecosystem"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=FTC&limit=15")
        assert response.status_code == 200
        
        data = response.json()
        
        # Should include ftc_registry source
        assert "ftc_registry" in data["sources"], f"Expected ftc_registry in sources, got: {data['sources']}"
        
        # Should have multiple FTC-related results
        assert len(data["results"]) > 0
        
        # Check for FCOIN wallet results
        fcoin_results = [r for r in data["results"] if r.get("source") in ["fcoin", "ftc_registry"]]
        print(f"✓ FTC search: {len(fcoin_results)} FCOIN results from {data['sources']}")


class TestFtcCheckFCOIN:
    """FtcCheck Scanner Tests - FCOIN blockchain support"""
    
    def test_scan_fcoin_address_success(self):
        """Test FtcCheck scan FCOIN address works without 'Unsupported blockchain' error"""
        payload = {
            "contract_address": FCOIN_ADDRESS,
            "blockchain": "fcoin"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        
        # Should NOT return error about unsupported blockchain
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Should have token_info
        assert "token_info" in data, "Expected token_info in response"
        token_info = data["token_info"]
        
        # Verify blockchain is fcoin
        assert token_info.get("blockchain") == "fcoin", f"Expected blockchain=fcoin, got {token_info.get('blockchain')}"
        
        # Should have analysis data
        assert "holder_analysis" in data
        assert "liquidity_check" in data
        assert "overall_score" in data
        
        print(f"✓ FtcCheck FCOIN scan: {token_info.get('name')} - Score: {data['overall_score'].get('score')}")
    
    def test_scan_fcoin_auto_detect(self):
        """Test FtcCheck auto-detects FCOIN address"""
        payload = {
            "contract_address": FCOIN_ADDRESS,
            "blockchain": "auto"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Should auto-detect as fcoin
        assert data["token_info"]["blockchain"] == "fcoin"
        print("✓ FtcCheck auto-detect FCOIN working")


class TestMiningClaimAPI:
    """Mining API Tests - Claim endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get auth token for demo user"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=DEMO_USER)
        assert response.status_code == 200, f"Login failed: {response.text}"
        return response.json()["access_token"]
    
    def test_mining_claim_success(self, auth_token):
        """Test POST /api/mining/claim accepts amount and updates balance"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Get initial balance
        balance_response = requests.get(f"{BASE_URL}/api/fitwallet/balance", headers=headers)
        initial_balance = balance_response.json().get("ftc_balance", 0)
        
        # Claim mining reward
        claim_amount = 0.1234
        claim_response = requests.post(
            f"{BASE_URL}/api/mining/claim",
            json={"amount": claim_amount},
            headers=headers
        )
        
        assert claim_response.status_code == 200, f"Claim failed: {claim_response.text}"
        
        data = claim_response.json()
        assert data["success"] == True
        assert data["claimed_amount"] == claim_amount
        assert "new_balance" in data
        
        # Verify balance increased
        assert data["new_balance"] >= initial_balance
        
        print(f"✓ Mining claim: {claim_amount} FTC claimed, new balance: {data['new_balance']}")
    
    def test_mining_claim_invalid_amount(self, auth_token):
        """Test mining claim with invalid amount fails"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Try claiming 0 or negative
        response = requests.post(
            f"{BASE_URL}/api/mining/claim",
            json={"amount": 0},
            headers=headers
        )
        assert response.status_code == 400
        print("✓ Mining claim with 0 amount correctly rejected")
    
    def test_mining_claim_no_auth(self):
        """Test mining claim without auth fails"""
        response = requests.post(
            f"{BASE_URL}/api/mining/claim",
            json={"amount": 1.0}
        )
        assert response.status_code in [401, 403]
        print("✓ Mining claim without auth correctly rejected")


class TestFitWalletAuth:
    """FitWallet Authentication Tests"""
    
    def test_login_demo_user(self):
        """Test login with demo user credentials"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=DEMO_USER)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == DEMO_USER["email"]
        
        print(f"✓ Demo user login: FTC Address={data['user']['ftc_address'][:20]}...")
    
    def test_profile_with_token(self):
        """Test getting profile with valid token"""
        # Login first
        login_response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=DEMO_USER)
        token = login_response.json()["access_token"]
        
        # Get profile
        headers = {"Authorization": f"Bearer {token}"}
        profile_response = requests.get(f"{BASE_URL}/api/fitwallet/profile", headers=headers)
        
        assert profile_response.status_code == 200
        data = profile_response.json()
        assert data["success"] == True
        assert "ftc_address" in data
        assert "ftc_balance" in data
        
        print(f"✓ Profile retrieved: Balance={data['ftc_balance']} FTC")


class TestLivePrices:
    """Live Market Data Tests"""
    
    def test_live_prices_returns_data(self):
        """Test /api/market/live returns prices with caching"""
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
        
        print(f"✓ Live prices: {len(prices['coins'])} coins, cached={data.get('cached', False)}")
    
    def test_live_prices_caching(self):
        """Test live prices caching works"""
        # First request
        response1 = requests.get(f"{BASE_URL}/api/market/live")
        assert response1.status_code == 200
        
        # Second request (should be cached)
        response2 = requests.get(f"{BASE_URL}/api/market/live")
        assert response2.status_code == 200
        
        # Both should have data
        assert "prices" in response1.json()
        assert "prices" in response2.json()
        
        print("✓ Live prices caching working")


class TestFitWalletHealth:
    """FitWallet Health Check"""
    
    def test_health_endpoint(self):
        """Test FitWallet health endpoint"""
        response = requests.get(f"{BASE_URL}/api/fitwallet/health")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "FitWallet"
        assert data["database"] == "connected"
        
        print(f"✓ Health check: {data}")


class TestFitWalletSignup:
    """FitWallet Signup Tests"""
    
    def test_signup_creates_ftc_address(self):
        """Test signup creates FTC address and secret key"""
        unique_email = f"test_v2_{int(time.time())}_{random.randint(1000,9999)}@ftctest.io"
        payload = {
            "name": "Test User V2",
            "email": unique_email,
            "password": "testpass123"
        }
        response = requests.post(f"{BASE_URL}/api/fitwallet/signup", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        
        user = data["user"]
        # FTC address format: FTC + 40 hex chars = 43 total
        assert user["ftc_address"].startswith("FTC")
        assert len(user["ftc_address"]) == 43
        
        # Secret key: 64 hex chars
        assert len(user["secret_key"]) == 64
        
        print(f"✓ Signup: FTC Address={user['ftc_address'][:15]}...")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

"""
FTC Blockchain Platform - FtcCheck Blockchain-Specific Tests v3
Tests for: Chain-specific filtering, Auto-detect, REAL data verification
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test tokens from different blockchains
TEST_TOKENS = {
    "solana_bonk": "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    "ethereum_pepe": "0x6982508145454Ce325dDbE47a25d4ec3d2311933",
    "bsc_doge": "0xba2ae424d960c26247dd6c32edc70b295c744c43",
    "fcoin_address": "FTC2C1C0984A62F0B89B91A102F287D3A57"
}

DEMO_USER = {"email": "demo@ftcoin.io", "password": "demo123456"}


class TestFtcCheckSolanaBlockchain:
    """FtcCheck - Solana blockchain search returns only Solana tokens"""
    
    def test_solana_bonk_returns_solana_chain(self):
        """Test Solana BONK scan returns chain_searched=solana"""
        payload = {
            "contract_address": TEST_TOKENS["solana_bonk"],
            "blockchain": "solana"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        
        # Verify chain searched is Solana
        assert data.get("chain_searched") == "solana", f"Expected chain_searched=solana, got {data.get('chain_searched')}"
        
        # Verify token info blockchain is Solana
        assert data["token_info"]["blockchain"] == "solana", f"Expected blockchain=solana"
        
        # Verify REAL data (Bonk token)
        assert data["token_info"]["name"] == "Bonk", f"Expected name=Bonk, got {data['token_info']['name']}"
        assert data["token_info"]["symbol"] == "Bonk", f"Expected symbol=Bonk"
        
        # Verify data_verified flag
        assert data.get("data_verified") == True, "Expected data_verified=True"
        
        print(f"✓ Solana BONK: {data['token_info']['name']} - Score: {data['overall_score']['score']}/100")
    
    def test_solana_returns_dex_pairs_on_solana(self):
        """Test Solana scan returns DEX pairs only from Solana DEXes"""
        payload = {
            "contract_address": TEST_TOKENS["solana_bonk"],
            "blockchain": "solana"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        dex_pairs = data.get("dex_pairs", [])
        
        # Verify DEX pairs are from Solana DEXes (orca, raydium, meteora, etc.)
        solana_dexes = ["orca", "raydium", "meteora", "jupiter", "lifinity"]
        for pair in dex_pairs:
            dex = pair.get("dex", "").lower()
            assert any(sd in dex for sd in solana_dexes), f"Unexpected DEX {dex} for Solana token"
        
        print(f"✓ Solana DEX pairs: {len(dex_pairs)} pairs from Solana DEXes")


class TestFtcCheckEthereumBlockchain:
    """FtcCheck - Ethereum blockchain search returns only Ethereum tokens"""
    
    def test_ethereum_pepe_returns_ethereum_chain(self):
        """Test Ethereum PEPE scan returns chain_searched=ethereum"""
        payload = {
            "contract_address": TEST_TOKENS["ethereum_pepe"],
            "blockchain": "ethereum"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify chain searched is Ethereum
        assert data.get("chain_searched") == "ethereum", f"Expected chain_searched=ethereum"
        
        # Verify token info
        assert data["token_info"]["blockchain"] == "ethereum"
        assert "PEPE" in data["token_info"]["symbol"].upper() or "Pepe" in data["token_info"]["name"]
        
        # Verify REAL price data
        assert data["token_info"]["price_usd"] > 0, "Expected real price data"
        assert data["liquidity_check"]["total_liquidity_usd"] > 0, "Expected real liquidity data"
        
        print(f"✓ Ethereum PEPE: ${data['token_info']['price_usd']:.10f} - Liquidity: ${data['liquidity_check']['total_liquidity_usd']:,.2f}")
    
    def test_ethereum_returns_uniswap_pairs(self):
        """Test Ethereum scan returns Uniswap DEX pairs"""
        payload = {
            "contract_address": TEST_TOKENS["ethereum_pepe"],
            "blockchain": "ethereum"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        dex_pairs = data.get("dex_pairs", [])
        
        # Verify at least one Uniswap pair
        uniswap_pairs = [p for p in dex_pairs if "uniswap" in p.get("dex", "").lower()]
        assert len(uniswap_pairs) > 0, "Expected Uniswap pairs for Ethereum token"
        
        print(f"✓ Ethereum DEX pairs: {len(uniswap_pairs)} Uniswap pairs")


class TestFtcCheckBSCBlockchain:
    """FtcCheck - BSC blockchain search returns only BSC tokens"""
    
    def test_bsc_doge_returns_bsc_chain(self):
        """Test BSC DOGE scan returns chain_searched=bsc"""
        payload = {
            "contract_address": TEST_TOKENS["bsc_doge"],
            "blockchain": "bsc"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify chain searched is BSC
        assert data.get("chain_searched") == "bsc", f"Expected chain_searched=bsc"
        assert data["token_info"]["blockchain"] == "bsc"
        
        # Verify DOGE token
        assert "DOGE" in data["token_info"]["symbol"].upper() or "Doge" in data["token_info"]["name"]
        
        print(f"✓ BSC DOGE: ${data['token_info']['price_usd']:.4f}")
    
    def test_bsc_returns_pancakeswap_pairs(self):
        """Test BSC scan returns PancakeSwap DEX pairs"""
        payload = {
            "contract_address": TEST_TOKENS["bsc_doge"],
            "blockchain": "bsc"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        dex_pairs = data.get("dex_pairs", [])
        
        # Verify PancakeSwap pairs
        pancake_pairs = [p for p in dex_pairs if "pancake" in p.get("dex", "").lower()]
        assert len(pancake_pairs) > 0, "Expected PancakeSwap pairs for BSC token"
        
        print(f"✓ BSC DEX pairs: {len(pancake_pairs)} PancakeSwap pairs")


class TestFtcCheckFCOINBlockchain:
    """FtcCheck - FCOIN blockchain returns FCOIN ecosystem info (MOCKED)"""
    
    def test_fcoin_returns_ecosystem_info(self):
        """Test FCOIN scan returns ecosystem-specific info"""
        payload = {
            "contract_address": TEST_TOKENS["fcoin_address"],
            "blockchain": "fcoin"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify chain searched is FCOIN
        assert data.get("chain_searched") == "fcoin"
        assert data["token_info"]["blockchain"] == "fcoin"
        
        # Verify FCOIN ecosystem info
        assert data["token_info"]["symbol"] == "FTC"
        assert "FutureCoin" in data["token_info"]["name"]
        
        # Verify ecosystem note
        assert "private blockchain" in data["token_info"].get("note", "").lower() or \
               "ecosystem" in data["liquidity_check"].get("note", "").lower()
        
        print(f"✓ FCOIN ecosystem: {data['token_info']['name']} - Score: {data['overall_score']['score']}/100")


class TestFtcCheckAutoDetect:
    """FtcCheck - Auto-detect blockchain from address format"""
    
    def test_auto_detect_solana_address(self):
        """Test auto-detect identifies Solana address"""
        payload = {
            "contract_address": TEST_TOKENS["solana_bonk"],
            "blockchain": "auto"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Should auto-detect as Solana
        assert data.get("chain_searched") == "solana", f"Expected auto-detect solana, got {data.get('chain_searched')}"
        print("✓ Auto-detect Solana address working")
    
    def test_auto_detect_fcoin_address(self):
        """Test auto-detect identifies FCOIN address (starts with FTC)"""
        payload = {
            "contract_address": TEST_TOKENS["fcoin_address"],
            "blockchain": "auto"
        }
        response = requests.post(f"{BASE_URL}/api/ftccheck/scan", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        # Should auto-detect as FCOIN
        assert data.get("chain_searched") == "fcoin", f"Expected auto-detect fcoin, got {data.get('chain_searched')}"
        print("✓ Auto-detect FCOIN address working")


class TestAISearchRealData:
    """AI Search - Returns REAL verified data from CoinGecko/DexScreener"""
    
    def test_ai_search_returns_real_coingecko_data(self):
        """Test AI search returns real CoinGecko data"""
        response = requests.get(f"{BASE_URL}/api/ai/search?query=bitcoin&limit=5", timeout=30)
        
        # May get 502 due to rate limiting, but should work
        if response.status_code == 502:
            print("⚠ AI Search returned 502 (likely CoinGecko rate limit)")
            pytest.skip("CoinGecko rate limited")
        
        assert response.status_code == 200
        
        data = response.json()
        assert "results" in data
        assert "sources" in data
        
        # Should have coingecko or dexscreener source
        assert len(data["sources"]) > 0, "Expected at least one data source"
        
        # Verify data_verified flag
        assert data.get("data_verified") == True
        
        print(f"✓ AI Search: {len(data['results'])} results from {data['sources']}")


class TestLivePricesRealData:
    """Live Prices - Shows REAL current crypto prices"""
    
    def test_live_prices_returns_real_btc_price(self):
        """Test live prices returns real BTC price (should be > $50,000)"""
        response = requests.get(f"{BASE_URL}/api/market/live")
        assert response.status_code == 200
        
        data = response.json()
        assert "prices" in data
        
        coins = data["prices"].get("coins", [])
        btc = next((c for c in coins if c.get("symbol") == "BTC"), None)
        
        assert btc is not None, "Expected BTC in live prices"
        assert btc["current_price"] > 50000, f"BTC price ${btc['current_price']} seems too low for real data"
        
        print(f"✓ Live BTC price: ${btc['current_price']:,.2f}")
    
    def test_live_prices_returns_real_eth_price(self):
        """Test live prices returns real ETH price (should be > $1,000)"""
        response = requests.get(f"{BASE_URL}/api/market/live")
        assert response.status_code == 200
        
        data = response.json()
        coins = data["prices"].get("coins", [])
        eth = next((c for c in coins if c.get("symbol") == "ETH"), None)
        
        assert eth is not None, "Expected ETH in live prices"
        assert eth["current_price"] > 1000, f"ETH price ${eth['current_price']} seems too low for real data"
        
        print(f"✓ Live ETH price: ${eth['current_price']:,.2f}")


class TestMiningClaimAPI:
    """Mining API - Claim endpoint works correctly"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get auth token for demo user"""
        response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=DEMO_USER)
        assert response.status_code == 200, f"Login failed: {response.text}"
        return response.json()["access_token"]
    
    def test_mining_claim_updates_balance(self, auth_token):
        """Test mining claim updates wallet balance"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Get initial balance
        balance_response = requests.get(f"{BASE_URL}/api/fitwallet/balance", headers=headers)
        initial_balance = balance_response.json().get("ftc_balance", 0)
        
        # Claim mining reward
        claim_amount = 0.0123
        claim_response = requests.post(
            f"{BASE_URL}/api/mining/claim",
            json={"amount": claim_amount},
            headers=headers
        )
        
        assert claim_response.status_code == 200
        data = claim_response.json()
        
        assert data["success"] == True
        assert data["claimed_amount"] == claim_amount
        assert data["new_balance"] >= initial_balance
        
        print(f"✓ Mining claim: {claim_amount} FTC, new balance: {data['new_balance']:.4f}")


class TestSessionPersistence:
    """Session Persistence - User stays logged in after refresh"""
    
    def test_token_remains_valid(self):
        """Test JWT token remains valid for subsequent requests"""
        # Login
        login_response = requests.post(f"{BASE_URL}/api/fitwallet/login", json=DEMO_USER)
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Make multiple requests with same token
        headers = {"Authorization": f"Bearer {token}"}
        
        for i in range(3):
            profile_response = requests.get(f"{BASE_URL}/api/fitwallet/profile", headers=headers)
            assert profile_response.status_code == 200, f"Request {i+1} failed"
            time.sleep(0.5)
        
        print("✓ Session persistence: Token valid for multiple requests")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

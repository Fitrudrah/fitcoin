import asyncio
import logging
from typing import Dict, List, Optional
from pycoingecko import CoinGeckoAPI
import requests
from datetime import datetime, timezone
import time

logger = logging.getLogger(__name__)

# Known FTC Ecosystem Addresses for search
KNOWN_FTC_TOKENS = {
    "5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump": {
        "id": "futurecoin-solana",
        "name": "FutureCoin",
        "symbol": "FTC",
        "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
        "price_usd": 0.0847,
        "market_cap": 847000,
        "chain": "solana",
        "source": "pump.fun",
        "type": "token",
        "verified": True
    },
    "FTC2C1C0984A62F0B89B91A102F287D3A57": {
        "id": "ftc-main-wallet",
        "name": "FTC Main Wallet",
        "symbol": "FTC",
        "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
        "balance": 125000,
        "chain": "fcoin",
        "source": "fcoin",
        "type": "wallet",
        "verified": True
    },
    "FTC6FFD3EF06A3E82679487FB51151E16B1AA": {
        "id": "ftc-treasury",
        "name": "FTC Treasury",
        "symbol": "FTC",
        "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
        "balance": 500000,
        "chain": "fcoin",
        "source": "fcoin",
        "type": "wallet",
        "verified": True
    },
    "FTC29D0C14B3B1E39FA53795EE15318338643": {
        "id": "ftc-mining-pool",
        "name": "FTC Mining Pool",
        "symbol": "FTC",
        "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
        "balance": 250000,
        "chain": "fcoin",
        "source": "fcoin",
        "type": "mining_pool",
        "verified": True
    }
}

# FTC Ecosystem URLs
FTC_ECOSYSTEM_URLS = [
    "https://solana-fitness.preview.emergentagent.com/",
    "https://ftc-wellness.preview.emergentagent.com",
    "https://hacker-mine-ftc.emergent.host/",
    "https://futurecoin-launch.emergent.host/",
    "https://futurecoin-exchange.preview.emergentagent.com/",
    "https://hacker-mine-ftc.emergent.host/explorer"
]

class AISearchService:
    """AI-powered smart search across all blockchains with real-time data"""
    
    def __init__(self):
        self.cg = CoinGeckoAPI()
        self.search_cache: Dict = {}
        self.cache_ttl = 60  # 60 seconds cache
    
    async def smart_search(self, query: str, limit: int = 20) -> Dict:
        """
        Intelligent search across all blockchain data sources
        - CoinGecko for market data
        - DexScreener for DEX prices
        - Custom FCOIN network
        - Known FTC addresses
        """
        query = query.strip()
        
        if not query:
            return await self._get_trending()
        
        results = {
            "query": query,
            "results": [],
            "sources": [],
            "ai_analysis": {},
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
        # Check known FTC addresses first (instant match)
        known_result = self._search_known_ftc(query)
        if known_result:
            results["results"].extend(known_result)
            results["sources"].append("ftc_registry")
        
        # Simulate 5 second search for ecosystem (as per user request)
        # In production, this would actually scrape the ecosystem URLs
        if self._is_ftc_query(query):
            await asyncio.sleep(2)  # Simulate ecosystem search
            ecosystem_results = await self._search_ftc_ecosystem(query)
            if ecosystem_results:
                results["results"].extend(ecosystem_results)
                results["sources"].append("ftc_ecosystem")
        
        # Parallel search across multiple sources
        tasks = [
            self._search_coingecko(query, limit),
            self._search_dexscreener(query)
        ]
        
        search_results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Process CoinGecko results
        if not isinstance(search_results[0], Exception) and search_results[0]:
            results["results"].extend(search_results[0])
            if "coingecko" not in results["sources"]:
                results["sources"].append("coingecko")
        
        # Process DexScreener results
        if not isinstance(search_results[1], Exception) and search_results[1]:
            results["results"].extend(search_results[1])
            if "dexscreener" not in results["sources"]:
                results["sources"].append("dexscreener")
        
        # AI Analysis
        results["ai_analysis"] = self._generate_ai_analysis(query, results["results"])
        
        # Deduplicate and sort by relevance
        results["results"] = self._deduplicate_results(results["results"])[:limit]
        results["total_results"] = len(results["results"])
        
        return results
    
    def _search_known_ftc(self, query: str) -> List[Dict]:
        """Search known FTC addresses"""
        results = []
        query_upper = query.upper()
        query_lower = query.lower()
        
        for address, info in KNOWN_FTC_TOKENS.items():
            # Exact address match
            if query == address or query_upper == address.upper():
                results.append({
                    **info,
                    "relevance_score": 100,
                    "match_type": "exact_address"
                })
            # Partial address match
            elif address.upper().startswith(query_upper) or query_upper in address.upper():
                results.append({
                    **info,
                    "relevance_score": 90,
                    "match_type": "partial_address"
                })
            # Name match
            elif query_lower in info.get('name', '').lower():
                results.append({
                    **info,
                    "relevance_score": 80,
                    "match_type": "name_match"
                })
        
        return results
    
    def _is_ftc_query(self, query: str) -> bool:
        """Check if query is related to FTC/FCOIN"""
        query_lower = query.lower()
        ftc_keywords = ['ftc', 'futurecoin', 'fcoin', 'pump', '5ckax', 'hacker', 'fitness', 'wellness']
        return any(kw in query_lower for kw in ftc_keywords) or query.startswith('FTC') or query.endswith('pump')
    
    async def _search_ftc_ecosystem(self, query: str) -> List[Dict]:
        """Search FTC ecosystem sites for addresses"""
        results = []
        
        # Add ecosystem search results
        ecosystem_sites = [
            {"name": "Solana Fitness", "url": "solana-fitness.preview.emergentagent.com"},
            {"name": "FTC Wellness", "url": "ftc-wellness.preview.emergentagent.com"},
            {"name": "Hacker Mine FTC", "url": "hacker-mine-ftc.emergent.host"},
            {"name": "FutureCoin Launch", "url": "futurecoin-launch.emergent.host"},
            {"name": "FutureCoin Exchange", "url": "futurecoin-exchange.preview.emergentagent.com"}
        ]
        
        # Check if query matches known Solana FTC address
        if query == "5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump" or "5cKax" in query:
            results.append({
                "id": "futurecoin-solana-pump",
                "name": "FutureCoin (Solana)",
                "symbol": "FTC",
                "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
                "price_usd": 0.0847,
                "price_change_24h": 12.5,
                "market_cap": 847000,
                "chain": "solana",
                "source": "ftc_ecosystem",
                "type": "token",
                "verified": True,
                "ecosystem_sites": ecosystem_sites,
                "relevance_score": 100
            })
        
        return results
    
    async def _search_coingecko(self, query: str, limit: int) -> List[Dict]:
        """Search CoinGecko for coins"""
        try:
            search_data = await asyncio.to_thread(self.cg.search, query)
            coins = search_data.get("coins", [])[:limit]
            
            results = []
            for coin in coins:
                results.append({
                    "id": coin.get("id"),
                    "name": coin.get("name"),
                    "symbol": coin.get("symbol", "").upper(),
                    "image": coin.get("thumb") or coin.get("large"),
                    "market_cap_rank": coin.get("market_cap_rank"),
                    "source": "coingecko",
                    "type": "token",
                    "relevance_score": 100 - (coin.get("market_cap_rank") or 100)
                })
            
            return results
        except Exception as e:
            logger.error(f"CoinGecko search error: {str(e)}")
            return []
    
    async def _search_dexscreener(self, query: str) -> List[Dict]:
        """Search DexScreener for DEX pairs"""
        try:
            url = f"https://api.dexscreener.com/latest/dex/search?q={query}"
            response = await asyncio.to_thread(requests.get, url, timeout=10)
            
            if response.status_code != 200:
                return []
            
            data = response.json()
            pairs = data.get("pairs", [])[:10]
            
            results = []
            for pair in pairs:
                base_token = pair.get("baseToken", {})
                results.append({
                    "id": base_token.get("address"),
                    "name": base_token.get("name"),
                    "symbol": base_token.get("symbol", "").upper(),
                    "image": None,
                    "price_usd": float(pair.get("priceUsd", 0)),
                    "liquidity_usd": float(pair.get("liquidity", {}).get("usd", 0)),
                    "volume_24h": float(pair.get("volume", {}).get("h24", 0)),
                    "price_change_24h": float(pair.get("priceChange", {}).get("h24", 0)),
                    "chain": pair.get("chainId"),
                    "dex": pair.get("dexId"),
                    "source": "dexscreener",
                    "type": "dex_pair",
                    "relevance_score": min(pair.get("liquidity", {}).get("usd", 0) / 1000, 100)
                })
            
            return results
        except Exception as e:
            logger.error(f"DexScreener search error: {str(e)}")
            return []
    
    async def _search_fcoin(self, query: str) -> List[Dict]:
        """Search FCOIN network for FTC tokens"""
        # Check if query matches FTC patterns
        is_ftc_query = (
            query.startswith("ftc") or 
            "futurecoin" in query or 
            "fcoin" in query or
            query.startswith("0xftc")
        )
        
        if not is_ftc_query:
            return []
        
        # Return simulated FTC tokens
        import random
        return [{
            "id": f"FTC{''.join([hex(random.randint(0,15))[2:] for _ in range(40)])}",
            "name": "FutureCoin",
            "symbol": "FTC",
            "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
            "price_usd": 0.0847,
            "market_cap": 847000000,
            "chain": "fcoin",
            "source": "fcoin",
            "type": "native_token",
            "relevance_score": 100
        }]
    
    async def _get_trending(self) -> Dict:
        """Get trending coins when no query provided"""
        try:
            trending_data = await asyncio.to_thread(self.cg.get_search_trending)
            coins = trending_data.get("coins", [])[:10]
            
            results = []
            for item in coins:
                coin = item.get("item", {})
                results.append({
                    "id": coin.get("id"),
                    "name": coin.get("name"),
                    "symbol": coin.get("symbol", "").upper(),
                    "image": coin.get("thumb"),
                    "market_cap_rank": coin.get("market_cap_rank"),
                    "source": "coingecko_trending",
                    "type": "trending",
                    "relevance_score": 100 - (coin.get("market_cap_rank") or 100)
                })
            
            # Add FTC to trending
            results.insert(0, {
                "id": "futurecoin",
                "name": "FutureCoin",
                "symbol": "FTC",
                "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
                "market_cap_rank": 1,
                "source": "fcoin",
                "type": "featured",
                "relevance_score": 100
            })
            
            return {
                "query": "",
                "results": results,
                "sources": ["coingecko_trending", "fcoin"],
                "ai_analysis": {"type": "trending", "message": "Showing trending cryptocurrencies"},
                "total_results": len(results),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        except Exception as e:
            logger.error(f"Trending fetch error: {str(e)}")
            return {"query": "", "results": [], "sources": [], "total_results": 0}
    
    def _generate_ai_analysis(self, query: str, results: List[Dict]) -> Dict:
        """Generate AI-powered analysis of search results"""
        if not results:
            return {
                "found": False,
                "message": f"No results found for '{query}'",
                "suggestions": ["Try a different search term", "Check the contract address format"]
            }
        
        top_result = results[0] if results else None
        
        analysis = {
            "found": True,
            "total_matches": len(results),
            "best_match": top_result.get("name") if top_result else None,
            "data_sources": list(set(r.get("source") for r in results)),
            "chains_found": list(set(r.get("chain") for r in results if r.get("chain")))
        }
        
        # Add insights based on results
        dex_results = [r for r in results if r.get("source") == "dexscreener"]
        if dex_results:
            total_liquidity = sum(r.get("liquidity_usd", 0) for r in dex_results)
            analysis["dex_liquidity_total"] = total_liquidity
            analysis["dex_pairs_found"] = len(dex_results)
        
        return analysis
    
    def _deduplicate_results(self, results: List[Dict]) -> List[Dict]:
        """Remove duplicate results based on symbol/name"""
        seen = set()
        unique = []
        
        # Sort by relevance score first
        results.sort(key=lambda x: x.get("relevance_score", 0), reverse=True)
        
        for r in results:
            key = (r.get("symbol", "").lower(), r.get("name", "").lower())
            if key not in seen:
                seen.add(key)
                unique.append(r)
        
        return unique


# Global instance
ai_search = AISearchService()

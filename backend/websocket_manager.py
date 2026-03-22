import asyncio
import json
import logging
import time
from typing import Dict, Set
from fastapi import WebSocket
from pycoingecko import CoinGeckoAPI
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

# Global cache with TTL
class PriceCache:
    def __init__(self, ttl_seconds: int = 30):
        self.cache: Dict = {}
        self.timestamp: float = 0
        self.ttl = ttl_seconds
    
    def is_valid(self) -> bool:
        return (time.time() - self.timestamp) < self.ttl
    
    def get(self) -> Dict:
        return self.cache if self.is_valid() else {}
    
    def set(self, data: Dict):
        self.cache = data
        self.timestamp = time.time()

# Global price cache (30 second TTL)
price_cache = PriceCache(ttl_seconds=30)

class WebSocketManager:
    """Manage WebSocket connections for real-time price updates with caching"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.cg = CoinGeckoAPI()
        self.is_running = False
        self.last_fetch_error: str = None
        self.consecutive_errors: int = 0
    
    async def connect(self, websocket: WebSocket):
        """Accept new WebSocket connection"""
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")
        
        # Send initial data immediately
        await self._send_initial_data(websocket)
        
        # Start price updates if not running
        if not self.is_running and len(self.active_connections) == 1:
            asyncio.create_task(self._price_update_loop())
    
    async def disconnect(self, websocket: WebSocket):
        """Remove WebSocket connection"""
        self.active_connections.discard(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")
    
    async def _send_initial_data(self, websocket: WebSocket):
        """Send initial price data to newly connected client"""
        try:
            prices = await self._fetch_prices()
            await websocket.send_json({
                "type": "initial",
                "data": prices,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "cached": price_cache.is_valid()
            })
        except Exception as e:
            logger.error(f"Error sending initial data: {str(e)}")
    
    async def _fetch_prices(self) -> Dict:
        """Fetch latest crypto prices from CoinGecko with caching"""
        global price_cache
        
        # Return cached data if still valid
        cached = price_cache.get()
        if cached:
            return cached
        
        try:
            # Get top coins by market cap
            coins = await asyncio.to_thread(
                self.cg.get_coins_markets,
                vs_currency='usd',
                order='market_cap_desc',
                per_page=20,
                page=1,
                sparkline=False
            )
            
            # Reset error counter on success
            self.consecutive_errors = 0
            self.last_fetch_error = None
            
            # Format data for frontend
            formatted = []
            for coin in coins:
                formatted.append({
                    "id": coin.get("id"),
                    "symbol": coin.get("symbol", "").upper(),
                    "name": coin.get("name"),
                    "image": coin.get("image"),
                    "current_price": coin.get("current_price", 0),
                    "price_change_24h": coin.get("price_change_percentage_24h", 0),
                    "market_cap": coin.get("market_cap", 0),
                    "volume_24h": coin.get("total_volume", 0),
                    "high_24h": coin.get("high_24h", 0),
                    "low_24h": coin.get("low_24h", 0)
                })
            
            # Add simulated FTC price
            ftc_price = 0.0847 + ((time.time() % 100) / 10000)
            formatted.insert(0, {
                "id": "futurecoin",
                "symbol": "FTC",
                "name": "FutureCoin",
                "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
                "current_price": round(ftc_price, 4),
                "price_change_24h": 12.5,
                "market_cap": 847000000,
                "volume_24h": 15200000,
                "high_24h": 0.0912,
                "low_24h": 0.0789
            })
            
            result = {"coins": formatted}
            price_cache.set(result)
            return result
            
        except Exception as e:
            self.consecutive_errors += 1
            self.last_fetch_error = str(e)
            logger.error(f"Error fetching prices (attempt {self.consecutive_errors}): {str(e)}")
            
            # Return cached data even if expired, or empty
            if price_cache.cache:
                logger.info("Returning stale cached data due to API error")
                return price_cache.cache
            
            # Return minimal FTC data if nothing available
            return {"coins": [{
                "id": "futurecoin",
                "symbol": "FTC",
                "name": "FutureCoin",
                "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
                "current_price": 0.0847,
                "price_change_24h": 12.5,
                "market_cap": 847000000,
                "volume_24h": 15200000,
                "high_24h": 0.0912,
                "low_24h": 0.0789
            }]}
    
    async def _price_update_loop(self):
        """Continuously send price updates to all connected clients with rate limiting"""
        self.is_running = True
        logger.info("Starting price update loop")
        
        while self.active_connections:
            try:
                prices = await self._fetch_prices()
                
                # Broadcast to all connections
                message = {
                    "type": "update",
                    "data": prices,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "cached": price_cache.is_valid()
                }
                
                disconnected = set()
                for websocket in self.active_connections:
                    try:
                        await websocket.send_json(message)
                    except Exception:
                        disconnected.add(websocket)
                
                # Remove disconnected clients
                for ws in disconnected:
                    self.active_connections.discard(ws)
                
                # Adaptive wait time based on errors
                wait_time = 15 if self.consecutive_errors > 0 else 10
                if self.consecutive_errors >= 3:
                    wait_time = 30  # Back off more if many errors
                
                await asyncio.sleep(wait_time)
                
            except Exception as e:
                logger.error(f"Error in price update loop: {str(e)}")
                await asyncio.sleep(10)
        
        self.is_running = False
        logger.info("Price update loop stopped - no connections")
    
    async def broadcast_ftc_transaction(self, tx_data: Dict):
        """Broadcast FTC transaction to all connected clients"""
        message = {
            "type": "transaction",
            "data": tx_data,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
        disconnected = set()
        for websocket in self.active_connections:
            try:
                await websocket.send_json(message)
            except Exception:
                disconnected.add(websocket)
        
        for ws in disconnected:
            self.active_connections.discard(ws)


# Global instance
ws_manager = WebSocketManager()

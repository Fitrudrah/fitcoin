import asyncio
import json
import logging
from typing import Dict, Set
from fastapi import WebSocket
from pycoingecko import CoinGeckoAPI
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

class WebSocketManager:
    """Manage WebSocket connections for real-time price updates"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.cg = CoinGeckoAPI()
        self.price_cache: Dict = {}
        self.is_running = False
    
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
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
        except Exception as e:
            logger.error(f"Error sending initial data: {str(e)}")
    
    async def _fetch_prices(self) -> Dict:
        """Fetch latest crypto prices from CoinGecko"""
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
            formatted.insert(0, {
                "id": "futurecoin",
                "symbol": "FTC",
                "name": "FutureCoin",
                "image": "https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg",
                "current_price": 0.0847 + (asyncio.get_event_loop().time() % 0.01),
                "price_change_24h": 12.5,
                "market_cap": 847000000,
                "volume_24h": 15200000,
                "high_24h": 0.0912,
                "low_24h": 0.0789
            })
            
            self.price_cache = {"coins": formatted}
            return self.price_cache
            
        except Exception as e:
            logger.error(f"Error fetching prices: {str(e)}")
            return self.price_cache if self.price_cache else {"coins": []}
    
    async def _price_update_loop(self):
        """Continuously send price updates to all connected clients"""
        self.is_running = True
        logger.info("Starting price update loop")
        
        while self.active_connections:
            try:
                prices = await self._fetch_prices()
                
                # Broadcast to all connections
                message = {
                    "type": "update",
                    "data": prices,
                    "timestamp": datetime.now(timezone.utc).isoformat()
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
                
                # Wait before next update (10 seconds)
                await asyncio.sleep(10)
                
            except Exception as e:
                logger.error(f"Error in price update loop: {str(e)}")
                await asyncio.sleep(5)
        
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

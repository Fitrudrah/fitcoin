from typing import Dict, List, Optional
import requests
from datetime import datetime
import logging
import base58
import re

logger = logging.getLogger(__name__)

class UnifiedBlockchainScanner:
    """Unified API-based scanner for all blockchains (deployment compatible)"""
    
    def __init__(self):
        # Use public APIs instead of direct RPC
        self.dexscreener_api = "https://api.dexscreener.com/latest/dex"
        self.coingecko_api = "https://api.coingecko.com/api/v3"
        
    def detect_blockchain(self, address: str) -> str:
        """Auto-detect blockchain from address format"""
        address = address.strip()
        
        # Ethereum/BSC (0x + 40 hex chars)
        if address.startswith('0x') and len(address) == 42:
            return 'ethereum'
        
        # Solana (base58, 32-44 chars, no 0x)
        if not address.startswith('0x') and 32 <= len(address) <= 44:
            try:
                # Validate base58
                base58.b58decode(address)
                return 'solana'
            except:
                pass
        
        # Bitcoin (starts with 1, 3, or bc1)
        if address.startswith(('1', '3', 'bc1')):
            return 'bitcoin'
        
        # FTC address format
        if address.startswith('FTC') or address.startswith('FW'):
            return 'fcoin'
        
        return 'unknown'
    
    def get_solana_token_info(self, mint_address: str) -> Dict:
        """Get Solana token information from DexScreener API"""
        try:
            # Use DexScreener API instead of direct Solana RPC
            response = requests.get(
                f"{self.dexscreener_api}/tokens/{mint_address}",
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                pairs = data.get('pairs', [])
                
                if pairs:
                    # Find Solana pairs
                    solana_pairs = [p for p in pairs if p.get('chainId') == 'solana']
                    if not solana_pairs:
                        solana_pairs = pairs
                    
                    pair = solana_pairs[0]
                    base_token = pair.get('baseToken', {})
                    
                    return {
                        "name": base_token.get('name', 'Unknown'),
                        "symbol": base_token.get('symbol', '???'),
                        "decimals": 6,
                        "total_supply": 0,
                        "contract_address": mint_address,
                        "blockchain": "solana",
                        "price_usd": float(pair.get('priceUsd', 0) or 0),
                        "market_cap": pair.get('marketCap', 0) or 0,
                        "liquidity_usd": pair.get('liquidity', {}).get('usd', 0) or 0,
                        "volume_24h": pair.get('volume', {}).get('h24', 0) or 0,
                        "price_change_24h": pair.get('priceChange', {}).get('h24', 0) or 0,
                        "data_source": "dexscreener"
                    }
            
            # Fallback - return basic info
            return {
                "name": "Unknown Token",
                "symbol": "???",
                "decimals": 6,
                "total_supply": 0,
                "contract_address": mint_address,
                "blockchain": "solana",
                "price_usd": 0,
                "market_cap": 0,
                "liquidity_usd": 0,
                "data_source": "fallback"
            }
            
        except Exception as e:
            logger.error(f"Error getting Solana token info: {str(e)}")
            return {
                "error": str(e),
                "contract_address": mint_address,
                "blockchain": "solana"
            }
    
    def get_ethereum_token_info(self, contract_address: str, blockchain: str = 'ethereum') -> Dict:
        """Get Ethereum/BSC token information from DexScreener API"""
        try:
            chain_id = 'ethereum' if blockchain == 'ethereum' else 'bsc'
            
            response = requests.get(
                f"{self.dexscreener_api}/tokens/{contract_address}",
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                pairs = data.get('pairs', [])
                
                if pairs:
                    # Find pairs for the specified chain
                    chain_pairs = [p for p in pairs if p.get('chainId') == chain_id]
                    if not chain_pairs:
                        chain_pairs = pairs
                    
                    pair = chain_pairs[0]
                    base_token = pair.get('baseToken', {})
                    
                    return {
                        "name": base_token.get('name', 'Unknown'),
                        "symbol": base_token.get('symbol', '???'),
                        "decimals": 18,
                        "total_supply": 0,
                        "contract_address": contract_address,
                        "blockchain": blockchain,
                        "price_usd": float(pair.get('priceUsd', 0) or 0),
                        "market_cap": pair.get('marketCap', 0) or 0,
                        "liquidity_usd": pair.get('liquidity', {}).get('usd', 0) or 0,
                        "volume_24h": pair.get('volume', {}).get('h24', 0) or 0,
                        "price_change_24h": pair.get('priceChange', {}).get('h24', 0) or 0,
                        "data_source": "dexscreener"
                    }
            
            return {
                "name": "Unknown Token",
                "symbol": "???",
                "decimals": 18,
                "total_supply": 0,
                "contract_address": contract_address,
                "blockchain": blockchain,
                "data_source": "fallback"
            }
            
        except Exception as e:
            logger.error(f"Error getting {blockchain} token info: {str(e)}")
            return {
                "error": str(e),
                "contract_address": contract_address,
                "blockchain": blockchain
            }
    
    def get_token_info(self, contract_address: str, blockchain: str = 'auto') -> Dict:
        """Get token info for any blockchain"""
        if blockchain == 'auto':
            blockchain = self.detect_blockchain(contract_address)
        
        if blockchain == 'solana':
            return self.get_solana_token_info(contract_address)
        elif blockchain in ['ethereum', 'bsc', 'polygon']:
            return self.get_ethereum_token_info(contract_address, blockchain)
        else:
            return {
                "error": f"Unsupported blockchain: {blockchain}",
                "contract_address": contract_address
            }
    
    def analyze_token_security(self, contract_address: str, blockchain: str = 'auto') -> Dict:
        """Analyze token security (API-based estimation)"""
        try:
            token_info = self.get_token_info(contract_address, blockchain)
            
            risks = []
            risk_score = 0
            
            # Assess based on liquidity
            liquidity = token_info.get('liquidity_usd', 0)
            if liquidity < 1000:
                risks.append({
                    "type": "low_liquidity",
                    "severity": "HIGH",
                    "description": f"Very low liquidity: ${liquidity:,.2f}"
                })
                risk_score += 30
            elif liquidity < 10000:
                risks.append({
                    "type": "low_liquidity",
                    "severity": "MEDIUM",
                    "description": f"Low liquidity: ${liquidity:,.2f}"
                })
                risk_score += 15
            
            # Assess based on volume
            volume = token_info.get('volume_24h', 0)
            if volume < 100:
                risks.append({
                    "type": "low_volume",
                    "severity": "MEDIUM",
                    "description": "Very low 24h trading volume"
                })
                risk_score += 10
            
            trust_score = max(0, 100 - risk_score)
            
            return {
                "token_info": token_info,
                "risks": risks,
                "risk_score": risk_score,
                "trust_score": trust_score,
                "rating": "HIGH_RISK" if risk_score >= 40 else "MODERATE" if risk_score >= 20 else "LOW_RISK"
            }
            
        except Exception as e:
            logger.error(f"Error analyzing token security: {str(e)}")
            return {
                "error": str(e),
                "contract_address": contract_address
            }

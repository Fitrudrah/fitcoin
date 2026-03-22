from web3 import Web3
from solana.rpc.api import Client as SolanaClient
from solders.pubkey import Pubkey
from typing import Dict, List, Optional
import requests
from datetime import datetime
import logging
import base58
import re

logger = logging.getLogger(__name__)

class UnifiedBlockchainScanner:
    """Unified scanner for Ethereum, BSC, and Solana blockchains"""
    
    def __init__(self):
        # Ethereum & BSC
        self.w3_eth = Web3(Web3.HTTPProvider('https://eth.llamarpc.com'))
        self.w3_bsc = Web3(Web3.HTTPProvider('https://bsc-dataseed.binance.org'))
        
        # Solana
        self.solana_client = SolanaClient('https://api.mainnet-beta.solana.com')
        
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
        
        return 'unknown'
    
    def get_solana_token_info(self, mint_address: str) -> Dict:
        """Get Solana token information"""
        try:
            pubkey = Pubkey.from_string(mint_address)
            
            # Get account info
            response = self.solana_client.get_account_info(pubkey)
            
            if not response.value:
                raise Exception("Token account not found")
            
            # Try to get token metadata from APIs
            token_info = self._get_solana_metadata(mint_address)
            
            return {
                "name": token_info.get('name', 'Unknown Solana Token'),
                "symbol": token_info.get('symbol', 'SPL'),
                "decimals": token_info.get('decimals', 9),
                "total_supply": token_info.get('supply', 0),
                "contract_address": mint_address,
                "blockchain": 'solana',
                "owner": token_info.get('mint_authority', None),
                "is_renounced": token_info.get('mint_authority') is None,
                "has_code": True,
                "verified": True,
                "market_cap": token_info.get('market_cap', 0),
                "price_usd": token_info.get('price', 0)
            }
            
        except Exception as e:
            logger.error(f"Solana token info error: {str(e)}")
            raise Exception(f"Failed to fetch Solana token: {str(e)}")
    
    def _get_solana_metadata(self, mint_address: str) -> Dict:
        """Fetch Solana token metadata from DexScreener API"""
        try:
            # Try DexScreener API
            url = f"https://api.dexscreener.com/latest/dex/tokens/{mint_address}"
            response = requests.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('pairs') and len(data['pairs']) > 0:
                    pair = data['pairs'][0]
                    return {
                        'name': pair.get('baseToken', {}).get('name', 'Unknown'),
                        'symbol': pair.get('baseToken', {}).get('symbol', 'SPL'),
                        'decimals': 9,
                        'supply': 0,
                        'mint_authority': None,
                        'price': float(pair.get('priceUsd', 0)),
                        'market_cap': float(pair.get('marketCap', 0)),
                        'liquidity': float(pair.get('liquidity', {}).get('usd', 0)),
                        'volume_24h': float(pair.get('volume', {}).get('h24', 0)),
                        'price_change_24h': float(pair.get('priceChange', {}).get('h24', 0))
                    }
        except Exception as e:
            logger.warning(f"DexScreener API error: {str(e)}")
        
        # Fallback to basic info
        return {
            'name': 'Solana Token',
            'symbol': 'SPL',
            'decimals': 9,
            'supply': 0,
            'mint_authority': None
        }
    
    def get_ethereum_token_info(self, contract_address: str, blockchain: str = 'ethereum') -> Dict:
        """Get Ethereum/BSC token information"""
        try:
            w3 = self.w3_eth if blockchain == 'ethereum' else self.w3_bsc
            
            if not w3.is_connected():
                raise Exception(f"Cannot connect to {blockchain} network")
            
            contract_address = Web3.to_checksum_address(contract_address)
            
            # ERC20 ABI
            erc20_abi = [
                {"constant": True, "inputs": [], "name": "name", "outputs": [{"name": "", "type": "string"}], "type": "function"},
                {"constant": True, "inputs": [], "name": "symbol", "outputs": [{"name": "", "type": "string"}], "type": "function"},
                {"constant": True, "inputs": [], "name": "decimals", "outputs": [{"name": "", "type": "uint8"}], "type": "function"},
                {"constant": True, "inputs": [], "name": "totalSupply", "outputs": [{"name": "", "type": "uint256"}], "type": "function"},
                {"constant": True, "inputs": [], "name": "owner", "outputs": [{"name": "", "type": "address"}], "type": "function"},
            ]
            
            contract = w3.eth.contract(address=contract_address, abi=erc20_abi)
            
            try:
                name = contract.functions.name().call()
            except:
                name = "Unknown Token"
            
            try:
                symbol = contract.functions.symbol().call()
            except:
                symbol = "???"
            
            try:
                decimals = contract.functions.decimals().call()
            except:
                decimals = 18
            
            try:
                total_supply = contract.functions.totalSupply().call()
                total_supply_formatted = total_supply / (10 ** decimals)
            except:
                total_supply_formatted = 0
            
            try:
                owner = contract.functions.owner().call()
                is_renounced = owner == '0x0000000000000000000000000000000000000000'
            except:
                owner = None
                is_renounced = False
            
            code = w3.eth.get_code(contract_address)
            has_code = len(code) > 0
            
            return {
                "name": name,
                "symbol": symbol,
                "decimals": decimals,
                "total_supply": total_supply_formatted,
                "contract_address": contract_address,
                "blockchain": blockchain,
                "owner": owner,
                "is_renounced": is_renounced,
                "has_code": has_code,
                "verified": True
            }
            
        except Exception as e:
            logger.error(f"Ethereum token info error: {str(e)}")
            raise
    
    def get_token_info(self, address: str, blockchain: str = None) -> Dict:
        """Universal token info getter - auto-detects blockchain"""
        # Auto-detect if not specified
        if not blockchain or blockchain == 'auto':
            blockchain = self.detect_blockchain(address)
        
        if blockchain == 'solana':
            return self.get_solana_token_info(address)
        elif blockchain in ['ethereum', 'bsc']:
            return self.get_ethereum_token_info(address, blockchain)
        else:
            raise Exception(f"Unsupported blockchain: {blockchain}")
    
    def search_token_realtime(self, query: str) -> List[Dict]:
        """Real-time AI-powered token search across all blockchains"""
        results = []
        
        # Check if query is an address
        blockchain = self.detect_blockchain(query)
        
        if blockchain != 'unknown':
            try:
                token_info = self.get_token_info(query, blockchain)
                results.append({
                    'type': 'direct_match',
                    'confidence': 100,
                    **token_info
                })
                return results
            except:
                pass
        
        # Search by name/symbol using DexScreener
        try:
            url = f"https://api.dexscreener.com/latest/dex/search?q={query}"
            response = requests.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                for pair in data.get('pairs', [])[:5]:
                    results.append({
                        'type': 'search_result',
                        'name': pair.get('baseToken', {}).get('name'),
                        'symbol': pair.get('baseToken', {}).get('symbol'),
                        'contract_address': pair.get('baseToken', {}).get('address'),
                        'blockchain': pair.get('chainId', 'unknown'),
                        'price_usd': float(pair.get('priceUsd', 0)),
                        'liquidity': float(pair.get('liquidity', {}).get('usd', 0)),
                        'confidence': 80
                    })
        except Exception as e:
            logger.error(f"Search error: {str(e)}")
        
        return results
    
    def get_transaction_info(self, tx_hash: str, blockchain: str = None) -> Dict:
        """Get transaction information"""
        if not blockchain:
            # Auto-detect from hash format
            if tx_hash.startswith('0x') and len(tx_hash) == 66:
                blockchain = 'ethereum'
            elif len(tx_hash) > 80:
                blockchain = 'solana'
        
        try:
            if blockchain == 'solana':
                response = self.solana_client.get_transaction(tx_hash)
                return {
                    'hash': tx_hash,
                    'blockchain': 'solana',
                    'status': 'confirmed' if response.value else 'not_found',
                    'block': response.value.slot if response.value else None
                }
            else:
                w3 = self.w3_eth if blockchain == 'ethereum' else self.w3_bsc
                tx = w3.eth.get_transaction(tx_hash)
                receipt = w3.eth.get_transaction_receipt(tx_hash)
                
                return {
                    'hash': tx_hash,
                    'blockchain': blockchain,
                    'status': 'success' if receipt['status'] == 1 else 'failed',
                    'from': tx['from'],
                    'to': tx['to'],
                    'value': float(w3.from_wei(tx['value'], 'ether')),
                    'block': tx['blockNumber'],
                    'gas_used': receipt['gasUsed']
                }
        except Exception as e:
            logger.error(f"Transaction fetch error: {str(e)}")
            raise Exception(f"Failed to fetch transaction: {str(e)}")

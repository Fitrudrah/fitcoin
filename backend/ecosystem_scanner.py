import re
import requests
from typing import List, Dict, Optional
import logging
from datetime import datetime
from bs4 import BeautifulSoup
import asyncio
import aiohttp

logger = logging.getLogger(__name__)

class EcosystemScanner:
    """AI-powered scanner for FTC ecosystem websites"""
    
    ECOSYSTEM_SITES = [
        {
            "name": "Solana Fitness",
            "url": "https://solana-fitness.preview.emergentagent.com/",
            "type": "fitness"
        },
        {
            "name": "FTC Wellness",
            "url": "https://ftc-wellness.preview.emergentagent.com",
            "type": "wellness"
        },
        {
            "name": "Hacker Mine FTC",
            "url": "https://hacker-mine-ftc.emergent.host/",
            "type": "mining"
        },
        {
            "name": "Futurecoin Launch",
            "url": "https://futurecoin-launch.emergent.host/",
            "type": "launch"
        },
        {
            "name": "Futurecoin Exchange",
            "url": "https://futurecoin-exchange.preview.emergentagent.com/",
            "type": "exchange"
        },
        {
            "name": "Hacker Mine Explorer",
            "url": "https://hacker-mine-ftc.emergent.host/explorer",
            "type": "explorer"
        }
    ]
    
    # Known FTC addresses from ecosystem
    KNOWN_FTC_ADDRESSES = {
        "5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump": "solana",
        "FTC2C1C0984A62F0B89B91A102F287D3A57": "fcoin",
        "FTC6FFD3EF06A3E82679487FB51151E16B1AA": "fcoin",
        "FTC29D0C14B3B1E39FA53795EE15318338643": "fcoin",
        "0x8982f34a46594ce3b7f4d5cf34be1df0": "fcoin_block",
        "0xd56ba6e512fb4b449b8a949bdc30ce86": "fcoin_block",
        "0xba0cb11830b74e9bbf137c90b21f1cfc": "fcoin_block"
    }
    
    # Regex patterns for different blockchain addresses
    ADDRESS_PATTERNS = {
        'ethereum': r'0x[a-fA-F0-9]{40}',
        'solana': r'[1-9A-HJ-NP-Za-km-z]{32,44}',
        'bitcoin': r'[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59}',
    }
    
    def __init__(self):
        self.session = None
    
    async def fetch_site_content(self, url: str) -> Optional[str]:
        """Fetch content from a website"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, timeout=10, ssl=False) as response:
                    if response.status == 200:
                        return await response.text()
                    else:
                        logger.warning(f"Failed to fetch {url}: Status {response.status}")
                        return None
        except Exception as e:
            logger.error(f"Error fetching {url}: {str(e)}")
            return None
    
    def extract_addresses_ai(self, content: str, blockchain: str = 'ethereum') -> List[str]:
        """AI-powered address extraction using pattern matching"""
        if not content:
            return []
        
        pattern = self.ADDRESS_PATTERNS.get(blockchain, self.ADDRESS_PATTERNS['ethereum'])
        addresses = re.findall(pattern, content)
        
        # Deduplicate and validate
        unique_addresses = list(set(addresses))
        
        # Filter out common false positives
        filtered = []
        for addr in unique_addresses:
            # Skip if it's all zeros or ones
            if addr.replace('0', '').replace('x', '') == '' or addr.replace('1', '') == '':
                continue
            # Skip if it's a common placeholder
            if 'example' in addr.lower() or 'placeholder' in addr.lower():
                continue
            filtered.append(addr)
        
        return filtered
    
    def extract_metadata(self, content: str, site_info: Dict) -> Dict:
        """Extract additional metadata using AI analysis"""
        try:
            soup = BeautifulSoup(content, 'html.parser')
            
            # Extract title
            title = soup.find('title')
            title_text = title.string if title else site_info['name']
            
            # Extract meta description
            meta_desc = soup.find('meta', {'name': 'description'})
            description = meta_desc.get('content', '') if meta_desc else ''
            
            # Count total links
            links = soup.find_all('a')
            total_links = len(links)
            
            # Look for wallet-related keywords
            wallet_keywords = ['wallet', 'address', 'contract', 'token', 'ftc', 'blockchain']
            content_lower = content.lower()
            keyword_matches = sum(1 for kw in wallet_keywords if kw in content_lower)
            
            return {
                'title': title_text,
                'description': description[:200],
                'total_links': total_links,
                'wallet_keyword_density': keyword_matches,
                'content_length': len(content)
            }
        except Exception as e:
            logger.error(f"Metadata extraction error: {str(e)}")
            return {}
    
    async def scan_ecosystem(self) -> List[Dict]:
        """Scan all ecosystem sites for blockchain addresses"""
        results = []
        
        for site in self.ECOSYSTEM_SITES:
            logger.info(f"Scanning {site['name']}...")
            
            # Fetch content
            content = await self.fetch_site_content(site['url'])
            
            if not content:
                results.append({
                    'site_name': site['name'],
                    'url': site['url'],
                    'type': site['type'],
                    'status': 'failed',
                    'addresses': [],
                    'scan_time': datetime.now().isoformat()
                })
                continue
            
            # Extract addresses for each blockchain
            eth_addresses = self.extract_addresses_ai(content, 'ethereum')
            sol_addresses = self.extract_addresses_ai(content, 'solana')
            btc_addresses = self.extract_addresses_ai(content, 'bitcoin')
            
            # Extract metadata
            metadata = self.extract_metadata(content, site)
            
            results.append({
                'site_name': site['name'],
                'url': site['url'],
                'type': site['type'],
                'status': 'success',
                'addresses': {
                    'ethereum': eth_addresses[:10],  # Limit to 10 per type
                    'solana': sol_addresses[:10],
                    'bitcoin': btc_addresses[:10]
                },
                'metadata': metadata,
                'total_addresses_found': len(eth_addresses) + len(sol_addresses) + len(btc_addresses),
                'scan_time': datetime.now().isoformat()
            })
        
        return results
    
    def prioritize_addresses(self, addresses: List[str], blockchain: str) -> List[Dict]:
        """AI-based prioritization of addresses for verification"""
        prioritized = []
        
        for addr in addresses:
            # Calculate confidence score
            confidence = 100
            
            # Length check
            if blockchain == 'ethereum':
                if len(addr) != 42:
                    confidence -= 20
            elif blockchain == 'solana':
                if len(addr) < 32 or len(addr) > 44:
                    confidence -= 20
            
            # Pattern validation
            if blockchain == 'ethereum':
                if not addr.startswith('0x'):
                    confidence -= 30
            
            # Character diversity check (not all same chars)
            unique_chars = len(set(addr.lower().replace('0x', '')))
            if unique_chars < 5:
                confidence -= 40
            
            priority = 'high' if confidence >= 80 else ('medium' if confidence >= 60 else 'low')
            
            prioritized.append({
                'address': addr,
                'confidence': confidence,
                'priority': priority,
                'blockchain': blockchain
            })
        
        # Sort by confidence
        prioritized.sort(key=lambda x: x['confidence'], reverse=True)
        return prioritized

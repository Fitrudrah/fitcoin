from ecosystem_scanner import EcosystemScanner
from rugcheck_service import RugCheckService
from typing import List, Dict
import asyncio
import logging

logger = logging.getLogger(__name__)

class EcosystemVerifier:
    """Real-time verification of addresses from ecosystem sites"""
    
    def __init__(self):
        self.scanner = EcosystemScanner()
        self.rugcheck = RugCheckService()
    
    async def scan_and_verify_ecosystem(self) -> Dict:
        """Scan all ecosystem sites and verify found addresses"""
        try:
            # Step 1: Scan all ecosystem sites
            logger.info("Starting ecosystem scan...")
            scan_results = await self.scanner.scan_ecosystem()
            
            # Step 2: Collect all addresses for verification
            all_addresses = []
            
            for result in scan_results:
                if result['status'] == 'success':
                    for blockchain, addresses in result['addresses'].items():
                        if blockchain == 'ethereum' and addresses:
                            # Prioritize addresses
                            prioritized = self.scanner.prioritize_addresses(addresses, blockchain)
                            
                            for addr_info in prioritized[:5]:  # Verify top 5
                                all_addresses.append({
                                    'address': addr_info['address'],
                                    'blockchain': blockchain,
                                    'source_site': result['site_name'],
                                    'source_url': result['url'],
                                    'confidence': addr_info['confidence'],
                                    'priority': addr_info['priority']
                                })
            
            # Step 3: Verify high-priority addresses
            verified_addresses = []
            
            for addr_data in all_addresses[:10]:  # Verify top 10 overall
                if addr_data['priority'] in ['high', 'medium']:
                    try:
                        logger.info(f"Verifying {addr_data['address']} from {addr_data['source_site']}")
                        
                        # Perform FtcCheck analysis
                        analysis = self.rugcheck.full_analysis(
                            contract_address=addr_data['address'],
                            blockchain=addr_data['blockchain']
                        )
                        
                        verified_addresses.append({
                            **addr_data,
                            'verification_status': 'verified',
                            'token_info': analysis['token_info'],
                            'safety_score': analysis['overall_score']['score'],
                            'risk_level': analysis['overall_score']['risk_level'],
                            'verified_at': analysis['scan_timestamp']
                        })
                        
                    except Exception as e:
                        logger.error(f"Verification failed for {addr_data['address']}: {str(e)}")
                        verified_addresses.append({
                            **addr_data,
                            'verification_status': 'failed',
                            'error': str(e)
                        })
            
            return {
                'scan_summary': {
                    'total_sites_scanned': len(scan_results),
                    'successful_scans': sum(1 for r in scan_results if r['status'] == 'success'),
                    'total_addresses_found': sum(r.get('total_addresses_found', 0) for r in scan_results),
                    'addresses_verified': len([v for v in verified_addresses if v.get('verification_status') == 'verified'])
                },
                'site_results': scan_results,
                'verified_addresses': verified_addresses,
                'scan_timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Ecosystem verification error: {str(e)}")
            raise
    
    async def verify_address_batch(self, addresses: List[Dict]) -> List[Dict]:
        """Batch verify multiple addresses"""
        results = []
        
        for addr_data in addresses:
            try:
                analysis = self.rugcheck.full_analysis(
                    contract_address=addr_data['address'],
                    blockchain=addr_data.get('blockchain', 'ethereum')
                )
                
                results.append({
                    'address': addr_data['address'],
                    'status': 'verified',
                    'token_name': analysis['token_info']['name'],
                    'token_symbol': analysis['token_info']['symbol'],
                    'safety_score': analysis['overall_score']['score'],
                    'risk_level': analysis['overall_score']['risk_level']
                })
                
            except Exception as e:
                results.append({
                    'address': addr_data['address'],
                    'status': 'failed',
                    'error': str(e)
                })
        
        return results

from datetime import datetime

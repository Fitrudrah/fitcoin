from blockchain_scanner import BlockchainScanner
from typing import Dict
import logging

logger = logging.getLogger(__name__)

class RugCheckService:
    """Complete rug check analysis service"""
    
    def __init__(self):
        self.scanner = BlockchainScanner()
    
    def full_analysis(self, contract_address: str, blockchain: str = 'ethereum') -> Dict:
        """Perform complete rug check analysis"""
        try:
            # Get token info
            token_info = self.scanner.get_token_info(contract_address, blockchain)
            
            # Analyze holders
            holder_analysis = self.scanner.analyze_holders(contract_address, blockchain)
            
            # Check liquidity
            liquidity_check = self.scanner.check_liquidity(contract_address, blockchain)
            
            # Scan for risks
            risk_scan = self.scanner.scan_contract_risks(contract_address, blockchain)
            
            # Get transaction history
            transactions = self.scanner.get_transaction_history(contract_address, blockchain, limit=10)
            
            # Calculate overall score
            overall_score = self._calculate_overall_score(
                holder_analysis,
                liquidity_check,
                risk_scan,
                token_info
            )
            
            return {
                "token_info": token_info,
                "holder_analysis": holder_analysis,
                "liquidity_check": liquidity_check,
                "risk_scan": risk_scan,
                "transactions": transactions,
                "overall_score": overall_score,
                "scan_timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Full analysis error: {str(e)}")
            raise
    
    def _calculate_overall_score(self, holder_analysis: Dict, liquidity_check: Dict, 
                                  risk_scan: Dict, token_info: Dict) -> Dict:
        """Calculate overall safety score"""
        try:
            score = 100
            warnings = []
            
            # Holder concentration risk
            if holder_analysis.get('top_10_percentage', 0) > 70:
                score -= 30
                warnings.append("High holder concentration (top 10 > 70%)")
            elif holder_analysis.get('top_10_percentage', 0) > 50:
                score -= 15
                warnings.append("Moderate holder concentration")
            
            # Liquidity risk
            if not liquidity_check.get('is_locked', False):
                score -= 25
                warnings.append("Liquidity not locked")
            elif liquidity_check.get('lock_days_remaining', 0) < 30:
                score -= 10
                warnings.append("Liquidity lock expires soon")
            
            # Contract risks
            risk_score_penalty = min(30, risk_scan.get('risk_score', 0) // 2)
            score -= risk_score_penalty
            
            for risk in risk_scan.get('risks', []):
                warnings.append(risk['description'])
            
            # Ownership risk
            if not token_info.get('is_renounced', False) and token_info.get('owner'):
                score -= 15
                warnings.append("Ownership not renounced")
            
            score = max(0, score)
            
            # Determine rating
            if score >= 85:
                rating = "EXCELLENT"
                risk_level = "LOW"
            elif score >= 70:
                rating = "GOOD"
                risk_level = "LOW"
            elif score >= 50:
                rating = "MODERATE"
                risk_level = "MEDIUM"
            elif score >= 30:
                rating = "POOR"
                risk_level = "HIGH"
            else:
                rating = "CRITICAL"
                risk_level = "CRITICAL"
            
            return {
                "score": score,
                "rating": rating,
                "risk_level": risk_level,
                "warnings": warnings,
                "total_warnings": len(warnings)
            }
            
        except Exception as e:
            logger.error(f"Score calculation error: {str(e)}")
            return {
                "score": 0,
                "rating": "ERROR",
                "risk_level": "UNKNOWN",
                "warnings": ["Analysis error occurred"],
                "total_warnings": 1
            }

from datetime import datetime

import React, { useState } from 'react';
import { Shield, AlertTriangle, CheckCircle, XCircle, TrendingUp, Users, Lock, Clock, Activity, Search, AlertCircle, ExternalLink } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Progress } from '../components/ui/progress';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

// Trading platform URLs by chain
const TRADING_PLATFORMS = {
  solana: [
    { name: 'Jupiter', url: (address) => `https://jup.ag/swap/SOL-${address}`, icon: '🪐' },
    { name: 'Birdeye', url: (address) => `https://birdeye.so/token/${address}?chain=solana`, icon: '🦅' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/solana/${address}`, icon: '📊' }
  ],
  ethereum: [
    { name: 'Uniswap', url: (address) => `https://app.uniswap.org/explore/tokens/ethereum/${address}`, icon: '🦄' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/ethereum/${address}`, icon: '📊' },
    { name: 'Etherscan', url: (address) => `https://etherscan.io/token/${address}`, icon: '🔍' }
  ],
  bsc: [
    { name: 'PancakeSwap', url: (address) => `https://pancakeswap.finance/swap?outputCurrency=${address}`, icon: '🥞' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/bsc/${address}`, icon: '📊' },
    { name: 'BscScan', url: (address) => `https://bscscan.com/token/${address}`, icon: '🔍' }
  ],
  polygon: [
    { name: 'QuickSwap', url: (address) => `https://quickswap.exchange/#/swap?outputCurrency=${address}`, icon: '⚡' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/polygon/${address}`, icon: '📊' }
  ],
  fcoin: [
    { name: 'FTC Exchange', url: (address) => `https://futurecoin-web4.preview.emergentagent.com/?token=${address}`, icon: '💎' }
  ]
};

export default function FtcCheck() {
  const [contractAddress, setContractAddress] = useState('');
  const [blockchain, setBlockchain] = useState('auto');
  const [isScanning, setIsScanning] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const handleScan = async () => {
    if (!contractAddress || contractAddress.length < 10) {
      toast.error('Please enter a valid contract address');
      return;
    }

    setIsScanning(true);
    try {
      const res = await api.post('/ftccheck/scan', {
        contract_address: contractAddress,
        blockchain: blockchain
      });
      setAnalysis(res.data);
      toast.success('Token scan complete!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Scan failed');
    } finally {
      setIsScanning(false);
    }
  };

  const getTradingPlatforms = () => {
    const chain = analysis?.chain_searched || analysis?.token_info?.blockchain || blockchain;
    return TRADING_PLATFORMS[chain?.toLowerCase()] || TRADING_PLATFORMS.ethereum;
  };

  const getRiskColor = (level) => {
    const colors = {
      'LOW': 'text-[#00FF41] border-[#00FF41]',
      'MEDIUM': 'text-[#FFB800] border-[#FFB800]',
      'HIGH': 'text-[#FF8C00] border-[#FF8C00]',
      'CRITICAL': 'text-[#FF3366] border-[#FF3366]'
    };
    return colors[level] || 'text-[#8B949E] border-[#8B949E]';
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-[#00FF41]';
    if (score >= 60) return 'text-[#00E5FF]';
    if (score >= 40) return 'text-[#FFB800]';
    return 'text-[#FF3366]';
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-3 mb-6"
            >
              <Shield className="w-16 h-16 text-[#00E5FF]" />
              <h1 className="text-5xl font-['Unbounded'] font-bold tracking-tighter" data-testid="ftccheck-title">
                <span className="text-[#00E5FF]">Ftc</span>Check
              </h1>
            </motion.div>
            <p className="text-xl text-[#8B949E] font-['Outfit'] max-w-2xl mx-auto">
              Professional token security scanner. Analyze smart contracts for rug pulls, liquidity locks, and holder distribution.
            </p>
          </div>

          {/* Search Bar */}
          <Card className="bg-[#0B0C10] border-[#1A1D24] mb-8">
            <CardContent className="p-8">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm font-['Outfit'] text-[#8B949E] mb-2 block uppercase tracking-wider">
                      Contract Address
                    </label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B949E]" />
                      <Input
                        data-testid="contract-address-input"
                        type="text"
                        placeholder="Enter token contract address (0x...)"
                        value={contractAddress}
                        onChange={(e) => setContractAddress(e.target.value)}
                        className="w-full pl-12 pr-4 py-4 bg-[#030303] border-white/10 text-white focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] font-['JetBrains Mono'] rounded-lg"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-['Outfit'] text-[#8B949E] mb-2 block uppercase tracking-wider">
                      Blockchain
                    </label>
                    <Select value={blockchain} onValueChange={setBlockchain}>
                      <SelectTrigger 
                        className="w-full bg-[#030303] border-white/10 text-white font-['Outfit'] py-4"
                        data-testid="blockchain-select"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0B0C10] border-[#1A1D24]">
                        <SelectItem value="auto">Auto-Detect</SelectItem>
                        <SelectItem value="fcoin">FCOIN Blockchain</SelectItem>
                        <SelectItem value="ethereum">Ethereum</SelectItem>
                        <SelectItem value="bsc">BSC</SelectItem>
                        <SelectItem value="polygon">Polygon</SelectItem>
                        <SelectItem value="solana">Solana</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  onClick={handleScan}
                  disabled={isScanning}
                  className="w-full bg-[#00E5FF] text-black font-bold text-lg py-6 hover:bg-[#33EFFF] hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all duration-300"
                  data-testid="scan-btn"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  {isScanning ? 'SCANNING BLOCKCHAIN...' : 'SCAN TOKEN'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Analysis Results */}
          {analysis && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
              data-testid="analysis-results"
            >
              {/* Overall Score */}
              <Card className={`border-2 ${analysis.overall_score.risk_level === 'LOW' ? 'border-[#00FF41] bg-[#00FF41]/5' : analysis.overall_score.risk_level === 'CRITICAL' ? 'border-[#FF3366] bg-[#FF3366]/5' : 'border-[#FFB800] bg-[#FFB800]/5'}`}>
                <CardContent className="p-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="text-center">
                      <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Safety Score</div>
                      <div className={`text-6xl font-['JetBrains Mono'] font-bold ${getScoreColor(analysis.overall_score.score)}`}>
                        {analysis.overall_score.score}/100
                      </div>
                      <div className="mt-4">
                        <Progress value={analysis.overall_score.score} className="h-3" />
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Risk Level</div>
                      <div className={`text-4xl font-['Unbounded'] font-bold ${getRiskColor(analysis.overall_score.risk_level).split(' ')[0]}`}>
                        {analysis.overall_score.risk_level}
                      </div>
                      <div className="mt-2 text-2xl font-['Outfit'] text-[#8B949E]">
                        {analysis.overall_score.rating}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Warnings</div>
                      <div className="text-6xl font-['JetBrains Mono'] font-bold text-[#FFB800]">
                        {analysis.overall_score.total_warnings}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Token Info */}
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardHeader>
                  <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#00E5FF]" />
                    Token Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div>
                      <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Name</div>
                      <div className="font-['Outfit'] text-lg font-bold">{analysis.token_info.name}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Symbol</div>
                      <div className="font-['JetBrains Mono'] text-lg font-bold text-[#00E5FF]">{analysis.token_info.symbol}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Total Supply</div>
                      <div className="font-['JetBrains Mono'] text-lg">{analysis.token_info.total_supply.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Ownership</div>
                      <div className="flex items-center gap-2">
                        {analysis.token_info.is_renounced ? (
                          <CheckCircle className="w-5 h-5 text-[#00FF41]" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-[#FFB800]" />
                        )}
                        <span className="font-['Outfit']">
                          {analysis.token_info.is_renounced ? 'Renounced' : 'Active'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 p-4 bg-[#030303] rounded-lg border border-[#1A1D24]">
                    <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Contract Address</div>
                    <div className="font-['JetBrains Mono'] text-sm break-all">{analysis.token_info.contract_address}</div>
                  </div>
                  
                  {/* Token Description */}
                  {analysis.token_info.description && (
                    <div className="mt-4 p-4 bg-gradient-to-r from-[#00E5FF]/10 to-[#B026FF]/10 rounded-lg border border-[#00E5FF]/30">
                      <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Description</div>
                      <div className="font-['Outfit'] text-sm text-white">{analysis.token_info.description}</div>
                    </div>
                  )}
                  
                  {/* Price Info */}
                  {analysis.token_info.price_usd > 0 && (
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 bg-[#030303] rounded-lg border border-[#1A1D24]">
                        <div className="text-xs text-[#8B949E] mb-1">Price USD</div>
                        <div className="font-['JetBrains Mono'] text-lg font-bold text-[#00FF41]">
                          ${analysis.token_info.price_usd < 0.0001 
                            ? analysis.token_info.price_usd.toExponential(2) 
                            : analysis.token_info.price_usd.toFixed(6)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#030303] rounded-lg border border-[#1A1D24]">
                        <div className="text-xs text-[#8B949E] mb-1">Market Cap</div>
                        <div className="font-['JetBrains Mono'] text-lg font-bold text-[#00E5FF]">
                          ${analysis.token_info.market_cap?.toLocaleString(undefined, {maximumFractionDigits: 0}) || '0'}
                        </div>
                      </div>
                      {analysis.token_info.volume_24h > 0 && (
                        <div className="p-3 bg-[#030303] rounded-lg border border-[#1A1D24]">
                          <div className="text-xs text-[#8B949E] mb-1">24h Volume</div>
                          <div className="font-['JetBrains Mono'] text-lg font-bold text-[#B026FF]">
                            ${analysis.token_info.volume_24h?.toLocaleString(undefined, {maximumFractionDigits: 0}) || '0'}
                          </div>
                        </div>
                      )}
                      {analysis.token_info.price_change_24h !== undefined && (
                        <div className="p-3 bg-[#030303] rounded-lg border border-[#1A1D24]">
                          <div className="text-xs text-[#8B949E] mb-1">24h Change</div>
                          <div className={`font-['JetBrains Mono'] text-lg font-bold ${analysis.token_info.price_change_24h >= 0 ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                            {analysis.token_info.price_change_24h >= 0 ? '+' : ''}{analysis.token_info.price_change_24h?.toFixed(2)}%
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Data Source */}
                  {analysis.token_info.data_source && (
                    <div className="mt-4 flex items-center gap-2 text-xs text-[#8B949E]">
                      <CheckCircle className="w-3 h-3 text-[#00FF41]" />
                      <span>Data verified from: {analysis.token_info.data_source}</span>
                    </div>
                  )}
                  
                  {/* Trading Platform Links */}
                  <div className="mt-6">
                    <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-3">Trade / View on</div>
                    <div className="flex flex-wrap gap-2">
                      {getTradingPlatforms().map((platform, idx) => (
                        <Button
                          key={idx}
                          variant="outline"
                          className="bg-[#00E5FF]/10 border border-[#00E5FF]/30 hover:bg-[#00E5FF]/20 text-[#00E5FF]"
                          onClick={() => {
                            window.open(platform.url(analysis.token_info.contract_address), '_blank');
                            toast.success(`Opening ${platform.name}`);
                          }}
                        >
                          <span className="mr-2">{platform.icon}</span>
                          {platform.name}
                          <ExternalLink className="w-3 h-3 ml-2" />
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Holder Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className={`bg-[#0B0C10] border-2 ${getRiskColor(analysis.holder_analysis.risk_level)}`}>
                  <CardHeader>
                    <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                      <Users className="w-5 h-5 text-[#B026FF]" />
                      Holder Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm text-[#8B949E]">Top 10 Holders</span>
                          <span className="font-['JetBrains Mono'] font-bold">{analysis.holder_analysis.top_10_percentage}%</span>
                        </div>
                        <Progress value={analysis.holder_analysis.top_10_percentage} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm text-[#8B949E]">Top 1 Holder</span>
                          <span className="font-['JetBrains Mono'] font-bold">{analysis.holder_analysis.top_1_percentage}%</span>
                        </div>
                        <Progress value={analysis.holder_analysis.top_1_percentage} className="h-2" />
                      </div>
                      <div className="pt-4 border-t border-[#1A1D24]">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-[#8B949E]">Total Holders</span>
                          <span className="font-['JetBrains Mono'] text-xl font-bold">{analysis.holder_analysis.total_holders.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className={`bg-[#0B0C10] border-2 ${getRiskColor(analysis.liquidity_check.risk_level)}`}>
                  <CardHeader>
                    <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                      <Lock className="w-5 h-5 text-[#00FF41]" />
                      Liquidity Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Total Liquidity</div>
                        <div className="font-['JetBrains Mono'] text-2xl font-bold">${analysis.liquidity_check.total_liquidity_usd.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Locked Amount</div>
                        <div className="font-['JetBrains Mono'] text-lg">${analysis.liquidity_check.locked_liquidity_usd.toLocaleString()}</div>
                      </div>
                      <div className="flex items-center gap-2 pt-4 border-t border-[#1A1D24]">
                        {analysis.liquidity_check.is_locked ? (
                          <CheckCircle className="w-5 h-5 text-[#00FF41]" />
                        ) : (
                          <XCircle className="w-5 h-5 text-[#FF3366]" />
                        )}
                        <span className="font-['Outfit']">
                          {analysis.liquidity_check.is_locked 
                            ? `Locked for ${analysis.liquidity_check.lock_days_remaining} days` 
                            : 'Not Locked'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Risk Analysis */}
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardHeader>
                  <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-[#FF3366]" />
                    Contract Risk Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm text-[#8B949E]">Trust Score</span>
                      <span className={`font-['JetBrains Mono'] text-2xl font-bold ${getScoreColor(analysis.risk_scan.trust_score)}`}>
                        {analysis.risk_scan.trust_score}/100
                      </span>
                    </div>
                    <Progress value={analysis.risk_scan.trust_score} className="h-3" />
                  </div>

                  {analysis.risk_scan.risks.length > 0 ? (
                    <div className="space-y-3">
                      {analysis.risk_scan.risks.map((risk, idx) => (
                        <div key={idx} className="p-4 bg-[#030303] rounded-lg border border-[#1A1D24]">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className={`w-5 h-5 mt-0.5 ${
                              risk.severity === 'CRITICAL' ? 'text-[#FF3366]' :
                              risk.severity === 'HIGH' ? 'text-[#FF8C00]' :
                              risk.severity === 'MEDIUM' ? 'text-[#FFB800]' :
                              'text-[#00E5FF]'
                            }`} />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-['Outfit'] font-bold">{risk.type}</span>
                                <span className={`text-xs px-2 py-1 rounded font-['JetBrains Mono'] ${
                                  risk.severity === 'CRITICAL' ? 'bg-[#FF3366]/20 text-[#FF3366]' :
                                  risk.severity === 'HIGH' ? 'bg-[#FF8C00]/20 text-[#FF8C00]' :
                                  risk.severity === 'MEDIUM' ? 'bg-[#FFB800]/20 text-[#FFB800]' :
                                  'bg-[#00E5FF]/20 text-[#00E5FF]'
                                }`}>
                                  {risk.severity}
                                </span>
                              </div>
                              <p className="text-sm text-[#8B949E] font-['Outfit']">{risk.description}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CheckCircle className="w-12 h-12 text-[#00FF41] mx-auto mb-3" />
                      <p className="text-[#8B949E] font-['Outfit']">No significant risks detected</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Warnings */}
              {analysis.overall_score.warnings.length > 0 && (
                <Card className="bg-[#FFB800]/5 border-[#FFB800]">
                  <CardHeader>
                    <CardTitle className="font-['Unbounded'] flex items-center gap-2 text-[#FFB800]">
                      <AlertTriangle className="w-5 h-5" />
                      Warnings & Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.overall_score.warnings.map((warning, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-[#8B949E] font-['Outfit']">
                          <span className="text-[#FFB800] mt-1">•</span>
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Recent Transactions */}
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardHeader>
                  <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#00E5FF]" />
                    Recent Transactions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {analysis.transactions.slice(0, 5).map((tx, idx) => (
                      <div key={idx} className="p-3 bg-[#030303] rounded-lg border border-[#1A1D24] font-['JetBrains Mono'] text-sm">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className={`px-2 py-1 rounded text-xs ${
                              tx.type === 'buy' ? 'bg-[#00FF41]/20 text-[#00FF41]' :
                              tx.type === 'sell' ? 'bg-[#FF3366]/20 text-[#FF3366]' :
                              'bg-[#00E5FF]/20 text-[#00E5FF]'
                            }`}>
                              {tx.type.toUpperCase()}
                            </span>
                            <span className="ml-3 text-[#8B949E]">{tx.hash.slice(0, 10)}...{tx.hash.slice(-8)}</span>
                          </div>
                          <div className="text-right">
                            <div>{tx.value} tokens</div>
                            <div className="text-xs text-[#8B949E]">{new Date(tx.timestamp).toLocaleString()}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
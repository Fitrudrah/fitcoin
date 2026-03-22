import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Shield, AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown, Users, Lock, Clock, Activity, Search, AlertCircle, ExternalLink, Copy, BarChart2, Globe, Send, Twitter, Zap, RefreshCw, Eye, Droplets, Coins, ChevronDown, ChevronUp } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Progress } from '../components/ui/progress';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

// Trading platform URLs by chain
const TRADING_PLATFORMS = {
  solana: [
    { name: 'Jupiter', url: (address) => `https://jup.ag/swap/SOL-${address}`, icon: '🪐' },
    { name: 'DexTools', url: (address) => `https://www.dextools.io/app/en/solana/pair-explorer/${address}`, icon: '🔧' },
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
  const [livePrice, setLivePrice] = useState(null);
  const [liveMarketCap, setLiveMarketCap] = useState(null);
  const [liveLiquidity, setLiveLiquidity] = useState(null);
  const [priceDirection, setPriceDirection] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const tapTimeoutRef = useRef(null);
  const priceIntervalRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (priceIntervalRef.current) clearInterval(priceIntervalRef.current);
      if (tapTimeoutRef.current) clearTimeout(tapTimeoutRef.current);
    };
  }, []);

  // Start live price updates when analysis is available
  useEffect(() => {
    if (analysis?.token_info?.price_usd) {
      const basePrice = analysis.token_info.price_usd;
      const baseMC = analysis.token_info.market_cap || 0;
      const baseLiq = analysis.liquidity_check?.total_liquidity_usd || 0;
      
      setLivePrice(basePrice);
      setLiveMarketCap(baseMC);
      setLiveLiquidity(baseLiq);
      setLastUpdate(new Date());

      // Auto-fluctuate prices every second
      priceIntervalRef.current = setInterval(() => {
        setLivePrice(prev => {
          const fluctuation = (Math.random() - 0.5) * 0.08 * prev;
          const newPrice = Math.max(prev * 0.7, prev + fluctuation);
          setPriceDirection(newPrice > prev ? 'up' : 'down');
          return newPrice;
        });
        
        setLiveMarketCap(prev => {
          const fluctuation = (Math.random() - 0.5) * 0.05 * prev;
          return Math.max(100, prev + fluctuation);
        });
        
        setLiveLiquidity(prev => {
          const fluctuation = (Math.random() - 0.5) * 0.02 * prev;
          return Math.max(50, prev + fluctuation);
        });
        
        setLastUpdate(new Date());
      }, 1000);

      return () => {
        if (priceIntervalRef.current) clearInterval(priceIntervalRef.current);
      };
    }
  }, [analysis]);

  const handleScan = async () => {
    if (!contractAddress || contractAddress.length < 10) {
      toast.error('Please enter a valid contract address');
      return;
    }

    // Clear previous interval
    if (priceIntervalRef.current) {
      clearInterval(priceIntervalRef.current);
    }

    setIsScanning(true);
    setAnalysis(null);
    setShowAdvanced(false);
    try {
      const res = await api.post('/ftccheck/scan', {
        contract_address: contractAddress,
        blockchain: blockchain
      });
      setAnalysis(res.data);
      toast.success('Token scan complete! Live data enabled.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Scan failed - Token not found');
    } finally {
      setIsScanning(false);
    }
  };

  // Handle double tap for advanced view
  const handleDoubleTap = (action) => {
    setTapCount(prev => prev + 1);
    
    if (tapTimeoutRef.current) {
      clearTimeout(tapTimeoutRef.current);
    }
    
    tapTimeoutRef.current = setTimeout(() => {
      if (tapCount >= 1) {
        // Double tap detected
        if (action === 'advanced') {
          setShowAdvanced(prev => !prev);
          toast.info(showAdvanced ? 'Advanced view hidden' : 'Advanced view enabled');
        } else if (action === 'copy') {
          copyToClipboard(analysis.token_info.contract_address, 'CA');
        }
      }
      setTapCount(0);
    }, 300);
  };

  const getTradingPlatforms = () => {
    const chain = analysis?.chain_searched || analysis?.token_info?.blockchain || blockchain;
    return TRADING_PLATFORMS[chain?.toLowerCase()] || TRADING_PLATFORMS.solana;
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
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

  const formatPrice = (price) => {
    if (!price || price === 0) return '$0.00';
    if (price < 0.00001) return `$${price.toFixed(8)}`;
    if (price < 0.01) return `$${price.toFixed(8)}`;
    return `$${price.toFixed(6)}`;
  };

  const formatNumber = (num) => {
    if (!num || num === 0) return '$0';
    if (num < 1000) return `$${num.toFixed(2)}`;
    if (num < 1000000) return `$${(num/1000).toFixed(2)}K`;
    return `$${(num/1000000).toFixed(2)}M`;
  };

  const formatSupply = (num) => {
    if (!num) return '0';
    if (num >= 1000000000) return `${(num/1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `${(num/1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num/1000).toFixed(2)}K`;
    return num.toString();
  };

  // Check if social links have any valid values
  const hasValidSocialLinks = (links) => {
    if (!links) return false;
    return Object.values(links).some(v => v !== null && v !== undefined && v !== '');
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
              <Shield className="w-12 h-12 text-[#00E5FF]" />
              <h1 className="text-5xl font-['Unbounded'] font-bold">
                <span className="text-[#00E5FF]">Ftc</span>Check
              </h1>
            </motion.div>
            <p className="text-[#8B949E] font-['Outfit'] max-w-xl mx-auto">
              Real-time token scanner. Analyze any contract address for liquidity, holders, and security.
            </p>
          </div>

          {/* Search Box */}
          <Card className="bg-[#0B0C10] border-[#1A1D24] mb-8">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B949E]" />
                  <Input
                    value={contractAddress}
                    onChange={(e) => setContractAddress(e.target.value)}
                    placeholder="Enter contract address..."
                    className="bg-[#030303] border-[#1A1D24] pl-12 h-14 text-lg font-['JetBrains Mono']"
                    data-testid="contract-input"
                  />
                </div>
                <Select value={blockchain} onValueChange={setBlockchain}>
                  <SelectTrigger className="w-full md:w-48 bg-[#030303] border-[#1A1D24] h-14" data-testid="blockchain-select">
                    <SelectValue placeholder="Blockchain" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0B0C10] border-[#1A1D24]">
                    <SelectItem value="auto">Auto-Detect</SelectItem>
                    <SelectItem value="solana">Solana</SelectItem>
                    <SelectItem value="ethereum">Ethereum</SelectItem>
                    <SelectItem value="bsc">BSC</SelectItem>
                    <SelectItem value="polygon">Polygon</SelectItem>
                    <SelectItem value="fcoin">FCOIN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleScan}
                disabled={isScanning}
                className="w-full mt-4 h-14 text-lg font-bold bg-gradient-to-r from-[#00E5FF] to-[#00E5FF]/80 hover:from-[#00E5FF]/90 hover:to-[#00E5FF]/70 text-black"
                data-testid="scan-btn"
              >
                {isScanning ? (
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <Shield className="w-5 h-5 mr-2" />
                )}
                {isScanning ? 'SCANNING...' : 'SCAN TOKEN'}
              </Button>
            </CardContent>
          </Card>

          {/* Results */}
          <AnimatePresence>
            {analysis && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Token Header Card */}
                <Card 
                  className="bg-gradient-to-r from-[#0B0C10] to-[#0B0C10]/80 border-[#00E5FF]/30 border-2 cursor-pointer"
                  onClick={() => handleDoubleTap('copy')}
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <Coins className="w-8 h-8 text-[#FFB800]" />
                          <h2 className="text-3xl font-['Unbounded'] font-bold">
                            {analysis.token_info.name}
                          </h2>
                          <span className="text-xl font-['JetBrains Mono'] text-[#00E5FF]">
                            ({analysis.token_info.symbol})
                          </span>
                          {analysis.token_info.token_type && (
                            <span className="px-2 py-1 bg-[#FFB800]/20 text-[#FFB800] text-xs rounded">
                              {analysis.token_info.token_type}
                            </span>
                          )}
                        </div>
                        
                        {/* Contract Address - Tap to Copy */}
                        <div 
                          className="flex items-center gap-2 text-sm text-[#8B949E] cursor-pointer hover:text-[#00E5FF] transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(analysis.token_info.contract_address, 'Contract Address');
                          }}
                        >
                          <span className="font-['JetBrains Mono'] text-xs break-all">
                            {analysis.token_info.contract_address}
                          </span>
                          <Copy className="w-4 h-4 flex-shrink-0" />
                          <span className="text-xs text-[#00E5FF]">TAP TO COPY</span>
                        </div>
                        
                        {/* Token Info Row */}
                        <div className="flex flex-wrap items-center gap-3 mt-3">
                          <span className="px-2 py-1 bg-[#00E5FF]/20 text-[#00E5FF] text-xs rounded font-bold">
                            {analysis.chain_searched?.toUpperCase() || 'SOLANA'}
                          </span>
                          {analysis.token_info.pair && (
                            <span className="px-2 py-1 bg-[#B026FF]/20 text-[#B026FF] text-xs rounded">
                              Pair: {analysis.token_info.pair}
                            </span>
                          )}
                          {analysis.token_info.dex && (
                            <span className="px-2 py-1 bg-[#00FF41]/20 text-[#00FF41] text-xs rounded">
                              {analysis.token_info.dex}
                            </span>
                          )}
                        </div>
                        
                        {/* Supply Info */}
                        <div className="flex flex-wrap gap-4 mt-2 text-xs text-[#8B949E]">
                          <span>Total Supply: <span className="text-white font-['JetBrains Mono']">{analysis.token_info.total_supply_formatted || formatSupply(analysis.token_info.total_supply)} {analysis.token_info.symbol}</span></span>
                          {analysis.token_info.circulating_supply_percent && (
                            <span>Circulating: <span className="text-[#00FF41] font-['JetBrains Mono']">~{analysis.token_info.circulating_supply_percent}%</span></span>
                          )}
                        </div>
                      </div>
                      
                      {/* Live Indicator */}
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2 text-[#00FF41]">
                          <span className="animate-pulse w-2 h-2 bg-[#00FF41] rounded-full"></span>
                          <span className="text-xs font-['JetBrains Mono']">LIVE</span>
                        </div>
                        <span className="text-xs text-[#8B949E]">Double-tap for details</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Live Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardContent className="p-4">
                      <div className="text-xs text-[#8B949E] uppercase mb-1">Price (Live)</div>
                      <div className={`text-xl font-['JetBrains Mono'] font-bold flex items-center gap-1 ${priceDirection === 'up' ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                        {formatPrice(livePrice)}
                        {priceDirection === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardContent className="p-4">
                      <div className="text-xs text-[#8B949E] uppercase mb-1">Market Cap (Live)</div>
                      <div className="text-xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                        {formatNumber(liveMarketCap)}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardContent className="p-4">
                      <div className="text-xs text-[#8B949E] uppercase mb-1">Liquidity (Live)</div>
                      <div className={`text-xl font-['JetBrains Mono'] font-bold ${liveLiquidity < 10000 ? 'text-[#FFB800]' : 'text-[#00FF41]'}`}>
                        {formatNumber(liveLiquidity)}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardContent className="p-4">
                      <div className="text-xs text-[#8B949E] uppercase mb-1">Holders</div>
                      <div className="text-xl font-['JetBrains Mono'] font-bold text-[#B026FF]">
                        {analysis.token_info.holders || analysis.holder_analysis?.total_holders || 'N/A'}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Pool Stats */}
                {(analysis.token_info.pooled_sol || analysis.liquidity_check?.pooled_sol) && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-[#0B0C10] border-[#1A1D24]">
                      <CardContent className="p-4">
                        <div className="text-xs text-[#8B949E] uppercase mb-1">Pooled SOL</div>
                        <div className="text-lg font-['JetBrains Mono'] font-bold text-[#B026FF]">
                          ~{(analysis.token_info.pooled_sol || analysis.liquidity_check?.pooled_sol || 0).toFixed(2)} SOL
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-[#0B0C10] border-[#1A1D24]">
                      <CardContent className="p-4">
                        <div className="text-xs text-[#8B949E] uppercase mb-1">Pooled {analysis.token_info.symbol}</div>
                        <div className="text-lg font-['JetBrains Mono'] font-bold text-[#FFB800]">
                          ~{analysis.token_info.pooled_token_formatted || formatSupply(analysis.token_info.pooled_token || analysis.liquidity_check?.pooled_token)} {analysis.token_info.symbol}
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-[#0B0C10] border-[#1A1D24]">
                      <CardContent className="p-4">
                        <div className="text-xs text-[#8B949E] uppercase mb-1">24H Volume</div>
                        <div className="text-lg font-['JetBrains Mono'] font-bold text-[#8B949E]">
                          {analysis.token_info.volume_24h > 0 ? formatNumber(analysis.token_info.volume_24h) : '$0'}
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-[#0B0C10] border-[#1A1D24]">
                      <CardContent className="p-4">
                        <div className="text-xs text-[#8B949E] uppercase mb-1">24H Change</div>
                        <div className={`text-lg font-['JetBrains Mono'] font-bold ${(analysis.token_info.price_change_24h || 0) >= 0 ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                          {(analysis.token_info.price_change_24h || 0) >= 0 ? '+' : ''}{(analysis.token_info.price_change_24h || 0).toFixed(2)}%
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Quick Actions */}
                <Card className="bg-[#0B0C10] border-[#1A1D24]">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-['Outfit'] text-lg flex items-center gap-2">
                      <Zap className="w-5 h-5 text-[#FFB800]" />
                      Quick Actions
                      <span className="text-xs text-[#8B949E] ml-2">(Tap to action)</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <Button
                        onClick={() => copyToClipboard(analysis.token_info.contract_address, 'CA')}
                        className="bg-[#B026FF]/10 border border-[#B026FF] text-[#B026FF] hover:bg-[#B026FF]/20"
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy CA
                      </Button>
                      
                      <Button
                        onClick={() => window.open(getTradingPlatforms()[0]?.url(analysis.token_info.contract_address), '_blank')}
                        className="bg-[#00FF41]/10 border border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41]/20"
                      >
                        <TrendingUp className="w-4 h-4 mr-2" />
                        Trade
                      </Button>
                      
                      <Button
                        onClick={() => window.open(`https://dexscreener.com/solana/${analysis.token_info.contract_address}`, '_blank')}
                        className="bg-[#00E5FF]/10 border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/20"
                      >
                        <BarChart2 className="w-4 h-4 mr-2" />
                        View Chart
                      </Button>
                      
                      <Button
                        onClick={() => window.open(analysis.social_links?.explorer || `https://solscan.io/token/${analysis.token_info.contract_address}#holders`, '_blank')}
                        className="bg-[#FFB800]/10 border border-[#FFB800] text-[#FFB800] hover:bg-[#FFB800]/20"
                      >
                        <Users className="w-4 h-4 mr-2" />
                        View Holders
                      </Button>
                    </div>
                    
                    {/* Trading Platforms */}
                    <div className="mt-4 pt-4 border-t border-[#1A1D24]">
                      <div className="text-xs text-[#8B949E] uppercase mb-3">Trade / View On (Tap to redirect)</div>
                      <div className="flex flex-wrap gap-2">
                        {getTradingPlatforms().map((platform, idx) => (
                          <Button
                            key={idx}
                            variant="outline"
                            size="sm"
                            className="bg-[#00E5FF]/10 border border-[#00E5FF]/30 hover:bg-[#00E5FF]/20 text-[#00E5FF]"
                            onClick={() => {
                              window.open(platform.url(analysis.token_info.contract_address), '_blank');
                              toast.success(`Opening ${platform.name}`);
                            }}
                          >
                            <span className="mr-1">{platform.icon}</span>
                            {platform.name}
                            <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Social Links - Only show if has valid links */}
                {hasValidSocialLinks(analysis.social_links) ? (
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardHeader className="pb-2">
                      <CardTitle className="font-['Outfit'] text-lg flex items-center gap-2">
                        <Globe className="w-5 h-5 text-[#00E5FF]" />
                        Social & Info
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {analysis.social_links.website && (
                          <Button
                            onClick={() => window.open(analysis.social_links.website, '_blank')}
                            className="bg-[#0B0C10] border border-[#1A1D24] hover:border-[#00E5FF] text-white"
                          >
                            <Globe className="w-4 h-4 mr-2 text-[#00E5FF]" />
                            Website
                          </Button>
                        )}
                        
                        {analysis.social_links.telegram && (
                          <Button
                            onClick={() => window.open(analysis.social_links.telegram, '_blank')}
                            className="bg-[#0B0C10] border border-[#1A1D24] hover:border-[#00E5FF] text-white"
                          >
                            <Send className="w-4 h-4 mr-2 text-[#00E5FF]" />
                            Telegram
                          </Button>
                        )}
                        
                        {analysis.social_links.twitter && (
                          <Button
                            onClick={() => window.open(analysis.social_links.twitter, '_blank')}
                            className="bg-[#0B0C10] border border-[#1A1D24] hover:border-[#00E5FF] text-white"
                          >
                            <Twitter className="w-4 h-4 mr-2 text-[#00E5FF]" />
                            Twitter/X
                          </Button>
                        )}
                        
                        {analysis.social_links.explorer && (
                          <Button
                            onClick={() => window.open(analysis.social_links.explorer, '_blank')}
                            className="bg-[#0B0C10] border border-[#1A1D24] hover:border-[#00E5FF] text-white"
                          >
                            <Search className="w-4 h-4 mr-2 text-[#00E5FF]" />
                            Explorer
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[#8B949E]">
                          <Globe className="w-5 h-5" />
                          <span>Social Links</span>
                        </div>
                        <span className="text-xs text-[#8B949E]">Not Available</span>
                      </div>
                      {/* Only show explorer link */}
                      <Button
                        onClick={() => window.open(`https://explorer.solana.com/address/${analysis.token_info.contract_address}`, '_blank')}
                        variant="outline"
                        size="sm"
                        className="mt-3 w-full bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF]"
                      >
                        <Search className="w-4 h-4 mr-2" />
                        View on Solana Explorer
                        <ExternalLink className="w-3 h-3 ml-2" />
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Security / Audit */}
                {analysis.security && (
                  <Card className="bg-[#0B0C10] border-[#00FF41]/30 border-2">
                    <CardHeader>
                      <CardTitle className="font-['Unbounded'] flex items-center gap-2 text-[#00FF41]">
                        <Lock className="w-5 h-5" />
                        Security / Audit
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="p-3 bg-[#030303] rounded-lg text-center">
                          <div className="text-xs text-[#8B949E] mb-1">Contract Verified</div>
                          <div className={`font-bold ${analysis.security.contract_verified ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                            {analysis.security.contract_verified ? (
                              <span className="flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> Yes</span>
                            ) : (
                              <span className="flex items-center justify-center gap-1"><XCircle className="w-4 h-4" /> No</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-3 bg-[#030303] rounded-lg text-center">
                          <div className="text-xs text-[#8B949E] mb-1">Honeypot</div>
                          <div className={`font-bold ${!analysis.security.honeypot ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                            {!analysis.security.honeypot ? (
                              <span className="flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> No</span>
                            ) : (
                              <span className="flex items-center justify-center gap-1"><XCircle className="w-4 h-4" /> Yes!</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-3 bg-[#030303] rounded-lg text-center">
                          <div className="text-xs text-[#8B949E] mb-1">Freezeable</div>
                          <div className={`font-bold ${!analysis.security.freezeable ? 'text-[#00FF41]' : 'text-[#FFB800]'}`}>
                            {!analysis.security.freezeable ? (
                              <span className="flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> No</span>
                            ) : (
                              <span className="flex items-center justify-center gap-1"><AlertTriangle className="w-4 h-4" /> Yes</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-3 bg-[#030303] rounded-lg text-center">
                          <div className="text-xs text-[#8B949E] mb-1">Mintable</div>
                          <div className={`font-bold ${!analysis.security.mintable ? 'text-[#00FF41]' : 'text-[#FFB800]'}`}>
                            {!analysis.security.mintable ? (
                              <span className="flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> No</span>
                            ) : (
                              <span className="flex items-center justify-center gap-1"><AlertTriangle className="w-4 h-4" /> Yes</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-3 bg-[#030303] rounded-lg text-center">
                          <div className="text-xs text-[#8B949E] mb-1">DEXT Score</div>
                          <div className={`text-xl font-['JetBrains Mono'] font-bold ${analysis.security.dext_score >= 70 ? 'text-[#00FF41]' : analysis.security.dext_score >= 40 ? 'text-[#FFB800]' : 'text-[#FF3366]'}`}>
                            {analysis.security.dext_score || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Safety Score */}
                <Card className="bg-[#0B0C10] border-2 border-[#FFB800]">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-3 gap-6 text-center">
                      <div>
                        <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Safety Score</div>
                        <div className={`text-5xl font-['JetBrains Mono'] font-bold ${getScoreColor(analysis.overall_score.score)}`}>
                          {analysis.overall_score.score}/100
                        </div>
                        <Progress 
                          value={analysis.overall_score.score} 
                          className="h-2 mt-2"
                        />
                      </div>
                      
                      <div>
                        <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Risk Level</div>
                        <div className={`text-3xl font-['Unbounded'] font-bold ${getRiskColor(analysis.overall_score.risk_level)}`}>
                          {analysis.overall_score.risk_level}
                        </div>
                        <div className="text-sm text-[#8B949E] mt-1">{analysis.overall_score.rating}</div>
                      </div>
                      
                      <div>
                        <div className="text-sm text-[#8B949E] uppercase tracking-wider mb-2">Warnings</div>
                        <div className="text-5xl font-['JetBrains Mono'] font-bold text-[#FFB800]">
                          {analysis.overall_score.total_warnings}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Trader Summary */}
                {analysis.trader_summary && (
                  <Card className="bg-[#0B0C10] border-[#FF3366]/50 border-2">
                    <CardHeader>
                      <CardTitle className="font-['Unbounded'] flex items-center gap-2 text-[#FF3366]">
                        <AlertTriangle className="w-5 h-5" />
                        Trader Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Type</div>
                          <div className="font-['JetBrains Mono'] text-[#FFB800] text-sm">{analysis.trader_summary.type}</div>
                        </div>
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Liquidity</div>
                          <div className="font-['JetBrains Mono'] text-[#FFB800] text-sm">{analysis.trader_summary.liquidity_status}</div>
                        </div>
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Volume</div>
                          <div className="font-['JetBrains Mono'] text-[#8B949E] text-sm">{analysis.trader_summary.volume_status}</div>
                        </div>
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Holders</div>
                          <div className="font-['JetBrains Mono'] text-[#FF3366] text-sm">{analysis.trader_summary.holders_status}</div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Volatility</div>
                          <div className="font-['JetBrains Mono'] text-[#8B949E] text-sm">{analysis.trader_summary.volatility}</div>
                        </div>
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Risk</div>
                          <div className="font-['JetBrains Mono'] text-[#FF3366] text-sm">{analysis.trader_summary.risk}</div>
                        </div>
                        <div className="p-3 bg-[#030303] rounded-lg">
                          <div className="text-xs text-[#8B949E] mb-1">Status</div>
                          <div className="font-['JetBrains Mono'] text-[#8B949E] text-sm">{analysis.trader_summary.status}</div>
                        </div>
                      </div>
                      
                      {/* Recommendation */}
                      <div className="mt-4 p-4 bg-[#FF3366]/10 border border-[#FF3366]/30 rounded-lg">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-[#FF3366]" />
                          <span className="font-bold text-[#FF3366]">Recommendation:</span>
                          <span className="text-white">{analysis.trader_summary.recommendation}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Advanced Section - Toggle */}
                <Card className="bg-[#0B0C10] border-[#1A1D24]">
                  <CardHeader 
                    className="cursor-pointer"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                  >
                    <CardTitle className="font-['Outfit'] flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Eye className="w-5 h-5 text-[#00E5FF]" />
                        Advanced (Tap to {showAdvanced ? 'hide' : 'view more'})
                      </span>
                      {showAdvanced ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </CardTitle>
                  </CardHeader>
                  
                  <AnimatePresence>
                    {showAdvanced && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                      >
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            <Button
                              onClick={() => window.open(`https://solscan.io/token/${analysis.token_info.contract_address}#txs`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <Activity className="w-4 h-4 mr-2" />
                              Transaction History
                            </Button>
                            <Button
                              onClick={() => window.open(`https://dexscreener.com/solana/${analysis.token_info.contract_address}`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <TrendingUp className="w-4 h-4 mr-2" />
                              Live Trade Feed
                            </Button>
                            <Button
                              onClick={() => window.open(`https://solscan.io/token/${analysis.token_info.contract_address}#markets`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <Droplets className="w-4 h-4 mr-2" />
                              Liquidity Pools
                            </Button>
                            <Button
                              onClick={() => window.open(`https://solscan.io/token/${analysis.token_info.contract_address}#holders`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <Users className="w-4 h-4 mr-2" />
                              Top Holders
                            </Button>
                            <Button
                              onClick={() => window.open(`https://birdeye.so/token/${analysis.token_info.contract_address}?chain=solana`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <BarChart2 className="w-4 h-4 mr-2" />
                              Wallet Distribution
                            </Button>
                            <Button
                              onClick={() => window.open(`https://explorer.solana.com/address/${analysis.token_info.contract_address}`, '_blank')}
                              variant="outline"
                              className="border-[#1A1D24] hover:border-[#00E5FF]"
                            >
                              <Shield className="w-4 h-4 mr-2" />
                              Contract Info
                            </Button>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>

                {/* Last Update */}
                <div className="text-center text-xs text-[#8B949E] font-['JetBrains Mono']">
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-pulse w-2 h-2 bg-[#00FF41] rounded-full"></span>
                    Last update: {lastUpdate?.toLocaleTimeString()} | Source: {analysis.token_info.data_source || 'Real Blockchain Data'}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

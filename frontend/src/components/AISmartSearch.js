import React, { useState, useEffect, useRef } from 'react';
import { Search, Sparkles, Zap, Globe, ArrowRight, ExternalLink, TrendingUp, TrendingDown, Info } from 'lucide-react';
import { Input } from './ui/input';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import api from '../services/api';
import { toast } from 'sonner';

// Trading platform URLs by chain
const TRADING_PLATFORMS = {
  solana: [
    { name: 'Jupiter', url: (address) => `https://jup.ag/swap/SOL-${address}`, icon: '🪐' },
    { name: 'Birdeye', url: (address) => `https://birdeye.so/token/${address}?chain=solana`, icon: '🦅' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/solana/${address}`, icon: '📊' }
  ],
  ethereum: [
    { name: 'Uniswap', url: (address) => `https://app.uniswap.org/explore/tokens/ethereum/${address}`, icon: '🦄' },
    { name: 'CoinGecko', url: (id) => `https://www.coingecko.com/en/coins/${id}`, icon: '🦎' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/ethereum/${address}`, icon: '📊' }
  ],
  bsc: [
    { name: 'PancakeSwap', url: (address) => `https://pancakeswap.finance/swap?outputCurrency=${address}`, icon: '🥞' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/bsc/${address}`, icon: '📊' },
    { name: 'CoinGecko', url: (id) => `https://www.coingecko.com/en/coins/${id}`, icon: '🦎' }
  ],
  polygon: [
    { name: 'QuickSwap', url: (address) => `https://quickswap.exchange/#/swap?outputCurrency=${address}`, icon: '⚡' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/polygon/${address}`, icon: '📊' }
  ],
  base: [
    { name: 'Aerodrome', url: (address) => `https://aerodrome.finance/swap?to=${address}`, icon: '✈️' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/base/${address}`, icon: '📊' }
  ],
  default: [
    { name: 'CoinGecko', url: (id) => `https://www.coingecko.com/en/coins/${id}`, icon: '🦎' },
    { name: 'DexScreener', url: (address) => `https://dexscreener.com/search?q=${address}`, icon: '📊' }
  ]
};

export default function AISmartSearch({ onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [sources, setSources] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const lastTapRef = useRef(0);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [query]);

  const performSearch = async (searchQuery) => {
    setIsSearching(true);
    try {
      const res = await api.get(`/ai/search?query=${encodeURIComponent(searchQuery)}&limit=15`);
      setResults(res.data.results || []);
      setAnalysis(res.data.ai_analysis || null);
      setSources(res.data.sources || []);
    } catch (error) {
      console.error('AI Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle single tap = show trading links, double tap = more details
  const handleItemTap = (item, e) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Double tap - show more details
      setSelectedItem(item);
      setShowDetails(true);
      toast.info(`Showing details for ${item.name}`);
    } else {
      // Single tap - open trading platform
      openTradingPlatform(item);
    }
    
    lastTapRef.current = now;
    
    if (onSelect) onSelect(item);
  };

  const openTradingPlatform = (item) => {
    const chain = item.chain?.toLowerCase() || 'default';
    const platforms = TRADING_PLATFORMS[chain] || TRADING_PLATFORMS.default;
    const address = item.id || item.pair_address;
    
    if (platforms.length > 0) {
      // Open first available platform (DexScreener is most universal)
      const dexScreener = platforms.find(p => p.name === 'DexScreener');
      const platform = dexScreener || platforms[0];
      const url = platform.url(address);
      
      window.open(url, '_blank');
      toast.success(`Opening ${platform.name} for ${item.name}`);
    }
  };

  const getTradingPlatforms = (item) => {
    const chain = item.chain?.toLowerCase() || 'default';
    return TRADING_PLATFORMS[chain] || TRADING_PLATFORMS.default;
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedItem(null);
  };

  return (
    <div className="w-full" data-testid="ai-smart-search">
      {/* AI Search Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-[#00E5FF]/10 to-[#B026FF]/10 border border-[#00E5FF]/30 rounded-full">
          <Sparkles className="w-4 h-4 text-[#00E5FF]" />
          <span className="text-xs font-['Outfit'] text-[#00E5FF]">AI-Powered Search</span>
        </div>
        {sources.length > 0 && (
          <div className="flex items-center gap-1 text-xs text-[#8B949E]">
            <Globe className="w-3 h-3" />
            {sources.join(' + ')}
          </div>
        )}
      </div>

      {/* Search Input */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B949E]" />
        <Input
          data-testid="ai-search-input"
          type="text"
          placeholder="Search any token, contract address, or blockchain..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-6 bg-[#0B0C10] border-[#1A1D24] text-white placeholder:text-[#4B5563] focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] font-['Outfit'] text-lg rounded-xl"
        />
        {isSearching && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <div className="w-5 h-5 border-2 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Tap hint */}
      <div className="mb-4 text-center text-xs text-[#8B949E]">
        <span>👆 Tap to trade</span>
        <span className="mx-2">•</span>
        <span>👆👆 Double-tap for details</span>
      </div>

      {/* AI Analysis */}
      {analysis && analysis.found && (
        <div className="mb-6 p-4 bg-gradient-to-r from-[#00E5FF]/5 to-[#B026FF]/5 border border-[#00E5FF]/20 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-[#00E5FF]" />
            <span className="font-['Outfit'] font-semibold text-sm">AI Analysis</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-[#8B949E]">Best Match:</span>
              <span className="ml-2 text-white font-semibold">{analysis.best_match}</span>
            </div>
            <div>
              <span className="text-[#8B949E]">Total Matches:</span>
              <span className="ml-2 text-[#00FF41] font-['JetBrains Mono']">{analysis.total_matches}</span>
            </div>
            {analysis.total_liquidity_usd > 0 && (
              <div>
                <span className="text-[#8B949E]">DEX Liquidity:</span>
                <span className="ml-2 text-[#B026FF] font-['JetBrains Mono']">
                  ${(analysis.total_liquidity_usd / 1000).toFixed(1)}K
                </span>
              </div>
            )}
            {analysis.chains_found?.length > 0 && (
              <div>
                <span className="text-[#8B949E]">Chains:</span>
                <span className="ml-2 text-white">{analysis.chains_found.join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results */}
      <div className="space-y-3" data-testid="ai-search-results">
        {results.map((item, idx) => {
          const platforms = getTradingPlatforms(item);
          const isPositive = (item.price_change_24h || 0) >= 0;
          
          return (
            <Card 
              key={`${item.id}-${idx}`}
              className="bg-[#0B0C10] border-[#1A1D24] hover:border-[#00E5FF]/30 cursor-pointer transition-all duration-300 active:scale-[0.99]"
              onClick={(e) => handleItemTap(item, e)}
              data-testid={`search-result-${item.symbol}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {item.image ? (
                      <img 
                        src={item.image} 
                        alt={item.name}
                        className="w-10 h-10 rounded-full"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00E5FF] to-[#B026FF] flex items-center justify-center text-black font-bold">
                        {item.symbol?.[0]}
                      </div>
                    )}
                    <div>
                      <div className="font-['Outfit'] font-bold flex items-center gap-2">
                        {item.name}
                        <ExternalLink className="w-3 h-3 text-[#8B949E]" />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm text-[#8B949E] font-['JetBrains Mono']">{item.symbol}</span>
                        {item.chain && (
                          <span className="text-xs px-2 py-0.5 bg-[#B026FF]/20 text-[#B026FF] rounded-full">
                            {item.chain}
                          </span>
                        )}
                        <span className="text-xs px-2 py-0.5 bg-[#00E5FF]/10 text-[#00E5FF] rounded-full">
                          {item.source}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {item.price_usd !== undefined && item.price_usd !== null && (
                      <div className="text-right">
                        <div className="font-['JetBrains Mono'] font-bold">
                          ${item.price_usd.toLocaleString(undefined, { maximumFractionDigits: 8 })}
                        </div>
                        {item.price_change_24h !== undefined && (
                          <div className={`flex items-center gap-1 justify-end text-xs font-['JetBrains Mono'] ${isPositive ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {isPositive ? '+' : ''}{item.price_change_24h.toFixed(2)}%
                          </div>
                        )}
                      </div>
                    )}
                    <ArrowRight className="w-5 h-5 text-[#8B949E]" />
                  </div>
                </div>
                
                {/* Quick trading buttons */}
                <div className="mt-3 pt-3 border-t border-[#1A1D24] flex items-center gap-2 overflow-x-auto">
                  {platforms.slice(0, 4).map((platform, pIdx) => (
                    <Button
                      key={pIdx}
                      size="sm"
                      variant="outline"
                      className="text-xs bg-transparent border-[#1A1D24] hover:border-[#00E5FF] hover:bg-[#00E5FF]/10 whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        const url = platform.url(item.id || item.pair_address);
                        window.open(url, '_blank');
                        toast.success(`Opening ${platform.name}`);
                      }}
                    >
                      <span className="mr-1">{platform.icon}</span>
                      {platform.name}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {results.length === 0 && !isSearching && query && (
          <div className="text-center py-12 text-[#8B949E]">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-['Outfit']">No results found for "{query}"</p>
            <p className="text-sm mt-2">Try a different search term or contract address</p>
          </div>
        )}
      </div>

      {/* Details Modal (Double Tap) */}
      {showDetails && selectedItem && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={closeDetails}>
          <Card className="bg-[#0B0C10] border-[#1A1D24] max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                {selectedItem.image ? (
                  <img src={selectedItem.image} alt={selectedItem.name} className="w-16 h-16 rounded-full" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00E5FF] to-[#B026FF] flex items-center justify-center text-2xl font-bold text-black">
                    {selectedItem.symbol?.[0]}
                  </div>
                )}
                <div>
                  <h2 className="text-2xl font-['Unbounded'] font-bold">{selectedItem.name}</h2>
                  <p className="text-[#8B949E] font-['JetBrains Mono']">{selectedItem.symbol}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#030303] p-4 rounded-lg">
                    <div className="text-xs text-[#8B949E] mb-1">Price</div>
                    <div className="text-xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                      ${selectedItem.price_usd?.toLocaleString(undefined, { maximumFractionDigits: 8 }) || 'N/A'}
                    </div>
                  </div>
                  <div className="bg-[#030303] p-4 rounded-lg">
                    <div className="text-xs text-[#8B949E] mb-1">24h Change</div>
                    <div className={`text-xl font-['JetBrains Mono'] font-bold ${(selectedItem.price_change_24h || 0) >= 0 ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                      {selectedItem.price_change_24h?.toFixed(2) || 0}%
                    </div>
                  </div>
                  {selectedItem.liquidity_usd && (
                    <div className="bg-[#030303] p-4 rounded-lg">
                      <div className="text-xs text-[#8B949E] mb-1">Liquidity</div>
                      <div className="text-xl font-['JetBrains Mono'] font-bold text-[#B026FF]">
                        ${(selectedItem.liquidity_usd / 1000).toFixed(1)}K
                      </div>
                    </div>
                  )}
                  {selectedItem.volume_24h && (
                    <div className="bg-[#030303] p-4 rounded-lg">
                      <div className="text-xs text-[#8B949E] mb-1">24h Volume</div>
                      <div className="text-xl font-['JetBrains Mono'] font-bold">
                        ${(selectedItem.volume_24h / 1000).toFixed(1)}K
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-[#030303] p-4 rounded-lg">
                  <div className="text-xs text-[#8B949E] mb-2">Contract Address</div>
                  <div className="text-sm font-['JetBrains Mono'] break-all text-[#00E5FF]">
                    {selectedItem.id || selectedItem.pair_address || 'N/A'}
                  </div>
                </div>

                <div className="text-xs text-[#8B949E] mb-2">Trade on:</div>
                <div className="grid grid-cols-2 gap-2">
                  {getTradingPlatforms(selectedItem).map((platform, idx) => (
                    <Button
                      key={idx}
                      className="bg-[#00E5FF]/10 border border-[#00E5FF]/30 hover:bg-[#00E5FF]/20"
                      onClick={() => {
                        window.open(platform.url(selectedItem.id || selectedItem.pair_address), '_blank');
                      }}
                    >
                      <span className="mr-2">{platform.icon}</span>
                      {platform.name}
                      <ExternalLink className="w-3 h-3 ml-2" />
                    </Button>
                  ))}
                </div>
              </div>

              <Button className="w-full mt-6 bg-[#1A1D24]" onClick={closeDetails}>
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

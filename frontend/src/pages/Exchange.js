import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, TrendingDown } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';

export default function Exchange() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchTopCoins();
  }, []);

  const fetchTopCoins = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/crypto/search?limit=20');
      setSearchResults(res.data.results || []);
    } catch (error) {
      toast.error('Failed to fetch coins');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      fetchTopCoins();
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.get(`/crypto/search?query=${query}&limit=20`);
      setSearchResults(res.data.results || []);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter mb-2" data-testid="exchange-title">
            <span className="text-[#00E5FF]">Global</span> Crypto Exchange
          </h1>
          <p className="text-[#8B949E] font-['Outfit'] mb-8">
            Search and explore all blockchain assets since 2009
          </p>

          {/* Search Bar */}
          <div className="relative mb-12">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B949E]" />
            <Input
              data-testid="crypto-search-input"
              type="text"
              placeholder="Search Bitcoin, Ethereum, FTC, or any cryptocurrency..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-6 bg-[#0B0C10] border-[#1A1D24] text-white placeholder:text-[#4B5563] focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] font-['Outfit'] text-lg rounded-xl"
            />
          </div>

          {/* Results */}
          {isLoading ? (
            <div className="text-center py-12" data-testid="loading-indicator">
              <div className="inline-block w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4" data-testid="crypto-results">
              {searchResults.map((coin, idx) => {
                const priceChange = coin.price_change_percentage_24h || coin.item?.data?.price_change_percentage_24h?.usd || 0;
                const isPositive = priceChange >= 0;

                return (
                  <Card key={idx} className="bg-[#0B0C10] border-[#1A1D24] hover:border-[#00E5FF]/30 transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {(coin.image || coin.thumb) && (
                            <img 
                              src={coin.image || coin.thumb} 
                              alt={coin.name} 
                              className="w-12 h-12 rounded-full"
                            />
                          )}
                          <div>
                            <div className="font-['Outfit'] font-bold text-lg">{coin.name}</div>
                            <div className="text-sm text-[#8B949E] font-['JetBrains Mono']">{coin.symbol?.toUpperCase()}</div>
                          </div>
                        </div>

                        <div className="text-right">
                          {coin.current_price && (
                            <div className="font-['JetBrains Mono'] font-bold text-xl">
                              ${coin.current_price.toLocaleString()}
                            </div>
                          )}
                          <div className={`flex items-center gap-1 justify-end text-sm font-['JetBrains Mono'] ${isPositive ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                            {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                            {Math.abs(priceChange).toFixed(2)}%
                          </div>
                        </div>

                        {coin.market_cap && (
                          <div className="hidden md:block text-right">
                            <div className="text-xs text-[#8B949E]">Market Cap</div>
                            <div className="font-['JetBrains Mono'] text-sm">
                              ${(coin.market_cap / 1e9).toFixed(2)}B
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
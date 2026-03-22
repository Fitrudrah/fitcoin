import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Zap, Globe, ArrowRight } from 'lucide-react';
import { Input } from './ui/input';
import { Card, CardContent } from './ui/card';
import api from '../services/api';

export default function AISmartSearch({ onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [sources, setSources] = useState([]);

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
            {analysis.dex_liquidity_total > 0 && (
              <div>
                <span className="text-[#8B949E]">DEX Liquidity:</span>
                <span className="ml-2 text-[#B026FF] font-['JetBrains Mono']">
                  ${(analysis.dex_liquidity_total / 1000).toFixed(1)}K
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
        {results.map((item, idx) => (
          <Card 
            key={`${item.id}-${idx}`}
            className="bg-[#0B0C10] border-[#1A1D24] hover:border-[#00E5FF]/30 cursor-pointer transition-all duration-300"
            onClick={() => onSelect && onSelect(item)}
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
                    <div className="font-['Outfit'] font-bold">{item.name}</div>
                    <div className="flex items-center gap-2">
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
                  {item.price_usd && (
                    <div className="text-right">
                      <div className="font-['JetBrains Mono'] font-bold">
                        ${item.price_usd.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                      </div>
                      {item.price_change_24h !== undefined && (
                        <div className={`text-xs font-['JetBrains Mono'] ${item.price_change_24h >= 0 ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                          {item.price_change_24h >= 0 ? '+' : ''}{item.price_change_24h.toFixed(2)}%
                        </div>
                      )}
                    </div>
                  )}
                  <ArrowRight className="w-5 h-5 text-[#8B949E]" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {results.length === 0 && !isSearching && query && (
          <div className="text-center py-12 text-[#8B949E]">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-['Outfit']">No results found for "{query}"</p>
            <p className="text-sm mt-2">Try a different search term or contract address</p>
          </div>
        )}
      </div>
    </div>
  );
}

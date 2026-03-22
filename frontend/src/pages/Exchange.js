import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, TrendingDown, Sparkles } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import AISmartSearch from '../components/AISmartSearch';
import LivePricesTicker from '../components/LivePricesTicker';
import PriceChart from '../components/PriceChart';

export default function Exchange() {
  const [selectedCoin, setSelectedCoin] = useState(null);

  const handleCoinSelect = (coin) => {
    setSelectedCoin(coin);
    toast.success(`Selected: ${coin.name} (${coin.symbol})`);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter" data-testid="exchange-title">
              <span className="text-[#00E5FF]">Global</span> Crypto Exchange
            </h1>
            <div className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-[#00E5FF]/10 to-[#B026FF]/10 border border-[#00E5FF]/30 rounded-full">
              <Sparkles className="w-4 h-4 text-[#00E5FF]" />
              <span className="text-xs font-['Outfit'] text-[#00E5FF]">AI Enhanced</span>
            </div>
          </div>
          <p className="text-[#8B949E] font-['Outfit'] mb-8">
            Search and explore all blockchain assets since 2009 with AI-powered analysis
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* AI Smart Search - Takes 2 columns */}
            <div className="lg:col-span-2">
              <AISmartSearch onSelect={handleCoinSelect} />
              
              {/* Price Chart - Shows when coin is selected */}
              {selectedCoin && (
                <div className="mt-6">
                  <PriceChart 
                    coin={selectedCoin} 
                    onClose={() => setSelectedCoin(null)} 
                  />
                </div>
              )}
            </div>

            {/* Live Prices Sidebar */}
            <div className="lg:col-span-1">
              <LivePricesTicker onSelectCoin={handleCoinSelect} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
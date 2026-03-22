import React from 'react';
import { TrendingUp, TrendingDown, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import useLivePrices from '../hooks/useLivePrices';

export default function LivePricesTicker({ onSelectCoin }) {
  const { prices, isConnected, lastUpdate, reconnect } = useLivePrices();

  const handleCoinClick = (coin) => {
    if (onSelectCoin) {
      onSelectCoin(coin);
    }
  };

  return (
    <Card className="bg-[#0B0C10] border-[#1A1D24]" data-testid="live-prices-card">
      <CardHeader className="pb-2">
        <CardTitle className="font-['Unbounded'] flex items-center justify-between text-lg">
          <span className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#00E5FF]" />
            Live Prices
          </span>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <span className="flex items-center gap-1 text-xs text-[#00FF41]">
                <Wifi className="w-3 h-3" />
                <span className="animate-pulse">LIVE</span>
              </span>
            ) : (
              <button 
                onClick={reconnect}
                className="flex items-center gap-1 text-xs text-[#FF3366] hover:text-white transition-colors"
              >
                <WifiOff className="w-3 h-3" />
                <RefreshCw className="w-3 h-3" />
              </button>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar" data-testid="live-prices-list">
          {prices.slice(0, 15).map((coin, idx) => {
            const isPositive = (coin.price_change_24h || 0) >= 0;
            
            return (
              <div 
                key={coin.id || idx}
                onClick={() => handleCoinClick(coin)}
                className="flex items-center justify-between p-3 bg-[#030303] rounded-lg border border-[#1A1D24] hover:border-[#00E5FF]/30 transition-all duration-300 cursor-pointer hover:bg-[#0B0C10]"
                data-testid={`price-item-${coin.symbol}`}
              >
                <div className="flex items-center gap-3">
                  {coin.image && (
                    <img 
                      src={coin.image} 
                      alt={coin.name} 
                      className="w-8 h-8 rounded-full"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  )}
                  <div>
                    <div className="font-['Outfit'] font-semibold text-sm">{coin.name}</div>
                    <div className="text-xs text-[#8B949E] font-['JetBrains Mono']">{coin.symbol}</div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="font-['JetBrains Mono'] font-bold text-sm">
                    ${coin.current_price?.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                  </div>
                  <div className={`flex items-center gap-1 justify-end text-xs font-['JetBrains Mono'] ${isPositive ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                    {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(coin.price_change_24h || 0).toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {lastUpdate && (
          <div className="mt-3 pt-2 border-t border-[#1A1D24] text-center">
            <span className="text-xs text-[#4B5563] font-['JetBrains Mono']">
              Updated: {new Date(lastUpdate).toLocaleTimeString()}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

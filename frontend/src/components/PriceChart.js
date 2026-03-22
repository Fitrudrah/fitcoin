import React, { useState, useEffect, useMemo } from 'react';
import { TrendingUp, TrendingDown, Activity, Clock, BarChart2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';

// Simple chart component without external dependencies
const MiniChart = ({ data, color, height = 60 }) => {
  if (!data || data.length === 0) return null;
  
  // Filter out invalid values
  const validData = data.filter(v => typeof v === 'number' && !isNaN(v) && isFinite(v));
  if (validData.length < 2) return null;
  
  const min = Math.min(...validData);
  const max = Math.max(...validData);
  const range = max - min || 1;
  
  const points = validData.map((value, index) => {
    const x = (index / (validData.length - 1)) * 100;
    const y = 100 - ((value - min) / range) * 100;
    // Ensure no NaN values
    const safeX = isNaN(x) ? 0 : x;
    const safeY = isNaN(y) ? 50 : y;
    return `${safeX.toFixed(2)},${safeY.toFixed(2)}`;
  }).join(' ');
  
  if (!points || points.includes('NaN')) return null;
  
  return (
    <svg viewBox="0 0 100 100" className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`0,100 ${points} 100,100`}
        fill={`url(#gradient-${color})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default function PriceChart({ coin, onClose }) {
  const [timeframe, setTimeframe] = useState('24h');
  const [chartData, setChartData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Generate simulated price data based on current price
  useEffect(() => {
    if (!coin) return;
    
    setIsLoading(true);
    
    // Generate realistic price movement data
    const generatePriceData = () => {
      const currentPrice = coin.current_price || 0;
      const volatility = coin.price_change_24h ? Math.abs(coin.price_change_24h) / 100 : 0.05;
      const dataPoints = timeframe === '24h' ? 24 : timeframe === '7d' ? 7 * 24 : 30 * 24;
      
      const data = [];
      let price = currentPrice * (1 - volatility * 0.5); // Start lower
      
      for (let i = 0; i < dataPoints; i++) {
        const change = (Math.random() - 0.48) * volatility * price * 0.1;
        price = Math.max(price * 0.8, price + change);
        data.push(price);
      }
      
      // Ensure last point is close to current price
      const adjustment = currentPrice / data[data.length - 1];
      return data.map(p => p * adjustment);
    };
    
    // Simulate API delay
    setTimeout(() => {
      setChartData(generatePriceData());
      setIsLoading(false);
    }, 300);
  }, [coin, timeframe]);
  
  const priceStats = useMemo(() => {
    if (chartData.length === 0) return null;
    
    const high = Math.max(...chartData);
    const low = Math.min(...chartData);
    const avg = chartData.reduce((a, b) => a + b, 0) / chartData.length;
    const change = ((chartData[chartData.length - 1] - chartData[0]) / chartData[0]) * 100;
    
    return { high, low, avg, change };
  }, [chartData]);
  
  if (!coin) return null;
  
  const isPositive = (coin.price_change_24h || 0) >= 0;
  const chartColor = isPositive ? '#00FF41' : '#FF3366';
  
  return (
    <Card className="bg-[#0B0C10] border-[#1A1D24]" data-testid="price-chart">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {coin.image && (
              <img src={coin.image} alt={coin.name} className="w-10 h-10 rounded-full" />
            )}
            <div>
              <CardTitle className="font-['Unbounded'] text-lg flex items-center gap-2">
                {coin.name}
                <span className="text-[#8B949E] text-sm font-normal">{coin.symbol?.toUpperCase()}</span>
              </CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-2xl font-['JetBrains Mono'] font-bold">
                  ${coin.current_price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                </span>
                <span className={`flex items-center gap-1 text-sm ${isPositive ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                  {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {Math.abs(coin.price_change_24h || 0).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} className="text-[#8B949E]">
              ×
            </Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Timeframe Selector */}
        <div className="flex gap-2 mb-4">
          {['24h', '7d', '30d'].map((tf) => (
            <Button
              key={tf}
              size="sm"
              variant={timeframe === tf ? 'default' : 'ghost'}
              onClick={() => setTimeframe(tf)}
              className={timeframe === tf ? 'bg-[#00E5FF]/20 text-[#00E5FF]' : 'text-[#8B949E]'}
            >
              {tf}
            </Button>
          ))}
        </div>
        
        {/* Chart */}
        <div className="h-40 mb-4 relative">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <MiniChart data={chartData} color={chartColor} height={160} />
          )}
        </div>
        
        {/* Stats Grid */}
        {priceStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#030303] p-3 rounded-lg">
              <div className="text-xs text-[#8B949E] mb-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> High
              </div>
              <div className="font-['JetBrains Mono'] text-sm text-[#00FF41]">
                ${priceStats.high.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </div>
            </div>
            <div className="bg-[#030303] p-3 rounded-lg">
              <div className="text-xs text-[#8B949E] mb-1 flex items-center gap-1">
                <TrendingDown className="w-3 h-3" /> Low
              </div>
              <div className="font-['JetBrains Mono'] text-sm text-[#FF3366]">
                ${priceStats.low.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </div>
            </div>
            <div className="bg-[#030303] p-3 rounded-lg">
              <div className="text-xs text-[#8B949E] mb-1 flex items-center gap-1">
                <Activity className="w-3 h-3" /> Avg
              </div>
              <div className="font-['JetBrains Mono'] text-sm text-[#00E5FF]">
                ${priceStats.avg.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </div>
            </div>
            <div className="bg-[#030303] p-3 rounded-lg">
              <div className="text-xs text-[#8B949E] mb-1 flex items-center gap-1">
                <BarChart2 className="w-3 h-3" /> Change
              </div>
              <div className={`font-['JetBrains Mono'] text-sm ${priceStats.change >= 0 ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                {priceStats.change >= 0 ? '+' : ''}{priceStats.change.toFixed(2)}%
              </div>
            </div>
          </div>
        )}
        
        {/* Market Data */}
        <div className="mt-4 pt-4 border-t border-[#1A1D24] grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-[#8B949E]">Market Cap:</span>
            <span className="ml-2 font-['JetBrains Mono']">
              ${(coin.market_cap || 0).toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[#8B949E]">24h Volume:</span>
            <span className="ml-2 font-['JetBrains Mono']">
              ${(coin.volume_24h || coin.total_volume || 0).toLocaleString()}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

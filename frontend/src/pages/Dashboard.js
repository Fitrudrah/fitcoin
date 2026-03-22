import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, TrendingUp, ArrowUpRight, ArrowDownRight, LogOut, Send } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import LivePricesTicker from '../components/LivePricesTicker';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout, getToken, getAddress } = useAuth();
  const [balance, setBalance] = useState({ ftc_balance: 0 });
  const [miningStats, setMiningStats] = useState({ total_ftc_mined: 0, total_sessions: 0 });
  const [transactions, setTransactions] = useState([]);
  const [isMining, setIsMining] = useState(false);

  useEffect(() => {
    // Wait for auth to initialize
    if (isLoading) return;
    
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchDashboardData();
  }, [isAuthenticated, isLoading, navigate]);

  const fetchDashboardData = async () => {
    try {
      const token = getToken();
      const [balanceRes, statsRes, txRes] = await Promise.all([
        api.get('/fitwallet/balance', { headers: { Authorization: `Bearer ${token}` } }),
        api.get('/mining/stats', { headers: { Authorization: `Bearer ${token}` } }),
        api.get('/transactions', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setBalance(balanceRes.data);
      setMiningStats(statsRes.data);
      setTransactions(txRes.data.transactions || []);
    } catch (error) {
      console.error('Dashboard fetch error:', error);
    }
  };

  const handleMine = async () => {
    setIsMining(true);
    try {
      const token = getToken();
      const res = await api.post('/mining/start', {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`Mined ${res.data.ftc_mined} FTC!`);
      await fetchDashboardData();
    } catch (error) {
      toast.error('Mining failed');
    } finally {
      setTimeout(() => setIsMining(false), 2000);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Show loading while auth initializes
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#8B949E]">Loading...</p>
        </div>
      </div>
    );
  }

  const walletAddress = getAddress();

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter" data-testid="dashboard-title">
              <span className="text-[#00E5FF]">Dashboard</span>
            </h1>
            <p className="text-[#8B949E] font-['Outfit'] mt-2" data-testid="wallet-address">
              {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
            </p>
          </div>
          <Button
            onClick={handleLogout}
            className="bg-transparent border border-white/20 text-white hover:border-white/50 hover:bg-white/5 transition-all duration-300"
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Disconnect
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-[#0B0C10] border-[#1A1D24]" data-testid="balance-card">
            <CardHeader>
              <CardTitle className="font-['Outfit'] text-[#8B949E]">FTC Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00E5FF]" data-testid="ftc-balance">
                {balance.ftc_balance.toFixed(4)} FTC
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0B0C10] border-[#1A1D24]" data-testid="mining-sessions-card">
            <CardHeader>
              <CardTitle className="font-['Outfit'] text-[#8B949E]">Mining Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00FF41]" data-testid="total-sessions">
                {miningStats.total_sessions}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0B0C10] border-[#1A1D24]" data-testid="total-mined-card">
            <CardHeader>
              <CardTitle className="font-['Outfit'] text-[#8B949E]">Total Mined</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#B026FF]" data-testid="total-mined">
                {miningStats.total_ftc_mined.toFixed(4)} FTC
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Mining Section */}
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="font-['Unbounded'] flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#00E5FF]" />
                Quick Mine
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div 
                className="relative h-48 rounded-lg overflow-hidden"
                style={{
                  backgroundImage: `url('https://images.unsplash.com/photo-1768330187404-59e46cf222c9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHxjeWJlcnB1bmslMjBncmlkfGVufDB8fHx8MTc3NDExMDg3NXww&ixlib=rb-4.1.0&q=85')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {isMining && (
                    <div className="pulse-animation">
                      <Zap className="w-20 h-20 text-[#00E5FF]" />
                    </div>
                  )}
                </div>
              </div>
              <Button
                onClick={handleMine}
                disabled={isMining}
                className="w-full bg-[#00E5FF] text-black font-bold hover:bg-[#33EFFF] hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all duration-300"
                data-testid="start-mining-btn"
              >
                <Zap className="w-4 h-4 mr-2" />
                {isMining ? 'Mining...' : 'Start Mining'}
              </Button>
            </CardContent>
          </Card>

          {/* Live Prices - Real-time WebSocket */}
          <LivePricesTicker />
        </div>

        {/* Recent Transactions */}
        <Card className="bg-[#0B0C10] border-[#1A1D24] mt-8">
          <CardHeader>
            <CardTitle className="font-['Unbounded']">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-[#8B949E] text-center py-8" data-testid="no-transactions">No transactions yet</p>
            ) : (
              <div className="space-y-3" data-testid="transaction-list">
                {transactions.slice(0, 5).map((tx, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-[#030303] rounded-lg border border-[#1A1D24]">
                    <div className="flex items-center gap-3">
                      {tx.from_address === walletAddress ? (
                        <ArrowUpRight className="w-5 h-5 text-[#FF3366]" />
                      ) : (
                        <ArrowDownRight className="w-5 h-5 text-[#00FF41]" />
                      )}
                      <div>
                        <div className="font-['JetBrains Mono'] text-sm">{tx.tx_hash.slice(0, 10)}...{tx.tx_hash.slice(-8)}</div>
                        <div className="text-xs text-[#8B949E]">{new Date(tx.timestamp).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-['JetBrains Mono'] font-bold">{tx.amount} {tx.coin}</div>
                      <div className="text-xs text-[#00FF41]">{tx.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, ArrowUpRight, ArrowDownLeft, ExternalLink, Search, Filter, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export default function TransactionHistory() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, getToken } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [filteredTxs, setFilteredTxs] = useState([]);
  const [isLoadingTxs, setIsLoadingTxs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [stats, setStats] = useState({ totalSent: 0, totalReceived: 0, totalTxs: 0 });

  useEffect(() => {
    if (isLoading) return;
    
    if (!isAuthenticated) {
      toast.error('Please connect your FitWallet first');
      navigate('/');
      return;
    }
    
    fetchTransactions();
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchQuery, filterType]);

  const fetchTransactions = async () => {
    setIsLoadingTxs(true);
    try {
      const token = getToken();
      const response = await api.get('/fitwallet/transactions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const txs = response.data.transactions || [];
      setTransactions(txs);
      
      // Calculate stats
      let totalSent = 0;
      let totalReceived = 0;
      
      txs.forEach(tx => {
        if (tx.from_address === user?.ftc_address) {
          totalSent += tx.amount;
        } else {
          totalReceived += tx.amount;
        }
      });
      
      setStats({
        totalSent: totalSent.toFixed(4),
        totalReceived: totalReceived.toFixed(4),
        totalTxs: txs.length
      });
      
    } catch (error) {
      console.error('Fetch transactions error:', error);
      // Try fallback endpoint
      try {
        const token = getToken();
        const fallbackRes = await api.get('/transactions', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTransactions(fallbackRes.data.transactions || []);
      } catch (err) {
        toast.error('Failed to load transactions');
      }
    } finally {
      setIsLoadingTxs(false);
    }
  };

  const filterTransactions = () => {
    let filtered = [...transactions];
    
    // Filter by type
    if (filterType === 'sent') {
      filtered = filtered.filter(tx => tx.from_address === user?.ftc_address);
    } else if (filterType === 'received') {
      filtered = filtered.filter(tx => tx.to_address === user?.ftc_address);
    } else if (filterType === 'mining') {
      filtered = filtered.filter(tx => tx.type === 'auto_claim' || tx.type === 'mining');
    }
    
    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(tx => 
        tx.hash?.toLowerCase().includes(query) ||
        tx.from_address?.toLowerCase().includes(query) ||
        tx.to_address?.toLowerCase().includes(query) ||
        tx.memo?.toLowerCase().includes(query)
      );
    }
    
    setFilteredTxs(filtered);
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTxType = (tx) => {
    if (tx.type === 'auto_claim' || tx.type === 'mining') return 'mining';
    if (tx.from_address === user?.ftc_address) return 'sent';
    return 'received';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] text-white flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter mb-2" data-testid="tx-history-title">
                <span className="text-[#00E5FF]">Transaction</span> History
              </h1>
              <p className="text-[#8B949E] font-['Outfit']">
                View all your FTC wallet transactions
              </p>
            </div>
            <Button 
              onClick={fetchTransactions} 
              className="bg-[#00E5FF]/10 border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/20"
              data-testid="refresh-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[#8B949E] text-sm">Total Sent</p>
                    <p className="text-2xl font-['JetBrains Mono'] font-bold text-[#FF3366]">
                      -{stats.totalSent} FTC
                    </p>
                  </div>
                  <ArrowUpRight className="w-8 h-8 text-[#FF3366]/30" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[#8B949E] text-sm">Total Received</p>
                    <p className="text-2xl font-['JetBrains Mono'] font-bold text-[#00FF41]">
                      +{stats.totalReceived} FTC
                    </p>
                  </div>
                  <ArrowDownLeft className="w-8 h-8 text-[#00FF41]/30" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[#8B949E] text-sm">Total Transactions</p>
                    <p className="text-2xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                      {stats.totalTxs}
                    </p>
                  </div>
                  <History className="w-8 h-8 text-[#00E5FF]/30" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="bg-[#0B0C10] border-[#1A1D24] mb-6">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B949E]" />
                  <Input
                    placeholder="Search by hash, address, or memo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-[#030303] border-[#1A1D24] pl-10"
                    data-testid="search-input"
                  />
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full md:w-48 bg-[#030303] border-[#1A1D24]" data-testid="filter-select">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0B0C10] border-[#1A1D24]">
                    <SelectItem value="all">All Transactions</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="received">Received</SelectItem>
                    <SelectItem value="mining">Mining Claims</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Transactions List */}
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="font-['Outfit'] flex items-center gap-2">
                <History className="w-5 h-5 text-[#00E5FF]" />
                Transactions ({filteredTxs.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingTxs ? (
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredTxs.length === 0 ? (
                <div className="text-center py-12 text-[#8B949E]">
                  <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions found</p>
                  <p className="text-sm mt-2">Start mining or send FTC to create transactions</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredTxs.map((tx, index) => {
                    const txType = getTxType(tx);
                    return (
                      <div 
                        key={tx.hash || index}
                        className="p-4 bg-[#030303] rounded-lg border border-[#1A1D24] hover:border-[#00E5FF]/30 transition-colors"
                        data-testid={`tx-item-${index}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${
                              txType === 'sent' 
                                ? 'bg-[#FF3366]/10' 
                                : txType === 'mining'
                                  ? 'bg-[#B026FF]/10'
                                  : 'bg-[#00FF41]/10'
                            }`}>
                              {txType === 'sent' ? (
                                <ArrowUpRight className="w-5 h-5 text-[#FF3366]" />
                              ) : txType === 'mining' ? (
                                <History className="w-5 h-5 text-[#B026FF]" />
                              ) : (
                                <ArrowDownLeft className="w-5 h-5 text-[#00FF41]" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`font-semibold ${
                                  txType === 'sent' ? 'text-[#FF3366]' : 
                                  txType === 'mining' ? 'text-[#B026FF]' : 'text-[#00FF41]'
                                }`}>
                                  {txType === 'sent' ? 'Sent' : txType === 'mining' ? 'Mining Claim' : 'Received'}
                                </span>
                                <span className={`px-2 py-0.5 text-xs rounded ${
                                  tx.status === 'completed' ? 'bg-[#00FF41]/20 text-[#00FF41]' : 'bg-[#FFB800]/20 text-[#FFB800]'
                                }`}>
                                  {tx.status}
                                </span>
                              </div>
                              <p className="text-sm text-[#8B949E] mt-1">
                                {txType === 'sent' ? 'To: ' : txType === 'mining' ? 'Wallet: ' : 'From: '}
                                <span className="font-['JetBrains Mono'] text-xs">
                                  {txType === 'sent' 
                                    ? `${tx.to_address?.slice(0, 10)}...${tx.to_address?.slice(-6)}`
                                    : `${tx.from_address?.slice(0, 10)}...${tx.from_address?.slice(-6)}`
                                  }
                                </span>
                              </p>
                              {tx.memo && (
                                <p className="text-xs text-[#8B949E] mt-1">Memo: {tx.memo}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg font-['JetBrains Mono'] font-bold ${
                              txType === 'sent' ? 'text-[#FF3366]' : 'text-[#00FF41]'
                            }`}>
                              {txType === 'sent' ? '-' : '+'}{tx.amount?.toFixed(4)} FTC
                            </p>
                            <p className="text-xs text-[#8B949E] mt-1">
                              {formatDate(tx.timestamp)}
                            </p>
                          </div>
                        </div>
                        
                        {tx.hash && (
                          <div className="mt-3 pt-3 border-t border-[#1A1D24] flex items-center justify-between">
                            <span className="text-xs text-[#8B949E] font-['JetBrains Mono']">
                              TX: {tx.hash.slice(0, 20)}...{tx.hash.slice(-10)}
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#00E5FF] hover:text-[#00E5FF]/80 text-xs"
                              onClick={() => {
                                navigator.clipboard.writeText(tx.hash);
                                toast.success('Transaction hash copied!');
                              }}
                            >
                              <ExternalLink className="w-3 h-3 mr-1" />
                              Copy Hash
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

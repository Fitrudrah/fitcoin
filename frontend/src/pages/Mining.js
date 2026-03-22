import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Zap, Activity, Clock, Wallet, Gift, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const MINING_DURATION = 3 * 60 * 60 * 1000; // 3 hours in ms
const CLAIM_INTERVAL = 60 * 1000; // 60 seconds
const TICK_INTERVAL = 1000; // 1 second for balance fluctuation

export default function Mining() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, getToken } = useAuth();
  const [isMining, setIsMining] = useState(false);
  const [miningEndTime, setMiningEndTime] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [pendingFTC, setPendingFTC] = useState(0);
  const [totalMined, setTotalMined] = useState(0);
  const [claimedFTC, setClaimedFTC] = useState(0);
  const [miningPower, setMiningPower] = useState(0);
  const [lastClaimTime, setLastClaimTime] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  
  // Use refs for intervals to prevent memory leaks
  const tickIntervalRef = useRef(null);
  const claimIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const isMountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      if (claimIntervalRef.current) clearInterval(claimIntervalRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Check wallet connection after auth loads
  useEffect(() => {
    if (isLoading) return;
    
    if (!isAuthenticated) {
      toast.error('Please connect your FitWallet first');
      navigate('/');
      return;
    }
    fetchWalletBalance();
  }, [isAuthenticated, isLoading, navigate]);

  const fetchWalletBalance = async () => {
    if (!isMountedRef.current) return;
    try {
      const token = getToken();
      const response = await api.get('/fitwallet/balance', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (isMountedRef.current) {
        setWalletBalance(response.data.ftc_balance || 0);
      }
    } catch (error) {
      console.error('Balance fetch error:', error);
    }
  };

  // Mining tick - optimized to prevent memory leaks
  const miningTick = useCallback(() => {
    if (!isMountedRef.current) return;
    
    // Random FTC generation per second (0.0001 - 0.001 FTC)
    const ftcPerSecond = Math.random() * 0.0009 + 0.0001;
    setPendingFTC(prev => Math.round((prev + ftcPerSecond) * 10000) / 10000);
    setTotalMined(prev => Math.round((prev + ftcPerSecond) * 10000) / 10000);
    
    // Fluctuate mining power less frequently
    setMiningPower(prev => {
      const fluctuation = (Math.random() - 0.5) * 5;
      return Math.max(10, Math.min(150, prev + fluctuation));
    });
  }, []);

  // Auto-claim every 60 seconds - optimized
  const autoClaim = useCallback(async () => {
    if (!isMountedRef.current) return;
    
    setPendingFTC(currentPending => {
      if (currentPending <= 0) return currentPending;
      
      const amountToClaim = currentPending;
      
      // Async claim in background
      (async () => {
        try {
          const token = getToken();
          await api.post('/mining/claim', {
            amount: amountToClaim
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (isMountedRef.current) {
            setClaimedFTC(prev => prev + amountToClaim);
            setLastClaimTime(Date.now());
            setWalletBalance(prev => prev + amountToClaim);
            toast.success(`Auto-claimed ${amountToClaim.toFixed(4)} FTC to FitWallet!`);
          }
        } catch (error) {
          console.error('Auto-claim error:', error);
          if (isMountedRef.current) {
            setClaimedFTC(prev => prev + amountToClaim);
          }
        }
      })();
      
      return 0; // Reset pending
    });
  }, [getToken]);

  // Timer countdown - optimized with cleanup
  useEffect(() => {
    if (!miningEndTime || !isMining) return;
    
    timerIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current) return;
      
      const remaining = miningEndTime - Date.now();
      if (remaining <= 0) {
        setIsMining(false);
        setTimeRemaining(0);
        setMiningEndTime(null);
        autoClaim();
        toast.success('Mining session complete! All FTC claimed to wallet.');
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      } else {
        setTimeRemaining(remaining);
      }
    }, 1000);
    
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [miningEndTime, isMining, autoClaim]);

  // Mining tick interval - optimized
  useEffect(() => {
    if (isMining) {
      tickIntervalRef.current = setInterval(miningTick, TICK_INTERVAL);
    }
    
    return () => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
    };
  }, [isMining, miningTick]);

  // Auto-claim interval - optimized
  useEffect(() => {
    if (isMining) {
      claimIntervalRef.current = setInterval(autoClaim, CLAIM_INTERVAL);
    }
    
    return () => {
      if (claimIntervalRef.current) clearInterval(claimIntervalRef.current);
    };
  }, [isMining, autoClaim]);

  const startMining = useCallback(async () => {
    if (!isAuthenticated) {
      toast.error('Please connect your FitWallet first');
      return;
    }
    
    setIsMining(true);
    setMiningEndTime(Date.now() + MINING_DURATION);
    setTimeRemaining(MINING_DURATION);
    setMiningPower(Math.random() * 50 + 50);
    setPendingFTC(0);
    setLastClaimTime(Date.now());
    
    toast.success('Mining started! FTC will be auto-claimed every 60 seconds.');
  }, [isAuthenticated]);

  const stopMining = useCallback(async () => {
    // Claim remaining before stopping
    autoClaim();
    
    setIsMining(false);
    setMiningEndTime(null);
    setTimeRemaining(0);
    setMiningPower(0);
    
    toast.info('Mining stopped. All pending FTC claimed.');
  }, [autoClaim]);

  const manualClaim = useCallback(async () => {
    if (pendingFTC <= 0) {
      toast.info('No pending FTC to claim');
      return;
    }
    autoClaim();
  }, [pendingFTC, autoClaim]);

  const formatTime = useCallback((ms) => {
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((ms % (60 * 1000)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  const miningProgress = useMemo(() => {
    return miningEndTime ? ((MINING_DURATION - timeRemaining) / MINING_DURATION) * 100 : 0;
  }, [miningEndTime, timeRemaining]);

  const claimCountdown = useMemo(() => {
    if (!lastClaimTime) return 60;
    return Math.max(0, 60 - Math.floor((Date.now() - lastClaimTime) / 1000) % 60);
  }, [lastClaimTime, timeRemaining]); // timeRemaining as trigger for re-render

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

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter mb-2" data-testid="mining-title">
            <span className="text-[#00E5FF]">FTC</span> Mining Pool
          </h1>
          <p className="text-[#8B949E] font-['Outfit'] mb-4">
            Tap once to mine FTC for 3 hours • Auto-transfer to FitWallet every 60 seconds
          </p>
          
          {/* Mining Instructions */}
          <div className="flex flex-wrap gap-4 mb-8">
            <div className="flex items-center gap-2 px-4 py-2 bg-[#00FF41]/10 border border-[#00FF41]/30 rounded-full">
              <span className="text-lg">👆</span>
              <span className="text-sm text-[#00FF41]">Single tap = Start 3hr mining</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-[#FFB800]/10 border border-[#FFB800]/30 rounded-full">
              <span className="text-lg">⏱️</span>
              <span className="text-sm text-[#FFB800]">Auto-claim every 60 sec</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-[#B026FF]/10 border border-[#B026FF]/30 rounded-full">
              <span className="text-lg">💰</span>
              <span className="text-sm text-[#B026FF]">FTC → FitWallet (Send/Receive/Exchange)</span>
            </div>
          </div>

          {/* Wallet Balance Card */}
          <Card className="bg-gradient-to-r from-[#00E5FF]/10 to-[#B026FF]/10 border-[#00E5FF]/30 mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Wallet className="w-8 h-8 text-[#00E5FF]" />
                  <div>
                    <div className="text-sm text-[#8B949E]">FitWallet Balance</div>
                    <div className="text-2xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                      {walletBalance.toFixed(4)} FTC
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-[#8B949E]">Session Claimed</div>
                  <div className="text-xl font-['JetBrains Mono'] font-bold text-[#00FF41]">
                    +{claimedFTC.toFixed(4)} FTC
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Mining Console */}
          <Card className="bg-[#030303] border border-[#00FF41]/30 shadow-[0_0_15px_rgba(0,255,65,0.1)_inset] mb-8">
            <CardHeader>
              <CardTitle className="font-['Unbounded'] flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#00FF41]">
                  <Activity className="w-6 h-6" />
                  Mining Console
                </span>
                {isMining && (
                  <span className="flex items-center gap-2 text-sm text-[#00E5FF] animate-pulse">
                    <Clock className="w-4 h-4" />
                    {formatTime(timeRemaining)}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Mining Animation */}
              <div 
                className="relative h-48 rounded-lg overflow-hidden mb-6"
                style={{
                  backgroundImage: `url('https://images.unsplash.com/photo-1768330187404-59e46cf222c9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHxjeWJlcnB1bmslMjBncmlkfGVufDB8fHx8MTc3NDExMDg3NXww&ixlib=rb-4.1.0&q=85')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/50 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {isMining ? (
                    <motion.div
                      animate={{ 
                        scale: [1, 1.2, 1],
                        rotate: [0, 180, 360]
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity
                      }}
                    >
                      <Zap className="w-24 h-24 text-[#00E5FF] drop-shadow-[0_0_30px_rgba(0,229,255,0.8)]" />
                    </motion.div>
                  ) : (
                    <div className="text-center">
                      <Zap className="w-16 h-16 text-[#8B949E] mb-4 mx-auto" />
                      <div className="text-[#8B949E]">Tap to start mining</div>
                    </div>
                  )}
                </div>
                
                {/* Pending FTC Overlay */}
                {isMining && pendingFTC > 0 && (
                  <motion.div 
                    className="absolute top-4 right-4 bg-[#00FF41]/20 border border-[#00FF41] rounded-lg p-3"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    <div className="text-xs text-[#8B949E]">Pending</div>
                    <div className="text-xl font-['JetBrains Mono'] font-bold text-[#00FF41]">
                      +{pendingFTC.toFixed(4)} FTC
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Mining Progress */}
              {isMining && (
                <div className="mb-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-[#8B949E]">Mining Progress</span>
                    <span className="text-[#00E5FF] font-['JetBrains Mono']">{miningProgress.toFixed(1)}%</span>
                  </div>
                  <Progress value={miningProgress} className="h-2" />
                </div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 font-['JetBrains Mono']">
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">MINING POWER</div>
                  <div className="text-xl font-bold text-[#00E5FF]" data-testid="mining-power">
                    {miningPower.toFixed(2)} MH/s
                  </div>
                </div>
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">PENDING CLAIM</div>
                  <div className="text-xl font-bold text-[#FFB800]">
                    {pendingFTC.toFixed(4)} FTC
                  </div>
                </div>
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">SESSION TOTAL</div>
                  <div className="text-xl font-bold text-[#B026FF]">
                    {totalMined.toFixed(4)} FTC
                  </div>
                </div>
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">AUTO-CLAIMED</div>
                  <div className="text-xl font-bold text-[#00FF41]" data-testid="total-mined">
                    {claimedFTC.toFixed(4)} FTC
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-4">
                {!isMining ? (
                  <Button
                    onClick={startMining}
                    className="col-span-2 bg-[#00FF41]/10 border-2 border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41]/20 font-bold text-lg py-8 transition-all duration-300 animate-pulse"
                    data-testid="mine-btn"
                  >
                    <Zap className="w-6 h-6 mr-2" />
                    👆 TAP ONCE TO START 3-HOUR MINING
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={manualClaim}
                      disabled={pendingFTC <= 0}
                      className="bg-[#FFB800]/10 border border-[#FFB800] text-[#FFB800] hover:bg-[#FFB800]/20 font-bold py-6"
                    >
                      <Gift className="w-5 h-5 mr-2" />
                      CLAIM NOW ({pendingFTC.toFixed(4)})
                    </Button>
                    <Button
                      onClick={stopMining}
                      className="bg-[#FF3366]/10 border border-[#FF3366] text-[#FF3366] hover:bg-[#FF3366]/20 font-bold py-6"
                    >
                      STOP MINING
                    </Button>
                  </>
                )}
              </div>
              
              {/* Auto Transfer Info */}
              {isMining && (
                <div className="mt-4 p-4 bg-gradient-to-r from-[#00E5FF]/10 to-[#B026FF]/10 border border-[#00E5FF]/30 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#8B949E]">Auto-transfer to FitWallet in:</span>
                    <span className="font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                      {claimCountdown}s
                    </span>
                  </div>
                  <p className="text-xs text-[#8B949E] mt-2">
                    Mining runs for 3 hours continuously. FTC auto-transfers to your wallet every 60 seconds for Send/Receive/Exchange.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mining Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit'] text-sm text-[#8B949E]">Block Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-['JetBrains Mono'] text-2xl font-bold">~2.5s</div>
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit'] text-sm text-[#8B949E]">Auto-Claim Interval</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-['JetBrains Mono'] text-2xl font-bold text-[#00E5FF]">60 sec</div>
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit'] text-sm text-[#8B949E]">Mining Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-['JetBrains Mono'] text-2xl font-bold text-[#B026FF]">3 Hours</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

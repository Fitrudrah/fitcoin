import React, { useState } from 'react';
import { Zap, Activity } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function Mining() {
  const [isMining, setIsMining] = useState(false);
  const [miningResult, setMiningResult] = useState(null);
  const [totalMined, setTotalMined] = useState(0);

  const handleMine = async () => {
    setIsMining(true);
    try {
      const res = await api.post('/mining/start');
      setMiningResult(res.data);
      setTotalMined(prev => prev + res.data.ftc_mined);
      toast.success(`Successfully mined ${res.data.ftc_mined} FTC!`);
    } catch (error) {
      toast.error('Mining failed. Please connect your wallet.');
    } finally {
      setTimeout(() => setIsMining(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter mb-2" data-testid="mining-title">
            <span className="text-[#00E5FF]">FTC</span> Mining Pool
          </h1>
          <p className="text-[#8B949E] font-['Outfit'] mb-12">
            Start mining FTC instantly with our advanced mining algorithm
          </p>

          {/* Mining Interface */}
          <Card className="bg-[#030303] border border-[#00FF41]/30 shadow-[0_0_15px_rgba(0,255,65,0.1)_inset] mb-8">
            <CardHeader>
              <CardTitle className="font-['Unbounded'] flex items-center gap-2 text-[#00FF41]">
                <Activity className="w-6 h-6" />
                Mining Console
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative h-64 rounded-lg overflow-hidden mb-6"
                style={{
                  backgroundImage: `url('https://images.unsplash.com/photo-1768330187404-59e46cf222c9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHxjeWJlcnB1bmslMjBncmlkfGVufDB8fHx8MTc3NDExMDg3NXww&ixlib=rb-4.1.0&q=85')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/50 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {isMining && (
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
                  )}
                  {!isMining && miningResult && (
                    <div className="text-center">
                      <div className="text-6xl font-['JetBrains Mono'] font-bold text-[#00FF41] mb-2">
                        +{miningResult.ftc_mined}
                      </div>
                      <div className="text-xl text-[#8B949E]">FTC Mined</div>
                    </div>
                  )}
                  {!isMining && !miningResult && (
                    <div className="text-center">
                      <Zap className="w-16 h-16 text-[#8B949E] mb-4 mx-auto" />
                      <div className="text-[#8B949E]">Ready to mine</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6 font-['JetBrains Mono']">
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">MINING POWER</div>
                  <div className="text-2xl font-bold text-[#00E5FF]" data-testid="mining-power">
                    {miningResult?.mining_power.toFixed(2) || '0.00'} MH/s
                  </div>
                </div>
                <div className="bg-[#0B0C10] p-4 rounded-lg border border-[#1A1D24]">
                  <div className="text-xs text-[#8B949E] mb-1">TOTAL MINED</div>
                  <div className="text-2xl font-bold text-[#00FF41]" data-testid="total-mined">
                    {totalMined.toFixed(4)} FTC
                  </div>
                </div>
              </div>

              <Button
                onClick={handleMine}
                disabled={isMining}
                className="w-full bg-[#00FF41]/10 border border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41]/20 font-bold text-lg py-6 transition-all duration-300"
                data-testid="mine-btn"
              >
                <Zap className="w-5 h-5 mr-2" />
                {isMining ? 'MINING IN PROGRESS...' : 'START MINING'}
              </Button>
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
                <CardTitle className="font-['Outfit'] text-sm text-[#8B949E]">Network Hashrate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-['JetBrains Mono'] text-2xl font-bold">1.2 TH/s</div>
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit'] text-sm text-[#8B949E]">Difficulty</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="font-['JetBrains Mono'] text-2xl font-bold">Medium</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
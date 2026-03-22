import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Shield, Zap, Search, TrendingUp, Wallet } from 'lucide-react';
import { Button } from '../components/ui/button';
import { FitWalletService } from '../services/fitwallet';
import FitWalletModal from '../components/FitWalletModal';
import { toast } from 'sonner';

export default function LandingPage() {
  const navigate = useNavigate();
  const [isConnected, setIsConnected] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);

  useEffect(() => {
    setIsConnected(FitWalletService.isConnected());
  }, []);

  const handleWalletSuccess = (result) => {
    setIsConnected(true);
    setTimeout(() => navigate('/dashboard'), 500);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white relative overflow-hidden">
      <div className="noise-overlay" />
      
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1720983415059-43ec4007cf97?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTJ8MHwxfHNlYXJjaHwzfHxmdXR1cmlzdGljJTIwYmxvY2tjaGFpbiUyMGFic3RyYWN0fGVufDB8fHx8MTc3NDExMDg2Mnww&ixlib=rb-4.1.0&q=85')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#030303]/80 to-[#030303]" />

      <motion.header 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="relative z-10 p-6 flex justify-between items-center backdrop-blur-2xl bg-[#0b0c10]/60 border-b border-white/10"
      >
        <div className="flex items-center gap-3">
          <img 
            src="https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg"
            alt="FTC"
            className="w-12 h-12 rounded-full"
          />
          <span className="text-2xl font-['Unbounded'] font-bold">
            <span className="text-[#00E5FF]">Future</span>Coin
          </span>
        </div>
        
        <nav className="hidden md:flex gap-6 font-['Outfit']">
          <Link to="/" className="hover:text-[#00E5FF] transition-colors">Home</Link>
          <Link to="/exchange" className="hover:text-[#00E5FF] transition-colors">Exchange</Link>
          <Link to="/mining" className="hover:text-[#00E5FF] transition-colors">Mining</Link>
          <Link to="/ftccheck" className="hover:text-[#00E5FF] transition-colors">FtcCheck</Link>
        </nav>

        {!isConnected ? (
          <Button onClick={() => setShowWalletModal(true)} className="bg-[#00E5FF] text-black font-bold hover:bg-[#33EFFF] rounded-full px-8">
            <Wallet className="w-4 h-4 mr-2" />
            Connect FitWallet
          </Button>
        ) : (
          <Button onClick={() => navigate('/dashboard')} className="bg-[#00FF41]/10 border border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41]/20 rounded-full px-8">
            Dashboard
          </Button>
        )}
      </motion.header>

      <div className="relative z-10 container mx-auto px-6 py-24">
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="text-center max-w-5xl mx-auto">
          <div className="inline-block mb-6">
            <span className="text-xs uppercase tracking-[0.2em] text-[#00E5FF] font-['Outfit'] px-4 py-2 border border-[#00E5FF]/30 rounded-full bg-[#00E5FF]/5">
              WEB4 BLOCKCHAIN ECOSYSTEM
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-['Unbounded'] font-bold tracking-tighter leading-none mb-6">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00E5FF] to-[#B026FF]">Global Blockchain</span>
            <br />
            <span className="text-white">Trading Platform</span>
          </h1>

          <p className="text-lg sm:text-xl text-[#8B949E] font-['Outfit'] mb-12 max-w-3xl mx-auto">
            Access all cryptocurrencies since 2009. Real-time mining, verified contracts, and transparent blockchain exchange powered by AI verification.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button onClick={() => setShowWalletModal(true)} className="bg-[#00E5FF] text-black font-bold text-lg px-12 py-6 hover:bg-[#33EFFF] hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] rounded-lg">
              <Sparkles className="w-5 h-5 mr-2" />
              {isConnected ? 'Connected' : 'Get Started'}
            </Button>
            <Button onClick={() => navigate('/ftccheck')} className="bg-transparent border border-white/20 text-white font-bold text-lg px-12 py-6 hover:border-white/50 hover:bg-white/5 rounded-lg">
              <Shield className="w-5 h-5 mr-2" />
              FtcCheck Scanner
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-[#0B0C10] border border-[#1A1D24] rounded-xl p-8 hover:-translate-y-1 transition-all">
            <Zap className="w-12 h-12 text-[#00E5FF] mb-4" />
            <h3 className="text-2xl font-['Unbounded'] font-bold mb-3">Real-Time Mining</h3>
            <p className="text-[#8B949E] font-['Outfit']">Start mining FTC instantly with our advanced mining pool</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-[#0B0C10] border border-[#1A1D24] rounded-xl p-8 hover:-translate-y-1 transition-all">
            <Search className="w-12 h-12 text-[#B026FF] mb-4" />
            <h3 className="text-2xl font-['Unbounded'] font-bold mb-3">Global Search</h3>
            <p className="text-[#8B949E] font-['Outfit']">Search all blockchain assets from 2009 onwards</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-[#0B0C10] border border-[#1A1D24] rounded-xl p-8 hover:-translate-y-1 transition-all">
            <Shield className="w-12 h-12 text-[#00FF41] mb-4" />
            <h3 className="text-2xl font-['Unbounded'] font-bold mb-3">AI Verification</h3>
            <p className="text-[#8B949E] font-['Outfit']">AI-powered contract address verification for security</p>
          </motion.div>
        </div>
      </div>

      <FitWalletModal isOpen={showWalletModal} onClose={() => setShowWalletModal(false)} onSuccess={handleWalletSuccess} />
    </div>
  );
}
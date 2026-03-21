import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, BarChart3, Zap, Shield, LogOut, Globe } from 'lucide-react';
import { Button } from './ui/button';
import { WalletService } from '../services/wallet';

export default function Navbar() {
  const navigate = useNavigate();
  const isConnected = WalletService.isConnected();

  const handleLogout = () => {
    WalletService.disconnect();
    navigate('/');
  };

  return (
    <nav className="relative z-20 backdrop-blur-2xl bg-[#0b0c10]/60 border-b border-white/10 px-6 py-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-3" data-testid="nav-logo">
          <img 
            src="https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg"
            alt="FTC"
            className="w-10 h-10 rounded-full"
          />
          <span className="text-xl font-['Unbounded'] font-bold">
            <span className="text-[#00E5FF]">Future</span>Coin
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link 
            to="/dashboard" 
            className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors duration-300"
            data-testid="nav-dashboard"
          >
            <Home className="w-4 h-4" />
            <span className="hidden md:inline">Dashboard</span>
          </Link>
          <Link 
            to="/exchange" 
            className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors duration-300"
            data-testid="nav-exchange"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden md:inline">Exchange</span>
          </Link>
          <Link 
            to="/mining" 
            className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors duration-300"
            data-testid="nav-mining"
          >
            <Zap className="w-4 h-4" />
            <span className="hidden md:inline">Mining</span>
          </Link>
          <Link 
            to="/ftccheck" 
            className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors duration-300"
            data-testid="nav-ftccheck"
          >
            <Shield className="w-4 h-4" />
            <span className="hidden md:inline">FtcCheck</span>
          </Link>
          <Link 
            to="/ecosystem" 
            className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors duration-300"
            data-testid="nav-ecosystem"
          >
            <Globe className="w-4 h-4" />
            <span className="hidden md:inline">Ecosystem</span>
          </Link>

          {isConnected && (
            <Button
              onClick={handleLogout}
              size="sm"
              className="bg-transparent border border-white/20 text-white hover:border-white/50 hover:bg-white/5 transition-all duration-300"
              data-testid="nav-logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
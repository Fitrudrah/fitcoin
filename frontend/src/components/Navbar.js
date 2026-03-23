import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, BarChart3, Zap, Shield, LogOut, Globe, User, Crown, History, Settings } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="relative z-20 backdrop-blur-2xl bg-[#0b0c10]/60 border-b border-white/10 px-6 py-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-3">
          <img 
            src="https://customer-assets.emergentagent.com/job_12d28315-0b15-4bb0-bdf3-43b37be6f898/artifacts/3wof4ob6_1000179865.jpg"
            alt="FTC"
            className="w-10 h-10 rounded-full"
          />
          <span className="text-xl font-['Unbounded'] font-bold">
            <span className="text-[#00E5FF]">Future</span>Coin
          </span>
        </Link>

        <div className="flex items-center gap-4 md:gap-6">
          <Link to="/dashboard" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
            <Home className="w-4 h-4" />
            <span className="hidden md:inline">Dashboard</span>
          </Link>
          <Link to="/exchange" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden md:inline">Exchange</span>
          </Link>
          <Link to="/mining" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
            <Zap className="w-4 h-4" />
            <span className="hidden md:inline">Mining</span>
          </Link>
          <Link to="/ftccheck" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
            <Shield className="w-4 h-4" />
            <span className="hidden md:inline">FtcCheck</span>
          </Link>
          <Link to="/ecosystem" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
            <Globe className="w-4 h-4" />
            <span className="hidden md:inline">Ecosystem</span>
          </Link>
          <Link to="/subscription" className="flex items-center gap-2 text-sm hover:text-[#FFB800] transition-colors">
            <Crown className="w-4 h-4" />
            <span className="hidden md:inline">Plans</span>
          </Link>

          {isAuthenticated && (
            <>
              <Link to="/transactions" className="flex items-center gap-2 text-sm hover:text-[#00FF41] transition-colors">
                <History className="w-4 h-4" />
                <span className="hidden lg:inline">History</span>
              </Link>
              <Link to="/profile" className="flex items-center gap-2 text-sm hover:text-[#00E5FF] transition-colors">
                <User className="w-4 h-4" />
                <span className="hidden lg:inline font-['JetBrains Mono'] text-xs">
                  {user?.ftc_address?.slice(0, 6)}...{user?.ftc_address?.slice(-4)}
                </span>
              </Link>
              <Button onClick={handleLogout} size="sm" className="bg-transparent border border-white/20 hover:bg-white/5">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          )}
          
          {/* Admin Login Link - Always visible */}
          <Link to="/admin" className="flex items-center gap-2 text-sm text-[#FF3366] hover:text-[#FF3366]/80 transition-colors border border-[#FF3366]/30 px-2 py-1 rounded">
            <Settings className="w-4 h-4" />
            <span className="hidden md:inline">Admin</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
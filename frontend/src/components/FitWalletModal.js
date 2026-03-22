import React, { useState } from 'react';
import { X, Wallet, Mail, Lock, User, Key } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { useAuth } from '../context/AuthContext';
import { FitWalletService } from '../services/fitwallet';
import { toast } from 'sonner';

export default function FitWalletModal({ isOpen, onClose, onSuccess }) {
  const { login: authLogin, signup: authSignup } = useAuth();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  if (!isOpen) return null;

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await authSignup(name, email, password);
      toast.success(`FitWallet Created! Address: ${result.user.ftc_address}`);
      onSuccess(result);
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await authLogin(email, password);
      toast.success('Login Successful!');
      onSuccess(result);
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await FitWalletService.forgotPassword(email);
      setOtpSent(true);
      toast.success(`OTP: ${result.otp}`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await FitWalletService.resetPassword(email, otp, newPassword);
      setMode('login');
      setOtpSent(false);
      toast.success('Password Reset Successful!');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <Card className="w-full max-w-md bg-[#0B0C10] border-[#00E5FF]/30 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-white/60 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <CardHeader>
          <CardTitle className="font-['Unbounded'] flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#00E5FF]" />
            FitWallet
          </CardTitle>
        </CardHeader>

        <CardContent>
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                {loading ? 'Logging in...' : 'Login'}
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" onClick={() => setMode('signup')} className="text-[#00E5FF] hover:underline">
                  Create Account
                </button>
                <button type="button" onClick={() => setMode('forgot')} className="text-[#8B949E] hover:text-white">
                  Forgot Password?
                </button>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                {loading ? 'Creating...' : 'Create FitWallet'}
              </Button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-sm text-[#8B949E] hover:text-white">
                Already have an account? Login
              </button>
            </form>
          )}

          {mode === 'forgot' && !otpSent && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                {loading ? 'Sending...' : 'Send OTP'}
              </Button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-sm text-[#8B949E] hover:text-white">
                Back to Login
              </button>
            </form>
          )}

          {mode === 'forgot' && otpSent && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">OTP</label>
                <div className="relative">
                  <Key className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10 font-['JetBrains Mono']"
                    placeholder="123456"
                    maxLength={6}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-[#8B949E]" />
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-10 bg-[#030303] border-white/10"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                {loading ? 'Resetting...' : 'Reset Password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Key } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import api from '../services/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // login, forgot, reset
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await api.post('/admin/login', {
        username,
        password,
        secret_code: secretCode
      });
      
      localStorage.setItem('adminToken', res.data.access_token);
      localStorage.setItem('adminUser', JSON.stringify(res.data.admin));
      
      toast.success('Admin login successful!');
      navigate('/admin/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await api.post('/admin/forgot-password', { username });
      
      if (res.data.otp) {
        setGeneratedOtp(res.data.otp);
        toast.success('OTP generated! Check below.');
        setMode('reset');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      await api.post('/admin/reset-password', {
        username,
        otp,
        new_password: newPassword
      });
      
      toast.success('Password reset successfully!');
      setMode('login');
      setGeneratedOtp('');
      setOtp('');
      setNewPassword('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white flex items-center justify-center p-4">
      <div className="noise-overlay" />
      
      <Card className="relative z-10 bg-[#0B0C10] border-[#FF3366]/30 w-full max-w-md shadow-[0_0_50px_rgba(255,51,102,0.2)]">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-[#FF3366]/10 rounded-full flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-[#FF3366]" />
          </div>
          <CardTitle className="font-['Unbounded'] text-2xl">
            Admin <span className="text-[#FF3366]">Portal</span>
          </CardTitle>
          <p className="text-[#8B949E] text-sm mt-2">
            {mode === 'login' && 'Secure admin access'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'reset' && 'Enter OTP and new password'}
          </p>
        </CardHeader>
        
        <CardContent>
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Username</label>
                <Input
                  type="text"
                  placeholder="Admin username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366]"
                  required
                />
              </div>
              
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366] pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B949E]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Secret Code</label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B949E]" />
                  <Input
                    type="password"
                    placeholder="••••"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366] pl-10"
                    required
                  />
                </div>
              </div>
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FF3366] hover:bg-[#FF5580] text-white"
              >
                {isLoading ? 'Logging in...' : 'Admin Login'}
              </Button>
              
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="w-full text-center text-sm text-[#8B949E] hover:text-[#FF3366]"
              >
                Forgot Password?
              </button>
            </form>
          )}
          
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Username</label>
                <Input
                  type="text"
                  placeholder="Enter your admin username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366]"
                  required
                />
              </div>
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FF3366] hover:bg-[#FF5580] text-white"
              >
                {isLoading ? 'Generating OTP...' : 'Get OTP'}
              </Button>
              
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-sm text-[#8B949E] hover:text-white"
              >
                Back to Login
              </button>
            </form>
          )}
          
          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {generatedOtp && (
                <div className="p-4 bg-[#00FF41]/10 border border-[#00FF41] rounded-lg text-center">
                  <div className="text-xs text-[#8B949E] mb-1">Your OTP (shown on screen)</div>
                  <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00FF41] tracking-widest">
                    {generatedOtp}
                  </div>
                  <div className="text-xs text-[#8B949E] mt-1">Expires in 10 minutes</div>
                </div>
              )}
              
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">Enter OTP</label>
                <Input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366] text-center text-xl tracking-widest"
                  maxLength={6}
                  required
                />
              </div>
              
              <div>
                <label className="text-sm text-[#8B949E] block mb-2">New Password</label>
                <Input
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-[#030303] border-[#1A1D24] focus:border-[#FF3366]"
                  required
                />
              </div>
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#00FF41] hover:bg-[#33FF6B] text-black"
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </Button>
              
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setGeneratedOtp('');
                }}
                className="w-full text-center text-sm text-[#8B949E] hover:text-white"
              >
                Back to Login
              </button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

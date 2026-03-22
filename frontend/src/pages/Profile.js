import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Send, Copy, Eye, EyeOff, Edit } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useAuth } from '../context/AuthContext';
import { FitWalletService } from '../services/fitwallet';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';

export default function Profile() {
  const navigate = useNavigate();
  const { user: authUser, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [ftcAddress, setFtcAddress] = useState('');
  const [showSendModal, setShowSendModal] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchProfile();
  }, [isAuthenticated, authLoading, navigate]);

  const fetchProfile = async () => {
    try {
      const profile = await FitWalletService.getProfile();
      setUser(profile);
      setName(profile.name);
      setFtcAddress(profile.ftc_address);
    } catch (error) {
      // Use cached user data if API fails
      if (authUser) {
        setUser(authUser);
        setName(authUser.name);
        setFtcAddress(authUser.ftc_address);
      } else {
        toast.error('Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    try {
      await FitWalletService.updateProfile(name, ftcAddress);
      toast.success('Profile updated!');
      setEditing(false);
      fetchProfile();
      refreshUser();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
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
          <h1 className="text-4xl font-['Unbounded'] font-bold mb-8">
            <span className="text-[#00E5FF]">Your</span> Profile
          </h1>

          <div className="grid gap-6">
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="font-['Unbounded']">Wallet Information</span>
                  <Button onClick={() => setEditing(!editing)} size="sm" className="bg-[#00E5FF]/10 border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/20">
                    <Edit className="w-4 h-4 mr-2" />
                    {editing ? 'Cancel' : 'Edit'}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm text-[#8B949E] mb-2 block">Name</label>
                  {editing ? (
                    <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-[#030303] border-white/10" />
                  ) : (
                    <div className="text-lg font-['Outfit']">{user?.name}</div>
                  )}
                </div>

                <div>
                  <label className="text-sm text-[#8B949E] mb-2 block">Email</label>
                  <div className="text-lg font-['Outfit']">{user?.email}</div>
                </div>

                <div>
                  <label className="text-sm text-[#8B949E] mb-2 block">FTC Wallet Address</label>
                  {editing ? (
                    <Input value={ftcAddress} onChange={(e) => setFtcAddress(e.target.value)} className="bg-[#030303] border-white/10 font-['JetBrains Mono']" />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 p-3 bg-[#030303] rounded-lg border border-[#1A1D24] font-['JetBrains Mono'] text-sm break-all">
                        {user?.ftc_address}
                      </div>
                      <Button onClick={() => copyToClipboard(user?.ftc_address, 'Address')} size="sm" className="bg-[#00E5FF]/10 border border-[#00E5FF] text-[#00E5FF]">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {editing && (
                  <Button onClick={handleUpdate} className="w-full bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                    Save Changes
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#00FF41]/30">
              <CardHeader>
                <CardTitle className="font-['Unbounded'] text-[#00FF41]">Secret Key</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-[#8B949E]">Your universal secret key - never changes, keep it safe!</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 p-3 bg-[#030303] rounded-lg border border-[#1A1D24] font-['JetBrains Mono'] text-sm">
                      {showSecretKey ? user?.secret_key : '•'.repeat(64)}
                    </div>
                    <Button onClick={() => setShowSecretKey(!showSecretKey)} size="sm" className="bg-[#00FF41]/10 border border-[#00FF41] text-[#00FF41]">
                      {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                    {showSecretKey && (
                      <Button onClick={() => copyToClipboard(user?.secret_key, 'Secret Key')} size="sm" className="bg-[#00FF41]/10 border border-[#00FF41] text-[#00FF41]">
                        <Copy className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Unbounded']">FTC Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-4xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                      {user?.ftc_balance?.toFixed(4) || '0.0000'} FTC
                    </div>
                    <div className="text-sm text-[#8B949E] mt-1">Available Balance</div>
                  </div>
                  <Button onClick={() => setShowSendModal(true)} className="bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                    <Send className="w-4 h-4 mr-2" />
                    Send FTC
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {showSendModal && <SendFTCModal user={user} onClose={() => setShowSendModal(false)} onSuccess={fetchProfile} />}
    </div>
  );
}

function SendFTCModal({ user, onClose, onSuccess }) {
  const [toAddress, setToAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await FitWalletService.sendFTC(toAddress, parseFloat(amount), memo);
      toast.success(`Sent ${amount} FTC successfully!`);
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <Card className="w-full max-w-md bg-[#0B0C10] border-[#00E5FF]/30">
        <CardHeader>
          <CardTitle className="font-['Unbounded'] flex items-center gap-2">
            <Send className="w-5 h-5 text-[#00E5FF]" />
            Send FTC
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="text-sm text-[#8B949E] mb-2 block">Recipient Address</label>
              <Input value={toAddress} onChange={(e) => setToAddress(e.target.value)} placeholder="FTC..." className="bg-[#030303] border-white/10 font-['JetBrains Mono']" required />
            </div>
            <div>
              <label className="text-sm text-[#8B949E] mb-2 block">Amount</label>
              <Input type="number" step="0.0001" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.0000" className="bg-[#030303] border-white/10" required />
              <div className="text-xs text-[#8B949E] mt-1">Available: {user?.ftc_balance?.toFixed(4)} FTC</div>
            </div>
            <div>
              <label className="text-sm text-[#8B949E] mb-2 block">Memo (Optional)</label>
              <Input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Payment note..." className="bg-[#030303] border-white/10" />
            </div>
            <div className="flex gap-3">
              <Button type="button" onClick={onClose} className="flex-1 bg-transparent border border-white/20 hover:bg-white/5">Cancel</Button>
              <Button type="submit" disabled={loading} className="flex-1 bg-[#00E5FF] text-black hover:bg-[#33EFFF]">
                {loading ? 'Sending...' : 'Send'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Users, CreditCard, Zap, Check, X, LogOut, Clock, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import api from '../services/api';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [stats, setStats] = useState({});
  const [pendingSubscriptions, setPendingSubscriptions] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allSubscriptions, setAllSubscriptions] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const user = localStorage.getItem('adminUser');
    
    if (!token) {
      navigate('/admin');
      return;
    }
    
    setAdminUser(JSON.parse(user));
    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, pendingRes, usersRes, allSubsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/subscriptions/pending'),
        api.get('/admin/users'),
        api.get('/admin/subscriptions/all')
      ]);
      
      setStats(statsRes.data);
      setPendingSubscriptions(pendingRes.data.subscriptions || []);
      setAllUsers(usersRes.data.users || []);
      setAllSubscriptions(allSubsRes.data.subscriptions || []);
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (subscriptionId, approved) => {
    try {
      await api.post('/admin/subscriptions/approve', {
        subscription_id: subscriptionId,
        approved,
        admin_note: adminNote
      });
      
      toast.success(approved ? 'Subscription approved!' : 'Subscription rejected');
      setAdminNote('');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#FF3366] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      
      {/* Admin Header */}
      <header className="relative z-20 bg-[#0B0C10] border-b border-[#FF3366]/30 px-6 py-4">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-[#FF3366]" />
            <div>
              <h1 className="font-['Unbounded'] font-bold text-lg">Admin Panel</h1>
              <p className="text-xs text-[#8B949E]">Welcome, {adminUser?.username}</p>
            </div>
          </div>
          <Button onClick={handleLogout} variant="outline" className="border-[#FF3366] text-[#FF3366]">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <div className="relative z-10 container mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[#8B949E] text-sm">Total Users</p>
                  <p className="text-3xl font-bold text-[#00E5FF]">{stats.total_users || 0}</p>
                </div>
                <Users className="w-10 h-10 text-[#00E5FF]/30" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[#8B949E] text-sm">Active Subscriptions</p>
                  <p className="text-3xl font-bold text-[#00FF41]">{stats.active_subscriptions || 0}</p>
                </div>
                <CreditCard className="w-10 h-10 text-[#00FF41]/30" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-[#0B0C10] border-[#FF3366]/30">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[#8B949E] text-sm">Pending Approvals</p>
                  <p className="text-3xl font-bold text-[#FF3366]">{stats.pending_subscriptions || 0}</p>
                </div>
                <Clock className="w-10 h-10 text-[#FF3366]/30" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[#8B949E] text-sm">Mining Sessions</p>
                  <p className="text-3xl font-bold text-[#B026FF]">{stats.total_mining_sessions || 0}</p>
                </div>
                <Zap className="w-10 h-10 text-[#B026FF]/30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-[#1A1D24] pb-4">
          {['overview', 'pending', 'users', 'subscriptions'].map(tab => (
            <Button
              key={tab}
              variant={activeTab === tab ? 'default' : 'ghost'}
              onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'bg-[#FF3366]' : ''}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'pending' && pendingSubscriptions.length > 0 && (
                <span className="ml-2 bg-white text-[#FF3366] rounded-full px-2 py-0.5 text-xs">
                  {pendingSubscriptions.length}
                </span>
              )}
            </Button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit']">Recent Pending Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {pendingSubscriptions.slice(0, 5).map((sub) => (
                  <div key={sub._id} className="flex items-center justify-between p-4 bg-[#030303] rounded-lg mb-2">
                    <div>
                      <p className="font-semibold">{sub.user_name || sub.user_email}</p>
                      <p className="text-sm text-[#8B949E]">{sub.plan_name} - ${sub.price}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleApprove(sub._id, true)} className="bg-[#00FF41] text-black">
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button size="sm" onClick={() => handleApprove(sub._id, false)} className="bg-[#FF3366]">
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingSubscriptions.length === 0 && (
                  <p className="text-[#8B949E] text-center py-8">No pending requests</p>
                )}
              </CardContent>
            </Card>

            <Card className="bg-[#0B0C10] border-[#1A1D24]">
              <CardHeader>
                <CardTitle className="font-['Outfit']">Recent Users</CardTitle>
              </CardHeader>
              <CardContent>
                {allUsers.slice(0, 5).map((user) => (
                  <div key={user._id} className="flex items-center justify-between p-4 bg-[#030303] rounded-lg mb-2">
                    <div>
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-sm text-[#8B949E]">{user.email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#00E5FF] font-['JetBrains Mono']">{user.ftc_balance?.toFixed(4) || 0} FTC</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'pending' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="font-['Outfit']">Pending Subscription Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingSubscriptions.map((sub) => (
                  <div key={sub._id} className="p-6 bg-[#030303] rounded-lg border border-[#FFB800]/30">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-[#8B949E]">User</p>
                        <p className="font-semibold">{sub.user_name || 'N/A'}</p>
                        <p className="text-sm text-[#8B949E]">{sub.user_email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#8B949E]">Plan</p>
                        <p className="font-semibold text-[#00E5FF]">{sub.plan_name}</p>
                        <p className="text-sm text-[#00FF41]">${sub.price}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#8B949E]">Transaction ID</p>
                        <p className="font-['JetBrains Mono'] text-sm break-all">{sub.transaction_id}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#8B949E]">Payment Method</p>
                        <p className="font-semibold">{sub.payment_method}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <Input
                        placeholder="Admin note (optional)"
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className="flex-1 bg-[#0B0C10] border-[#1A1D24]"
                      />
                      <Button onClick={() => handleApprove(sub._id, true)} className="bg-[#00FF41] text-black hover:bg-[#33FF6B]">
                        <Check className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button onClick={() => handleApprove(sub._id, false)} className="bg-[#FF3366] hover:bg-[#FF5580]">
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingSubscriptions.length === 0 && (
                  <div className="text-center py-12 text-[#8B949E]">
                    <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No pending subscription requests</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'users' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="font-['Outfit']">All Users ({allUsers.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#1A1D24]">
                      <th className="text-left p-4 text-[#8B949E] text-sm">Name</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Email</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">FTC Address</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Balance</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Plan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((user) => (
                      <tr key={user._id} className="border-b border-[#1A1D24] hover:bg-[#030303]">
                        <td className="p-4">{user.name}</td>
                        <td className="p-4 text-[#8B949E]">{user.email}</td>
                        <td className="p-4 font-['JetBrains Mono'] text-xs text-[#00E5FF]">
                          {user.ftc_address?.slice(0, 10)}...
                        </td>
                        <td className="p-4 font-['JetBrains Mono'] text-[#00FF41]">
                          {user.ftc_balance?.toFixed(4) || 0} FTC
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-1 bg-[#B026FF]/20 text-[#B026FF] rounded text-xs">
                            {user.subscription?.plan_id || 'Free'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'subscriptions' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="font-['Outfit']">All Subscriptions ({allSubscriptions.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#1A1D24]">
                      <th className="text-left p-4 text-[#8B949E] text-sm">User</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Plan</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Price</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Transaction ID</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Status</th>
                      <th className="text-left p-4 text-[#8B949E] text-sm">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSubscriptions.map((sub) => (
                      <tr key={sub._id} className="border-b border-[#1A1D24] hover:bg-[#030303]">
                        <td className="p-4">{sub.user_email}</td>
                        <td className="p-4 text-[#00E5FF]">{sub.plan_name}</td>
                        <td className="p-4 font-['JetBrains Mono']">${sub.price}</td>
                        <td className="p-4 font-['JetBrains Mono'] text-xs">{sub.transaction_id}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs ${
                            sub.status === 'active' ? 'bg-[#00FF41]/20 text-[#00FF41]' :
                            sub.status === 'pending' ? 'bg-[#FFB800]/20 text-[#FFB800]' :
                            'bg-[#FF3366]/20 text-[#FF3366]'
                          }`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-4 text-[#8B949E] text-sm">
                          {new Date(sub.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

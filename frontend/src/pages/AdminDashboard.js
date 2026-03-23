import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Users, CreditCard, Zap, Check, X, LogOut, Clock, TrendingUp, Send, MessageSquare, Eye, Coins, Activity, FileText, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import api from '../services/api';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [stats, setStats] = useState({});
  const [pendingSubscriptions, setPendingSubscriptions] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allSubscriptions, setAllSubscriptions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  
  // Send FTC state
  const [sendAddress, setSendAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendMemo, setSendMemo] = useState('');
  const [isSending, setIsSending] = useState(false);
  
  // Message state
  const [msgEmail, setMsgEmail] = useState('');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgContent, setMsgContent] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  
  // User details state
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);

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
      
      // Fetch transactions
      try {
        const txRes = await api.get('/admin/transactions');
        setTransactions(txRes.data.transactions || []);
      } catch (e) {
        console.log('Transactions not available');
      }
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

  const handleSendFTC = async () => {
    if (!sendAddress || !sendAmount) {
      toast.error('Please enter address and amount');
      return;
    }
    
    setIsSending(true);
    try {
      const res = await api.post('/admin/send-ftc', {
        to_address: sendAddress,
        amount: parseFloat(sendAmount),
        memo: sendMemo || 'Admin Transfer'
      });
      
      toast.success(`Sent ${sendAmount} FTC to ${sendAddress}`);
      setSendAddress('');
      setSendAmount('');
      setSendMemo('');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send FTC');
    } finally {
      setIsSending(false);
    }
  };

  const handleSendMessage = async () => {
    if (!msgEmail || !msgSubject || !msgContent) {
      toast.error('Please fill all message fields');
      return;
    }
    
    setIsSendingMsg(true);
    try {
      await api.post('/admin/message', {
        user_email: msgEmail,
        subject: msgSubject,
        message: msgContent
      });
      
      toast.success(`Message sent to ${msgEmail}`);
      setMsgEmail('');
      setMsgSubject('');
      setMsgContent('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send message');
    } finally {
      setIsSendingMsg(false);
    }
  };

  const viewUserDetails = async (email) => {
    try {
      const res = await api.get(`/admin/user/${email}`);
      setUserDetails(res.data);
      setSelectedUser(email);
      setActiveTab('user-details');
    } catch (error) {
      toast.error('Failed to load user details');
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
      <div className="bg-[#0B0C10] border-b border-[#FF3366]/30 px-6 py-4">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-[#FF3366]" />
            <div>
              <h1 className="text-xl font-['Unbounded'] font-bold">
                <span className="text-[#FF3366]">Admin</span> Panel
              </h1>
              <p className="text-xs text-[#8B949E]">Welcome, {adminUser?.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={fetchData} variant="outline" size="sm" className="border-[#00E5FF] text-[#00E5FF]">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleLogout} variant="outline" size="sm" className="border-[#FF3366] text-[#FF3366]">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {['overview', 'users', 'subscriptions', 'send-ftc', 'messages', 'transactions'].map((tab) => (
            <Button
              key={tab}
              onClick={() => setActiveTab(tab)}
              variant={activeTab === tab ? 'default' : 'outline'}
              className={activeTab === tab ? 'bg-[#FF3366] hover:bg-[#FF3366]/80' : 'border-[#1A1D24]'}
            >
              {tab === 'overview' && <TrendingUp className="w-4 h-4 mr-2" />}
              {tab === 'users' && <Users className="w-4 h-4 mr-2" />}
              {tab === 'subscriptions' && <CreditCard className="w-4 h-4 mr-2" />}
              {tab === 'send-ftc' && <Send className="w-4 h-4 mr-2" />}
              {tab === 'messages' && <MessageSquare className="w-4 h-4 mr-2" />}
              {tab === 'transactions' && <Activity className="w-4 h-4 mr-2" />}
              {tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')}
            </Button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-4 text-center">
                  <Users className="w-8 h-8 mx-auto text-[#00E5FF] mb-2" />
                  <div className="text-2xl font-bold">{stats.total_users || 0}</div>
                  <div className="text-xs text-[#8B949E]">Total Users</div>
                </CardContent>
              </Card>
              
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-4 text-center">
                  <CreditCard className="w-8 h-8 mx-auto text-[#00FF41] mb-2" />
                  <div className="text-2xl font-bold">{stats.active_subscriptions || 0}</div>
                  <div className="text-xs text-[#8B949E]">Active Subs</div>
                </CardContent>
              </Card>
              
              <Card className="bg-[#0B0C10] border-[#FFB800]">
                <CardContent className="p-4 text-center">
                  <Clock className="w-8 h-8 mx-auto text-[#FFB800] mb-2" />
                  <div className="text-2xl font-bold text-[#FFB800]">{stats.pending_subscriptions || 0}</div>
                  <div className="text-xs text-[#8B949E]">Pending</div>
                </CardContent>
              </Card>
              
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-4 text-center">
                  <Zap className="w-8 h-8 mx-auto text-[#B026FF] mb-2" />
                  <div className="text-2xl font-bold">{stats.total_mining_sessions || 0}</div>
                  <div className="text-xs text-[#8B949E]">Mining Sessions</div>
                </CardContent>
              </Card>
              
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-4 text-center">
                  <Activity className="w-8 h-8 mx-auto text-[#FF3366] mb-2" />
                  <div className="text-2xl font-bold">{stats.total_transactions || 0}</div>
                  <div className="text-xs text-[#8B949E]">Transactions</div>
                </CardContent>
              </Card>
              
              <Card className="bg-[#0B0C10] border-[#00FF41]">
                <CardContent className="p-4 text-center">
                  <Coins className="w-8 h-8 mx-auto text-[#00FF41] mb-2" />
                  <div className="text-xl font-bold text-[#00FF41]">{stats.total_ftc_supply?.toFixed(2) || 0}</div>
                  <div className="text-xs text-[#8B949E]">FTC Supply</div>
                </CardContent>
              </Card>
            </div>

            {/* Pending Approvals */}
            {pendingSubscriptions.length > 0 && (
              <Card className="bg-[#0B0C10] border-[#FFB800]">
                <CardHeader>
                  <CardTitle className="text-[#FFB800] flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Pending Approvals ({pendingSubscriptions.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pendingSubscriptions.map((sub, idx) => (
                      <div key={idx} className="p-4 bg-[#030303] rounded-lg border border-[#1A1D24] flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold">{sub.user_email}</div>
                          <div className="text-sm text-[#8B949E]">Plan: {sub.plan_id} | TX: {sub.transaction_id}</div>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={() => handleApprove(sub._id, true)} size="sm" className="bg-[#00FF41]/20 border border-[#00FF41] text-[#00FF41]">
                            <Check className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button onClick={() => handleApprove(sub._id, false)} size="sm" className="bg-[#FF3366]/20 border border-[#FF3366] text-[#FF3366]">
                            <X className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#00E5FF]" />
                All Users ({allUsers.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#1A1D24]">
                      <th className="text-left p-3 text-[#8B949E] text-sm">Email</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">FTC Address</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">Balance</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">Joined</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((user, idx) => (
                      <tr key={idx} className="border-b border-[#1A1D24] hover:bg-[#1A1D24]/30">
                        <td className="p-3 font-['JetBrains Mono'] text-sm">{user.email}</td>
                        <td className="p-3 font-['JetBrains Mono'] text-xs text-[#00E5FF]">
                          {user.ftc_address?.slice(0, 10)}...{user.ftc_address?.slice(-6)}
                        </td>
                        <td className="p-3 font-['JetBrains Mono'] text-[#00FF41]">{user.ftc_balance?.toFixed(4)} FTC</td>
                        <td className="p-3 text-sm text-[#8B949E]">{new Date(user.created_at).toLocaleDateString()}</td>
                        <td className="p-3">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => viewUserDetails(user.email)}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => {
                              setMsgEmail(user.email);
                              setActiveTab('messages');
                            }}>
                              <MessageSquare className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => {
                              setSendAddress(user.ftc_address);
                              setActiveTab('send-ftc');
                            }}>
                              <Send className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Send FTC Tab */}
        {activeTab === 'send-ftc' && (
          <Card className="bg-[#0B0C10] border-[#00FF41] max-w-xl">
            <CardHeader>
              <CardTitle className="text-[#00FF41] flex items-center gap-2">
                <Send className="w-5 h-5" />
                Send FTC to Ecosystem Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">Recipient Address (FTC/FW)</label>
                <Input
                  value={sendAddress}
                  onChange={(e) => setSendAddress(e.target.value)}
                  placeholder="FTC... or FW..."
                  className="bg-[#030303] border-[#1A1D24] font-['JetBrains Mono']"
                />
              </div>
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">Amount (FTC)</label>
                <Input
                  type="number"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder="0.0000"
                  className="bg-[#030303] border-[#1A1D24] font-['JetBrains Mono']"
                />
              </div>
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">Memo (optional)</label>
                <Input
                  value={sendMemo}
                  onChange={(e) => setSendMemo(e.target.value)}
                  placeholder="Admin bonus, reward, etc."
                  className="bg-[#030303] border-[#1A1D24]"
                />
              </div>
              <Button 
                onClick={handleSendFTC} 
                disabled={isSending}
                className="w-full bg-[#00FF41]/20 border border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41]/30"
              >
                {isSending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                Send FTC
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Messages Tab */}
        {activeTab === 'messages' && (
          <Card className="bg-[#0B0C10] border-[#00E5FF] max-w-xl">
            <CardHeader>
              <CardTitle className="text-[#00E5FF] flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Send Message to User
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">User Email</label>
                <Input
                  value={msgEmail}
                  onChange={(e) => setMsgEmail(e.target.value)}
                  placeholder="user@email.com"
                  className="bg-[#030303] border-[#1A1D24]"
                />
              </div>
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">Subject</label>
                <Input
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                  placeholder="Message subject"
                  className="bg-[#030303] border-[#1A1D24]"
                />
              </div>
              <div>
                <label className="text-sm text-[#8B949E] mb-1 block">Message</label>
                <Textarea
                  value={msgContent}
                  onChange={(e) => setMsgContent(e.target.value)}
                  placeholder="Your message..."
                  className="bg-[#030303] border-[#1A1D24] min-h-[100px]"
                />
              </div>
              <Button 
                onClick={handleSendMessage}
                disabled={isSendingMsg}
                className="w-full bg-[#00E5FF]/20 border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/30"
              >
                {isSendingMsg ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                Send Message
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Transactions Tab */}
        {activeTab === 'transactions' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#FF3366]" />
                Global Ledger ({transactions.length} transactions)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-[#0B0C10]">
                    <tr className="border-b border-[#1A1D24]">
                      <th className="text-left p-3 text-[#8B949E] text-sm">Hash</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">From</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">To</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">Amount</th>
                      <th className="text-left p-3 text-[#8B949E] text-sm">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx, idx) => (
                      <tr key={idx} className="border-b border-[#1A1D24] hover:bg-[#1A1D24]/30">
                        <td className="p-3 font-['JetBrains Mono'] text-xs text-[#8B949E]">{tx.hash?.slice(0, 12)}...</td>
                        <td className="p-3 font-['JetBrains Mono'] text-xs">{tx.from_address?.slice(0, 10)}...</td>
                        <td className="p-3 font-['JetBrains Mono'] text-xs text-[#00E5FF]">{tx.to_address?.slice(0, 10)}...</td>
                        <td className="p-3 font-['JetBrains Mono'] text-[#00FF41]">{tx.amount?.toFixed(4)} FTC</td>
                        <td className="p-3 text-xs text-[#8B949E]">{new Date(tx.timestamp).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Subscriptions Tab */}
        {activeTab === 'subscriptions' && (
          <Card className="bg-[#0B0C10] border-[#1A1D24]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FFB800]" />
                All Subscriptions ({allSubscriptions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allSubscriptions.map((sub, idx) => (
                  <div key={idx} className="p-4 bg-[#030303] rounded-lg border border-[#1A1D24] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold">{sub.user_email}</div>
                      <div className="text-sm text-[#8B949E]">Plan: {sub.plan_id}</div>
                      <div className="text-xs text-[#8B949E]">TX: {sub.transaction_id}</div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 rounded text-xs ${
                        sub.status === 'active' ? 'bg-[#00FF41]/20 text-[#00FF41]' :
                        sub.status === 'pending' ? 'bg-[#FFB800]/20 text-[#FFB800]' :
                        'bg-[#FF3366]/20 text-[#FF3366]'
                      }`}>
                        {sub.status?.toUpperCase()}
                      </span>
                      <div className="text-xs text-[#8B949E] mt-1">
                        {new Date(sub.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    {sub.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button onClick={() => handleApprove(sub._id, true)} size="sm" className="bg-[#00FF41]/20 text-[#00FF41]">
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button onClick={() => handleApprove(sub._id, false)} size="sm" className="bg-[#FF3366]/20 text-[#FF3366]">
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* User Details Tab */}
        {activeTab === 'user-details' && userDetails && (
          <div className="space-y-6">
            <Button onClick={() => setActiveTab('users')} variant="outline">
              ← Back to Users
            </Button>
            
            <Card className="bg-[#0B0C10] border-[#00E5FF]">
              <CardHeader>
                <CardTitle className="text-[#00E5FF]">User Profile: {selectedUser}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-3 bg-[#030303] rounded">
                    <div className="text-xs text-[#8B949E]">FTC Address</div>
                    <div className="font-['JetBrains Mono'] text-sm text-[#00E5FF] break-all">{userDetails.user?.ftc_address}</div>
                  </div>
                  <div className="p-3 bg-[#030303] rounded">
                    <div className="text-xs text-[#8B949E]">Balance</div>
                    <div className="font-['JetBrains Mono'] text-lg text-[#00FF41]">{userDetails.user?.ftc_balance?.toFixed(4)} FTC</div>
                  </div>
                  <div className="p-3 bg-[#030303] rounded">
                    <div className="text-xs text-[#8B949E]">Transactions</div>
                    <div className="font-bold text-lg">{userDetails.activity_summary?.total_transactions}</div>
                  </div>
                  <div className="p-3 bg-[#030303] rounded">
                    <div className="text-xs text-[#8B949E]">Mining Sessions</div>
                    <div className="font-bold text-lg">{userDetails.activity_summary?.total_mining_sessions}</div>
                  </div>
                </div>

                {/* User Transactions */}
                <div className="mb-4">
                  <h3 className="font-semibold mb-2">Recent Transactions</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {userDetails.transactions?.map((tx, idx) => (
                      <div key={idx} className="p-2 bg-[#030303] rounded text-sm flex justify-between">
                        <span className="text-[#8B949E]">{tx.type || 'transfer'}</span>
                        <span className={tx.from_address === userDetails.user?.ftc_address ? 'text-[#FF3366]' : 'text-[#00FF41]'}>
                          {tx.from_address === userDetails.user?.ftc_address ? '-' : '+'}{tx.amount?.toFixed(4)} FTC
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-4">
                  <Button onClick={() => {
                    setSendAddress(userDetails.user?.ftc_address);
                    setActiveTab('send-ftc');
                  }} className="bg-[#00FF41]/20 border border-[#00FF41] text-[#00FF41]">
                    <Send className="w-4 h-4 mr-2" /> Send FTC
                  </Button>
                  <Button onClick={() => {
                    setMsgEmail(selectedUser);
                    setActiveTab('messages');
                  }} className="bg-[#00E5FF]/20 border border-[#00E5FF] text-[#00E5FF]">
                    <MessageSquare className="w-4 h-4 mr-2" /> Send Message
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

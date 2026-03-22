import React, { useState, useEffect } from 'react';
import { Crown, Check, Zap, Shield, Clock, Send, Star } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Subscription() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [transactionId, setTransactionId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  useEffect(() => {
    fetchPlans();
    if (user?.email) {
      checkSubscriptionStatus();
    }
  }, [user]);

  const fetchPlans = async () => {
    try {
      const res = await api.get('/subscription/plans');
      setPlans(res.data.plans || []);
    } catch (error) {
      toast.error('Failed to load plans');
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      const res = await api.post('/subscription/status', {
        user_email: user.email
      });
      setSubscriptionStatus(res.data);
    } catch (error) {
      console.error('Status check error:', error);
    }
  };

  const handleSelectPlan = (plan) => {
    if (plan.price === 0) {
      toast.info('Free trial is automatically activated!');
      return;
    }
    setSelectedPlan(plan);
    setShowPaymentForm(true);
  };

  const handleSubmitSubscription = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      toast.error('Please login first');
      navigate('/');
      return;
    }

    if (!transactionId.trim()) {
      toast.error('Please enter Transaction ID');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/subscription/request', {
        user_email: user.email,
        plan_id: selectedPlan.id,
        transaction_id: transactionId,
        payment_method: paymentMethod
      });
      
      toast.success(res.data.message);
      setShowPaymentForm(false);
      setTransactionId('');
      checkSubscriptionStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPlanIcon = (planId) => {
    const icons = {
      free: <Clock className="w-8 h-8" />,
      starter: <Zap className="w-8 h-8" />,
      basic: <Shield className="w-8 h-8" />,
      premium: <Star className="w-8 h-8" />,
      pro: <Crown className="w-8 h-8" />
    };
    return icons[planId] || <Zap className="w-8 h-8" />;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter mb-4">
              <span className="text-[#00E5FF]">Subscription</span> Plans
            </h1>
            <p className="text-[#8B949E] font-['Outfit'] max-w-2xl mx-auto">
              Choose the perfect plan for your mining and trading needs. Upgrade anytime to unlock more features.
            </p>
          </div>

          {/* Current Status */}
          {subscriptionStatus && (
            <Card className="bg-[#0B0C10] border-[#1A1D24] mb-8">
              <CardContent className="p-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <div className="text-sm text-[#8B949E]">Current Plan</div>
                    <div className="text-xl font-bold text-[#00E5FF]">
                      {plans.find(p => p.id === subscriptionStatus.current_plan)?.name || 'Free'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-[#8B949E]">Mining Power</div>
                    <div className="text-xl font-bold text-[#00FF41]">
                      {subscriptionStatus.mining_power}x
                    </div>
                  </div>
                  {subscriptionStatus.has_pending_request && (
                    <div className="px-4 py-2 bg-[#FFB800]/20 border border-[#FFB800] rounded-lg">
                      <span className="text-[#FFB800]">⏳ Pending Approval</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Plans Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-12">
            {plans.map((plan) => (
              <Card 
                key={plan.id}
                className={`bg-[#0B0C10] border-2 transition-all duration-300 hover:scale-105 ${
                  plan.popular 
                    ? 'border-[#00FF41] shadow-[0_0_30px_rgba(0,255,65,0.3)]' 
                    : 'border-[#1A1D24] hover:border-[#00E5FF]/50'
                }`}
              >
                {plan.popular && (
                  <div className="bg-[#00FF41] text-black text-xs font-bold py-1 text-center">
                    MOST POPULAR
                  </div>
                )}
                <CardHeader className="text-center pb-2">
                  <div className={`mx-auto mb-4 p-4 rounded-full bg-[${plan.color}]/10`} style={{color: plan.color}}>
                    {getPlanIcon(plan.id)}
                  </div>
                  <CardTitle className="font-['Unbounded'] text-lg">{plan.name}</CardTitle>
                  <div className="mt-2">
                    <span className="text-4xl font-bold" style={{color: plan.color}}>
                      ${plan.price}
                    </span>
                    <span className="text-[#8B949E]">/{plan.duration}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-[#00FF41] mt-0.5 flex-shrink-0" />
                        <span className="text-[#8B949E]">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleSelectPlan(plan)}
                    className={`w-full ${
                      plan.price === 0 
                        ? 'bg-[#1A1D24] text-white' 
                        : `bg-[${plan.color}]/20 border border-[${plan.color}] hover:bg-[${plan.color}]/30`
                    }`}
                    style={plan.price > 0 ? {borderColor: plan.color, color: plan.color} : {}}
                    disabled={subscriptionStatus?.current_plan === plan.id}
                  >
                    {subscriptionStatus?.current_plan === plan.id 
                      ? 'Current Plan' 
                      : plan.price === 0 
                        ? 'Free Trial' 
                        : 'Select Plan'
                    }
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Payment Form Modal */}
          {showPaymentForm && selectedPlan && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <Card className="bg-[#0B0C10] border-[#1A1D24] max-w-md w-full">
                <CardHeader>
                  <CardTitle className="font-['Unbounded'] text-center">
                    Activate {selectedPlan.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitSubscription} className="space-y-6">
                    <div className="text-center p-4 bg-[#030303] rounded-lg border border-[#1A1D24]">
                      <div className="text-3xl font-bold text-[#00E5FF]">${selectedPlan.price}</div>
                      <div className="text-sm text-[#8B949E]">{selectedPlan.duration}</div>
                    </div>

                    <div>
                      <label className="text-sm text-[#8B949E] block mb-2">Payment Method</label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger className="bg-[#030303] border-[#1A1D24]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#0B0C10] border-[#1A1D24]">
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="crypto">Cryptocurrency</SelectItem>
                          <SelectItem value="upi">UPI</SelectItem>
                          <SelectItem value="paypal">PayPal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm text-[#8B949E] block mb-2">Transaction ID *</label>
                      <Input
                        type="text"
                        placeholder="Enter your transaction/reference ID"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        className="bg-[#030303] border-[#1A1D24]"
                        required
                      />
                    </div>

                    <div className="p-4 bg-[#FFB800]/10 border border-[#FFB800]/30 rounded-lg">
                      <p className="text-sm text-[#FFB800]">
                        ⚠️ After submitting, please wait for admin approval. Your subscription will be activated immediately upon approval.
                      </p>
                    </div>

                    <div className="flex gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowPaymentForm(false)}
                        className="flex-1 bg-transparent border-[#1A1D24]"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1 bg-[#00E5FF] text-black hover:bg-[#33EFFF]"
                      >
                        {isSubmitting ? 'Submitting...' : 'Submit Request'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

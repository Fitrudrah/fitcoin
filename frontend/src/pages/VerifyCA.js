import React, { useState } from 'react';
import { Shield, CheckCircle, AlertTriangle, Search } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';

export default function VerifyCA() {
  const [contractAddress, setContractAddress] = useState('');
  const [blockchain, setBlockchain] = useState('fcoin');
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState(null);

  const handleVerify = async () => {
    if (!contractAddress || contractAddress.length < 10) {
      toast.error('Please enter a valid contract address');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await api.post('/verify/contract', {
        contract_address: contractAddress,
        blockchain: blockchain
      });
      setResult(res.data);
      if (res.data.verified) {
        toast.success('Contract verified successfully!');
      } else {
        toast.warning('Contract verification failed');
      }
    } catch (error) {
      toast.error('Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <Shield className="w-12 h-12 text-[#00E5FF]" />
            <div>
              <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter" data-testid="verify-title">
                <span className="text-[#00E5FF]">AI-Powered</span> Contract Verification
              </h1>
              <p className="text-[#8B949E] font-['Outfit'] mt-2">
                Verify blockchain contract addresses with advanced AI detection
              </p>
            </div>
          </div>

          {/* Verification Form */}
          <Card className="bg-[#0B0C10] border-[#1A1D24] mb-8">
            <CardContent className="p-8">
              <div 
                className="relative h-48 rounded-lg overflow-hidden mb-6"
                style={{
                  backgroundImage: `url('https://images.pexels.com/photos/5011647/pexels-photo-5011647.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] to-transparent" />
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-sm font-['Outfit'] text-[#8B949E] mb-2 block uppercase tracking-wider">
                    Blockchain Network
                  </label>
                  <Select value={blockchain} onValueChange={setBlockchain}>
                    <SelectTrigger 
                      className="w-full bg-[#030303] border-[#1A1D24] text-white font-['Outfit']"
                      data-testid="blockchain-select"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0B0C10] border-[#1A1D24]">
                      <SelectItem value="fcoin">FCOIN Blockchain</SelectItem>
                      <SelectItem value="ethereum">Ethereum</SelectItem>
                      <SelectItem value="bsc">Binance Smart Chain</SelectItem>
                      <SelectItem value="polygon">Polygon</SelectItem>
                      <SelectItem value="solana">Solana</SelectItem>
                      <SelectItem value="avalanche">Avalanche</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-['Outfit'] text-[#8B949E] mb-2 block uppercase tracking-wider">
                    Contract Address
                  </label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B949E]" />
                    <Input
                      data-testid="contract-address-input"
                      type="text"
                      placeholder="Enter contract address (e.g., 0x...)"
                      value={contractAddress}
                      onChange={(e) => setContractAddress(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-[#030303] border-white/10 text-white focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] font-['JetBrains Mono'] rounded-lg"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleVerify}
                  disabled={isVerifying}
                  className="w-full bg-[#00E5FF] text-black font-bold text-lg py-6 hover:bg-[#33EFFF] hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all duration-300"
                  data-testid="verify-btn"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  {isVerifying ? 'VERIFYING...' : 'VERIFY CONTRACT'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Verification Result */}
          {result && (
            <Card 
              className={`border-2 ${result.verified ? 'border-[#00FF41] bg-[#00FF41]/5' : 'border-[#FF3366] bg-[#FF3366]/5'}`}
              data-testid="verification-result"
            >
              <CardContent className="p-8">
                <div className="flex items-start gap-4 mb-6">
                  {result.verified ? (
                    <CheckCircle className="w-12 h-12 text-[#00FF41] flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-12 h-12 text-[#FF3366] flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <h3 className="text-2xl font-['Unbounded'] font-bold mb-2">
                      {result.verified ? 'Contract Verified ✓' : 'Verification Failed'}
                    </h3>
                    <p className="text-[#8B949E] font-['Outfit']">
                      Status: <span className="font-['JetBrains Mono'] text-white">{result.verification_status}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-[#8B949E] mb-1">Risk Score</div>
                    <div className={`text-3xl font-['JetBrains Mono'] font-bold ${result.verified ? 'text-[#00FF41]' : 'text-[#FF3366]'}`}>
                      {result.risk_score}/100
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 bg-[#030303] rounded-lg border border-[#1A1D24]">
                  <div>
                    <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Contract Age</div>
                    <div className="font-['JetBrains Mono'] text-lg font-bold">{result.details.contract_age_days} days</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Transactions</div>
                    <div className="font-['JetBrains Mono'] text-lg font-bold">{result.details.transaction_count.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-1">Holders</div>
                    <div className="font-['JetBrains Mono'] text-lg font-bold">{result.details.holder_count.toLocaleString()}</div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-[#0B0C10] rounded-lg border border-[#1A1D24]">
                  <div className="text-sm text-[#8B949E] mb-2">Contract Address</div>
                  <div className="font-['JetBrains Mono'] text-sm break-all">{result.contract_address}</div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
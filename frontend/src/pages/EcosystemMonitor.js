import React, { useState, useEffect } from 'react';
import { Globe, RefreshCw, CheckCircle, XCircle, AlertTriangle, Search, TrendingUp, ExternalLink, Zap } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function EcosystemMonitor() {
  const [isScanning, setIsScanning] = useState(false);
  const [ecosystemData, setEcosystemData] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        handleScan();
      }, 60000); // Refresh every 60 seconds
      
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const handleScan = async () => {
    setIsScanning(true);
    try {
      toast.info('Scanning FTC ecosystem websites...');
      const res = await api.get('/ecosystem/scan');
      setEcosystemData(res.data);
      toast.success(`Scan complete! Found ${res.data.scan_summary.total_addresses_found} addresses`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ecosystem scan failed');
    } finally {
      setIsScanning(false);
    }
  };

  const getRiskBadgeColor = (level) => {
    const colors = {
      'LOW': 'bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]',
      'MEDIUM': 'bg-[#FFB800]/20 text-[#FFB800] border-[#FFB800]',
      'HIGH': 'bg-[#FF8C00]/20 text-[#FF8C00] border-[#FF8C00]',
      'CRITICAL': 'bg-[#FF3366]/20 text-[#FF3366] border-[#FF3366]'
    };
    return colors[level] || 'bg-[#8B949E]/20 text-[#8B949E] border-[#8B949E]';
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white">
      <div className="noise-overlay" />
      <Navbar />

      <div className="relative z-10 container mx-auto px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Globe className="w-10 h-10 text-[#00E5FF]" />
                <h1 className="text-4xl font-['Unbounded'] font-bold tracking-tighter" data-testid="ecosystem-monitor-title">
                  <span className="text-[#00E5FF]">Ecosystem</span> Monitor
                </h1>
              </div>
              <p className="text-[#8B949E] font-['Outfit']">
                AI-powered real-time scanning of FTC ecosystem for blockchain addresses
              </p>
            </div>
            
            <div className="flex gap-3">
              <Button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`${autoRefresh ? 'bg-[#00FF41]/20 border-[#00FF41] text-[#00FF41]' : 'bg-transparent border-white/20 text-white'} border hover:bg-white/5 transition-all duration-300`}
                data-testid="auto-refresh-btn"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
                Auto Refresh {autoRefresh ? 'ON' : 'OFF'}
              </Button>
              
              <Button
                onClick={handleScan}
                disabled={isScanning}
                className="bg-[#00E5FF] text-black font-bold hover:bg-[#33EFFF] hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all duration-300"
                data-testid="scan-ecosystem-btn"
              >
                <Zap className="w-4 h-4 mr-2" />
                {isScanning ? 'Scanning...' : 'Scan Now'}
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          {ecosystemData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
            >
              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-6">
                  <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Sites Scanned</div>
                  <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                    {ecosystemData.scan_summary.successful_scans}/{ecosystemData.scan_summary.total_sites_scanned}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-6">
                  <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Addresses Found</div>
                  <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#B026FF]">
                    {ecosystemData.scan_summary.total_addresses_found}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-6">
                  <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Verified</div>
                  <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00FF41]">
                    {ecosystemData.scan_summary.addresses_verified}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0B0C10] border-[#1A1D24]">
                <CardContent className="p-6">
                  <div className="text-xs text-[#8B949E] uppercase tracking-wider mb-2">Success Rate</div>
                  <div className="text-3xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                    {ecosystemData.scan_summary.total_sites_scanned > 0 
                      ? Math.round((ecosystemData.scan_summary.successful_scans / ecosystemData.scan_summary.total_sites_scanned) * 100)
                      : 0}%
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Site Results */}
          {ecosystemData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-6"
            >
              <h2 className="text-2xl font-['Unbounded'] font-bold mb-4">
                <span className="text-[#00E5FF]">Ecosystem</span> Sites
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {ecosystemData.site_results.map((site, idx) => (
                  <Card key={idx} className="bg-[#0B0C10] border-[#1A1D24]">
                    <CardHeader>
                      <CardTitle className="font-['Unbounded'] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {site.status === 'success' ? (
                            <CheckCircle className="w-5 h-5 text-[#00FF41]" />
                          ) : (
                            <XCircle className="w-5 h-5 text-[#FF3366]" />
                          )}
                          <span>{site.site_name}</span>
                        </div>
                        <a 
                          href={site.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[#00E5FF] hover:text-[#33EFFF]"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {site.status === 'success' ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <div className="text-xs text-[#8B949E] uppercase mb-1">Ethereum</div>
                              <div className="text-2xl font-['JetBrains Mono'] font-bold text-[#00E5FF]">
                                {site.addresses.ethereum?.length || 0}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-[#8B949E] uppercase mb-1">Solana</div>
                              <div className="text-2xl font-['JetBrains Mono'] font-bold text-[#B026FF]">
                                {site.addresses.solana?.length || 0}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-[#8B949E] uppercase mb-1">Bitcoin</div>
                              <div className="text-2xl font-['JetBrains Mono'] font-bold text-[#FFB800]">
                                {site.addresses.bitcoin?.length || 0}
                              </div>
                            </div>
                          </div>

                          {site.metadata && (
                            <div className="pt-4 border-t border-[#1A1D24]">
                              <div className="text-xs text-[#8B949E] mb-2">
                                {site.metadata.description?.slice(0, 100)}...
                              </div>
                              <div className="flex gap-3 text-xs text-[#8B949E]">
                                <span>Links: {site.metadata.total_links}</span>
                                <span>•</span>
                                <span>Keywords: {site.metadata.wallet_keyword_density}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-[#8B949E]">
                          <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-[#FF3366]" />
                          <p>Failed to scan site</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Verified Addresses */}
              {ecosystemData.verified_addresses.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-2xl font-['Unbounded'] font-bold mb-4">
                    <span className="text-[#00FF41]">Verified</span> Addresses
                  </h2>

                  <div className="space-y-4">
                    {ecosystemData.verified_addresses.map((addr, idx) => (
                      <Card key={idx} className={`bg-[#0B0C10] border-2 ${
                        addr.verification_status === 'verified' 
                          ? getRiskBadgeColor(addr.risk_level)
                          : 'border-[#FF3366]'
                      }`}>
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                {addr.verification_status === 'verified' ? (
                                  <CheckCircle className="w-6 h-6 text-[#00FF41]" />
                                ) : (
                                  <XCircle className="w-6 h-6 text-[#FF3366]" />
                                )}
                                <div>
                                  <div className="font-['Outfit'] font-bold text-lg">
                                    {addr.token_info?.name || 'Unknown Token'}
                                  </div>
                                  <div className="text-sm text-[#8B949E]">
                                    From: {addr.source_site}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="mt-3 p-3 bg-[#030303] rounded-lg border border-[#1A1D24]">
                                <div className="text-xs text-[#8B949E] mb-1">Contract Address</div>
                                <div className="font-['JetBrains Mono'] text-sm break-all">
                                  {addr.address}
                                </div>
                              </div>

                              <div className="flex gap-2 mt-3">
                                <span className={`text-xs px-2 py-1 rounded border font-['JetBrains Mono'] ${
                                  addr.priority === 'high' ? 'bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]' :
                                  addr.priority === 'medium' ? 'bg-[#FFB800]/20 text-[#FFB800] border-[#FFB800]' :
                                  'bg-[#8B949E]/20 text-[#8B949E] border-[#8B949E]'
                                }`}>
                                  {addr.priority.toUpperCase()}
                                </span>
                                <span className="text-xs px-2 py-1 rounded bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF] font-['JetBrains Mono']">
                                  {addr.blockchain.toUpperCase()}
                                </span>
                              </div>
                            </div>

                            {addr.verification_status === 'verified' && (
                              <div className="text-right">
                                <div className="text-xs text-[#8B949E] uppercase mb-1">Safety Score</div>
                                <div className={`text-4xl font-['JetBrains Mono'] font-bold mb-2 ${
                                  addr.safety_score >= 80 ? 'text-[#00FF41]' :
                                  addr.safety_score >= 60 ? 'text-[#00E5FF]' :
                                  addr.safety_score >= 40 ? 'text-[#FFB800]' :
                                  'text-[#FF3366]'
                                }`}>
                                  {addr.safety_score}
                                </div>
                                <div className={`text-sm font-['Outfit'] font-bold ${getRiskBadgeColor(addr.risk_level).split(' ')[1]}`}>
                                  {addr.risk_level}
                                </div>
                                <div className="mt-2 text-xs text-[#8B949E]">
                                  Confidence: {addr.confidence}%
                                </div>
                              </div>
                            )}

                            {addr.verification_status === 'failed' && (
                              <div className="text-right text-[#FF3366]">
                                <AlertTriangle className="w-8 h-8 mb-2" />
                                <div className="text-sm">Verification Failed</div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Empty State */}
          {!ecosystemData && !isScanning && (
            <div className="text-center py-24">
              <Globe className="w-20 h-20 text-[#00E5FF] mx-auto mb-6 opacity-50" />
              <h3 className="text-2xl font-['Unbounded'] font-bold mb-3 text-[#8B949E]">
                Start Ecosystem Scan
              </h3>
              <p className="text-[#8B949E] font-['Outfit'] mb-8 max-w-md mx-auto">
                Click "Scan Now" to analyze all FTC ecosystem websites and discover blockchain addresses with AI-powered verification
              </p>
              <Button
                onClick={handleScan}
                className="bg-[#00E5FF] text-black font-bold text-lg px-12 py-6 hover:bg-[#33EFFF] hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] transition-all duration-300"
              >
                <Zap className="w-5 h-5 mr-2" />
                Scan Ecosystem
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

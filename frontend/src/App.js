import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Exchange from './pages/Exchange';
import Mining from './pages/Mining';
import VerifyCA from './pages/VerifyCA';
import FtcCheck from './pages/FtcCheck';
import EcosystemMonitor from './pages/EcosystemMonitor';
import Profile from './pages/Profile';
import Subscription from './pages/Subscription';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import TransactionHistory from './pages/TransactionHistory';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import '@/App.css';

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <Toaster 
          position="top-right" 
          theme="dark"
          toastOptions={{
            style: {
              background: '#0B0C10',
              border: '1px solid #1A1D24',
              color: '#FFFFFF',
            },
          }}
        />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/exchange" element={<Exchange />} />
            <Route path="/mining" element={<Mining />} />
            <Route path="/verify" element={<VerifyCA />} />
            <Route path="/ftccheck" element={<FtcCheck />} />
            <Route path="/ecosystem" element={<EcosystemMonitor />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/transactions" element={<TransactionHistory />} />
          </Routes>
        </BrowserRouter>
      </div>
    </AuthProvider>
  );
}

export default App;
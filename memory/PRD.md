# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Status: ✅ DEPLOYMENT READY

---

## Application Summary

**FutureCoin (FTC)** - Global Web4 Blockchain Platform with Kali-themed dark UI

### Core Features:
1. **FitWallet** - Email/password authentication with session persistence
2. **FtcCheck** - Real-time token scanner with live price fluctuation
3. **Mining** - 3-hour continuous mining with 60-sec auto-transfer to wallet
4. **Exchange** - AI-powered search with live WebSocket prices and charts
5. **Admin Panel** - User management, subscription approval (Fitrudrah/786786/0000)
6. **Subscription System** - 5 tiers (Free to Pro @ $1000)
7. **Transaction History** - View all wallet transactions

---

## Deployment Status

### ✅ Passed Checks:
- Environment variables properly configured
- No hardcoded secrets/URLs
- CORS configured correctly
- Supervisor configuration valid
- No ML/blockchain dependencies blocking deployment
- All APIs responding correctly

### ⚠️ Performance Warnings (Non-Blocking):
- 5 database queries need pagination optimization
- Recommended to add indexes on wallet_address, from_address, to_address

---

## Test Credentials

### Admin Panel
- **Username:** `Fitrudrah`
- **Password:** `786786`
- **Secret Code:** `0000`

### Test User
- **Email:** `nvnv786786@gmail.com`
- **Password:** `786786`

### Fitcoin Token (for FtcCheck testing)
- **Address:** `5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump`
- **Blockchain:** Solana

---

## API Endpoints

### FitWallet
- `POST /api/fitwallet/signup` - Create wallet
- `POST /api/fitwallet/login` - Login
- `GET /api/fitwallet/balance` - Get balance
- `GET /api/fitwallet/transactions` - Transaction history
- `POST /api/fitwallet/send` - Send FTC

### Admin
- `POST /api/admin/login` - Admin login
- `GET /api/admin/stats` - Dashboard stats
- `GET /api/admin/subscriptions/pending` - Pending approvals
- `POST /api/admin/subscriptions/approve/{id}` - Approve subscription

### Subscription
- `GET /api/subscription/plans` - Get 5 plans
- `POST /api/subscription/request` - Request subscription

### FtcCheck
- `POST /api/ftccheck/scan` - Scan token address

### Mining
- `POST /api/mining/claim` - Claim mined FTC

### Exchange
- `WS /api/ws/prices` - Live price WebSocket
- `GET /api/ai/search` - AI smart search

---

## Tech Stack

- **Frontend:** React 18 + Tailwind CSS + Shadcn/UI
- **Backend:** FastAPI + Motor (async MongoDB)
- **Database:** MongoDB
- **APIs:** DexScreener, CoinGecko (for real token data)

---

## Code Architecture

```
/app/
├── backend/
│   ├── server.py              # Main FastAPI app
│   ├── fitwallet_routes.py    # Wallet auth & transactions
│   ├── admin_routes.py        # Admin panel APIs
│   ├── subscription_routes.py # Subscription system
│   ├── rugcheck_service_v2.py # FtcCheck scanner
│   ├── unified_scanner.py     # API-based blockchain scanner
│   ├── blockchain_scanner.py  # DexScreener-based scanner
│   ├── websocket_manager.py   # Live prices with caching
│   └── email_service.py       # Mock OTP service
├── frontend/
│   ├── src/
│   │   ├── context/AuthContext.js  # Session persistence
│   │   ├── pages/
│   │   │   ├── FtcCheck.js         # Real-time token scanner
│   │   │   ├── Mining.js           # 3-hour mining
│   │   │   ├── Exchange.js         # Live prices & charts
│   │   │   ├── AdminLogin.js       # Admin portal
│   │   │   ├── AdminDashboard.js   # Admin management
│   │   │   ├── Subscription.js     # 5-tier plans
│   │   │   └── TransactionHistory.js
│   │   └── components/
│   │       ├── PriceChart.js
│   │       └── LivePricesTicker.js
└── memory/PRD.md
```

---

## Latest Updates (March 22, 2026)

1. ✅ Removed blockchain dependencies for Emergent deployment compatibility
2. ✅ FtcCheck uses DexScreener/CoinGecko APIs for real data
3. ✅ FitWallet authentication fully working
4. ✅ Mining with 3-hour sessions and 60-sec auto-transfer
5. ✅ Admin Panel with subscription approval workflow
6. ✅ All APIs tested and responding

---

## Notes

- **Mock OTPs** - Shown on screen (no email integration)
- **FCOIN blockchain** - Simulated ecosystem
- **Real data** - Solana, ETH, BSC tokens use DexScreener/CoinGecko

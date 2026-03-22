# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Status: COMPLETE ✅

---

## Latest Updates (March 22, 2026)

### New Features Added This Session:

1. **5-Tier Subscription System** ✅
   - Free Trial ($0 / 3 hours)
   - Starter ($50 / 30 days)
   - Basic ($150 / 30 days) - MOST POPULAR
   - Premium ($500 / 30 days)
   - Pro Enterprise ($1000 / 30 days)
   - Manual admin approval via Transaction ID

2. **Admin Panel** ✅
   - Hardcoded credentials: Fitrudrah / 786786 / 0000
   - Dashboard with stats (Users, Subscriptions, Mining Sessions)
   - Pending approval management
   - User management
   - Forgot Password with Mock OTP (shown on screen)

3. **Transaction History Page** ✅
   - View all FTC wallet transactions
   - Filter by type (Sent, Received, Mining)
   - Search by hash, address, memo
   - Stats cards (Total Sent, Received, Transaction count)

4. **Price Charts** ✅
   - Interactive price charts in Exchange
   - 24h, 7d, 30d timeframes
   - High/Low/Avg/Change statistics
   - Click any coin to view chart

5. **Mining Page Optimization** ✅
   - Fixed browser crash issue (memory leak)
   - Proper interval cleanup on unmount
   - Optimized useCallback/useMemo usage
   - 3-hour continuous mining with 60-sec auto-claim

6. **CoinGecko API Caching** ✅
   - 30-second TTL cache
   - Fallback to stale data on errors
   - Adaptive wait time on consecutive errors

7. **Mock OTP System** ✅
   - OTPs shown on screen (no email required)
   - Works for both FitWallet and Admin forgot password

---

## All Features Summary

### Admin Panel (/admin)
- 3-field authentication (username/password/secret code)
- Dashboard with real-time stats
- Subscription approval workflow
- User management

### Subscription Page (/subscription)
- 5 pricing tiers
- Transaction ID submission
- Payment method selection
- Admin approval pending status

### Exchange Page (/exchange)
- AI-powered search with REAL data
- Live prices WebSocket sidebar
- Price charts on coin selection
- Tap to trade → Opens trading platform

### Mining Page (/mining)
- Single tap = Start 3-hour mining
- Auto-claim to FitWallet every 60 sec
- Real-time balance fluctuation
- Optimized performance (no crashes)

### Transaction History (/transactions)
- All FTC wallet transactions
- Mining claims included
- Filter and search
- Copy transaction hash

### FtcCheck Scanner (/ftccheck)
- Chain-specific filtering (Solana/ETH/BSC/Polygon/FCOIN)
- REAL liquidity and volume data
- Trading platform links
- Safety score and risk assessment

### FitWallet
- Session persistence (no logout on refresh)
- Auto-generated FTC addresses
- Send/Receive FTC
- Profile management
- Mock OTP for password reset

---

## Trading Platforms Supported

| Chain | Platforms |
|-------|-----------|
| Solana | Jupiter, Birdeye, DexScreener |
| Ethereum | Uniswap, DexScreener, Etherscan |
| BSC | PancakeSwap, DexScreener, BscScan |
| Polygon | QuickSwap, DexScreener |
| FCOIN | FTC Exchange |

---

## Test Credentials

### Admin Panel
- Username: `Fitrudrah`
- Password: `786786`
- Secret Code: `0000`

### Test User
- Email: `nvnv786786@gmail.com`
- Password: `786786`

---

## API Endpoints

### Admin
```
POST /api/admin/login
POST /api/admin/forgot-password
POST /api/admin/reset-password
GET /api/admin/stats
GET /api/admin/subscriptions/pending
POST /api/admin/subscriptions/approve
GET /api/admin/users
```

### Subscription
```
GET /api/subscription/plans
POST /api/subscription/request
POST /api/subscription/status
GET /api/subscription/my-subscriptions/{email}
```

### FitWallet
```
POST /api/fitwallet/signup
POST /api/fitwallet/login
POST /api/fitwallet/forgot-password (Mock OTP)
POST /api/fitwallet/reset-password
GET /api/fitwallet/balance
GET /api/fitwallet/transactions
POST /api/fitwallet/send
```

### Search & Market
```
GET /api/ai/search?query=pepe
GET /api/market/live
WS /api/ws/prices
```

### FtcCheck
```
POST /api/ftccheck/scan
POST /api/ftccheck/advanced
```

### Mining
```
POST /api/mining/start
POST /api/mining/claim
GET /api/mining/stats
```

---

## Code Architecture

```
/app/
├── backend/
│   ├── server.py                 # Main entry point
│   ├── admin_routes.py           # Admin authentication & management
│   ├── subscription_routes.py    # 5-tier subscription system
│   ├── fitwallet_routes.py       # Wallet operations + transactions
│   ├── email_service.py          # Mock OTP service
│   ├── websocket_manager.py      # Live prices with caching
│   ├── ai_search_service.py      # Real DexScreener/CoinGecko data
│   ├── rugcheck_service_v2.py    # Real liquidity/price data
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js    # Session persistence
│   │   ├── pages/
│   │   │   ├── Subscription.js   # 5-tier plans
│   │   │   ├── AdminLogin.js     # Admin 3-field auth
│   │   │   ├── AdminDashboard.js # Admin management
│   │   │   ├── TransactionHistory.js # Wallet history
│   │   │   ├── Mining.js         # Optimized 3hr mining
│   │   │   ├── FtcCheck.js       # Token scanner
│   │   │   └── Exchange.js       # With price charts
│   │   ├── components/
│   │   │   ├── PriceChart.js     # Interactive charts
│   │   │   ├── AISmartSearch.js
│   │   │   └── LivePricesTicker.js
│   │   └── App.js                # All routes configured
└── memory/
    └── PRD.md
```

---

## Mocked vs Real Data

| Feature | Type |
|---------|------|
| Email OTPs | MOCKED (shown on screen) |
| FCOIN Blockchain | MOCKED (simulated ecosystem) |
| CoinGecko Prices | REAL (with 30s caching) |
| DexScreener Data | REAL |
| Admin Credentials | HARDCODED |

---

## Testing Results (Iteration 3)

- **Backend: 96% (23/24 passed)**
- **Frontend: 100% (all flows working)**
- Minor: CoinGecko timeout on rate limiting (has fallback)
- Minor: Fixed SVG NaN values in PriceChart

---

## Remaining Tasks (P2 - Future)

- [ ] Real email integration (when Resend API key provided)
- [ ] User subscription renewal reminders
- [ ] Admin notification for new subscription requests
- [ ] Detailed price chart with candlesticks

---

## Notes

- FCOIN blockchain is a MOCK ecosystem
- All other chains (Solana, ETH, BSC) use REAL data
- Mock OTPs shown on screen for testing
- Admin credentials are hardcoded as requested

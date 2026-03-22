# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Original Problem Statement
Build a global Web4 Blockchain platform for FutureCoin (FTC) with:
- Real-time mining simulation (3 hours with auto-claim every 60 seconds)
- Token exchange with global crypto access
- AI-detected CA verified search
- Ecosystem integrations (6 partner sites)
- Kali-themed cyberpunk dark UI
- FtcCheck (token risk scanner similar to RugCheck)
- Ecosystem monitor to scrape FTC addresses from partner sites
- FCOIN custom blockchain support
- FitWallet integration (replacing MetaMask with auto-generated FTC addresses, secret keys, OTP-based authentication)

## User's Language Preference
**Hinglish (Hindi written in English script) / Hindi**

---

## What's Been Implemented ✅

### Session: March 22, 2026

**Major Features Completed:**

1. **Session Persistence (Auth Context)** ✅
   - Users remain logged in after page refresh
   - Multi-tab session support
   - Token validation with fallback to cached data

2. **FitWallet Authentication** ✅
   - Auto-generated FTC addresses (format: `FTC` + 40 hex chars)
   - 64-char secret key generation
   - Email + Password + OTP authentication
   - JWT-based session management

3. **AI-Powered Smart Search** ✅
   - CoinGecko integration
   - DexScreener integration
   - FCOIN network search
   - **Known FTC addresses registry** (Solana pump.fun + FCOIN wallets)
   - Real-time AI analysis

4. **Known FTC Addresses Supported:**
   - Solana: `5cKaxcoLhjc5A3gUD9nCFRfm69iMiggTHpafz4Gipump`
   - FCOIN Wallets:
     - `FTC2C1C0984A62F0B89B91A102F287D3A57` (Main Wallet)
     - `FTC6FFD3EF06A3E82679487FB51151E16B1AA` (Treasury)
     - `FTC29D0C14B3B1E39FA53795EE15318338643` (Mining Pool)
   - Block Hashes:
     - `0x8982f34a46594ce3b7f4d5cf34be1df0`
     - `0xd56ba6e512fb4b449b8a949bdc30ce86`
     - `0xba0cb11830b74e9bbf137c90b21f1cfc`

5. **FTC Ecosystem Sites Integrated:**
   - https://solana-fitness.preview.emergentagent.com/
   - https://ftc-wellness.preview.emergentagent.com
   - https://hacker-mine-ftc.emergent.host/
   - https://futurecoin-launch.emergent.host/
   - https://futurecoin-exchange.preview.emergentagent.com/
   - https://hacker-mine-ftc.emergent.host/explorer

6. **FtcCheck Scanner** ✅
   - FCOIN blockchain support (FIXED)
   - Solana, ETH, BSC, Polygon support
   - RugCheck-style risk scoring

7. **Mining System** ✅
   - 3-hour continuous mining sessions
   - Auto-claim to FitWallet every 60 seconds
   - Real-time balance fluctuation
   - Mining power visualization

8. **Live Market Data** ✅
   - WebSocket real-time prices
   - REST API fallback with caching
   - 21+ coins including FTC

---

## API Endpoints

### Authentication
- `POST /api/fitwallet/signup` - Create new FitWallet
- `POST /api/fitwallet/login` - Login with email/password
- `POST /api/fitwallet/forgot-password` - Request OTP
- `POST /api/fitwallet/reset-password` - Reset with OTP
- `GET /api/fitwallet/profile` - Get user profile
- `POST /api/fitwallet/send` - Send FTC to another wallet

### Market Data
- `GET /api/ai/search?query=` - AI-powered search
- `GET /api/market/live` - Live market data (cached)
- `WS /api/ws/prices` - WebSocket real-time prices

### Token Analysis
- `POST /api/ftccheck/scan` - Token scan (supports fcoin, solana, eth, bsc, polygon)

### Mining
- `POST /api/mining/start` - Start mining session
- `POST /api/mining/claim` - Claim mined FTC
- `GET /api/mining/stats` - Get mining statistics

---

## Test Credentials
- Email: `demo@ftcoin.io`
- Password: `demo123456`
- FTC Address: `FTC3DCF87D0FE4AE37A351F5C66D60C9DC3905FCDCC`

---

## Known Limitations / Mocked Features
1. **FCOIN Blockchain** - Fully MOCKED (no real FCOIN network exists)
2. **Email OTP** - Dev mode shows OTP in response (RESEND_API_KEY not configured)
3. **Mining** - Simulated, not actual blockchain mining

---

## Tech Stack
- **Frontend:** React 18, Tailwind CSS, Shadcn/UI, Framer Motion
- **Backend:** FastAPI, Motor (MongoDB async), PyJWT, Bcrypt
- **Database:** MongoDB
- **APIs:** CoinGecko, DexScreener
- **Email:** Resend (when configured)

---

## File Structure
```
/app/
├── backend/
│   ├── server.py              # Main FastAPI app
│   ├── fitwallet_routes.py    # FitWallet auth endpoints
│   ├── fitwallet_service.py   # FitWallet business logic
│   ├── ai_search_service.py   # AI-powered search with known FTC tokens
│   ├── websocket_manager.py   # Real-time prices
│   ├── email_service.py       # Resend email integration
│   ├── rugcheck_service_v2.py # FtcCheck analyzer (FCOIN support)
│   ├── fcoin_blockchain.py    # FCOIN with known addresses
│   └── ecosystem_scanner.py   # Web scraper (6 ecosystem sites)
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js # Session persistence
│   │   ├── components/
│   │   │   ├── FitWalletModal.js
│   │   │   ├── AISmartSearch.js
│   │   │   └── LivePricesTicker.js
│   │   ├── hooks/
│   │   │   └── useLivePrices.js
│   │   └── pages/
│   │       ├── Mining.js      # 3-hour mining with auto-claim
│   │       └── ...
└── memory/
    └── PRD.md
```

---

## Remaining Tasks

### P1 - High Priority
- [ ] Configure RESEND_API_KEY for production email OTP
- [ ] Add more comprehensive error handling

### P2 - Medium Priority
- [ ] Transaction history page
- [ ] FTC price chart with historical data
- [ ] User settings/preferences

### Future / Backlog
- [ ] Real blockchain integration (when FCOIN mainnet launches)
- [ ] Mobile responsive optimizations
- [ ] Multi-language support

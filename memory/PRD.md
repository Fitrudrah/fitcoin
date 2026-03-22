# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Original Problem Statement
Build a global Web4 Blockchain platform for FutureCoin (FTC) with:
- Real-time mining simulation
- Token exchange with global crypto access
- AI-detected CA verified search
- Ecosystem integrations
- Kali-themed cyberpunk dark UI
- FtcCheck (token risk scanner similar to RugCheck)
- Ecosystem monitor to scrape FTC addresses from partner sites
- FCOIN custom blockchain support
- FitWallet integration (replacing MetaMask with auto-generated FTC addresses, secret keys, OTP-based authentication)

## User's Language Preference
**Hinglish (Hindi written in English script) / Hindi**

## Core Requirements
1. **FitWallet Authentication** - Custom wallet replacing MetaMask
   - Auto-generated FTC addresses (format: `FTC` + 40 hex chars)
   - 64-char secret key generation
   - Email + Password + OTP authentication
   - JWT-based session management

2. **AI-Powered Search** - Multi-source blockchain search
   - CoinGecko integration
   - DexScreener integration  
   - FCOIN network search
   - Real-time AI analysis

3. **Live Market Data** - WebSocket real-time prices
   - 10-second price updates
   - REST API fallback
   - Caching for rate limit handling

4. **FtcCheck Scanner** - Token risk analysis
   - Multi-blockchain support (ETH, BSC, Polygon, Solana, FCOIN)
   - RugCheck-style risk scoring
   - Liquidity and holder analysis

5. **Mining Simulation** - FTC token mining
   - Session-based mining
   - Balance tracking
   - Mining statistics

---

## What's Been Implemented ✅

### Session: March 22, 2026

**Backend (FastAPI + MongoDB):**
- [x] FitWallet authentication system (signup, login, forgot-password, OTP)
- [x] Bcrypt password hashing
- [x] JWT token management with secure secrets in .env
- [x] AI Smart Search endpoint (`/api/ai/search`)
- [x] WebSocket real-time prices (`/api/ws/prices`)
- [x] Live market data with caching (`/api/market/live`)
- [x] FtcCheck token scanner (`/api/ftccheck/scan`, `/api/ftccheck/advanced`)
- [x] Ecosystem scanner for FTC addresses
- [x] Email service integration (Resend - ready when API key provided)

**Frontend (React + Tailwind + Shadcn):**
- [x] Kali cyberpunk dark theme
- [x] FitWalletModal component (Login/Signup/Forgot Password)
- [x] AISmartSearch component with multi-source results
- [x] LivePricesTicker component with WebSocket + REST fallback
- [x] Landing Page with FutureCoin branding
- [x] Exchange page with AI-enhanced search
- [x] Dashboard with mining and real-time prices
- [x] FtcCheck scanner page
- [x] Mining page
- [x] Profile page

**Testing Status:**
- Backend: 92% tests passed (23/25)
- Frontend: 95% (all critical flows working)

---

## Known Limitations / Mocked Features
1. **FCOIN Blockchain** - Fully MOCKED (no real FCOIN network exists)
2. **Email OTP** - Dev mode shows OTP in response (RESEND_API_KEY not configured)
3. **Mining** - Simulated, not actual blockchain mining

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
- `GET /api/market/live` - Live market data
- `WS /api/ws/prices` - WebSocket real-time prices
- `GET /api/crypto/search` - Crypto search
- `GET /api/crypto/trending` - Trending coins

### Token Analysis
- `POST /api/ftccheck/scan` - Basic token scan
- `POST /api/ftccheck/advanced` - Advanced RugCheck-style analysis

### Mining
- `POST /api/mining/start` - Start mining session
- `GET /api/mining/stats` - Get mining statistics

---

## Test Credentials
- Email: `demo@ftcoin.io`
- Password: `demo123456`
- FTC Address: `FTC3DCF87D0FE4AE37A351F5C66D60C9DC3905FCDCC`

---

## Next Tasks (P0-P2)

### P0 - Critical
- None currently

### P1 - High Priority
- [ ] Configure RESEND_API_KEY for production email OTP
- [ ] Add more comprehensive error handling for external APIs

### P2 - Medium Priority
- [ ] Add transaction history page
- [ ] Implement FTC price chart with historical data
- [ ] Add user settings/preferences
- [ ] Implement notification system for transactions

### Future / Backlog
- [ ] Real blockchain integration (when FCOIN mainnet launches)
- [ ] Mobile responsive optimizations
- [ ] PWA support
- [ ] Multi-language support
- [ ] Admin dashboard

---

## Tech Stack
- **Frontend:** React 18, Tailwind CSS, Shadcn/UI, Framer Motion, Recharts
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
│   ├── ai_search_service.py   # AI-powered search
│   ├── websocket_manager.py   # Real-time prices
│   ├── email_service.py       # Resend email integration
│   ├── rugcheck_service_v2.py # FtcCheck analyzer
│   ├── advanced_analyzer.py   # Deep token analysis
│   ├── unified_scanner.py     # Multi-blockchain scanner
│   ├── fcoin_blockchain.py    # FCOIN (mocked)
│   └── ecosystem_scanner.py   # Web scraper
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── FitWalletModal.js
│   │   │   ├── AISmartSearch.js
│   │   │   ├── LivePricesTicker.js
│   │   │   └── Navbar.js
│   │   ├── hooks/
│   │   │   └── useLivePrices.js
│   │   ├── pages/
│   │   │   ├── LandingPage.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Exchange.js
│   │   │   ├── Mining.js
│   │   │   ├── FtcCheck.js
│   │   │   └── Profile.js
│   │   └── services/
│   │       ├── api.js
│   │       └── fitwallet.js
└── memory/
    └── PRD.md
```

# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Original Problem Statement
Build a global Web4 Blockchain platform for FutureCoin (FTC) with:
- Real-time mining simulation (3 hours with auto-claim every 60 seconds)
- Token exchange with global crypto access - **REAL DATA ONLY**
- AI-detected CA verified search - **REAL BLOCKCHAIN DATA**
- Ecosystem integrations
- Kali-themed cyberpunk dark UI
- FtcCheck (token risk scanner) - **REAL ANALYTICS**
- FitWallet integration

## User's Language Preference
**Hinglish (Hindi written in English script) / Hindi**

---

## What's Been Implemented ✅

### Session: March 22, 2026

### MAJOR UPDATE: ALL REAL DATA - NO FAKE

**All search and scan features now use REAL blockchain data:**
- CoinGecko API for verified coin data
- DexScreener API for real-time DEX data
- Direct blockchain RPC calls
- NO mocked/fake data returned

---

## Key Features

### 1. Session Persistence ✅
- Users remain logged in after page refresh
- AuthContext manages centralized authentication
- Multi-tab support

### 2. AI-Powered Search (REAL DATA) ✅
- **CoinGecko**: Verified market data
- **DexScreener**: Real-time DEX pairs
- **Direct Lookup**: Contract address → REAL token data
- Supports: Solana, Ethereum, BSC, Polygon

### 3. FtcCheck Token Scanner (REAL DATA) ✅
- Real liquidity analysis
- Real volume and transaction data
- Real price change tracking
- Risk assessment based on REAL metrics
- Supports all major blockchains

### 4. Global Exchange (REAL DATA) ✅
- Real cryptocurrency prices
- Real market cap data
- Real 24h volume
- Real price changes

### 5. Mining System ✅
- 3-hour continuous mining sessions
- Auto-claim to FitWallet every 60 seconds
- Real-time balance fluctuation

---

## API Endpoints

### Search & Market Data (REAL)
- `GET /api/ai/search?query=` - AI search with REAL blockchain data
- `GET /api/market/live` - Live market data from CoinGecko

### Token Analysis (REAL)
- `POST /api/ftccheck/scan` - Token scan with REAL DexScreener data
  - Returns: Real liquidity, real volume, real price, real risk assessment

### Authentication
- `POST /api/fitwallet/signup`
- `POST /api/fitwallet/login`
- `GET /api/fitwallet/profile`

### Mining
- `POST /api/mining/start`
- `POST /api/mining/claim`

---

## Data Sources (ALL REAL)

| Source | Data Type | Verified |
|--------|-----------|----------|
| CoinGecko | Market data, prices, trends | ✅ |
| DexScreener | DEX pairs, liquidity, volume | ✅ |
| Solana RPC | On-chain token data | ✅ |
| Ethereum RPC | ERC-20 token data | ✅ |
| BSC RPC | BEP-20 token data | ✅ |

---

## Test Credentials
- Email: `demo@ftcoin.io`
- Password: `demo123456`

---

## Tech Stack
- **Frontend:** React 18, Tailwind CSS, Shadcn/UI
- **Backend:** FastAPI, Motor (MongoDB), PyJWT
- **APIs:** CoinGecko, DexScreener, Web3.py, Solana.py
- **Database:** MongoDB

---

## Remaining Tasks

### P1 - High Priority
- [ ] Configure RESEND_API_KEY for email OTP

### P2 - Medium Priority
- [ ] Transaction history page
- [ ] Price charts with historical data

### Future
- [ ] Mobile responsive optimizations
- [ ] Multi-language support

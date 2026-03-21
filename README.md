# FutureCoin (FTC) - Global Blockchain Exchange Platform

## Overview
FutureCoin is a comprehensive Web4 blockchain platform featuring real-time cryptocurrency trading, mining, and AI-powered contract verification. Built with a Kali dark theme aesthetic and designed for the next generation of blockchain technology.

## Features

### 🌐 Global Crypto Search
- Search and explore **all blockchain assets since 2009**
- Real-time price data from CoinGecko API
- Market cap, volume, and 24h price changes
- Support for 1000+ cryptocurrencies

### ⚡ Real-Time FTC Mining
- Instant tap-to-mine functionality
- Mining power tracking (MH/s)
- Session-based rewards
- Automatic FTC balance updates

### 🛡️ AI-Powered Contract Verification
- Verify smart contract addresses across multiple blockchains
- AI-based risk scoring (0-100)
- Contract age, transaction count, and holder analytics
- Support for Ethereum, BSC, Polygon, Solana, Avalanche

### 🔐 Wallet Integration
- MetaMask wallet connection
- Challenge-response authentication
- JWT token-based security
- Balance tracking for FTC, ETH, SOL

### 📊 Dashboard
- Real-time portfolio tracking
- Mining statistics
- Recent transactions
- Trending cryptocurrencies

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **MongoDB** - Database for transactions and mining sessions
- **Web3.py** - Ethereum blockchain interaction
- **PyCoingecko** - Real-time crypto price data
- **JWT** - Secure authentication

### Frontend
- **React 19** - UI framework
- **Tailwind CSS** - Styling with custom Kali theme
- **Ethers.js** - Web3 wallet integration
- **Framer Motion** - Smooth animations
- **Shadcn/UI** - Component library
- **Lucide React** - Icon system

## Design System

### Color Palette (Kali Theme)
- **Background**: `#030303` (Deep void black)
- **Surface**: `#0B0C10` (Tinted grey)
- **Primary**: `#00E5FF` (Volt Cyan)
- **Accent**: `#00FF41` (Terminal Green)
- **Secondary**: `#B026FF` (Neon Purple)

### Typography
- **Headings**: Unbounded (Futuristic, bold)
- **Body**: Outfit (Clean, readable)
- **Code/Data**: JetBrains Mono (Monospace for crypto data)

## API Endpoints

### Authentication
- `POST /api/auth/challenge` - Request wallet signature challenge
- `POST /api/auth/verify` - Verify signature and get JWT token

### Crypto Data
- `GET /api/crypto/search?query={term}&limit={n}` - Search cryptocurrencies
- `GET /api/crypto/trending` - Get trending coins
- `GET /api/crypto/price/{coin_id}` - Get specific coin price
- `GET /api/crypto/global` - Global market data

### Mining
- `POST /api/mining/start` - Start mining session (requires auth)
- `GET /api/mining/stats` - Get mining statistics (requires auth)

### Verification
- `POST /api/verify/contract` - Verify contract address
  ```json
  {
    "contract_address": "0x...",
    "blockchain": "ethereum"
  }
  ```

### Wallet
- `GET /api/wallet/balance` - Get wallet balances (requires auth)

## Ecosystem Integrations

The platform integrates with multiple FTC ecosystem applications:
- Solana Fitness
- FTC Wellness
- Future Trade
- Hacker Mine FTC
- Futurecoin Launch

## Security Features

- ✅ Challenge-response wallet authentication
- ✅ JWT token-based API security
- ✅ No private keys stored
- ✅ CORS protection
- ✅ AI-powered contract verification
- ✅ MongoDB injection prevention

## License
MIT

---

**Built with ❤️ for the Web4 blockchain revolution**

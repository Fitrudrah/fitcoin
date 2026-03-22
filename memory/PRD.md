# FutureCoin (FTC) Web4 Blockchain Platform - PRD

## Status: COMPLETE ✅

---

## Latest Updates (March 22, 2026)

### New Features Added:

1. **Trading Platform Redirect Links** ✅
   - Tap on search result → Opens trading platform
   - Supported platforms by chain:
     - Solana: Jupiter, Birdeye, DexScreener
     - Ethereum: Uniswap, DexScreener, Etherscan
     - BSC: PancakeSwap, DexScreener, BscScan
     - Polygon: QuickSwap, DexScreener

2. **Double Tap for Details** ✅
   - Single tap = Open trading platform
   - Double tap = Show token details modal

3. **Mining Single Tap = 3 Hour Continuous** ✅
   - Single tap starts 3-hour mining
   - No need to tap again
   - Auto-transfer to FitWallet every 60 seconds
   - FTC available for Send/Receive/Exchange

4. **FtcCheck Trading Links** ✅
   - After scan, shows trading platform buttons
   - Direct links to Uniswap, DexScreener, Etherscan (by chain)

---

## All Features Summary

### Exchange Page
- AI-powered search with REAL data
- Tap to trade → Opens trading platform
- Double-tap for more details
- Live prices sidebar (WebSocket)

### Mining Page
- Single tap = Start 3-hour mining
- Auto-claim to FitWallet every 60 sec
- Real-time balance fluctuation
- FTC transferable for Send/Receive/Exchange

### FtcCheck Scanner
- Chain-specific filtering (Solana/ETH/BSC/Polygon/FCOIN)
- REAL liquidity and volume data
- Trading platform links (Uniswap, Jupiter, DexScreener, etc.)
- Safety score and risk assessment

### FitWallet
- Session persistence (no logout on refresh)
- Auto-generated FTC addresses
- Send/Receive FTC
- Profile management

---

## Trading Platforms Supported

| Chain | Platforms |
|-------|-----------|
| Solana | 🪐 Jupiter, 🦅 Birdeye, 📊 DexScreener |
| Ethereum | 🦄 Uniswap, 📊 DexScreener, 🔍 Etherscan |
| BSC | 🥞 PancakeSwap, 📊 DexScreener, 🔍 BscScan |
| Polygon | ⚡ QuickSwap, 📊 DexScreener |
| FCOIN | 💎 FTC Exchange |

---

## Test Credentials
- Email: `demo@ftcoin.io`
- Password: `demo123456`

---

## API Endpoints

### Search (with trading links)
```
GET /api/ai/search?query=pepe
→ Returns results with chain info for trading link generation
```

### FtcCheck (with real data)
```
POST /api/ftccheck/scan
{
  "contract_address": "0x6982508145454Ce...",
  "blockchain": "ethereum"
}
→ Returns: token info, liquidity ($26M), risk assessment
```

### Mining
```
POST /api/mining/claim { "amount": 0.0123 }
→ Auto-transfers FTC to FitWallet
```

---

## Remaining Tasks (P2)
- [ ] Configure RESEND_API_KEY for email OTP
- [ ] Add CoinGecko request caching

---

## Notes
- FCOIN blockchain is MOCKED (custom ecosystem)
- All other chains return REAL data from DexScreener
- Trading links open in new tab

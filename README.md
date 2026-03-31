# Wallet Watcher Bot

Telegram bot untuk monitor wallet crypto. Dapat notifikasi real-time kalau ada transaksi masuk/keluar.

## Features

- `/watch <address>` - Monitor wallet address
- `/unwatch <address>` - Stop monitoring
- `/list` - Lihat semua watched wallets
- `/balance <address>` - Cek balance ETH
- Multi-chain support (ETH, BSC, Polygon)

## Setup

1. Copy `.env.example` ke `.env` dan isi:
```
BOT_TOKEN=your_telegram_bot_token
ETH_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
```

2. Install dependencies:
```bash
npm install
```

3. Run:
```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Mulai bot |
| `/watch 0x123...` | Monitor wallet |
| `/unwatch 0x123...` | Stop monitoring |
| `/list` | Lihat watched wallets |
| `/balance 0x123...` | Cek ETH balance |

## RPC Providers

- [Alchemy](https://alchemy.com) (Recommended)
- [Infura](https://infura.io)
- [QuickNode](https://quicknode.com)

## License

MIT

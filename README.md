# 🔨 AuctionHub - Real-Time Auction Platform

A production-grade full-stack auction platform with real-time bidding powered by WebSockets.

## 🚀 Features

- **Real-Time Bidding** - WebSocket-powered live bid updates
- **Secure Auth** - JWT + bcrypt password hashing
- **Live Countdowns** - Synchronized auction timers
- **Production Ready** - Docker, rate limiting, logging

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Socket.io-client |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt |
| Deployment | Docker, Nginx, PM2 |

## 📦 Quick Start

### Development

```bash
# Terminal 1: Start MongoDB
mongod

# Terminal 2: Backend
cd server
cp .env.example .env
npm install
npm run dev

# Terminal 3: Frontend
cd client
npm install
npm run dev
```

### Production (Docker)

```bash
# Create .env file with production values
cp server/.env.example .env

# Build and start
docker-compose up -d

# View logs
docker-compose logs -f
```

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | development |
| `PORT` | Server port | 5000 |
| `MONGODB_URI` | MongoDB connection | localhost:27017 |
| `JWT_SECRET` | JWT signing key | **Required** |
| `JWT_EXPIRES_IN` | Token expiry | 7d |
| `CORS_ORIGINS` | Allowed origins | localhost |

## 📁 Project Structure

```
├── server/
│   ├── config/          # DB & env config
│   ├── middleware/      # Auth, validation, rate limiting
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API endpoints
│   ├── socket/          # WebSocket handlers
│   ├── services/        # Timer service
│   ├── utils/           # Logger
│   └── server.js        # Entry point
│
├── client/
│   └── src/
│       ├── components/  # UI components
│       ├── context/     # Auth & Socket providers
│       └── pages/       # Route pages
│
├── docker-compose.yml   # Container orchestration
└── ecosystem.config.js  # PM2 configuration
```

## 🔒 Security Features

- Helmet security headers
- Rate limiting (API, Auth, Bidding)
- Input validation & sanitization
- JWT token authentication
- CORS protection
- Graceful shutdown handling

## 📝 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auctions` | List auctions |
| GET | `/api/auctions/:id` | Get auction |
| POST | `/api/auctions` | Create auction |
| GET | `/api/health` | Health check |

## 🔌 WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `join_auction` | Client → Server | Join auction room |
| `place_bid` | Client → Server | Submit bid |
| `new_bid` | Server → Client | Bid broadcast |
| `timer_update` | Server → Client | Countdown sync |
| `auction_closed` | Server → Client | Auction ended |

## 📄 License

MIT

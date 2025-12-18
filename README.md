# 🔨 AuctionHub - Real-Time Auction Platform

<div align="center">

![AuctionHub](docs/images/home_page.png)

**A production-grade full-stack auction platform with real-time bidding powered by WebSockets.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6+-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-Realtime-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com/)

</div>

---

## 📑 Table of Contents

- [Features](#-features)
- [UI Showcase](#-ui-showcase)
- [Tech Stack](#-tech-stack)
- [Architecture Overview](#-architecture-overview)
- [Security Architecture](#-security-architecture)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [WebSocket Events](#-websocket-events)
- [Implementation Walkthrough](#-implementation-walkthrough)
- [Deployment](#-deployment)
- [License](#-license)

---

## 🚀 Features

### Core Features
- **⚡ Real-Time Bidding** - WebSocket-powered live bid updates with instant synchronization
- **🔐 Secure Authentication** - JWT tokens + bcrypt password hashing (12 rounds)
- **⏱️ Live Countdowns** - Server-synchronized auction timers ensuring fair bidding
- **📊 User Profiles** - Comprehensive stats, ratings, trust scores, and badges
- **🏆 Rating System** - Buyer/seller ratings with trust score calculation

### Advanced Features
- **🛡️ Trust Score System** - Dynamic trust scoring based on user behavior
- **🏅 Badge System** - Achievements: verified_seller, top_rated, power_bidder, trusted
- **⚠️ Fraud Detection** - Risk signal tracking for suspicious activity
- **🚫 Ban System** - Automated and manual ban capabilities with history
- **💳 Payment Tracking** - Auction payment status and deadline management

### Production Ready
- **🐳 Docker Support** - Full containerization with docker-compose
- **🔄 Rate Limiting** - Multi-tier rate limiting (API, Auth, Bidding)
- **📝 Structured Logging** - Winston-based logging with log rotation
- **🔒 Security Headers** - Helmet.js security middleware
- **⚡ Compression** - Gzip compression for responses

---

## 🖼️ UI Showcase

### Home Page
The landing page features an engaging hero section with clear call-to-action buttons and highlights the platform's key features.

![Home Page](docs/images/home_page.png)

### Feature Highlights
Key platform features including real-time bidding, secure authentication, and live countdown timers.

![Features](docs/images/home_features.png)

### Auction Dashboard
Browse active auctions with live countdown timers, current bid amounts, and quick access to bidding.

![Dashboard](docs/images/dashboard.png)

### Live Auction
Real-time bidding interface with synchronized countdown, bid history, and seller information panel.

![Live Auction](docs/images/live_auction.png)

### Create Auction
Intuitive auction creation form with title, description, starting price, and duration settings.

![Create Auction](docs/images/create_auction.png)

### User Profile
Comprehensive user dashboard showing trust score, statistics, badges, and auction history.

![Profile](docs/images/profile.png)

### Authentication

<details>
<summary>Click to view Login & Signup screens</summary>

#### Login Page
![Login](docs/images/login.png)

#### Signup Page
![Signup](docs/images/signup.png)

</details>

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React 18, Vite | Modern UI with hot reload |
| **Styling** | CSS3 Custom Properties | Dark theme, responsive design |
| **State** | React Context API | Auth & Socket state management |
| **Real-time** | Socket.io-client | WebSocket communication |
| **Backend** | Node.js, Express | RESTful API server |
| **WebSocket** | Socket.io | Real-time bid synchronization |
| **Database** | MongoDB + Mongoose | Document database with ODM |
| **Auth** | JWT + bcrypt | Token-based authentication |
| **Security** | Helmet, CORS, Rate Limiting | Production-grade security |
| **Deployment** | Docker, Nginx, PM2 | Container orchestration |

---

## 🏗️ Architecture Overview

### System Architecture

```mermaid
flowchart TB
    subgraph Client["🌐 Client Layer"]
        Browser["React 18 SPA"]
        SocketClient["Socket.io Client"]
    end

    subgraph Gateway["🚪 Gateway Layer"]
        Nginx["Nginx Reverse Proxy"]
    end

    subgraph Server["⚙️ Application Layer"]
        Express["Express.js Server"]
        SocketServer["Socket.io Server"]
        TimerService["Timer Service"]
    end

    subgraph Data["💾 Data Layer"]
        MongoDB[(MongoDB)]
        Redis[(Redis Cache)]
    end

    Browser -->|HTTP/HTTPS| Nginx
    SocketClient -->|WebSocket| Nginx
    Nginx -->|Proxy| Express
    Nginx -->|Proxy| SocketServer
    Express -->|CRUD| MongoDB
    SocketServer -->|Pub/Sub| Redis
    TimerService -->|Updates| SocketServer
    TimerService -->|Queries| MongoDB
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    participant WS as WebSocket
    participant DB as MongoDB
    participant TS as Timer Service

    Note over C,TS: User Places a Bid
    
    C->>S: POST /api/auctions/:id/bid
    S->>S: Validate JWT Token
    S->>S: Check Rate Limit
    S->>DB: Validate Auction Status
    S->>DB: Create Bid Record
    S->>DB: Update Auction Price
    S-->>C: 200 OK (Bid Placed)
    
    S->>WS: Emit 'new_bid' Event
    WS-->>C: Broadcast to All Clients
    
    Note over TS,WS: Timer Countdown
    
    loop Every Second
        TS->>WS: Emit 'timer_update'
        WS-->>C: Broadcast Timer
    end
    
    TS->>DB: Check Expired Auctions
    TS->>DB: Close Expired Auction
    TS->>WS: Emit 'auction_closed'
    WS-->>C: Broadcast Closure
```

### Component Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend Components"]
        direction TB
        App["App.jsx"]
        Auth["AuthContext"]
        Socket["SocketContext"]
        
        subgraph Pages
            Home["Home"]
            Dashboard["Dashboard"]
            LiveAuction["LiveAuction"]
            CreateAuction["CreateAuction"]
            Profile["Profile"]
            Login["Login"]
            Signup["Signup"]
        end
        
        subgraph Components
            Navbar["Navbar"]
            AuctionCard["AuctionCard"]
            RatingModal["RatingModal"]
            TrustBadges["TrustBadges"]
        end
    end
    
    App --> Auth
    App --> Socket
    Auth --> Pages
    Socket --> Pages
    Pages --> Components
```

---

## 🔒 Security Architecture

### Security Layers

```mermaid
flowchart TB
    subgraph External["🌍 External"]
        User["User Request"]
    end

    subgraph Security["🛡️ Security Layers"]
        direction TB
        L1["Layer 1: Nginx<br/>TLS/SSL, DDoS Protection"]
        L2["Layer 2: Helmet.js<br/>Security Headers"]
        L3["Layer 3: CORS<br/>Origin Validation"]
        L4["Layer 4: Rate Limiting<br/>Request Throttling"]
        L5["Layer 5: JWT Auth<br/>Token Validation"]
        L6["Layer 6: Input Validation<br/>Sanitization"]
    end

    subgraph Protected["✅ Protected Resources"]
        API["API Endpoints"]
        WebSocket["WebSocket"]
        Database["MongoDB"]
    end

    User --> L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> API
    L5 --> WebSocket
    API --> Database
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant S as Server
    participant DB as Database

    Note over U,DB: Registration Flow
    U->>C: Fill signup form
    C->>S: POST /api/auth/signup
    S->>S: Validate input
    S->>S: Hash password (bcrypt 12 rounds)
    S->>DB: Create user document
    S->>S: Generate JWT token
    S-->>C: Return token + user data
    C->>C: Store token in localStorage

    Note over U,DB: Login Flow
    U->>C: Enter credentials
    C->>S: POST /api/auth/login
    S->>DB: Find user by email
    S->>S: Compare password hash
    S->>S: Generate JWT token
    S-->>C: Return token + user data
    C->>C: Store token in localStorage

    Note over U,DB: Protected Request
    C->>S: GET /api/auctions (+ Bearer token)
    S->>S: Verify JWT signature
    S->>S: Check token expiry
    S->>DB: Fetch user data
    S-->>C: Return protected resource
```

### Rate Limiting Strategy

```mermaid
flowchart LR
    subgraph Limiters["Rate Limiters"]
        API["API Limiter<br/>100 req/15min"]
        Auth["Auth Limiter<br/>10 req/15min"]
        Bid["Bid Limiter<br/>3 req/sec"]
        Create["Create Auction<br/>10 req/hour"]
    end

    subgraph Routes["Protected Routes"]
        R1["/api/*"]
        R2["/api/auth/*"]
        R3["/api/auctions/:id/bid"]
        R4["/api/auctions (POST)"]
    end

    API --> R1
    Auth --> R2
    Bid --> R3
    Create --> R4
```

### Trust Score System

```mermaid
flowchart TB
    subgraph Positive["✅ Positive Factors"]
        E["Email Verified (+10)"]
        P["Phone Verified (+15)"]
        I["Identity Verified (+20)"]
        R["High Ratings (+15 max)"]
        A["Account Age (+10 max)"]
    end

    subgraph Negative["❌ Negative Factors"]
        IP["Same IP Bidding (-10/incident)"]
        V["Bid Velocity Anomalies (-5/incident)"]
        C["Auction Cancellations (-3/incident)"]
        Rep["Reports (-8/incident)"]
    end

    subgraph Score["🎯 Trust Score"]
        Base["Base Score: 50"]
        Final["Final Score: 0-100"]
    end

    Positive --> Base
    Negative --> Base
    Base --> Final
```

---

## 📦 Quick Start

### Prerequisites

- Node.js 18+ 
- MongoDB 6+
- npm or yarn

### Development Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/auction-platform.git
cd auction-platform

# Terminal 1: Start MongoDB
mongod

# Terminal 2: Backend Server
cd server
cp .env.example .env
npm install
npm run dev

# Terminal 3: Frontend Client
cd client
npm install
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/api/health

### Production (Docker)

```bash
# Create production environment file
cp server/.env.example .env
# Edit .env with production values

# Build and start containers
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

---

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/auction-platform` |
| `JWT_SECRET` | Secret key for JWT signing | **Required** |
| `JWT_EXPIRES_IN` | Token expiration time | `7d` |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:5173` |

### Example `.env` File

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/auction-platform
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## 📁 Project Structure

```
auction-platform/
├── 📁 server/                    # Backend application
│   ├── 📁 config/                # Configuration files
│   │   ├── db.js                 # MongoDB connection
│   │   └── validateEnv.js        # Environment validation
│   ├── 📁 middleware/            # Express middleware
│   │   ├── auth.js               # JWT authentication
│   │   ├── errorHandler.js       # Error handling
│   │   ├── rateLimiter.js        # Rate limiting
│   │   └── validation.js         # Input validation
│   ├── 📁 models/                # Mongoose schemas
│   │   ├── User.js               # User model (profiles, stats, trust)
│   │   ├── Auction.js            # Auction model
│   │   ├── Bid.js                # Bid model
│   │   └── Rating.js             # Rating model
│   ├── 📁 routes/                # API routes
│   │   ├── auth.js               # Authentication routes
│   │   ├── auctions.js           # Auction CRUD + bidding
│   │   └── profile.js            # User profile routes
│   ├── 📁 socket/                # WebSocket handlers
│   │   └── handlers.js           # Socket.io event handlers
│   ├── 📁 services/              # Business logic services
│   │   └── timerService.js       # Auction timer management
│   ├── 📁 utils/                 # Utility functions
│   │   └── logger.js             # Winston logger
│   ├── server.js                 # Application entry point
│   ├── Dockerfile                # Docker configuration
│   └── package.json              # Dependencies
│
├── 📁 client/                    # Frontend application
│   ├── 📁 src/
│   │   ├── 📁 components/        # Reusable UI components
│   │   │   ├── Navbar.jsx        # Navigation bar
│   │   │   ├── AuctionCard.jsx   # Auction display card
│   │   │   ├── RatingModal.jsx   # Rating submission modal
│   │   │   └── TrustBadges.jsx   # User trust badges
│   │   ├── 📁 context/           # React Context providers
│   │   │   ├── AuthContext.jsx   # Authentication state
│   │   │   └── SocketContext.jsx # WebSocket connection
│   │   ├── 📁 pages/             # Route pages
│   │   │   ├── Home.jsx          # Landing page
│   │   │   ├── Dashboard.jsx     # Auction listing
│   │   │   ├── LiveAuction.jsx   # Real-time bidding
│   │   │   ├── CreateAuction.jsx # Auction creation
│   │   │   ├── Profile.jsx       # User profile
│   │   │   ├── Login.jsx         # Login form
│   │   │   └── Signup.jsx        # Registration form
│   │   ├── App.jsx               # Root component
│   │   ├── main.jsx              # Entry point
│   │   └── index.css             # Global styles
│   └── package.json              # Dependencies
│
├── 📁 docs/                      # Documentation
│   └── 📁 images/                # UI screenshots
│
├── docker-compose.yml            # Container orchestration
├── ecosystem.config.js           # PM2 configuration
└── README.md                     # This file
```

---

## 📝 API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/signup` | Register new user | ❌ |
| `POST` | `/api/auth/login` | User login | ❌ |
| `GET` | `/api/auth/me` | Get current user | ✅ |

### Auctions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/auctions` | List auctions | ❌ |
| `GET` | `/api/auctions/:id` | Get auction details | ❌ |
| `POST` | `/api/auctions` | Create auction | ✅ |
| `POST` | `/api/auctions/:id/bid` | Place bid | ✅ |

### Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/users/:id` | Get user profile | ❌ |
| `PUT` | `/api/users/:id` | Update profile | ✅ |
| `GET` | `/api/users/:id/history` | Get auction history | ❌ |
| `POST` | `/api/users/:id/ratings` | Submit rating | ✅ |

### System

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/health` | Health check | ❌ |

---

## 🔌 WebSocket Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_auction` | `{ auctionId }` | Join auction room for updates |
| `leave_auction` | `{ auctionId }` | Leave auction room |
| `place_bid` | `{ auctionId, amount }` | Submit a bid |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `new_bid` | `{ bid, currentPrice, highestBidder, bidCount }` | New bid placed |
| `timer_update` | `{ auctionId, timeRemaining }` | Countdown sync |
| `auction_closed` | `{ auctionId, winner, finalPrice }` | Auction ended |
| `bid_error` | `{ message }` | Bid validation error |

---

## 📖 Implementation Walkthrough

### 1. Authentication System

The authentication system uses JWT tokens with bcrypt password hashing:

```javascript
// Password hashing (12 rounds for security)
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// JWT token generation
const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
});
```

### 2. Real-Time Bidding

WebSocket integration enables instant bid updates:

```javascript
// Server-side bid broadcast
socket.on('place_bid', async (data) => {
    const bid = await Bid.create({ auction: data.auctionId, amount: data.amount });
    io.to(`auction:${data.auctionId}`).emit('new_bid', {
        bid,
        currentPrice: auction.currentPrice,
        highestBidder: user.username
    });
});
```

### 3. Timer Service

Server-synchronized countdowns ensure fair bidding:

```javascript
class TimerService {
    start() {
        this.interval = setInterval(() => {
            this.checkAuctions();
            this.broadcastTimers();
        }, 1000);
    }
}
```

### 4. Trust Score Calculation

Dynamic trust scoring based on user behavior:

```javascript
userSchema.methods.recalculateTrustScore = function() {
    let score = 50; // Base score
    
    // Positive factors
    if (this.verification.email) score += 10;
    if (this.verification.phone) score += 15;
    if (this.verification.identity) score += 20;
    
    // Rating factor (up to +15)
    score += (this.overallRating / 5) * 15;
    
    // Negative factors
    score -= this.riskSignals.sameIpBidding * 10;
    score -= this.riskSignals.reportedCount * 8;
    
    return Math.max(0, Math.min(100, score));
};
```

---

## 🚀 Deployment

### Docker Deployment

```yaml
# docker-compose.yml excerpt
services:
  backend:
    build: ./server
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongo:27017/auction
    depends_on:
      - mongo

  frontend:
    build: ./client
    ports:
      - "80:80"

  mongo:
    image: mongo:6
    volumes:
      - mongo-data:/data/db
```

### PM2 Production

```javascript
// ecosystem.config.js
module.exports = {
    apps: [{
        name: 'auction-api',
        script: './server.js',
        instances: 'max',
        exec_mode: 'cluster',
        env_production: {
            NODE_ENV: 'production'
        }
    }]
};
```

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ for the auction community**

[⬆ Back to Top](#-auctionhub---real-time-auction-platform)

</div>

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

// Utils and Config
const logger = require('./utils/logger');
const validateEnv = require('./config/validateEnv');
const connectDB = require('./config/db');

// Middleware
const { socketAuth } = require('./middleware/auth');
const { apiLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Routes
const authRoutes = require('./routes/auth');
const auctionRoutes = require('./routes/auctions');
const profileRoutes = require('./routes/profile');

// Socket handlers
const setupSocketHandlers = require('./socket/handlers');
const TimerService = require('./services/timerService');

// Validate environment variables
let config;
try {
    config = validateEnv();
} catch (error) {
    logger.error(error.message);
    process.exit(1);
}

// Connect to MongoDB
connectDB();

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
    cors: {
        origin: config.corsOrigins,
        methods: ['GET', 'POST'],
        credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
});

// Security middleware
app.use(helmet({
    contentSecurityPolicy: config.isProduction ? undefined : false,
    crossOriginEmbedderPolicy: false
}));

// Compression
app.use(compression());

// CORS
app.use(cors({
    origin: config.corsOrigins,
    credentials: true
}));

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// HTTP request logging
if (config.isDevelopment) {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined', { stream: logger.stream }));
}

// Rate limiting
app.use('/api', apiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/users', profileRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: config.nodeEnv,
        uptime: process.uptime()
    });
});

// Handle 404
app.use(notFound);

// Error handling middleware (must be last)
app.use(errorHandler);

// Socket.io authentication middleware
io.use(socketAuth);

// Setup socket handlers
setupSocketHandlers(io);

// Start timer service
const timerService = new TimerService(io);
timerService.start();

// Graceful shutdown handler
const gracefulShutdown = (signal) => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    timerService.stop();

    server.close(() => {
        logger.info('HTTP server closed');

        // Close database connection
        require('mongoose').connection.close(false, () => {
            logger.info('MongoDB connection closed');
            process.exit(0);
        });
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
    }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start server
server.listen(config.port, () => {
    logger.info(`
  🚀 Auction Platform Server Running!
  
  - Environment: ${config.nodeEnv}
  - HTTP:        http://localhost:${config.port}
  - WebSocket:   ws://localhost:${config.port}
  - Health:      http://localhost:${config.port}/api/health
  `);
});

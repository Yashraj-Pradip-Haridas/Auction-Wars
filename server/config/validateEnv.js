const requiredEnvVars = [
    'MONGODB_URI',
    'JWT_SECRET'
];

const validateEnv = () => {
    const missing = [];

    for (const envVar of requiredEnvVars) {
        if (!process.env[envVar]) {
            missing.push(envVar);
        }
    }

    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    // Validate JWT_SECRET length
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
        console.warn('WARNING: JWT_SECRET should be at least 32 characters for security');
    }

    // Set defaults
    process.env.NODE_ENV = process.env.NODE_ENV || 'development';
    process.env.PORT = process.env.PORT || '5000';
    process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
    process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'info';
    process.env.CORS_ORIGINS = process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000';

    return {
        nodeEnv: process.env.NODE_ENV,
        port: parseInt(process.env.PORT, 10),
        mongoUri: process.env.MONGODB_URI,
        jwtSecret: process.env.JWT_SECRET,
        jwtExpiresIn: process.env.JWT_EXPIRES_IN,
        logLevel: process.env.LOG_LEVEL,
        corsOrigins: process.env.CORS_ORIGINS.split(',').map(origin => origin.trim()),
        isProduction: process.env.NODE_ENV === 'production',
        isDevelopment: process.env.NODE_ENV === 'development'
    };
};

module.exports = validateEnv;


const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');

const app = express();

app.set('trust proxy', 1);

// Frontend URLs
const CLIENT_URL = (process.env.CLIENT_URL || '').trim();

const allowedOrigins = [
    'http://localhost:5173',
    ...CLIENT_URL.split(',')
        .map(url => url.trim().replace(/\/+$/, ''))
        .filter(Boolean)
];

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// CORS configuration
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests without Origin
        if (!origin) {
            return callback(null, true);
        }

        const normalizedOrigin = origin.replace(/\/+$/, '');

        if (allowedOrigins.includes(normalizedOrigin)) {
            return callback(null, true);
        }

        console.error('Blocked CORS origin:', origin);

        return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Handle preflight requests
app.options(/.*/, cors({
    origin: allowedOrigins,
    credentials: true
}));

// Root API response
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'CampusTrace API is running'
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'CampusTrace backend is running',
        frontend: CLIENT_URL,
        timestamp: new Date().toISOString()
    });
});

// API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/lost', require('./routes/lostItemRoutes'));
app.use('/api/found', require('./routes/foundItemRoutes'));
app.use('/api/claims', require('./routes/claimRoutes'));

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found',
        requestedUrl: req.originalUrl
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Backend error:', err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// MongoDB connection caching
let dbPromise = null;

async function initializeDB() {
    if (!dbPromise) {
        dbPromise = connectDB(process.env.MONGODB_URI)
            .catch(error => {
                dbPromise = null;
                throw error;
            });
    }

    return dbPromise;
}

// Vercel serverless handler
async function handler(req, res) {
    try {
        await initializeDB();
        return app(req, res);
    } catch (error) {
        console.error('Database connection error:', error);

        return res.status(500).json({
            success: false,
            message: 'Database connection failed'
        });
    }
}

module.exports = handler;

// Local development
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    initializeDB()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`CampusTrace running at http://localhost:${PORT}`);
            });
        })
        .catch(error => {
            console.error(error);
            process.exit(1);
        });
}

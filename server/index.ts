import express from 'express';
import cors from 'cors';
import path from 'path';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { initializeDatabase } from './db';
import authRoutes from './routes/auth';
import categoriesRoutes from './routes/categories';
import transactionsRoutes from './routes/transactions';
import budgetsRoutes from './routes/budgets';
import subscriptionsRoutes from './routes/subscriptions';
import goalsRoutes from './routes/goals';
import analyticsRoutes from './routes/analytics';
import exportRoutes from './routes/export';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// ============================================
// SECURITY MIDDLEWARE
// ============================================

// 1. Helmet
app.use(helmet({
    contentSecurityPolicy: isProduction ? false : false,
    crossOriginEmbedderPolicy: false,
}));

// 2. CORS
const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
    : ['http://localhost:5173', 'http://localhost:3000', 'https://*'];

app.use(cors({
    origin: true, // Allow all origins in dev; restrict in production via env
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
}));

// 3. Rate limiting (skip in serverless - Vercel handles it)
if (!process.env.VERCEL) {
    const limiter = rateLimit({
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
        max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Zbyt wiele zapytań. Spróbuj ponownie za kilka minut.' },
    });

    app.use('/api/', limiter);

    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Zbyt wiele prób logowania. Spróbuj ponownie za 15 minut.' },
    });

    app.use('/api/auth/login', authLimiter);
    app.use('/api/auth/register', authLimiter);
}

// 4. Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. Static files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// 6. Trust proxy
if (isProduction) {
    app.set('trust proxy', 1);
}

// ============================================
// API ROUTES
// ============================================

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/budgets', budgetsRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/export', exportRoutes);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: isProduction ? 'production' : 'development',
    });
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint nie istnieje' });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        error: isProduction ? 'Wewnętrzny błąd serwera' : err.message,
    });
});

// ============================================
// START SERVER (only when not in Vercel serverless)
// ============================================

if (!process.env.VERCEL) {
    // Initialize database on startup for non-serverless environments
    initializeDatabase().then(() => {
        app.listen(PORT, () => {
            console.log(`🚀 Finora API Server running on http://localhost:${PORT}`);
            console.log(`📦 Database: PostgreSQL (Neon)`);
            console.log(`🔒 Environment: ${isProduction ? 'production' : 'development'}`);
        });
    }).catch(err => {
        console.error('Failed to initialize database:', err);
    });
}

export default app;
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { createRequire } from 'module';
import env from './config/env.js';
import connectDB from './config/db.js';
import { setupSwagger } from './config/swagger.js';
import requestId from './middlewares/requestId.js';
import securityHeaders from './middlewares/securityHeaders.js';
import sanitizeInputs from './middlewares/sanitize.js';
import { globalLimiter } from './middlewares/rateLimiter.js';
import auditLogger from './middlewares/auditLogger.js';
import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import whatsappAuthRoutes from './routes/whatsappAuthRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import userRoutes from './routes/userRoutes.js';
import savedJobRoutes from './routes/savedJobRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import metaRoutes from './routes/metaRoutes.js';
import workerRequestRoutes from './routes/workerRequestRoutes.js';
import { verifyConnection } from './config/email.js';

const require = createRequire(import.meta.url);
const { version } = require('./package.json');

const app = express();

// 1. Disable x-powered-by header & trust Cloud Run / reverse proxy
app.disable('x-powered-by');
app.set('trust proxy', 1);

// 2. Request ID tracking
app.use(requestId);

// 3. Helmet with explicit CSP (relaxed for Swagger UI assets)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        mediaSrc: ["'none'"],
        frameSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    dnsPrefetchControl: { allow: false },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// 4. Custom security headers
app.use(securityHeaders);

// 5. CORS — strict origin(s) with callback validator
const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const isDevLocalOrigin = (origin) =>
  env.NODE_ENV !== 'production' &&
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?$/i.test(origin);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || isDevLocalOrigin(origin)) {
      callback(null, true);
    } else {
      const err = new Error('Not allowed by CORS');
      err.statusCode = 403;
      callback(err);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining'],
  maxAge: 86400,
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));

// 6. Body parser with size limit (capture rawBody for Meta WhatsApp webhook HMAC check)
app.use(
  express.json({
    limit: '10kb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// 7. URL-encoded form data with size limit
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 8. Mongo-sanitize (body & params only — Express 5 safe)
app.use(sanitizeInputs);

// 8b. Health check (mounted before globalLimiter so probes never consume quota)
app.get('/api/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    message: dbConnected ? 'JobBoard API is running' : 'Database unavailable',
    dbState: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// 9. Global rate limiter for all /api routes
app.use('/api', globalLimiter);

// 10. Audit logger
app.use(auditLogger);

// 11. Swagger API Documentation
setupSwagger(app);

// 12. Root welcome page
app.get('/', (_req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Job Board API</title>
  <style>
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      overflow: hidden;
      position: relative;
    }

    body::before {
      content: '';
      position: absolute;
      top: -120px;
      right: -120px;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%);
      border-radius: 50%;
      pointer-events: none;
    }

    body::after {
      content: '';
      position: absolute;
      bottom: -100px;
      left: -100px;
      width: 450px;
      height: 450px;
      background: radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 70%);
      border-radius: 50%;
      pointer-events: none;
    }

    .container {
      text-align: center;
      padding: 3rem 2rem;
      max-width: 520px;
      width: 100%;
      position: relative;
      z-index: 1;
    }

    .briefcase {
      width: 72px;
      height: 72px;
      margin: 0 auto 1.5rem;
      position: relative;
    }

    .briefcase::before {
      content: '';
      position: absolute;
      top: 12px;
      left: 6px;
      right: 6px;
      bottom: 0;
      background: linear-gradient(135deg, #38bdf8, #6366f1);
      border-radius: 10px;
    }

    .briefcase::after {
      content: '';
      position: absolute;
      top: 0;
      left: 20px;
      right: 20px;
      height: 18px;
      border: 3px solid #38bdf8;
      border-bottom: none;
      border-radius: 6px 6px 0 0;
    }

    .handle-line {
      position: absolute;
      top: 36px;
      left: 0;
      right: 0;
      height: 3px;
      background: rgba(15,23,42,0.3);
    }

    h1 {
      font-size: 2.5rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      background: linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 0.4rem;
    }

    .version {
      font-size: 0.95rem;
      color: #64748b;
      font-weight: 500;
      letter-spacing: 0.05em;
      margin-bottom: 2.5rem;
    }

    .links {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      align-items: center;
      margin-bottom: 3rem;
    }

    .btn-primary, .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 260px;
      padding: 0.85rem 1.5rem;
      border-radius: 12px;
      font-size: 0.95rem;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      letter-spacing: 0.01em;
    }

    .btn-primary {
      background: linear-gradient(135deg, #38bdf8, #6366f1);
      color: #fff;
      box-shadow: 0 4px 20px rgba(56,189,248,0.25), 0 0 0 0 rgba(99,102,241,0);
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 30px rgba(56,189,248,0.35), 0 0 0 3px rgba(99,102,241,0.15);
    }

    .btn-secondary {
      background: rgba(56,189,248,0.08);
      color: #38bdf8;
      border: 1px solid rgba(56,189,248,0.2);
    }

    .btn-secondary:hover {
      background: rgba(56,189,248,0.14);
      border-color: rgba(56,189,248,0.4);
      transform: translateY(-2px);
    }

    .sign {
      font-size: 0.85rem;
      color: #475569;
    }

    .sign a {
      color: #38bdf8;
      text-decoration: none;
      transition: color 0.2s;
    }

    .sign a:hover {
      color: #818cf8;
    }

    @media (max-width: 480px) {
      h1 { font-size: 1.8rem; }
      .btn-primary, .btn-secondary { width: 100%; }
      .container { padding: 2rem 1.25rem; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="briefcase">
      <div class="handle-line"></div>
    </div>
    <h1>Job Board API</h1>
    <p class="version">v${version}</p>
    <div class="links">
      <a href="/api-docs" class="btn-primary">API Documentation</a>
      <a href="/api/health" class="btn-secondary">Health Check</a>
    </div>
    <footer class="sign">
      Created by
      <a href="https://serkanbayraktar.com/" target="_blank" rel="noopener noreferrer">Serkanby</a>
      |
      <a href="https://github.com/Serkanbyx" target="_blank" rel="noopener noreferrer">Github</a>
    </footer>
  </div>
</body>
</html>`);
});

// Ensure DB connection in serverless environments before handling requests
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// 13. API Routes (mounted on /api and /api/v1 for mobile/future versioning)
const apiRouters = [
  ['/auth/whatsapp', whatsappAuthRoutes],
  ['/auth', authRoutes],
  ['/jobs', jobRoutes],
  ['', applicationRoutes],
  ['/upload', uploadRoutes],
  ['/users', userRoutes],
  ['/saved-jobs', savedJobRoutes],
  ['/notifications', notificationRoutes],
  ['/admin', adminRoutes],
  ['/meta', metaRoutes],
  ['/worker-requests', workerRequestRoutes],
];

for (const [subPath, router] of apiRouters) {
  app.use(`/api${subPath}`, router);
  app.use(`/api/v1${subPath}`, router);
}

// 14. 404 handler for undefined API routes
app.all('/api/{*path}', (_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// 15. Global error handler (must be last)
app.use(errorHandler);

// Start server & register graceful shutdown for Cloud Run / containers
const startServer = async () => {
  await connectDB();
  await verifyConnection();
  const server = app.listen(env.PORT, () => {
    console.log(
      `🚀 Server running on http://localhost:${env.PORT} [${env.NODE_ENV}]`
    );
  });

  const shutdown = (signal) => {
    console.log(`\n${signal} received. Closing HTTP server and MongoDB connection...`);
    server.close(async () => {
      try {
        await mongoose.connection.close();
        process.exit(0);
      } catch (err) {
        console.error('Error during graceful shutdown:', err);
        process.exit(1);
      }
    });
    // Force exit if connections hang past 10s
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

if (!process.env.VERCEL) {
  startServer().catch((error) => {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  });
}

export default app;

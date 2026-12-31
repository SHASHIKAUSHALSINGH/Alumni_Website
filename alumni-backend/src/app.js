const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const alumniRoutes = require('./routes/alumni');
const adminRoutes = require('./routes/admin');
const { checkDatabaseReadiness } = require('./config/database');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const createApp = () => {
  const app = express();

  // Security Middleware
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));

  // CORS Configuration
  const allowedOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((url) => url.trim())
    .concat(['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'])
    .filter(Boolean);

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (process.env.NODE_ENV !== 'production') return callback(null, true);

      if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }

      return callback(new Error('CORS request blocked: Origin not allowed'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Preview-Role', 'X-Preview-Institutions']
  }));

  // Body Parser
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Logging (skip in production and automated tests)
  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Liveness & Readiness Probes (bypass apiLimiter so cold-start monitors are not rate-limited)
  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      message: 'Alumni Network API is running',
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/ready', async (req, res) => {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store'
    });

    const { ready } = await checkDatabaseReadiness();
    if (ready) {
      return res.status(200).json({
        success: true,
        status: 'ready',
        timestamp: new Date().toISOString()
      });
    }

    return res.status(503).json({
      success: false,
      status: 'unavailable',
      error: 'Service temporarily unavailable',
      timestamp: new Date().toISOString()
    });
  });

  // Rate Limiting
  app.use('/api', apiLimiter);

  // API Routes
  app.use('/api/alumni', alumniRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/institutions', require('./routes/institutions'));
  app.use('/api/contact', require('./routes/contact'));
  app.use('/api/settings', require('./routes/settings'));
  app.use('/api/success-stories', require('./routes/stories'));
  app.use('/api/opportunities', require('./routes/opportunities'));
  app.use('/api/events', require('./routes/events'));
  app.use('/api/announcements', require('./routes/announcements'));
  app.use('/api/gallery', require('./routes/gallery'));
  app.use('/api/mentorship', require('./routes/mentorship'));
  app.use('/api/home', require('./routes/home'));

  // 404 Handler
  app.use(notFoundHandler);

  // Global Error Handler
  app.use(globalErrorHandler);

  return app;
};

const app = createApp();

module.exports = app;
module.exports.createApp = createApp;

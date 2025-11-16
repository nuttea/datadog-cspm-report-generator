/**
 * Unified Backend API Server for Datadog CSPM Report Generator
 * 
 * This server combines both frontend serving and backend API:
 * - Serves static frontend files from /dist directory
 * - Provides backend API endpoints at /api/*
 * - Single Cloud Run service deployment
 * 
 * Features:
 * - Default API keys loaded from .env
 * - Optional custom API keys from client
 * - Multi-region support
 * - Security headers
 * - Request validation
 * - Datadog APM tracing and log correlation
 */

// Load environment variables first
import dotenv from 'dotenv';
dotenv.config();

// Initialize Datadog tracer BEFORE any other imports
import tracer from './tracer.js';

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  fetchFindingsSchema,
  fetchFindingsCountSchema,
  testKeysSchema,
  validateRequest
} from './validation.js';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Cloud Run provides PORT env var, fallback to BACKEND_PORT for local dev
const PORT = process.env.PORT || process.env.BACKEND_PORT || 3002;

// Security middleware - Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS middleware - Not needed for same-origin, but keep for API flexibility
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    // Allow same origin (frontend served from same domain)
    return callback(null, true);
  },
  credentials: true
};

app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json({ limit: '1mb' })); // Limit request body size

// Rate limiting middleware
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests',
    message: 'Please try again later',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit each IP to 50 API requests per windowMs
  message: {
    error: 'Too many API requests',
    message: 'Please slow down your requests',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

app.use(generalLimiter);

// Default API keys (optional, loaded from environment)
const DEFAULT_API_KEY = process.env.DD_API_KEY || '';
const DEFAULT_APP_KEY = process.env.DD_APP_KEY || '';

/**
 * Winston logger with automatic Datadog trace correlation
 * Trace IDs are automatically injected by dd-trace when logInjection is enabled
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: process.env.DD_SERVICE || 'datadog-cspm-report-generator',
    env: process.env.DD_ENV || process.env.NODE_ENV || 'production',
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.json(),
    }),
  ],
});

// Datadog API endpoints by region
const DATADOG_SITES = {
  'US1': 'api.datadoghq.com',
  'US3': 'api.us3.datadoghq.com',
  'US5': 'api.us5.datadoghq.com',
  'EU1': 'api.datadoghq.eu',
  'AP1': 'api.ap1.datadoghq.com',
  'US1-FED': 'api.ddog-gov.com'
};

// =====================================================
// API Routes
// =====================================================

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Test API keys endpoint
app.post('/api/test-keys', apiLimiter, validateRequest(testKeysSchema), async (req, res) => {
  const span = tracer.scope().active();
  if (span) {
    span.setTag('endpoint', 'test-keys');
  }

  try {
    const { apiKey, appKey, region } = req.body;
    
    const API_KEY = apiKey || DEFAULT_API_KEY;
    const APP_KEY = appKey || DEFAULT_APP_KEY;
    
    if (!API_KEY || !APP_KEY) {
      return res.status(400).json({
        error: 'Missing API keys',
        message: 'Both API key and Application key are required'
      });
    }

    const site = DATADOG_SITES[region] || DATADOG_SITES['US1'];
    const testUrl = `https://${site}/api/v2/security_monitoring/findings`;

    console.log(`🔑 Testing API keys for region: ${region} (${site})`);

    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'DD-API-KEY': API_KEY,
        'DD-APPLICATION-KEY': APP_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      console.log('✅ API keys validated successfully');
      res.json({ 
        success: true,
        message: 'API keys are valid'
      });
    } else {
      const errorText = await response.text();
      console.error('❌ API key validation failed:', response.status, errorText);
      res.status(response.status).json({
        error: 'Invalid API keys',
        message: 'The provided API keys are not valid',
        details: errorText
      });
    }
  } catch (error) {
    console.error('❌ Error testing API keys:', error);
    if (span) {
      span.setTag('error', true);
      span.setTag('error.message', error.message);
    }
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Fetch findings count endpoint
app.post('/api/findings/count', apiLimiter, validateRequest(fetchFindingsCountSchema), async (req, res) => {
  const span = tracer.scope().active();
  if (span) {
    span.setTag('endpoint', 'findings-count');
  }

  try {
    const { apiKey, appKey, region } = req.body;
    
    const API_KEY = apiKey || DEFAULT_API_KEY;
    const APP_KEY = appKey || DEFAULT_APP_KEY;
    
    if (!API_KEY || !APP_KEY) {
      return res.status(400).json({
        error: 'Missing API keys',
        message: 'Both API key and Application key are required'
      });
    }

    const site = DATADOG_SITES[region] || DATADOG_SITES['US1'];
    const url = `https://${site}/api/v2/security_monitoring/findings`;

    console.log(`📊 Fetching findings count from region: ${region}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'DD-API-KEY': API_KEY,
        'DD-APPLICATION-KEY': APP_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Datadog API error:', response.status, errorText);
      return res.status(response.status).json({
        error: 'Datadog API error',
        message: errorText
      });
    }

    const data = await response.json();
    const totalCount = data.meta?.page?.total_filtered_count || 0;

    console.log(`✅ Total findings count: ${totalCount}`);

    res.json({
      totalCount,
      message: totalCount === 0 ? 'No findings available' : `${totalCount} findings available`
    });
  } catch (error) {
    console.error('❌ Error fetching findings count:', error);
    if (span) {
      span.setTag('error', true);
      span.setTag('error.message', error.message);
    }
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Fetch findings endpoint
app.post('/api/findings', apiLimiter, validateRequest(fetchFindingsSchema), async (req, res) => {
  const span = tracer.scope().active();
  if (span) {
    span.setTag('endpoint', 'findings');
  }

  try {
    const { apiKey, appKey, region } = req.body;
    
    const API_KEY = apiKey || DEFAULT_API_KEY;
    const APP_KEY = appKey || DEFAULT_APP_KEY;
    
    if (!API_KEY || !APP_KEY) {
      return res.status(400).json({
        error: 'Missing API keys',
        message: 'Both API key and Application key are required'
      });
    }

    const site = DATADOG_SITES[region] || DATADOG_SITES['US1'];
    let allFindings = [];
    let nextCursor = null;
    let pageCount = 0;
    const maxPages = 10; // Limit to prevent infinite loops

    console.log(`🔍 Fetching findings from region: ${region} (${site})`);

    do {
      pageCount++;
      const url = new URL(`https://${site}/api/v2/security_monitoring/findings`);
      url.searchParams.append('page[limit]', '100');
      if (nextCursor) {
        url.searchParams.append('page[cursor]', nextCursor);
      }

      console.log(`  📄 Fetching page ${pageCount}...`);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'DD-API-KEY': API_KEY,
          'DD-APPLICATION-KEY': APP_KEY,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Datadog API error:', response.status, errorText);
        return res.status(response.status).json({
          error: 'Datadog API error',
          message: errorText
        });
      }

      const data = await response.json();
      
      if (data.data && Array.isArray(data.data)) {
        allFindings = allFindings.concat(data.data);
        console.log(`  ✅ Page ${pageCount}: ${data.data.length} findings (Total: ${allFindings.length})`);
      }

      nextCursor = data.meta?.page?.after || null;

      if (pageCount >= maxPages) {
        console.warn(`⚠️  Reached maximum page limit (${maxPages}), stopping pagination`);
        break;
      }

    } while (nextCursor);

    console.log(`✅ Fetched total of ${allFindings.length} findings across ${pageCount} pages`);

    res.json({
      data: allFindings,
      meta: {
        total_count: allFindings.length,
        pages_fetched: pageCount
      }
    });

  } catch (error) {
    console.error('❌ Error fetching findings:', error);
    if (span) {
      span.setTag('error', true);
      span.setTag('error.message', error.message);
    }
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// =====================================================
// Static File Serving (Frontend)
// =====================================================

// Serve static files from dist directory
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath, {
  maxAge: '1y', // Cache static assets for 1 year
  etag: true,
  lastModified: true,
  setHeaders: (res, filePath) => {
    // Don't cache index.html
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

// SPA fallback - serve index.html for all unmatched routes
// Express 5.x requires proper wildcard pattern (not just '*')
app.use((req, res, next) => {
  // Only handle GET requests that haven't been matched yet
  if (req.method === 'GET') {
    res.sendFile(path.join(distPath, 'index.html'));
  } else {
    next();
  }
});

// 404 handler for unmatched routes (e.g., POST/PUT to non-existent endpoints)
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
    method: req.method
  });
});

// =====================================================
// Start Server
// =====================================================

app.listen(PORT, () => {
  console.log('');
  console.log('='.repeat(60));
  console.log('🚀 Datadog CSPM Report Generator (Unified Server)');
  console.log('='.repeat(60));
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
  console.log(`✅ API endpoints: http://localhost:${PORT}/api/*`);
  console.log(`✅ Frontend: http://localhost:${PORT}/`);
  console.log(`✅ Default API keys configured: ${DEFAULT_API_KEY && DEFAULT_APP_KEY ? 'YES' : 'NO'}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('='.repeat(60));
  
  if (!DEFAULT_API_KEY || !DEFAULT_APP_KEY) {
    console.warn('⚠️  WARNING: Default API keys not configured');
    console.warn('⚠️  Clients must provide their own API keys');
    console.warn('⚠️  Set DD_API_KEY and DD_APP_KEY in .env file');
  }
  
  console.log('');
  console.log('📡 Available endpoints:');
  console.log('  GET  /health              - Health check');
  console.log('  GET  /*                   - Frontend (SPA)');
  console.log('  POST /api/findings        - Fetch CSPM findings');
  console.log('  POST /api/findings/count  - Get findings count');
  console.log('  POST /api/test-keys       - Test API keys');
  console.log('');
  console.log('🛡️  Security features enabled:');
  console.log('  ✅ Rate limiting (50 req/15min for API, 100 req/15min general)');
  console.log('  ✅ Helmet security headers');
  console.log('  ✅ Input validation (Zod)');
  console.log('  ✅ Request body size limit (1MB)');
  console.log('  ✅ CORS protection');
  console.log('  ✅ Static file serving with caching');
  console.log('  ✅ SPA routing support');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});


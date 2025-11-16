/**
 * Backend API Server for Datadog CSPM Report Generator
 * 
 * This server acts as a secure proxy between the frontend and Datadog API,
 * protecting API keys from exposure in the browser.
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
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  fetchFindingsSchema,
  fetchFindingsCountSchema,
  testKeysSchema,
  generateEnrichmentSchema,
  generateEnrichmentsSchema,
  validateRequest
} from './validation.js';

const app = express();
// Cloud Run provides PORT env var, fallback to BACKEND_PORT for local dev
const PORT = process.env.PORT || process.env.BACKEND_PORT || 3002;

// Trust proxy - Required when behind nginx, load balancer, or Cloud Run
// This allows Express to correctly read X-Forwarded-* headers
// Without this, rate limiter will fail with X-Forwarded-For validation error
app.set('trust proxy', true);

// Security middleware - Helmet for security headers
// Note: HTTPS is terminated at ALB in production
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP as it's handled by the frontend
  crossOriginEmbedderPolicy: false, // Allow loading resources from different origins
}));

// CORS middleware
// In sidecar architecture, nginx proxies to localhost:3002, so no origin header is present
// Allow all origins when behind nginx proxy (same service = already secure)
const corsOptions = {
  origin: function (origin, callback) {
    // In sidecar architecture, requests from nginx have no origin or are same-origin
    // This is safe because nginx is in the same Cloud Run service
    if (!origin) {
      console.log('[CORS] Request with no origin (likely from nginx sidecar) - allowing');
      return callback(null, true);
    }
    
    // In production with FRONTEND_URL set, check against it
    if (process.env.FRONTEND_URL) {
      if (origin === process.env.FRONTEND_URL) {
        console.log('[CORS] Request from configured frontend URL - allowing:', origin);
        return callback(null, true);
      }
      console.log('[CORS] Request from unknown origin - rejecting:', origin);
      return callback(new Error('Not allowed by CORS'));
    }
    
    // In development, allow all localhost origins
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      console.log('[CORS] Development localhost request - allowing:', origin);
      return callback(null, true);
    }
    
    // If no FRONTEND_URL is set and not localhost, allow (for sidecar mode)
    console.log('[CORS] No FRONTEND_URL configured, allowing origin:', origin);
    callback(null, true);
  },
  credentials: true
};

app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json({ limit: '1mb' })); // Limit request body size

// Rate limiting middleware
// Protects against DDoS and abuse
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests',
    message: 'Please try again later',
    retryAfter: '15 minutes'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Stricter rate limiting for API endpoints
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
  skipSuccessfulRequests: false, // Count all requests
});

// Apply rate limiting
app.use('/api/', apiLimiter); // Apply to all /api/* endpoints
app.use(generalLimiter); // Apply to all other endpoints

// Datadog region endpoints
const REGIONS = {
  us1: 'https://api.datadoghq.com',
  us3: 'https://api.us3.datadoghq.com',
  us5: 'https://api.us5.datadoghq.com',
  eu1: 'https://api.datadoghq.eu',
  ap1: 'https://api.ap1.datadoghq.com',
  gov: 'https://api.ddog-gov.com',
};

// Default API keys from environment variables
const DEFAULT_API_KEY = process.env.DD_API_KEY;
const DEFAULT_APP_KEY = process.env.DD_APP_KEY;

// Gemini API key for AI-powered report generation
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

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
    service: process.env.DD_SERVICE || 'datadog-cspm-report-generator-api',
    env: process.env.DD_ENV || process.env.NODE_ENV || 'production',
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.json(),
    }),
  ],
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    hasDefaultKeys: !!(DEFAULT_API_KEY && DEFAULT_APP_KEY)
  });
});

/**
 * Get current user information from IAP headers
 * 
 * When using Cloud Run with Identity-Aware Proxy (IAP), Google adds headers with user info:
 * - X-Goog-Authenticated-User-Email: accounts.google.com:user@example.com
 * - X-Goog-Authenticated-User-ID: accounts.google.com:1234567890
 * 
 * GET /api/user
 */
app.get('/api/user', (req, res) => {
  try {
    // Extract IAP headers
    const emailHeader = req.headers['x-goog-authenticated-user-email'];
    const idHeader = req.headers['x-goog-authenticated-user-id'];
    
    // If no IAP headers present, return unauthenticated
    if (!emailHeader && !idHeader) {
      return res.json({
        authenticated: false,
        user: null
      });
    }
    
    // Parse email (format: "accounts.google.com:user@example.com")
    let email = null;
    let name = null;
    if (emailHeader) {
      const emailParts = emailHeader.split(':');
      email = emailParts.length > 1 ? emailParts[1] : emailHeader;
      
      // Extract name from email (user@example.com -> user)
      if (email) {
        const emailLocalPart = email.split('@')[0];
        // Convert email local part to readable name (john.doe -> John Doe)
        name = emailLocalPart
          .split(/[._-]/)
          .map(part => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
      }
    }
    
    // Parse user ID (format: "accounts.google.com:1234567890")
    let userId = null;
    if (idHeader) {
      const idParts = idHeader.split(':');
      userId = idParts.length > 1 ? idParts[1] : idHeader;
    }
    
    // Return user info
    const user = {
      id: userId,
      name: name,
      email: email
    };
    
    logger.info('User info retrieved from IAP', {
      userId: user.id,
      email: user.email,
      operation: 'get_user'
    });
    
    res.json({
      authenticated: true,
      user: user
    });
    
  } catch (error) {
    logger.error('Error retrieving user info', {
      error: error.message,
      stack: error.stack,
      operation: 'get_user'
    });
    
    res.status(500).json({
      authenticated: false,
      user: null,
      error: 'Failed to retrieve user information'
    });
  }
});

/**
 * Fetch CSPM findings from Datadog
 * 
 * POST /api/findings
 * Body: {
 *   region?: string,
 *   limit?: number,
 *   apiKey?: string,
 *   appKey?: string
 * }
 */
app.post('/api/findings', validateRequest(fetchFindingsSchema), async (req, res) => {
  try {
    const {
      region = 'us1',
      limit = 1000,
      apiKey,
      appKey
    } = req.body;

    // Validate region
    if (!REGIONS[region]) {
      return res.status(400).json({
        error: 'Invalid region',
        validRegions: Object.keys(REGIONS)
      });
    }

    // Use custom keys if provided, otherwise use defaults
    const ddApiKey = apiKey || DEFAULT_API_KEY;
    const ddAppKey = appKey || DEFAULT_APP_KEY;

    // Validate we have keys
    if (!ddApiKey || !ddAppKey) {
      return res.status(400).json({
        error: 'Missing API keys',
        message: 'Please provide API keys or configure default keys in .env'
      });
    }

    // Validate limit
    const validLimit = Math.min(Math.max(1, parseInt(limit) || 1000), 1000);

    // Build Datadog API URL
    const baseUrl = REGIONS[region];
    const apiUrl = `${baseUrl}/api/v2/posture_management/findings?page[limit]=${validLimit}`;

    logger.info('Fetching CSPM findings', {
      region,
      limit: validLimit,
      keyType: apiKey ? 'custom' : 'default',
      operation: 'fetch_findings'
    });

    // Fetch from Datadog with retry logic
    const response = await fetchWithRetry(apiUrl, {
      method: 'GET',
      headers: {
        'DD-API-KEY': ddApiKey,
        'DD-APPLICATION-KEY': ddAppKey,
        'Content-Type': 'application/json'
      }
    }, 3);

    // Check response status
    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Datadog API error', {
        status: response.status,
        statusText: response.statusText,
        operation: 'fetch_findings',
        details: errorText
      });
      
      return res.status(response.status).json({
        error: 'Datadog API error',
        status: response.status,
        message: response.statusText,
        details: errorText
      });
    }

    // Parse and return findings
    const data = await response.json();
    
    logger.info('Successfully fetched CSPM findings', {
      findingsCount: data.data?.length || 0,
      operation: 'fetch_findings'
    });
    
    res.json(data);

  } catch (error) {
    logger.error('Error fetching findings', {
      error: error.message,
      stack: error.stack,
      operation: 'fetch_findings'
    });
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get count of findings (quick check)
 * 
 * POST /api/findings/count
 * Body: {
 *   region?: string,
 *   apiKey?: string,
 *   appKey?: string
 * }
 */
app.post('/api/findings/count', validateRequest(fetchFindingsCountSchema), async (req, res) => {
  try {
    const {
      region = 'us1',
      apiKey,
      appKey
    } = req.body;

    // Validate region
    if (!REGIONS[region]) {
      return res.status(400).json({
        error: 'Invalid region',
        validRegions: Object.keys(REGIONS)
      });
    }

    // Use custom keys if provided, otherwise use defaults
    const ddApiKey = apiKey || DEFAULT_API_KEY;
    const ddAppKey = appKey || DEFAULT_APP_KEY;

    // Validate we have keys
    if (!ddApiKey || !ddAppKey) {
      return res.status(400).json({
        error: 'Missing API keys',
        message: 'Please provide API keys or configure default keys in .env'
      });
    }

    // Build Datadog API URL (fetch only 1 to get total count)
    const baseUrl = REGIONS[region];
    const apiUrl = `${baseUrl}/api/v2/posture_management/findings?page[limit]=1`;

    logger.info('Fetching findings count', {
      region,
      keyType: apiKey ? 'custom' : 'default',
      operation: 'fetch_count'
    });

    // Fetch from Datadog
    const response = await fetchWithRetry(apiUrl, {
      method: 'GET',
      headers: {
        'DD-API-KEY': ddApiKey,
        'DD-APPLICATION-KEY': ddAppKey,
        'Content-Type': 'application/json'
      }
    }, 3);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Datadog API error', {
        status: response.status,
        statusText: response.statusText,
        operation: 'fetch_count',
        details: errorText
      });
      
      return res.status(response.status).json({
        error: 'Datadog API error',
        status: response.status,
        message: response.statusText,
        details: errorText
      });
    }

    const data = await response.json();
    const totalCount = data.meta?.page?.total_filtered_count || 0;
    
    logger.info('Successfully fetched findings count', {
      totalCount,
      region,
      operation: 'fetch_count'
    });
    
    res.json({
      totalCount,
      region
    });

  } catch (error) {
    logger.error('Error fetching count', {
      error: error.message,
      stack: error.stack,
      operation: 'fetch_count'
    });
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Test API keys
 * 
 * POST /api/test-keys
 * Body: {
 *   region?: string,
 *   apiKey?: string,
 *   appKey?: string
 * }
 */
app.post('/api/test-keys', validateRequest(testKeysSchema), async (req, res) => {
  try {
    const {
      region = 'us1',
      apiKey,
      appKey
    } = req.body;

    // Use custom keys if provided, otherwise use defaults
    const ddApiKey = apiKey || DEFAULT_API_KEY;
    const ddAppKey = appKey || DEFAULT_APP_KEY;

    if (!ddApiKey || !ddAppKey) {
      return res.status(400).json({
        valid: false,
        error: 'Missing API keys'
      });
    }

    // Test with minimal API call
    const baseUrl = REGIONS[region];
    const apiUrl = `${baseUrl}/api/v2/posture_management/findings?page[limit]=1`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'DD-API-KEY': ddApiKey,
        'DD-APPLICATION-KEY': ddAppKey,
        'Content-Type': 'application/json'
      }
    });

    res.json({
      valid: response.ok,
      status: response.status,
      usingDefaultKeys: !apiKey && !appKey
    });

  } catch (error) {
    res.status(500).json({
      valid: false,
      error: error.message
    });
  }
});

/**
 * Generate AI enrichment for a single security rule
 * 
 * POST /api/generate-enrichment
 * Body: {
 *   ruleId: string,
 *   ruleName: string,
 *   findingsCount: number
 * }
 */
app.post('/api/generate-enrichment', validateRequest(generateEnrichmentSchema), async (req, res) => {
  try {
    const { ruleId, ruleName, findingsCount } = req.body;

    // Check if Gemini API key is configured
    if (!GEMINI_API_KEY) {
      logger.error('Gemini API key not configured', {
        operation: 'generate_enrichment'
      });
      return res.status(503).json({
        error: 'AI service unavailable',
        message: 'The AI enrichment service is not configured. Please set GEMINI_API_KEY environment variable.'
      });
    }

    logger.info('Generating AI enrichment', {
      ruleId,
      ruleName,
      findingsCount,
      operation: 'generate_enrichment'
    });

    // Initialize Gemini AI
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Create prompt for AI
    const prompt = `You are a cloud security expert. Generate a concise security finding report section for:

Rule: ${ruleName} (ID: ${ruleId})
Number of findings: ${findingsCount}

Generate a brief section (2-3 sentences max) covering:
1. What the rule checks
2. Why it matters
3. How to fix it

Keep it professional and actionable. Use markdown formatting. End with a link using this exact format:
[View in Datadog →](https://app.datadoghq.com/security/compliance?query=%40workflow.rule.id%3A${ruleId})

Do not add any headers or titles.`;

    // Generate AI content
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const enrichedContent = response.text();

    logger.info('Successfully generated AI enrichment', {
      ruleId,
      contentLength: enrichedContent.length,
      operation: 'generate_enrichment'
    });

    res.json({
      ruleId,
      ruleName,
      enrichedContent
    });

  } catch (error) {
    logger.error('Error generating AI enrichment', {
      error: error.message,
      stack: error.stack,
      operation: 'generate_enrichment'
    });
    
    // Handle Gemini API errors
    if (error.message?.includes('API key')) {
      return res.status(503).json({
        error: 'AI service error',
        message: 'Failed to authenticate with AI service'
      });
    }
    
    res.status(500).json({
      error: 'Failed to generate enrichment',
      message: error.message
    });
  }
});

/**
 * Generate AI enrichments for multiple security rules (batch)
 * 
 * POST /api/generate-enrichments
 * Body: {
 *   rules: Array<{ ruleId: string, ruleName: string, findingsCount: number }>
 * }
 */
app.post('/api/generate-enrichments', validateRequest(generateEnrichmentsSchema), async (req, res) => {
  try {
    const { rules } = req.body;

    // Check if Gemini API key is configured
    if (!GEMINI_API_KEY) {
      logger.error('Gemini API key not configured', {
        operation: 'generate_enrichments_batch'
      });
      return res.status(503).json({
        error: 'AI service unavailable',
        message: 'The AI enrichment service is not configured. Please set GEMINI_API_KEY environment variable.'
      });
    }

    logger.info('Generating AI enrichments (batch)', {
      rulesCount: rules.length,
      operation: 'generate_enrichments_batch'
    });

    // Initialize Gemini AI
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Process each rule
    const enrichments = [];
    const errors = [];

    for (const rule of rules) {
      try {
        const prompt = `You are a cloud security expert. Generate a concise security finding report section for:

Rule: ${rule.ruleName} (ID: ${rule.ruleId})
Number of findings: ${rule.findingsCount}

Generate a brief section (2-3 sentences max) covering:
1. What the rule checks
2. Why it matters
3. How to fix it

Keep it professional and actionable. Use markdown formatting. End with a link using this exact format:
[View in Datadog →](https://app.datadoghq.com/security/compliance?query=%40workflow.rule.id%3A${rule.ruleId})

Do not add any headers or titles.`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const enrichedContent = response.text();

        enrichments.push({
          ruleId: rule.ruleId,
          ruleName: rule.ruleName,
          enrichedContent
        });

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        errors.push({
          ruleId: rule.ruleId,
          ruleName: rule.ruleName,
          error: error.message
        });
      }
    }

    logger.info('Completed batch enrichment generation', {
      successful: enrichments.length,
      failed: errors.length,
      operation: 'generate_enrichments_batch'
    });

    res.json({
      enrichments,
      errors,
      stats: {
        total: rules.length,
        successful: enrichments.length,
        failed: errors.length
      }
    });

  } catch (error) {
    logger.error('Error generating batch enrichments', {
      error: error.message,
      stack: error.stack,
      operation: 'generate_enrichments_batch'
    });
    
    res.status(500).json({
      error: 'Failed to generate enrichments',
      message: error.message
    });
  }
});

/**
 * Utility: Fetch with retry logic
 */
async function fetchWithRetry(url, options, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Return immediately for client errors (4xx) - don't retry
      if (response.status >= 400 && response.status < 500) {
        return response;
      }
      
      // Return immediately for success
      if (response.ok) {
        return response;
      }
      
      // For 5xx errors, retry
      console.warn(`Attempt ${attempt}: Request failed with status ${response.status}`);
      
      if (attempt === maxRetries) {
        return response;
      }
      
      // Wait before retry with exponential backoff
      const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
      await new Promise(resolve => setTimeout(resolve, delay));
      
    } catch (error) {
      console.warn(`Attempt ${attempt}: Network error:`, error.message);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Wait before retry
      const delay = Math.pow(2, attempt - 1) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * Error handler middleware
 */
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] Unhandled error:`, err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
  });
});

/**
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path
  });
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('🚀 Datadog CSPM Report Generator - Backend API');
  console.log('='.repeat(60));
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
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
  console.log('  GET  /health                      - Health check');
  console.log('  GET  /api/user                    - Get current user (from IAP headers)');
  console.log('  POST /api/findings                - Fetch CSPM findings');
  console.log('  POST /api/findings/count          - Get findings count');
  console.log('  POST /api/test-keys               - Test API keys');
  console.log('  POST /api/generate-enrichment     - Generate AI enrichment (single rule)');
  console.log('  POST /api/generate-enrichments    - Generate AI enrichments (batch)');
  console.log('');
  console.log('🛡️  Security features enabled:');
  console.log('  ✅ Rate limiting (50 req/15min for API, 100 req/15min general)');
  console.log('  ✅ Helmet security headers');
  console.log('  ✅ Input validation (Zod)');
  console.log('  ✅ Request body size limit (1MB)');
  console.log('  ✅ CORS protection');
  console.log('  ⚠️  HTTPS terminated at ALB (production)');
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


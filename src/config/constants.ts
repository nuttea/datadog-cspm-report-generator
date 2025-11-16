/**
 * Application Constants
 * 
 * Centralized constants for the application to avoid magic numbers
 * and make configuration easier to maintain.
 */

// Datadog Region Endpoints
export const REGIONS: Record<string, string> = {
  us1: 'https://api.datadoghq.com',
  us3: 'https://api.us3.datadoghq.com',
  us5: 'https://api.us5.datadoghq.com',
  eu1: 'https://api.datadoghq.eu',
  ap1: 'https://api.ap1.datadoghq.com',
  gov: 'https://api.ddog-gov.com',
};

// API Configuration
export const API_CONFIG = {
  MAX_FINDINGS_LIMIT: 1000,
  MAX_RETRIES: 3,
  RETRY_DELAY_BASE: 1000, // milliseconds
  REQUEST_TIMEOUT: 30000, // 30 seconds
} as const;

// UI Configuration
export const UI_CONFIG = {
  DOM_SETTLE_DELAY_MS: 500,
  PDF_GENERATION_DELAY_MS: 500,
  DEBOUNCE_DELAY_MS: 300,
  MAX_TABLE_HEIGHT: 600, // pixels
  PREVIEW_FINDINGS_LIMIT: 1000,
} as const;

// Cache Configuration
export const CACHE_CONFIG = {
  CACHE_PREFIX: 'dd_cspm_cache_',
  CACHE_INDEX_KEY: 'dd_cspm_cache_index',
  CACHE_EXPIRY_DAYS: 30,
  MAX_CACHE_SIZE_MB: 5,
} as const;

// PDF Configuration
export const PDF_CONFIG = {
  PAGE_WIDTH_MM: 190,
  PAGE_MARGIN_MM: 10,
  WINDOW_WIDTH_PX: 800,
  CONTAINER_WIDTH_PX: 800,
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  MISSING_KEYS: 'Please provide both API and APP keys.',
  NO_FINDINGS: 'No findings were found. Please check your Datadog account and region selection.',
  BACKEND_ERROR: 'Backend service error. Please ensure the backend server is running.',
  NETWORK_ERROR: 'Network error. Please check your internet connection.',
  AI_ERROR: 'AI service error. Please try again.',
  PDF_ERROR: 'Error generating PDF. Please try again.',
} as const;

// Loading Messages
export const LOADING_MESSAGES = {
  CONNECTING: 'Connecting to backend...',
  FETCHING_COUNT: 'Checking findings count...',
  FETCHING_FINDINGS: 'Fetching findings...',
  PREPARING_REPORT: 'Preparing report data...',
  GENERATING_REPORT: '🤖 Datadog Bits is generating your report...',
  GENERATING_PDF: 'Generating PDF...',
} as const;

// Status/Severity Levels
export const SEVERITY_LEVELS = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type SeverityLevel = typeof SEVERITY_LEVELS[number];

// Report Configuration
export const REPORT_CONFIG = {
  MIN_RULE_EXPLANATION_LENGTH: 2, // sentences
  MAX_RULE_EXPLANATION_LENGTH: 3, // sentences
  NEXT_STEPS_COUNT: 3,
  FRAMEWORKS: ['CIS', 'PCI DSS', 'HIPAA', 'SOC 2', 'ISO 27001', 'GDPR', 'NIST'],
} as const;

// Feature Flags (for gradual rollout of features)
export const FEATURES = {
  ENABLE_CACHING: true,
  ENABLE_RETRY_LOGIC: true,
  ENABLE_ERROR_BOUNDARY: true,
  ENABLE_ANALYTICS: false, // Set to true when analytics is implemented
  ENABLE_RATE_LIMITING: false, // Set to true when rate limiting is implemented
} as const;

/**
 * Datadog APM Tracer Initialization
 * 
 * This file must be imported before any other modules to ensure
 * proper instrumentation of all dependencies.
 * 
 * Features:
 * - APM distributed tracing
 * - Log correlation (inject trace/span IDs into logs)
 * - Runtime metrics
 * - Profiling (optional)
 */

import tracer from 'dd-trace';

// Initialize tracer
tracer.init({
  // Service name for APM
  service: process.env.DD_SERVICE || 'datadog-cspm-report-generator-api',
  
  // Environment (e.g., production, staging, development)
  env: process.env.DD_ENV || process.env.NODE_ENV || 'production',
  
  // Version for deployment tracking
  version: process.env.DD_VERSION || '1.0.1',
  
  // Datadog site (e.g., datadoghq.com, datadoghq.eu)
  site: process.env.DD_SITE || 'datadoghq.com',
  
  // Log injection for correlation
  logInjection: true,
  
  // Runtime metrics (CPU, memory, etc.)
  runtimeMetrics: true,
  
  // Profiling (optional, can be enabled)
  profiling: process.env.DD_PROFILING_ENABLED === 'true',
  
  // Sampling rules (100% sampling by default for this service)
  sampleRate: parseFloat(process.env.DD_TRACE_SAMPLE_RATE || '1.0'),
  
  // Debug mode (useful for troubleshooting)
  debug: process.env.DD_TRACE_DEBUG === 'true',
  
  // Plugin configuration
  plugins: true,
  
  // Hostname for the agent (defaults to localhost, Cloud Run uses Unix socket)
  hostname: process.env.DD_AGENT_HOST,
  port: process.env.DD_TRACE_AGENT_PORT,
});

// Export tracer for manual instrumentation if needed
export default tracer;

console.log('✓ Datadog APM tracer initialized');
console.log(`  Service: ${process.env.DD_SERVICE || 'datadog-cspm-report-generator-api'}`);
console.log(`  Environment: ${process.env.DD_ENV || process.env.NODE_ENV || 'production'}`);
console.log(`  Version: ${process.env.DD_VERSION || '1.0.1'}`);


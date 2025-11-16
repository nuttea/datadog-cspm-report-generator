/**
 * Datadog RUM Usage Examples
 * 
 * This file contains examples of how to use Datadog RUM
 * features throughout the application.
 * 
 * DO NOT import this file - it's for reference only!
 */

import { 
  setRumUser, 
  addRumContext, 
  removeRumContext,
  addRumAction, 
  addRumError,
  datadogRum 
} from '@services/datadog-rum';

// ============================================================================
// EXAMPLE 1: Track User Context After Authentication
// ============================================================================

export function handleUserLogin(user: { id: string; name: string; email: string }) {
  // Set user information for all subsequent RUM events
  setRumUser({
    id: user.id,
    name: user.name,
    email: user.email
  });
  
  // Add additional context
  addRumContext('login_method', 'oauth');
  addRumContext('session_type', 'web');
}

// ============================================================================
// EXAMPLE 2: Track Custom Business Actions
// ============================================================================

export async function generateReportWithTracking(region: string, findingsCount: number) {
  const startTime = Date.now();
  
  // Track action start
  addRumAction('report_generation_started', {
    region,
    expectedFindings: findingsCount
  });
  
  try {
    // Your report generation logic here
    const report = await generateReport();
    
    // Track successful completion
    const duration = Date.now() - startTime;
    addRumAction('report_generation_completed', {
      region,
      findingsCount,
      duration,
      rulesProcessed: report.rulesCount,
      cacheHitRate: report.cacheHitRate
    });
    
    return report;
  } catch (error) {
    // Track failure (also sent via logError automatically)
    addRumAction('report_generation_failed', {
      region,
      findingsCount,
      duration: Date.now() - startTime,
      errorType: error.constructor.name
    });
    
    // Error is automatically sent to RUM via logError
    throw error;
  }
}

// ============================================================================
// EXAMPLE 3: Track Feature Usage
// ============================================================================

export function trackPdfDownload(reportMetadata: any) {
  addRumAction('pdf_downloaded', {
    reportSize: reportMetadata.sizeInMB,
    pageCount: reportMetadata.pageCount,
    findingsCount: reportMetadata.findingsCount,
    generationTime: reportMetadata.generationTimeMs
  });
}

export function trackAiEnrichment(metadata: any) {
  addRumAction('ai_enrichment_used', {
    model: 'gemini-2.5-flash',
    rulesEnriched: metadata.rulesCount,
    cacheHitRate: metadata.cacheHitRate,
    totalDuration: metadata.durationMs
  });
}

// ============================================================================
// EXAMPLE 4: Dynamic Context Management
// ============================================================================

export function setTenantContext(tenantInfo: any) {
  // Add tenant-specific context
  addRumContext('tenant_id', tenantInfo.id);
  addRumContext('tenant_plan', tenantInfo.plan);
  addRumContext('tenant_region', tenantInfo.region);
}

export function clearTenantContext() {
  // Remove context when user logs out
  removeRumContext('tenant_id');
  removeRumContext('tenant_plan');
  removeRumContext('tenant_region');
}

// ============================================================================
// EXAMPLE 5: Performance Monitoring
// ============================================================================

export async function monitoredApiCall<T>(
  operation: string,
  apiCall: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  
  try {
    const result = await apiCall();
    const duration = performance.now() - startTime;
    
    // Track successful API call
    addRumAction('api_call_success', {
      operation,
      duration,
      timestamp: Date.now()
    });
    
    // Add custom timing
    if (datadogRum.getInternalContext()) {
      datadogRum.addTiming(`${operation}_complete`);
    }
    
    return result;
  } catch (error) {
    const duration = performance.now() - startTime;
    
    // Track failed API call
    addRumAction('api_call_failed', {
      operation,
      duration,
      errorType: error.constructor.name
    });
    
    throw error;
  }
}

// ============================================================================
// EXAMPLE 6: Error Context Enrichment
// ============================================================================

export function enrichErrorWithContext(error: Error, additionalContext: Record<string, any>) {
  // Add error with rich context
  addRumError(error, {
    ...additionalContext,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    url: window.location.href
  });
}

// ============================================================================
// EXAMPLE 7: Session Information
// ============================================================================

export function logSessionInfo() {
  const context = datadogRum.getInternalContext();
  
  if (context) {
    console.log('RUM Session Info:', {
      sessionId: context.session_id,
      viewId: context.view?.id,
      applicationId: context.application_id
    });
    
    // Add session info as context
    addRumContext('session_start_time', Date.now());
  }
}

// ============================================================================
// EXAMPLE 8: A/B Testing and Experiments
// ============================================================================

export function trackExperiment(experimentName: string, variant: string) {
  // Add experiment context to all subsequent events
  addRumContext(`experiment_${experimentName}`, variant);
  
  // Track experiment exposure
  addRumAction('experiment_exposed', {
    experiment: experimentName,
    variant,
    timestamp: Date.now()
  });
}

export function trackExperimentConversion(experimentName: string, conversionType: string) {
  addRumAction('experiment_converted', {
    experiment: experimentName,
    conversionType,
    timestamp: Date.now()
  });
}

// ============================================================================
// EXAMPLE 9: User Journey Tracking
// ============================================================================

export class UserJourneyTracker {
  private journeyStart: number;
  private steps: string[] = [];
  
  constructor(journeyName: string) {
    this.journeyStart = Date.now();
    addRumAction('journey_started', {
      journey: journeyName,
      timestamp: this.journeyStart
    });
  }
  
  step(stepName: string, metadata?: Record<string, any>) {
    this.steps.push(stepName);
    addRumAction('journey_step', {
      step: stepName,
      stepNumber: this.steps.length,
      ...metadata
    });
  }
  
  complete(success: boolean = true) {
    const duration = Date.now() - this.journeyStart;
    addRumAction('journey_completed', {
      success,
      duration,
      steps: this.steps.length,
      stepsCompleted: this.steps
    });
  }
}

// Usage:
export function trackReportGenerationJourney() {
  const journey = new UserJourneyTracker('generate_cspm_report');
  
  journey.step('select_region', { region: 'us1' });
  journey.step('fetch_findings', { count: 150 });
  journey.step('enrich_with_ai', { rulesProcessed: 25 });
  journey.step('generate_report');
  journey.complete(true);
}

// ============================================================================
// EXAMPLE 10: Resource Monitoring
// ============================================================================

export function trackResourceLoaded(resourceName: string, loadTime: number) {
  addRumAction('resource_loaded', {
    resource: resourceName,
    loadTime,
    cached: loadTime < 100 // Heuristic for cache hit
  });
}

// ============================================================================
// NOTES
// ============================================================================

/*
 * Best Practices:
 * 
 * 1. Use meaningful action names that describe the business action
 * 2. Include relevant context but avoid sensitive data (passwords, tokens)
 * 3. Keep context objects small (avoid large payloads)
 * 4. Use consistent naming conventions for actions and context keys
 * 5. Track both success and failure paths
 * 6. Add timing information for performance-critical operations
 * 7. Test RUM in development before deploying to production
 * 8. Adjust sampling rates based on traffic volume
 * 9. Use session replay judiciously (consider privacy and cost)
 * 10. Regularly review RUM data to identify issues and opportunities
 */


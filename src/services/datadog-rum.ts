import { datadogRum } from '@datadog/browser-rum';

export interface RumConfig {
  applicationId: string;
  clientToken: string;
  site?: string;
  service?: string;
  env?: string;
  version?: string;
  sessionSampleRate?: number;
  sessionReplaySampleRate?: number;
  trackUserInteractions?: boolean;
  trackResources?: boolean;
  trackLongTasks?: boolean;
  defaultPrivacyLevel?: 'allow' | 'mask' | 'mask-user-input';
}

/**
 * Initialize Datadog Real User Monitoring (RUM)
 * Call this function as early as possible in your application
 */
export function initDatadogRum(config?: Partial<RumConfig>): void {
  // Get configuration from environment variables with fallbacks
  const applicationId = config?.applicationId || import.meta.env.VITE_DD_RUM_APPLICATION_ID;
  const clientToken = config?.clientToken || import.meta.env.VITE_DD_RUM_CLIENT_TOKEN;
  const site = config?.site || import.meta.env.VITE_DD_SITE || 'datadoghq.com';
  const service = config?.service || import.meta.env.VITE_DD_SERVICE || 'datadog-cspm-report-generator';
  const env = config?.env || import.meta.env.VITE_DD_ENV || import.meta.env.MODE || 'development';
  const version = config?.version || import.meta.env.VITE_DD_VERSION || '1.0.0';

  // Skip initialization if required credentials are missing
  if (!applicationId || !clientToken) {
    console.warn(
      'Datadog RUM not initialized: Missing applicationId or clientToken. ' +
      'Set VITE_DD_RUM_APPLICATION_ID and VITE_DD_RUM_CLIENT_TOKEN environment variables.'
    );
    return;
  }

  try {
    datadogRum.init({
      applicationId,
      clientToken,
      site,
      service,
      env,
      version,
      // Session sampling - 100% means all sessions are tracked
      sessionSampleRate: config?.sessionSampleRate ?? 100,
      // Session replay sampling - adjust based on your needs (0-100)
      sessionReplaySampleRate: config?.sessionReplaySampleRate ?? 100,
      // Track user interactions (clicks, etc.)
      trackUserInteractions: config?.trackUserInteractions ?? true,
      // Track resources (XHR, Fetch, etc.)
      trackResources: config?.trackResources ?? true,
      // Track long tasks that block the main thread
      trackLongTasks: config?.trackLongTasks ?? true,
      // Track Back/Forward Cache views
      trackBfcacheViews: true,
      // Privacy level for session replay
      defaultPrivacyLevel: config?.defaultPrivacyLevel ?? 'mask-user-input',
      // Enable distributed tracing between frontend and backend
      allowedTracingUrls: [
        // Allow tracing for backend API calls
        { match: /^https?:\/\/.*\/api\/.*/, propagatorTypes: ['datadog'] },
        // Add your production URL here when deployed
        { match: 'https://datadog-cspm-report-generator-449012790678.us-central1.run.app/', propagatorTypes: ['datadog'] }
      ],
    });

    // Start session replay recording
    datadogRum.startSessionReplayRecording();

    console.log('Datadog RUM initialized successfully', {
      applicationId,
      service,
      env,
      version,
      site
    });
  } catch (error) {
    console.error('Failed to initialize Datadog RUM:', error);
  }
}

/**
 * Set user context for RUM
 * Call this after user authentication
 */
export function setRumUser(user: { id?: string; name?: string; email?: string }): void {
  if (datadogRum.getInternalContext()) {
    datadogRum.setUser(user);
    console.log('Datadog RUM user context set', { userId: user.id, email: user.email });
  }
}

/**
 * Fetch user information from IAP headers via backend API
 * and set it in RUM context
 * 
 * This should be called after RUM initialization when using Cloud Run with IAP
 */
export async function fetchAndSetRumUser(): Promise<void> {
  try {
    // Backend API URL - uses relative URL in production (nginx proxy), localhost in dev
    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 
      (import.meta.env.DEV ? 'http://localhost:3002' : '');
    
    const response = await fetch(`${BACKEND_URL}/api/user`, {
      method: 'GET',
      credentials: 'include', // Include cookies for authentication
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.warn('Failed to fetch user info from IAP:', response.status);
      return;
    }
    
    const data = await response.json();
    
    if (data.authenticated && data.user) {
      // Set user context in RUM
      setRumUser({
        id: data.user.id,
        name: data.user.name,
        email: data.user.email
      });
      
      console.log('User authenticated via IAP and set in RUM', {
        email: data.user.email,
        name: data.user.name
      });
    } else {
      console.log('User not authenticated via IAP');
    }
  } catch (error) {
    console.warn('Error fetching user info from IAP:', error);
    // Don't throw - RUM should still work without user context
  }
}

/**
 * Add custom context to RUM
 */
export function addRumContext(key: string, value: any): void {
  if (datadogRum.getInternalContext()) {
    datadogRum.setGlobalContextProperty(key, value);
  }
}

/**
 * Remove custom context from RUM
 */
export function removeRumContext(key: string): void {
  if (datadogRum.getInternalContext()) {
    datadogRum.removeGlobalContextProperty(key);
  }
}

/**
 * Add a custom action to RUM
 */
export function addRumAction(name: string, context?: object): void {
  if (datadogRum.getInternalContext()) {
    datadogRum.addAction(name, context);
  }
}

/**
 * Add a custom error to RUM
 */
export function addRumError(error: Error, context?: object): void {
  if (datadogRum.getInternalContext()) {
    datadogRum.addError(error, context);
  }
}

// Export the RUM instance for advanced usage
export { datadogRum };


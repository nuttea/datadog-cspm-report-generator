/**
 * Custom Error Classes for Better Error Handling
 * 
 * Provides specific error types for different failure scenarios
 * with actionable error messages and recovery suggestions.
 */

/**
 * Base class for all application errors
 */
export class AppError extends Error {
  public readonly userMessage: string;
  public readonly recoverable: boolean;
  public readonly isOperational: boolean;
  public readonly statusCode?: number;

  constructor(
    message: string,
    userMessage?: string,
    isOperational: boolean = true,
    statusCode?: number
  ) {
    super(message);
    this.name = this.constructor.name;
    this.userMessage = userMessage || message;
    this.isOperational = isOperational;
    this.recoverable = isOperational; // Alias for backwards compatibility
    this.statusCode = statusCode || 500;
    
    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Authentication errors (invalid API keys, permissions)
 */
export class AuthenticationError extends AppError {
  constructor(message: string, statusCode?: number) {
    super(
      message,
      'Authentication failed. Please check your API keys and ensure they have the correct permissions.',
      true,
      statusCode || 401
    );
  }
}

/**
 * Network errors (connection issues, timeouts)
 */
export class NetworkError extends AppError {
  public readonly retryable: boolean;

  constructor(message: string = 'Network error occurred', retryable: boolean = true) {
    super(
      message,
      'Network error occurred. Please check your internet connection and try again.',
      true,
      503
    );
    this.retryable = retryable;
  }
}

/**
 * API errors from Datadog or backend
 */
export class APIError extends AppError {
  public readonly endpoint: string;

  constructor(
    message: string,
    endpoint: string,
    statusCode: number,
    userMessage?: string
  ) {
    super(
      message,
      userMessage || 'An error occurred while fetching data from the API.',
      statusCode < 500,
      statusCode
    );
    this.endpoint = endpoint;
  }
}

/**
 * Backend service errors
 */
export class BackendError extends AppError {
  constructor(message: string, statusCode?: number) {
    super(
      message,
      'Backend service error. Please ensure the backend server is running and try again.',
      true,
      statusCode || 500
    );
  }
}

/**
 * Data validation errors
 */
export class ValidationError extends AppError {
  public readonly field?: string;

  constructor(message: string, field?: string) {
    super(
      message,
      'Invalid input. Please check your entries and try again.',
      true,
      400
    );
    this.field = field;
  }
}

/**
 * AI/Gemini errors
 */
export class AIError extends AppError {
  constructor(message: string = 'AI generation failed') {
    super(
      message,
      'AI service error. The report generation service is temporarily unavailable. Please try again.',
      true,
      503
    );
  }
}

/**
 * Rate limit errors
 */
export class RateLimitError extends AppError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number) {
    super(
      message,
      `Rate limit exceeded. Please wait ${retryAfter ? Math.ceil(retryAfter / 1000) + ' seconds' : 'a moment'} before trying again.`,
      true,
      429
    );
    this.retryAfter = retryAfter;
  }
}

/**
 * Resource not found errors
 */
export class NotFoundError extends AppError {
  constructor(resource?: string) {
    const message = resource ? `${resource} not found` : 'Resource not found';
    const userMessage = resource 
      ? `The requested ${resource} was not found. Please check your selection and try again.`
      : 'The requested resource was not found.';
    super(
      message,
      userMessage,
      false,
      404
    );
  }
}

/**
 * Timeout errors
 */
export class TimeoutError extends AppError {
  constructor(operation: string, timeout: number) {
    super(
      `Operation timed out: ${operation} after ${timeout}ms`,
      `The operation took too long to complete. Please try again or contact support if the issue persists.`,
      true,
      408
    );
  }
}

/**
 * Parse response and create appropriate error
 */
export async function createErrorFromResponse(
  response: Response,
  endpoint: string
): Promise<AppError> {
  const statusCode = response.status;
  let errorData: any = {};
  
  try {
    errorData = await response.json();
  } catch {
    // Response body is not JSON
    errorData = { message: response.statusText };
  }

  const message = errorData.error || errorData.message || response.statusText;

  // Map status codes to specific error types
  switch (statusCode) {
    case 401:
    case 403:
      return new AuthenticationError(message, statusCode);
    
    case 404:
      return new NotFoundError(endpoint);
    
    case 408:
      return new TimeoutError(endpoint, 30000);
    
    case 429:
      const retryAfter = response.headers.get('Retry-After');
      return new RateLimitError(
        message,
        retryAfter ? parseInt(retryAfter) * 1000 : undefined
      );
    
    case 500:
    case 502:
    case 503:
    case 504:
      if (endpoint.includes('localhost')) {
        return new BackendError(message, statusCode);
      }
      return new APIError(message, endpoint, statusCode);
    
    default:
      return new APIError(message, endpoint, statusCode);
  }
}

/**
 * Get user-friendly error message with recovery suggestions
 */
export function getUserErrorMessage(error: Error | AppError): {
  title: string;
  message: string;
  suggestions: string[];
} {
  // Handle custom app errors
  if (error instanceof AppError) {
    const suggestions: string[] = [];

    if (error instanceof AuthenticationError) {
      suggestions.push('Verify your API keys are correct');
      suggestions.push('Check that your App Key has the required permissions');
      suggestions.push('Ensure you selected the correct Datadog region');
    } else if (error instanceof BackendError) {
      suggestions.push('Check that the backend server is running (npm run backend)');
      suggestions.push('Verify the backend URL is correct');
      suggestions.push('Check the browser console for more details');
    } else if (error instanceof NetworkError) {
      suggestions.push('Check your internet connection');
      if (error.retryable) {
        suggestions.push('Click "Retry" to try again');
      }
    } else if (error instanceof RateLimitError) {
      suggestions.push(`Wait ${error.retryAfter ? Math.ceil(error.retryAfter / 1000) + ' seconds' : 'a few moments'}`);
      suggestions.push('Try again after the wait period');
    } else if (error instanceof AIError) {
      suggestions.push('Wait a moment and try again');
      suggestions.push('Check if Gemini API key is valid');
    }

    return {
      title: error.name.replace(/([A-Z])/g, ' $1').trim(),
      message: error.userMessage,
      suggestions
    };
  }

  // Handle generic errors
  const message = error.message || 'An unexpected error occurred';
  
  return {
    title: 'Error',
    message,
    suggestions: [
      'Try refreshing the page',
      'Check the browser console for more details',
      'Contact support if the issue persists'
    ]
  };
}

/**
 * Log error for debugging and send to Datadog RUM
 */
export function logError(error: Error | AppError, context?: Record<string, any>) {
  const timestamp = new Date().toISOString();
  
  console.group(`🔴 Error: ${error.name} [${timestamp}]`);
  console.error('Message:', error.message);
  
  if (error instanceof AppError) {
    console.error('User Message:', error.userMessage);
    console.error('Recoverable:', error.recoverable);
    console.error('Status Code:', error.statusCode);
  }
  
  if (context) {
    console.error('Context:', context);
  }
  
  console.error('Stack:', error.stack);
  console.groupEnd();

  // Send error to Datadog RUM if available
  try {
    // Dynamic import to avoid circular dependencies
    import('../services/datadog-rum').then(({ addRumError }) => {
      const rumContext: Record<string, any> = {
        timestamp,
        ...(context || {})
      };

      // Add AppError-specific fields
      if (error instanceof AppError) {
        rumContext.userMessage = error.userMessage;
        rumContext.recoverable = error.recoverable;
        rumContext.statusCode = error.statusCode;
        rumContext.isOperational = error.isOperational;
      }

      addRumError(error, rumContext);
    }).catch(() => {
      // Silently fail if RUM is not available
    });
  } catch {
    // Silently fail if RUM is not available
  }
}


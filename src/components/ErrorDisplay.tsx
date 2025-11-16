/**
 * Error Display Component
 * 
 * Displays user-friendly error messages with actionable suggestions
 */

import React from 'react';
import { ExclamationIcon } from './icons';
import { getUserErrorMessage, AppError } from '../types/errors';

interface ErrorDisplayProps {
  error: Error | AppError | string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onRetry, onDismiss }) => {
  // Return null if no error
  if (!error) return null;
  
  // Convert string errors to Error objects
  const errorObj = typeof error === 'string' ? new Error(error) : error;
  
  // Get user-friendly error information
  const { title, message, suggestions } = getUserErrorMessage(errorObj);
  
  // Determine if error is recoverable
  const isRecoverable = errorObj instanceof AppError ? errorObj.recoverable : true;

  return (
    <div className="mt-6 bg-red-900/30 border border-red-500/50 rounded-xl p-6 shadow-lg" role="alert">
      <div className="flex items-start">
        {/* Icon */}
        <div className="flex-shrink-0 mr-4">
          <div className="bg-red-500/20 rounded-full p-2">
            <ExclamationIcon className="h-6 w-6 text-red-400" aria-hidden="true" />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Title */}
          <h3 className="text-lg font-semibold text-red-200 mb-2">
            {title}
          </h3>

          {/* Message */}
          <p className="text-red-300 mb-4">
            {message}
          </p>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="bg-red-900/20 rounded-lg p-4 mb-4">
              <h4 className="text-sm font-semibold text-red-200 mb-2">
                Suggested Actions:
              </h4>
              <ul className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <li key={index} className="text-sm text-red-300 flex items-start">
                    <span className="text-scg-orange mr-2">•</span>
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {onRetry && isRecoverable && (
              <button
                onClick={onRetry}
                className="bg-gradient-to-r from-scg-blue to-scg-blue-dark hover:from-scg-blue-dark hover:to-scg-blue text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-scg-blue/50 text-sm font-semibold"
              >
                Retry
              </button>
            )}
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all border border-white/30 text-sm font-semibold"
              >
                Dismiss
              </button>
            )}
          </div>

          {/* Technical Details (Development Only) */}
          {process.env.NODE_ENV === 'development' && (
            <details className="mt-4 text-xs">
              <summary className="cursor-pointer text-red-400 hover:text-red-200 font-semibold">
                Technical Details (Dev Only)
              </summary>
              <div className="mt-2 bg-black/30 rounded p-2 overflow-x-auto">
                <pre className="text-red-300 whitespace-pre-wrap">
                  {errorObj.stack || errorObj.message}
                </pre>
                {errorObj instanceof AppError && (
                  <div className="mt-2 text-red-400">
                    <div>Status Code: {errorObj.statusCode}</div>
                    <div>Recoverable: {errorObj.recoverable ? 'Yes' : 'No'}</div>
                  </div>
                )}
              </div>
            </details>
          )}
        </div>

        {/* Close Button */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 ml-4 text-red-400 hover:text-red-200 transition-colors"
            aria-label="Dismiss error"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorDisplay;


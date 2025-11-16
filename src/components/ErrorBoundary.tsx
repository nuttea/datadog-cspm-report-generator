/**
 * Error Boundary Component
 * 
 * Catches React errors and displays a friendly error UI
 * instead of crashing the entire application.
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ExclamationIcon } from './icons';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorInfo: null
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // You can also log to an error reporting service here
    // logErrorToService(error, errorInfo);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-scg-navy via-scg-dark to-slate-900 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full">
            <div className="bg-white/5 backdrop-blur-sm border border-red-500/50 rounded-xl shadow-2xl p-8">
              {/* Error Icon */}
              <div className="flex justify-center mb-6">
                <div className="bg-red-500/20 rounded-full p-4">
                  <ExclamationIcon className="h-16 w-16 text-red-400" />
                </div>
              </div>

              {/* Error Title */}
              <h1 className="text-3xl font-bold text-white text-center mb-4">
                Something Went Wrong
              </h1>

              {/* Error Message */}
              <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-4 mb-6">
                <p className="text-red-200 text-center">
                  {this.state.error?.message || 'An unexpected error occurred'}
                </p>
              </div>

              {/* Suggestions */}
              <div className="bg-white/5 rounded-lg p-4 mb-6">
                <h2 className="text-lg font-semibold text-white mb-3">
                  What you can do:
                </h2>
                <ul className="space-y-2 text-slate-300">
                  <li className="flex items-start">
                    <span className="text-scg-orange mr-2">•</span>
                    <span>Try refreshing the page</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-scg-orange mr-2">•</span>
                    <span>Clear your browser cache and reload</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-scg-orange mr-2">•</span>
                    <span>Check the browser console for more details</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-scg-orange mr-2">•</span>
                    <span>Contact support if the issue persists</span>
                  </li>
                </ul>
              </div>

              {/* Actions */}
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="bg-gradient-to-r from-scg-blue to-scg-blue-dark hover:from-scg-blue-dark hover:to-scg-blue text-white px-6 py-3 rounded-lg transition-all shadow-lg hover:shadow-scg-blue/50 font-semibold"
                >
                  Reload Page
                </button>
                <button
                  onClick={this.handleReset}
                  className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg transition-all border border-white/30 font-semibold"
                >
                  Try Again
                </button>
              </div>

              {/* Error Details (Development Only) */}
              {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
                <details className="mt-6 bg-black/30 rounded-lg p-4 text-xs">
                  <summary className="cursor-pointer text-slate-400 hover:text-slate-200 font-semibold mb-2">
                    Error Details (Development Only)
                  </summary>
                  <div className="mt-2 space-y-2">
                    <div>
                      <strong className="text-red-400">Error:</strong>
                      <pre className="text-slate-300 mt-1 overflow-x-auto">
                        {this.state.error?.toString()}
                      </pre>
                    </div>
                    <div>
                      <strong className="text-red-400">Component Stack:</strong>
                      <pre className="text-slate-300 mt-1 overflow-x-auto whitespace-pre-wrap">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </div>
                    <div>
                      <strong className="text-red-400">Stack Trace:</strong>
                      <pre className="text-slate-300 mt-1 overflow-x-auto whitespace-pre-wrap">
                        {this.state.error?.stack}
                      </pre>
                    </div>
                  </div>
                </details>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;


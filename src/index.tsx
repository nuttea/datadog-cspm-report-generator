
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initDatadogRum, fetchAndSetRumUser } from '@services/datadog-rum';

// Initialize Datadog RUM as early as possible
initDatadogRum();

// Fetch and set user information from IAP headers (for Cloud Run with IAP)
// This runs asynchronously and won't block app startup
fetchAndSetRumUser().catch(err => {
  console.warn('Failed to set RUM user context:', err);
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

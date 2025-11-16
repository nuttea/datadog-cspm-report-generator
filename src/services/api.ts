/**
 * API Service
 * 
 * Handles all API calls to the backend service for fetching Datadog CSPM findings.
 * This service acts as a proxy layer between the frontend and the backend API,
 * providing a clean interface for data fetching with proper error handling.
 * 
 * @module services/api
 */

import { Finding } from '../types';

// Constants
const DEFAULT_BACKEND_URL_DEV = 'http://localhost:3002';
const DEFAULT_BACKEND_URL_PROD = '/api';
const DEFAULT_FINDINGS_LIMIT = 1000;

// Get backend URL from environment
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 
  (import.meta.env.DEV ? DEFAULT_BACKEND_URL_DEV : DEFAULT_BACKEND_URL_PROD);

/**
 * Parameters for fetching findings from the backend
 */
export interface FetchFindingsParams {
  /** Datadog region (e.g., 'us1', 'eu1', 'ap1') */
  region: string;
  /** Maximum number of findings to fetch (default: 1000) */
  limit?: number;
  /** Optional Datadog API key (if not using backend defaults) */
  apiKey?: string;
  /** Optional Datadog Application key (if not using backend defaults) */
  appKey?: string;
}

/**
 * Parameters for fetching findings count
 */
export interface FetchFindingsCountParams {
  /** Datadog region (e.g., 'us1', 'eu1', 'ap1') */
  region: string;
  /** Optional Datadog API key (if not using backend defaults) */
  apiKey?: string;
  /** Optional Datadog Application key (if not using backend defaults) */
  appKey?: string;
}

/**
 * Fetches the total count of findings from the backend
 * 
 * This function queries the backend to get the total number of CSPM findings
 * available for the specified region. Useful for pagination and progress indicators.
 * 
 * @param {FetchFindingsCountParams} params - The parameters for fetching count
 * @returns {Promise<number>} The total count of findings
 * @throws {Error} When the backend request fails or returns an error
 * 
 * @example
 * ```typescript
 * const count = await fetchFindingsCount({
 *   region: 'us1',
 *   apiKey: 'optional-api-key',
 *   appKey: 'optional-app-key'
 * });
 * console.log(`Found ${count} findings`);
 * ```
 */
export async function fetchFindingsCount(params: FetchFindingsCountParams): Promise<number> {
  const response = await fetch(`${BACKEND_URL}/api/findings/count`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      region: params.region,
      ...(params.apiKey && { apiKey: params.apiKey }),
      ...(params.appKey && { appKey: params.appKey }),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || errorData.message || `Backend error: ${response.status}`);
  }

  const data = await response.json();
  return data.totalCount || 0;
}

/**
 * Fetches findings from the backend API
 * 
 * Retrieves CSPM findings from Datadog through the backend proxy service.
 * The backend handles authentication and makes the actual API call to Datadog,
 * keeping API credentials secure.
 * 
 * @param {FetchFindingsParams} params - The parameters for fetching findings
 * @returns {Promise<Finding[]>} Array of findings from Datadog CSPM
 * @throws {Error} When the backend request fails or returns an error
 * 
 * @example
 * ```typescript
 * const findings = await fetchFindings({
 *   region: 'us1',
 *   limit: 500,
 *   apiKey: 'optional-custom-key',
 *   appKey: 'optional-custom-app-key'
 * });
 * console.log(`Retrieved ${findings.length} findings`);
 * ```
 */
export async function fetchFindings(params: FetchFindingsParams): Promise<Finding[]> {
  const response = await fetch(`${BACKEND_URL}/api/findings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      region: params.region,
      limit: params.limit || DEFAULT_FINDINGS_LIMIT,
      ...(params.apiKey && { apiKey: params.apiKey }),
      ...(params.appKey && { appKey: params.appKey }),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || errorData.message || `Backend error: ${response.status}`);
  }

  const data = await response.json();
  return data.findings || [];
}

/**
 * Gets the configured backend URL
 * 
 * Returns the backend API URL based on environment configuration.
 * Useful for debugging and displaying connection information to users.
 * 
 * @returns {string} The backend API URL
 * 
 * @example
 * ```typescript
 * const url = getBackendUrl();
 * console.log(`Connecting to backend at: ${url}`);
 * ```
 */
export function getBackendUrl(): string {
  return BACKEND_URL;
}


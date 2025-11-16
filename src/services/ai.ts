/**
 * AI Service
 * 
 * Handles AI-powered report generation via backend API
 * 
 * @deprecated Direct usage of this service is deprecated. 
 * The frontend now calls the backend API directly in App.tsx for better security.
 * This file is kept for reference and potential future use.
 */

import { AIError } from '../types/errors';

// Backend API URL - uses relative URL in production (nginx proxy), localhost in dev
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 
  (import.meta.env.DEV ? 'http://localhost:3002' : '');

/**
 * Generate AI-enriched content for a rule via backend API
 * 
 * @param ruleId - The Datadog rule ID
 * @param ruleName - Human-readable rule name
 * @param findingsCount - Number of findings for this rule
 * @returns Promise<string> - The AI-generated enriched content
 * 
 * @example
 * ```typescript
 * const content = await generateRuleEnrichment(
 *   'def-000-3tk',
 *   'S3 Bucket Public Access',
 *   5
 * );
 * ```
 */
export async function generateRuleEnrichment(
  ruleId: string,
  ruleName: string,
  findingsCount: number
): Promise<string> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/generate-enrichment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ruleId,
        ruleName,
        findingsCount
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new AIError(
        errorData.message || 'Failed to generate AI enrichment'
      );
    }

    const data = await response.json();
    return data.enrichedContent;
  } catch (error) {
    if (error instanceof AIError) {
      throw error;
    }
    throw new AIError(
      error instanceof Error ? error.message : 'Failed to generate AI enrichment'
    );
  }
}

/**
 * Generate executive summary for the entire report
 * 
 * @deprecated This function is not currently used and would need backend API support
 * @param totalFindings - Total number of findings
 * @param criticalCount - Number of critical findings
 * @param highCount - Number of high severity findings
 * @param mediumCount - Number of medium severity findings
 * @param lowCount - Number of low severity findings
 * @param uniqueRulesCount - Number of unique rules triggered
 * @returns Promise<string> - The AI-generated executive summary
 */
export async function generateExecutiveSummary(
  totalFindings: number,
  criticalCount: number,
  highCount: number,
  mediumCount: number,
  lowCount: number,
  uniqueRulesCount: number
): Promise<string> {
  // Note: Backend API endpoint for executive summary not yet implemented
  // This would require adding a new endpoint: POST /api/generate-summary
  throw new AIError('Executive summary generation not yet implemented via backend API');
}

/**
 * Generate next steps recommendations
 * 
 * @deprecated This function is not currently used and would need backend API support
 * @param topIssues - Array of top security issues
 * @returns Promise<string> - The AI-generated next steps recommendations
 */
export async function generateNextSteps(
  topIssues: string[]
): Promise<string> {
  // Note: Backend API endpoint for next steps not yet implemented
  // This would require adding a new endpoint: POST /api/generate-next-steps
  throw new AIError('Next steps generation not yet implemented via backend API');
}


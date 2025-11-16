/**
 * Input Validation Schemas using Zod
 * 
 * Provides type-safe validation for all API endpoint inputs.
 * Helps prevent invalid data and potential security issues.
 * 
 * @module server/validation
 */

import { z } from 'zod';

// Valid Datadog regions
const VALID_REGIONS = ['us1', 'us3', 'us5', 'eu1', 'ap1', 'gov'];

// Findings limit constraints
const MIN_LIMIT = 1;
const MAX_LIMIT = 1000;

/**
 * Schema for fetching findings
 */
export const fetchFindingsSchema = z.object({
  region: z.enum(VALID_REGIONS, {
    errorMap: () => ({ message: `Region must be one of: ${VALID_REGIONS.join(', ')}` })
  }).default('us1'),
  
  limit: z.number()
    .int('Limit must be an integer')
    .min(MIN_LIMIT, `Limit must be at least ${MIN_LIMIT}`)
    .max(MAX_LIMIT, `Limit cannot exceed ${MAX_LIMIT}`)
    .default(1000)
    .optional(),
  
  apiKey: z.string()
    .min(32, 'API key must be at least 32 characters')
    .max(128, 'API key cannot exceed 128 characters')
    .optional(),
  
  appKey: z.string()
    .min(32, 'Application key must be at least 32 characters')
    .max(128, 'Application key cannot exceed 128 characters')
    .optional(),
});

/**
 * Schema for fetching findings count
 */
export const fetchFindingsCountSchema = z.object({
  region: z.enum(VALID_REGIONS, {
    errorMap: () => ({ message: `Region must be one of: ${VALID_REGIONS.join(', ')}` })
  }).default('us1'),
  
  apiKey: z.string()
    .min(32, 'API key must be at least 32 characters')
    .max(128, 'API key cannot exceed 128 characters')
    .optional(),
  
  appKey: z.string()
    .min(32, 'Application key must be at least 32 characters')
    .max(128, 'Application key cannot exceed 128 characters')
    .optional(),
});

/**
 * Schema for testing API keys
 */
export const testKeysSchema = z.object({
  region: z.enum(VALID_REGIONS, {
    errorMap: () => ({ message: `Region must be one of: ${VALID_REGIONS.join(', ')}` })
  }).default('us1'),
  
  apiKey: z.string()
    .min(32, 'API key must be at least 32 characters')
    .max(128, 'API key cannot exceed 128 characters')
    .optional(),
  
  appKey: z.string()
    .min(32, 'Application key must be at least 32 characters')
    .max(128, 'Application key cannot exceed 128 characters')
    .optional(),
});

/**
 * Schema for generating AI enrichment for a single rule
 */
export const generateEnrichmentSchema = z.object({
  ruleId: z.string()
    .min(1, 'Rule ID is required')
    .max(200, 'Rule ID cannot exceed 200 characters'),
  
  ruleName: z.string()
    .min(1, 'Rule name is required')
    .max(500, 'Rule name cannot exceed 500 characters'),
  
  findingsCount: z.number()
    .int('Findings count must be an integer')
    .min(1, 'Findings count must be at least 1')
    .max(10000, 'Findings count cannot exceed 10000'),
});

/**
 * Schema for batch generating AI enrichments for multiple rules
 */
export const generateEnrichmentsSchema = z.object({
  rules: z.array(z.object({
    ruleId: z.string().min(1).max(200),
    ruleName: z.string().min(1).max(500),
    findingsCount: z.number().int().min(1).max(10000),
  }))
  .min(1, 'At least one rule is required')
  .max(100, 'Cannot process more than 100 rules at once'),
});

/**
 * Middleware for validating request body against a Zod schema
 * 
 * @param {z.ZodSchema} schema - The Zod schema to validate against
 * @returns {Function} Express middleware function
 * 
 * @example
 * ```javascript
 * app.post('/api/findings', 
 *   validateRequest(fetchFindingsSchema),
 *   async (req, res) => {
 *     // req.body is now validated and type-safe
 *   }
 * );
 * ```
 */
export function validateRequest(schema) {
  return (req, res, next) => {
    try {
      // Validate and parse the request body
      const validated = schema.parse(req.body);
      
      // Replace req.body with validated/parsed data
      req.body = validated;
      
      next();
    } catch (error) {
      // Zod validation error
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation error',
          message: 'Invalid request parameters',
          details: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      
      // Other errors
      next(error);
    }
  };
}


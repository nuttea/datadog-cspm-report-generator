/**
 * Mock Data for Tests
 * 
 * Shared mock data used across tests
 */

import { Finding, EnrichedFindingData } from '@types';

export const mockFinding: Finding = {
  id: 'finding-1',
  rule_id: 'rule-123',
  rule_name: 'S3 Bucket Public Access',
  resource_id: 'arn:aws:s3:::my-bucket',
  resource_type: 'aws_s3_bucket',
  status: 'failed',
  severity: 'high',
  message: 'S3 bucket has public access enabled',
  evaluation_changed_at: '2025-11-15T00:00:00Z',
  tags: ['env:production', 'team:platform'],
};

export const mockFindings: Finding[] = [
  mockFinding,
  {
    ...mockFinding,
    id: 'finding-2',
    rule_id: 'rule-456',
    rule_name: 'EC2 Instance Without IMDSv2',
    severity: 'medium',
  },
  {
    ...mockFinding,
    id: 'finding-3',
    rule_id: 'rule-789',
    rule_name: 'IAM User Without MFA',
    severity: 'critical',
  },
];

export const mockEnrichedFinding: EnrichedFindingData = {
  rule_id: 'rule-123',
  rule_name: 'S3 Bucket Public Access',
  findings_count: 5,
  severity: 'high',
  resources: ['arn:aws:s3:::bucket-1', 'arn:aws:s3:::bucket-2'],
  frameworks: ['CIS', 'PCI DSS'],
  datadog_link: 'https://app.datadoghq.com/security/compliance?query=@workflow.rule.id:rule-123',
};

export const mockAIEnrichment = `
## S3 Bucket Public Access

This rule checks if S3 buckets have public access enabled. Public S3 buckets can expose sensitive data to unauthorized users.

**Why it matters:** Publicly accessible S3 buckets are a common cause of data breaches.

**How to fix:** Disable public access using S3 Block Public Access settings.

[View in Datadog →](https://app.datadoghq.com/security/compliance?query=@workflow.rule.id:rule-123)
`;

export const mockApiResponse = {
  totalCount: 100,
  findings: mockFindings,
};

export const mockCachedData = {
  ruleId: 'rule-123',
  content: mockAIEnrichment,
  timestamp: Date.now(),
};


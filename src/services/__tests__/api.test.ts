/**
 * API Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fetchFindingsCount, fetchFindings, getBackendUrl } from '../api';
import { mockFetchResponse } from '../../test/utils/testUtils';
import { mockApiResponse } from '../../test/mocks/mockData';

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe('getBackendUrl', () => {
    it('should return backend URL', () => {
      const url = getBackendUrl();
      expect(url).toBeTruthy();
      expect(typeof url).toBe('string');
    });
  });

  describe('fetchFindingsCount', () => {
    it('should fetch findings count successfully', async () => {
      const mockResponse = { totalCount: 100 };
      (global.fetch as any).mockResolvedValue(mockFetchResponse(mockResponse));

      const count = await fetchFindingsCount({ region: 'us1' });

      expect(count).toBe(100);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/findings/count'),
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should throw error on failed request', async () => {
      const mockError = { error: 'Backend error' };
      (global.fetch as any).mockResolvedValue(mockFetchResponse(mockError, false, 500));

      await expect(fetchFindingsCount({ region: 'us1' })).rejects.toThrow();
    });

    it('should include API keys if provided', async () => {
      const mockResponse = { totalCount: 50 };
      (global.fetch as any).mockResolvedValue(mockFetchResponse(mockResponse));

      await fetchFindingsCount({
        region: 'us1',
        apiKey: 'test-api-key',
        appKey: 'test-app-key',
      });

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.apiKey).toBe('test-api-key');
      expect(body.appKey).toBe('test-app-key');
    });
  });

  describe('fetchFindings', () => {
    it('should fetch findings successfully', async () => {
      (global.fetch as any).mockResolvedValue(mockFetchResponse(mockApiResponse));

      const findings = await fetchFindings({ region: 'us1', limit: 100 });

      expect(findings).toEqual(mockApiResponse.findings);
      expect(findings.length).toBeGreaterThan(0);
    });

    it('should use default limit if not provided', async () => {
      (global.fetch as any).mockResolvedValue(mockFetchResponse(mockApiResponse));

      await fetchFindings({ region: 'us1' });

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.limit).toBe(1000); // Default limit
    });

    it('should handle empty findings', async () => {
      const emptyResponse = { findings: [] };
      (global.fetch as any).mockResolvedValue(mockFetchResponse(emptyResponse));

      const findings = await fetchFindings({ region: 'us1' });

      expect(findings).toEqual([]);
    });

    it('should throw error on network failure', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      await expect(fetchFindings({ region: 'us1' })).rejects.toThrow('Network error');
    });
  });
});


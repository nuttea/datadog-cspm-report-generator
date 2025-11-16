/**
 * Cache Service Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  getCachedEnrichment,
  saveEnrichment,
  getCacheStats,
  clearOldCache,
  clearAllCache,
} from '../cache';
import { setupLocalStorageMock } from '../../test/utils/testUtils';

describe('Cache Service', () => {
  beforeEach(() => {
    setupLocalStorageMock();
    clearAllCache();
  });

  describe('saveEnrichment', () => {
    it('should save enrichment to localStorage', () => {
      const ruleId = 'rule-123';
      const content = 'Test enrichment content';

      saveEnrichment(ruleId, content);

      const cached = getCachedEnrichment(ruleId);
      expect(cached).toBe(content);
    });

    it('should overwrite existing enrichment', () => {
      const ruleId = 'rule-123';
      
      saveEnrichment(ruleId, 'First content');
      saveEnrichment(ruleId, 'Updated content');

      const cached = getCachedEnrichment(ruleId);
      expect(cached).toBe('Updated content');
    });
  });

  describe('getCachedEnrichment', () => {
    it('should return null for non-existent cache', () => {
      const cached = getCachedEnrichment('non-existent');
      expect(cached).toBeNull();
    });

    it('should return cached content', () => {
      const ruleId = 'rule-123';
      const content = 'Test content';

      saveEnrichment(ruleId, content);
      const cached = getCachedEnrichment(ruleId);

      expect(cached).toBe(content);
    });

    it('should return null for expired cache', () => {
      const ruleId = 'rule-123';
      const content = 'Test content';

      // Save with old timestamp
      const oldTimestamp = Date.now() - (31 * 24 * 60 * 60 * 1000); // 31 days ago
      const cacheKey = `dd_cspm_cache_${ruleId}`;
      localStorage.setItem(cacheKey, JSON.stringify({
        content,
        timestamp: oldTimestamp,
      }));

      const cached = getCachedEnrichment(ruleId);
      expect(cached).toBeNull();
    });
  });

  describe('getCacheStats', () => {
    it('should return correct cache statistics', () => {
      saveEnrichment('rule-1', 'Content 1');
      saveEnrichment('rule-2', 'Content 2');
      saveEnrichment('rule-3', 'Content 3');

      const stats = getCacheStats();

      expect(stats.count).toBe(3);
      expect(stats.sizeKB).toBeGreaterThan(0);
      expect(stats.ruleIds).toEqual(['rule-1', 'rule-2', 'rule-3']);
    });

    it('should return empty stats when cache is empty', () => {
      const stats = getCacheStats();

      expect(stats.count).toBe(0);
      expect(stats.sizeKB).toBe(0);
      expect(stats.ruleIds).toEqual([]);
    });
  });

  describe('clearOldCache', () => {
    it('should remove expired cache entries', () => {
      const ruleId = 'rule-123';
      
      // Save with old timestamp
      const oldTimestamp = Date.now() - (31 * 24 * 60 * 60 * 1000);
      const cacheKey = `dd_cspm_cache_${ruleId}`;
      localStorage.setItem(cacheKey, JSON.stringify({
        content: 'Old content',
        timestamp: oldTimestamp,
      }));

      clearOldCache(30);

      const cached = getCachedEnrichment(ruleId);
      expect(cached).toBeNull();
    });

    it('should keep recent cache entries', () => {
      const ruleId = 'rule-123';
      const content = 'Recent content';

      saveEnrichment(ruleId, content);
      clearOldCache(30);

      const cached = getCachedEnrichment(ruleId);
      expect(cached).toBe(content);
    });
  });

  describe('clearAllCache', () => {
    it('should remove all cache entries', () => {
      saveEnrichment('rule-1', 'Content 1');
      saveEnrichment('rule-2', 'Content 2');
      saveEnrichment('rule-3', 'Content 3');

      clearAllCache();

      const stats = getCacheStats();
      expect(stats.count).toBe(0);
    });
  });
});


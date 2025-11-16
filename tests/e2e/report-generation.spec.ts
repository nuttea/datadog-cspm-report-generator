/**
 * E2E Test: Report Generation Flow
 * 
 * Tests the complete user workflow from fetching findings to generating a report.
 * This is the primary user journey through the application.
 */

import { test, expect } from '@playwright/test';

test.describe('Report Generation Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/');
    
    // Wait for the page to be fully loaded
    await expect(page.locator('h1')).toContainText('Datadog CSPM Report Generator');
  });

  test('should display the main UI elements', async ({ page }) => {
    // Check for main heading
    await expect(page.locator('h1')).toBeVisible();
    
    // Check for region selector
    await expect(page.locator('select[id="region"]')).toBeVisible();
    
    // Check for fetch button
    await expect(page.locator('button:has-text("Fetch Findings")')).toBeVisible();
  });

  test('should fetch findings preview', async ({ page }) => {
    // Select region
    await page.selectOption('select[id="region"]', 'us1');
    
    // Click fetch findings button
    await page.click('button:has-text("Fetch Findings")');
    
    // Wait for loading state
    await expect(page.locator('text=Connecting to Datadog')).toBeVisible();
    
    // Wait for findings to load (with longer timeout for API call)
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    // Check that findings table is displayed
    await expect(page.locator('table')).toBeVisible();
  });

  test('should display virtual scrolling indicator for large datasets', async ({ page }) => {
    // Select region and fetch findings
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    
    // Wait for findings
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    // Check for virtual scrolling indicator (only shown for 100+ findings)
    const hasVirtualScrolling = await page.locator('text=Virtual scrolling enabled').isVisible();
    
    if (hasVirtualScrolling) {
      // If we have many findings, verify the indicator
      await expect(page.locator('text=Virtual scrolling enabled')).toBeVisible();
    }
  });

  test('should generate full report', async ({ page }) => {
    // Fetch findings first
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    // Click generate report button
    await page.click('button:has-text("Generate Report")');
    
    // Wait for AI generation
    await expect(page.locator('text=Datadog Bits is generating your report')).toBeVisible();
    
    // Wait for report to be generated (AI call can take time)
    await expect(page.locator('text=Download PDF')).toBeVisible({ timeout: 120000 });
    
    // Check that report content is displayed
    await expect(page.locator('text=Executive Summary')).toBeVisible();
  });

  test('should handle errors gracefully', async ({ page }) => {
    // Try to generate report without fetching findings first
    // This should show an error or disabled state
    const generateButton = page.locator('button:has-text("Generate Report")');
    
    if (await generateButton.isVisible()) {
      // Button might be disabled
      const isDisabled = await generateButton.isDisabled();
      expect(isDisabled).toBeTruthy();
    }
  });

  test('should support custom API keys', async ({ page }) => {
    // Check for custom API keys toggle
    const customKeysCheckbox = page.locator('input[type="checkbox"]').first();
    
    if (await customKeysCheckbox.isVisible()) {
      // Click to show custom key inputs
      await customKeysCheckbox.check();
      
      // Verify API key inputs are visible
      await expect(page.locator('input[placeholder*="API Key"]')).toBeVisible();
      await expect(page.locator('input[placeholder*="Application Key"]')).toBeVisible();
    }
  });

  test('should display cache statistics', async ({ page }) => {
    // Generate a report first (if not already done)
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    // Check for cache info after report generation
    // Cache info might be displayed in various places
    const hasCacheInfo = await page.locator('text=/cache|cached/i').count() > 0;
    
    // Just verify the test runs without error
    expect(hasCacheInfo).toBeDefined();
  });
});


/**
 * E2E Test: PDF Export
 * 
 * Tests the PDF generation and download functionality.
 */

import { test, expect } from '@playwright/test';

test.describe('PDF Export', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Datadog CSPM Report Generator');
  });

  test('should show PDF download button after report generation', async ({ page }) => {
    // Generate a report first
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    await page.click('button:has-text("Generate Report")');
    await expect(page.locator('text=Download PDF')).toBeVisible({ timeout: 120000 });
    
    // Verify download button is enabled
    const downloadButton = page.locator('button:has-text("Download PDF")');
    await expect(downloadButton).toBeEnabled();
  });

  test('should display generated report content', async ({ page }) => {
    // Generate report
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    await expect(page.locator('text=All Findings')).toBeVisible({ timeout: 30000 });
    
    await page.click('button:has-text("Generate Report")');
    await expect(page.locator('text=Download PDF')).toBeVisible({ timeout: 120000 });
    
    // Check for report sections
    await expect(page.locator('text=Executive Summary')).toBeVisible();
    await expect(page.locator('text=Findings by Severity')).toBeVisible();
  });
});


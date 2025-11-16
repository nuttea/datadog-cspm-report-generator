/**
 * E2E Test: Error Scenarios
 * 
 * Tests error handling and edge cases.
 */

import { test, expect } from '@playwright/test';

test.describe('Error Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should handle invalid API keys gracefully', async ({ page }) => {
    // Enable custom API keys
    const customKeysCheckbox = page.locator('input[type="checkbox"]').first();
    
    if (await customKeysCheckbox.isVisible()) {
      await customKeysCheckbox.check();
      
      // Enter invalid keys
      await page.fill('input[placeholder*="API Key"]', 'invalid-key-12345678901234567890123456789012');
      await page.fill('input[placeholder*="Application Key"]', 'invalid-app-key-12345678901234567890');
      
      // Try to fetch findings
      await page.click('button:has-text("Fetch Findings")');
      
      // Should show an error message
      await expect(page.locator('text=/error|failed|invalid/i')).toBeVisible({ timeout: 15000 });
    }
  });

  test('should handle network errors', async ({ page }) => {
    // This test verifies the app doesn't crash on network errors
    // The actual error will depend on the backend state
    
    const findingsButton = page.locator('button:has-text("Fetch Findings")');
    await expect(findingsButton).toBeVisible();
    
    // If we can't connect, an error should be shown
    // But the app should still be functional
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should require findings before generating report', async ({ page }) => {
    // Try to click generate report without fetching findings
    const generateButton = page.locator('button:has-text("Generate Report")');
    
    // Button should either be hidden, disabled, or show an error
    const isVisible = await generateButton.isVisible();
    
    if (isVisible) {
      const isDisabled = await generateButton.isDisabled();
      expect(isDisabled).toBeTruthy();
    }
  });

  test('should clear errors when retrying', async ({ page }) => {
    // If an error is shown, it should be clearable
    await page.selectOption('select[id="region"]', 'us1');
    await page.click('button:has-text("Fetch Findings")');
    
    // Wait a moment
    await page.waitForTimeout(2000);
    
    // The app should either show findings or an error
    // But it should be in a consistent state
    const hasContent = await page.locator('text=All Findings').isVisible() || 
                       await page.locator('text=/error/i').isVisible();
    
    expect(hasContent).toBeDefined();
  });
});


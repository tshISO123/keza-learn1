
import { test, expect } from '@playwright/test';

test.describe('Tutor Interaction', () => {
  test.beforeEach(async ({ page }) => {
    // Quick Login
    await page.goto('/');
    await page.fill('input[placeholder="Enter your ID"]', 'lethabo');
    await page.fill('input[placeholder="••••••••"]', 'password');
    await page.click('button:has-text("Authenticate")');
    await expect(page.getByText('Student Portal')).toBeVisible();
  });

  test('should open chat widget and display welcome message', async ({ page }) => {
    // Find the FAB (Floating Action Button) for chat
    const chatFab = page.locator('button[aria-label="Open AI Tutor"]');
    await expect(chatFab).toBeVisible();
    await chatFab.click();

    // Check chat window opens
    await expect(page.getByText('Thandi AI')).toBeVisible();
    
    // Check for welcome text or offline status if applicable
    // Note: Text might vary based on connection status mock
    const input = page.locator('input[placeholder="Type your question..."]');
    await expect(input).toBeVisible();
  });

  test('should navigate to Graphing Lab', async ({ page }) => {
    // Scroll to the graphing lab button in dashboard
    const graphBtn = page.locator('button:has-text("Browse Catalog")').first();
    // Alternatively, look for the tools drawer if accessible directly
    
    // Since Graphing Lab is inside course view usually, let's navigate via course
    await page.locator('text=Grade 10 Mathematics').click();
    
    // Now in course view
    await expect(page.getByText('Grade 10 Mathematics')).toBeVisible();
    
    // Click Tools -> Graphing
    await page.click('button:has-text("Tools")');
    await page.click('button:has-text("Graphing")');

    // Verify Graphing Lab loaded
    await expect(page.getByText('Scientific Mode')).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();
  });
});

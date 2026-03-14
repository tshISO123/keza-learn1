
import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should allow a student to login with dev credentials', async ({ page }) => {
    await page.goto('/');

    // Check we are on the auth screen
    await expect(page.getByText('Rise and Learn')).toBeVisible();

    // Fill credentials (using the dev bypass)
    await page.fill('input[placeholder="Enter your ID"]', 'lethabo');
    await page.fill('input[placeholder="••••••••"]', 'password');
    
    // Submit
    await page.click('button:has-text("Authenticate")');

    // Verification: Expect dashboard to load
    await expect(page.getByText('Student Portal')).toBeVisible();
    await expect(page.getByText('Welcome Back')).toBeVisible();
  });

  test('should switch between login and register modes', async ({ page }) => {
    await page.goto('/');
    
    const toggleBtn = page.getByText('New here? Register Device');
    await toggleBtn.click();
    
    await expect(page.getByText('Join the Future')).toBeVisible();
    await expect(page.getByText('Full Name')).toBeVisible();
    
    const backBtn = page.getByText('Already have an ID? Login');
    await backBtn.click();
    
    await expect(page.getByText('Rise and Learn')).toBeVisible();
  });
});

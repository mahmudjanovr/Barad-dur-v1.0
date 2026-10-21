import { test } from '@playwright/test';

test('capture cinematic screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // Wait 6.5 seconds for 6s cinematic awakening sequence to complete fully
  await page.waitForTimeout(6500);

  const screenshotPath = '/home/snaxcyz/.gemini/antigravity/brain/5db3918c-4e6e-4a9c-a740-0d48e669bfbe/screenshot-awakened.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Successfully captured screenshot to', screenshotPath);
});

import { test } from '@playwright/test';

test('capture cinematic screenshot', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // Wait 6.5 seconds for 6s cinematic awakening sequence to complete fully
  await page.waitForTimeout(6500);

  const currentSessionScreenshot = '/home/snaxcyz/.gemini/antigravity/brain/2af68b76-8662-4e97-b71c-95123fd2595d/screenshot-upgraded.png';
  const searchingSessionScreenshot = '/home/snaxcyz/.gemini/antigravity/brain/2af68b76-8662-4e97-b71c-95123fd2595d/screenshot-searching.png';
  const sessionRefinedScreenshot = '/home/snaxcyz/.gemini/antigravity/brain/b9106656-8667-4aa4-85e4-28805a27efc6/screenshot-refined.png';
  await page.screenshot({ path: currentSessionScreenshot });
  try {
    await page.screenshot({ path: sessionRefinedScreenshot });
  } catch (e) {
    // Ignore if path unavailable
  }

  // Wait an additional 2 seconds during active autonomous gaze search
  await page.waitForTimeout(2000);
  await page.screenshot({ path: searchingSessionScreenshot });

  const camState = await page.evaluate(() => {
    const sm = window.__baradDurApp?.sceneManager;
    return {
      pos: sm?.camera?.position,
      target: sm?.cameraController?.currentTarget,
      fov: sm?.camera?.fov
    };
  });
  console.log('Evaluated Camera State:', JSON.stringify(camState));
  console.log('Successfully captured screenshot to', currentSessionScreenshot);
});

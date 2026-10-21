import { test, expect } from '@playwright/test';

test.describe('Barad-dûr & The Eye of Sauron 3D Cinematic Experience', () => {
  test('renders 3D scene container, vignette, and WebGL canvas', async ({ page }) => {
    await page.goto('/');

    const wrapper = page.locator('#scene-wrapper');
    await expect(wrapper).toBeVisible();

    const webglContainer = page.locator('#webgl-container');
    await expect(webglContainer).toBeVisible();

    // Verify Three.js appended the WebGL canvas
    const canvas = webglContainer.locator('canvas');
    await expect(canvas).toBeAttached();

    const vignette = page.locator('.vignette-overlay');
    await expect(vignette).toBeAttached();
  });

  test('displays cinematic title badge and Mordor subtitles', async ({ page }) => {
    await page.goto('/');

    const titleBadge = page.locator('.scene-title-badge');
    await expect(titleBadge).toBeVisible();
    await expect(titleBadge.locator('h1')).toContainText('Barad-dûr');
    await expect(titleBadge.locator('p')).toContainText('The Great Eye of Sauron');
  });

  test('HUD controls allow quality selection, audio toggle, and replay', async ({ page }) => {
    await page.goto('/');

    // 1. Quality dropdown
    const qualitySelect = page.locator('#select-quality');
    await expect(qualitySelect).toBeVisible();
    await expect(qualitySelect).toHaveValue('balanced');

    await qualitySelect.selectOption('high');
    await expect(qualitySelect).toHaveValue('high');

    // 2. Audio toggle
    const audioBtn = page.locator('#btn-audio');
    await expect(audioBtn).toBeVisible();
    expect(await audioBtn.getAttribute('aria-pressed')).toBe('false');

    await audioBtn.click();
    expect(await audioBtn.getAttribute('aria-pressed')).toBe('true');
    await expect(audioBtn.locator('.btn-label')).toContainText('Ovoz: Yoqiq');

    // 3. Replay awakening
    const replayBtn = page.locator('#btn-replay');
    await expect(replayBtn).toBeVisible();
    await replayBtn.click();

    const wrapper = page.locator('#scene-wrapper');
    await expect(wrapper).toHaveClass(/is-awakening/);
  });

  test('adapts cleanly to mobile viewport without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // iPhone 14
    await page.goto('/');

    const wrapper = page.locator('#scene-wrapper');
    await expect(wrapper).toBeVisible();

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(windowWidth);

    const canvas = page.locator('#webgl-container canvas');
    await expect(canvas).toBeAttached();
  });

  test('respects prefers-reduced-motion media query', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const wrapper = page.locator('#scene-wrapper');
    await expect(wrapper).toBeVisible();

    // In reduced motion mode, awakening sequence bypasses intro
    await expect(wrapper).toHaveClass(/is-awakened/);
  });

  test('autonomous gaze controller is active and updating searching states', async ({ page }) => {
    await page.goto('/');

    const gazeState = await page.evaluate(() => {
      const sm = window.__baradDurApp?.sceneManager;
      const gc = sm?.gazeController;
      if (!gc) return null;
      return {
        hasController: true,
        state: gc.getState(),
        dilation: gc.getPupilDilation(),
        offset: { x: gc.getGazeOffset().x, y: gc.getGazeOffset().y }
      };
    });

    expect(gazeState).not.toBeNull();
    expect(gazeState.hasController).toBe(true);
    expect(['SCANNING', 'INVESTIGATING', 'ALERT', 'FOCUSED', 'RELAXING']).toContain(gazeState.state);
    expect(gazeState.dilation).toBeGreaterThan(0.6);
    expect(gazeState.dilation).toBeLessThan(1.5);
  });

  test('cinematic lighting and atmospheric rays respond to eye gaze', async ({ page }) => {
    await page.goto('/');

    const lightingState = await page.evaluate(() => {
      const sm = window.__baradDurApp?.sceneManager;
      return {
        hasSpot: !!sm?.lighting?.eyeGazeSpot,
        hasMantle: !!sm?.lighting?.eyeMantleLight,
        spotIntensity: sm?.lighting?.eyeGazeSpot?.intensity,
        hasRays: !!sm?.atmosphericRays?.mesh,
        rayVertices: sm?.atmosphericRays?.geometry?.attributes?.position?.count,
        beamOpacity: sm?.atmosphericRays?.material?.uniforms?.uBeamOpacity?.value,
        hasStateMultiplier: sm?.atmosphericRays?.material?.uniforms?.uStateMultiplier !== undefined,
      };
    });

    expect(lightingState.hasSpot).toBe(true);
    expect(lightingState.hasMantle).toBe(true);
    expect(lightingState.hasRays).toBe(true);
    expect(lightingState.spotIntensity).toBeGreaterThan(0);
    expect(lightingState.rayVertices).toBe(24); // 6 cross-quad fan planes
    expect(lightingState.beamOpacity).toBeLessThanOrEqual(0.065); // Subtle restrained opacity
    expect(lightingState.hasStateMultiplier).toBe(true);
  });
});

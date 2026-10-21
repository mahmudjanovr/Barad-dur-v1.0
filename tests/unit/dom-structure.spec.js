import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Barad-dûr & Eye of Sauron 3D DOM Architecture', () => {
  const htmlPath = path.resolve(__dirname, '../../index.html');
  const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

  it('contains the main scene wrapper with accessible roles', () => {
    expect(htmlContent).toContain('id="scene-wrapper"');
    expect(htmlContent).toContain('role="region"');
    expect(htmlContent).toContain('aria-label=');
  });

  it('contains the 3D WebGL mount container and vignette overlay', () => {
    expect(htmlContent).toContain('id="webgl-container"');
    expect(htmlContent).toContain('class="vignette-overlay"');
  });

  it('contains the scene title badge', () => {
    expect(htmlContent).toContain('class="scene-title-badge"');
    expect(htmlContent).toContain('Barad-dûr');
    expect(htmlContent).toContain('The Great Eye of Sauron');
  });

  it('contains audio control and confirms removed quality, replay, and fullscreen controls', () => {
    expect(htmlContent).toContain('id="btn-audio"');
    expect(htmlContent).not.toContain('id="select-quality"');
    expect(htmlContent).not.toContain('id="btn-replay"');
    expect(htmlContent).not.toContain('id="btn-fullscreen"');
  });

  it('references the main 3D application module', () => {
    expect(htmlContent).toContain('src="./src/main.js"');
  });
});

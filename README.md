# Barad-dûr & The Eye of Sauron

Cinematic real-time 3D visualization of Barad-dûr, the Dark Tower of Mordor, with the living Eye of Sauron burning at its summit. Built using Three.js and custom GLSL shaders.

## Overview

This project renders a photorealistic, dark-fantasy cinematic scene directly in the browser:
- **Gothic Fortress Architecture**: Monumental tower constructed from volcanic basalt and obsidian, featuring stepped battlements, flying blade buttresses, cantilevered corbels, and summit horns.
- **Organic Eye of Sauron**: Multi-layered GLSL shader assembly with domain-warped convective flames, a living magnetic vortex iris, and a vertical slit pupil.
- **Autonomous Gaze Controller**: Behavioral state machine that directs the Eye through scanning, investigating, alert, focused, and relaxing states with dynamic pupil dilation.
- **Volumetric Searchlight & Lighting**: Restrained directional searchlight beam and lighting rig that dynamically follows the Eye's attention, casting interactive reveals across the fortress stone.
- **Atmospheric Environment**: Tectonic mountain terrain, molten lava fissures, volumetric smoke plumes, and a GPU-driven ember and ash particle system.
- **Procedural Audio**: Real-time atmospheric drone and volcanic wind synthesized with the Web Audio API without external audio files.

## Tech Stack

- **Rendering**: Three.js (WebGL, EffectComposer, UnrealBloomPass)
- **Shading**: Custom GLSL vertex and fragment shaders with ACES filmic tone mapping
- **Audio**: Web Audio API (procedural oscillators and filtered noise)
- **Tooling**: Vite
- **Testing**: Vitest (unit tests), Playwright (end-to-end tests)

## Prerequisites

- Node.js (v18 or newer recommended)
- npm

## Getting Started

### Installation

Clone the repository and install dependencies:

```bash
npm install
```

### Local Development

Start the local Vite development server:

```bash
npm run dev
```

Open the displayed local URL in a WebGL-compatible browser.

### Production Build

Compile and bundle assets for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Testing

Run unit tests:

```bash
npm test
```

Run end-to-end browser tests:

```bash
npm run test:e2e
```

## Controls

- **Mouse Movement**: Ambient camera parallax and interactive gaze attraction.
- **Click**: Triggers a fiery flare burst across the Eye of Sauron.
- **Audio Toggle (`M` key)**: Toggle procedural atmospheric sound.
- **Accessibility**: Automatically adheres to `prefers-reduced-motion` settings.

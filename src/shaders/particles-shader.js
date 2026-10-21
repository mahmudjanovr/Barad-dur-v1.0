/**
 * 3D GPU Particle Shader for Embers, Sparks, and Rising Ash
 */

export const ParticleVertexShader = `
uniform float uTime;
uniform float uPixelRatio;

attribute vec3 aVelocity;
attribute float aSize;
attribute float aLife;
attribute float aMaxLife;
attribute float aType; // 0: glowing ember, 1: rising ash flake, 2: hot summit spark
attribute float aSeed;

varying float vAlpha;
varying float vType;
varying float vHeat;

void main() {
  vType = aType;

  // Compute cyclical particle age based on seed and time
  float speed = (aType > 1.5) ? 1.4 : ((aType < 0.5) ? 1.0 : 0.6);
  float age = mod(uTime * speed + aSeed * aMaxLife, aMaxLife);
  float progress = age / aMaxLife; // 0.0 -> 1.0

  // 3D Convective displacement
  vec3 pos = position;
  
  // Upward buoyant rise
  pos.y += aVelocity.y * age * 28.0;

  // Thermal turbulence & horizontal drift
  float turbTime = uTime * 1.8 + aSeed * 24.0;
  pos.x += sin(turbTime) * (aVelocity.x * 12.0 + 3.0 * progress);
  pos.z += cos(turbTime * 0.8) * (aVelocity.z * 12.0 + 3.0 * progress);

  // Summit vortex around the Eye (Y ~ 195)
  if (pos.y > 160.0 && pos.y < 230.0) {
    float vortexAngle = uTime * 0.8 + aSeed * 6.28;
    float vortexRadius = 15.0 + sin(uTime + aSeed) * 8.0;
    pos.x += cos(vortexAngle) * vortexRadius * 0.4;
    pos.z += sin(vortexAngle) * vortexRadius * 0.4;
  }

  // Alpha lifecycle: sharp fade in, long burn, gradual fade out
  if (progress < 0.1) {
    vAlpha = progress / 0.1;
  } else if (progress > 0.65) {
    vAlpha = (1.0 - progress) / 0.35;
  } else {
    vAlpha = 1.0;
  }

  // Heat cooling over time
  vHeat = 1.0 - progress;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  // Size attenuation with perspective camera
  float sizeDecay = (aType > 1.5) ? (1.0 - progress * 0.4) : (1.0 - progress * 0.7);
  gl_PointSize = (aSize * sizeDecay * uPixelRatio * 350.0) / -mvPosition.z;
  gl_PointSize = max(1.5, min(gl_PointSize, 45.0));
}
`;

export const ParticleFragmentShader = `
precision highp float;

varying float vAlpha;
varying float vType;
varying float vHeat;

void main() {
  // Soft circular point shape
  vec2 coord = gl_PointCoord - vec2(0.5);
  float dist = length(coord);
  if (dist > 0.5) discard;

  float radialGlow = 1.0 - smoothstep(0.0, 0.5, dist);
  radialGlow = pow(radialGlow, 1.5);

  vec3 color;
  if (vType > 1.5) {
    // Hot summit spark (white -> gold -> orange)
    vec3 colWhite = vec3(1.0, 0.98, 0.9);
    vec3 colGold = vec3(1.0, 0.8, 0.15);
    vec3 colOrange = vec3(1.0, 0.4, 0.05);
    color = mix(colOrange, colGold, smoothstep(0.3, 0.7, vHeat));
    color = mix(color, colWhite, smoothstep(0.7, 1.0, vHeat));
  } else if (vType < 0.5) {
    // Volcanic ember (gold -> orange -> crimson)
    vec3 colGold = vec3(1.0, 0.75, 0.1);
    vec3 colOrange = vec3(1.0, 0.35, 0.02);
    vec3 colCrimson = vec3(0.65, 0.08, 0.01);
    color = mix(colCrimson, colOrange, smoothstep(0.2, 0.6, vHeat));
    color = mix(color, colGold, smoothstep(0.6, 1.0, vHeat));
  } else {
    // Ash flake (dark charcoal with faint ember rim)
    vec3 colAsh = vec3(0.22, 0.16, 0.14);
    vec3 colGlow = vec3(0.6, 0.18, 0.05);
    color = mix(colAsh, colGlow, vHeat * 0.4);
  }

  float alpha = vAlpha * radialGlow * ((vType > 0.5 && vType < 1.5) ? 0.45 : 0.9);
  gl_FragColor = vec4(color * 1.35, alpha);
}
`;

/**
 * 3D Barad-dûr Fortress — Colossal Dark Tower of Mordor
 *
 * Cinematic visual reconstruction inspired by Peter Jackson / Alan Lee / John Howe:
 * - Colossal, slender Gothic fortress silhouette rising out of Gorgoroth
 * - Asymmetric layered composition: broad mountain foundation, massive lower bastions,
 *   stepped central keep with vertical blade pilasters, and staggered secondary towers
 * - Swept flying blade buttresses and cantilevered bartizans clawing into the plain
 * - Formidable summit crown with U-shaped lower shelf and colossal faceted crescent horns
 *   framing the Great Eye without occluding its incandescent anatomy.
 * - Deep obsidian volcanic basalt and forged iron materials with crisp facet edge relief.
 */

import * as THREE from 'three';

function rockNoise3D(x, y, z) {
  const n1 = Math.sin(x * 0.17 + y * 0.11) * Math.cos(z * 0.19 - y * 0.07);
  const n2 = Math.sin(x * 0.43 - z * 0.37 + y * 0.29) * 0.5;
  const n3 = Math.cos(x * 0.91 + y * 0.67 + z * 0.83) * 0.25;
  return (n1 + n2 + n3) / 1.75;
}

export class BaradDurFortress {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'BaradDurFortress';

    this.materials = {};
    this.fissureMeshes = [];
    this.embrasureMeshes = [];

    this.initMaterials();
    this.buildFortress();
  }

  initMaterials() {
    // 1. Primary Volcanic Basalt — deep obsidian-charcoal with readable slate undertones
    this.materials.basalt = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#100e15'),
      roughness: 0.78,
      metalness: 0.30,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.basalt, 1.0, 1.0);

    // 2. Forged Dark Mordor Iron & Structural Blade Ribs
    this.materials.ironBasalt = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0d0b12'),
      roughness: 0.52,
      metalness: 0.65,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.ironBasalt, 0.85, 1.35);

    // 3. Summit Crown & Horns (catching searing radiant glow from the Eye)
    this.materials.summitHorn = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#120d14'),
      roughness: 0.46,
      metalness: 0.58,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.summitHorn, 1.15, 1.40);

    // 4. Recessed Molten Lava Cracks (Restrained crimson-orange internal heat)
    this.materials.lavaFissure = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c81e00'),
      emissive: new THREE.Color('#ff3400'),
      emissiveIntensity: 1.65,
      roughness: 0.35,
    });

    // 5. Micro-scale Internal Forge Slits
    this.materials.embrasure = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff6a00'),
      emissive: new THREE.Color('#ff3d00'),
      emissiveIntensity: 1.95,
      roughness: 0.3,
    });
  }

  /**
   * Injects 3D world-space rock grain, facet edge relief, and radiant proximity bounce
   * from the Eye and lava channels into the dark volcanic PBR stone & iron.
   */
  applyVolcanicRockShader(material, detailScale = 1.0, rimStrength = 1.0) {
    material.onBeforeCompile = (shader) => {
      material.userData.shader = shader;
      shader.uniforms.uDetailScale = { value: detailScale };
      shader.uniforms.uRimStrength = { value: rimStrength };
      shader.uniforms.uEyeIntensity = { value: 1.0 };
      shader.uniforms.uEyeFlare = { value: 0.0 };
      shader.uniforms.uEyeGazeDir = { value: new THREE.Vector3(0, -0.1, 1) };

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         uniform float uDetailScale;
         uniform float uRimStrength;
         uniform float uEyeIntensity;
         uniform float uEyeFlare;
         uniform vec3 uEyeGazeDir;

         float hash31(vec3 p) {
           p = fract(p * vec3(0.1031, 0.1030, 0.0973));
           p += dot(p, p.yxz + 33.33);
           return fract((p.x + p.y) * p.z);
         }

         float noise3D(vec3 x) {
           vec3 i = floor(x);
           vec3 f = fract(x);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
                 mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                 mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
             f.z
           );
         }

         float rockGrain(vec3 p) {
           float f = 0.55 * noise3D(p * 0.22)
                   + 0.30 * noise3D(p * 0.65)
                   + 0.15 * noise3D(p * 1.85);
           return f;
         }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `// Organic 3D volcanic grain & facet edge highlights
         float grain = rockGrain(vWorldPos * uDetailScale);
         float ridgeMask = clamp(0.60 + 0.60 * grain, 0.35, 1.20);

         // Grazing edge factor: highlights protruding architectural ridges across the tower
         float edgeFactor = pow(clamp(1.0 - max(0.0, normal.z), 0.0, 1.0), 1.6);
         float upwardLedge = pow(max(0.0, normal.y), 1.8);

         // 1. Subtle cold slate-iron sheen on left-facing facets & ridges
         float coldKey = pow(max(0.0, dot(normal, normalize(vec3(-0.85, 0.35, 0.38)))), 2.2) * (0.35 + 0.65 * edgeFactor);
         // 2. Subtle volcanic crimson sheen on right-facing facets
         float warmFill = pow(max(0.0, dot(normal, normalize(vec3(0.85, 0.25, 0.45)))), 2.2) * (0.35 + 0.65 * edgeFactor);

         // 3. Directional radiance from the Great Eye (Y = 177, Z = 14) onto the summit & upper ledges
         vec3 toEye = vec3(0.0, 177.0, 14.0) - vWorldPos;
         float eyeDist = length(toEye);
         vec3 eyeDir = toEye / max(0.001, eyeDist);
         float eyeFacing = max(0.0, dot(normal, eyeDir));

         // Dual-tier thermal radiance:
         // A. Hot incandescent core radiance on the summit horns & crown platform (dist < 75)
         float eyeProximityCore = pow(clamp(1.0 - eyeDist / 75.0, 0.0, 1.0), 1.8)
                                * (0.35 * edgeFactor + 0.65 * pow(eyeFacing, 1.4));
         // B. Cascading crimson-amber glow reaching down the upper keep buttresses (dist < 135)
         float eyeProximityBroad = pow(clamp(1.0 - eyeDist / 135.0, 0.0, 1.0), 1.5)
                                 * (0.50 * edgeFactor + 0.50 * pow(eyeFacing, 1.1));

         // Dynamic gaze directional bias: surfaces facing toward the gaze direction catch extra radiance
         float gazeAlignment = max(0.0, dot(normal, normalize(uEyeGazeDir + vec3(0.0, 0.2, 0.0))));
         float gazeRadiance = eyeProximityBroad * gazeAlignment * 0.35;

         float dynIntensity = uEyeIntensity + uEyeFlare * 1.5;
         vec3 eyeCoreCol = vec3(0.38, 0.14, 0.018) * eyeProximityCore * dynIntensity;
         vec3 eyeBroadCol = vec3(0.18, 0.045, 0.006) * (eyeProximityBroad + gazeRadiance) * dynIntensity;

         // 4. Lower volcanic canyon bounce from Gorgoroth (Y < 48)
         float lavaBounce = pow(clamp(1.0 - vWorldPos.y / 48.0, 0.0, 1.0), 1.6)
                          * max(0.0, -normal.y * 0.45 + 0.35 * edgeFactor);

         gl_FragColor.rgb *= (0.65 + 0.40 * grain);
         gl_FragColor.rgb += vec3(0.024, 0.030, 0.042) * coldKey * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.038, 0.012, 0.005) * warmFill * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.016, 0.020, 0.026) * upwardLedge * ridgeMask;
         gl_FragColor.rgb += (eyeCoreCol + eyeBroadCol) * ridgeMask;
         gl_FragColor.rgb += vec3(0.048, 0.010, 0.002) * lavaBounce * ridgeMask;
         #include <dithering_fragment>`
      );
    };
  }

  buildFortress() {
    // Tier 1: Colossal Mountain Foundation & Terraced Battered Base (Y: -8 to 55)
    this.buildMountainFoundation();

    // Tier 2: Lower Fortress Citadels, Prow Barbican & Asymmetric Bastions (Y: 20 to 110)
    this.buildLowerCitadels();

    // Tier 3: Mid Keep, Radial Blade Ribs & Clustered Needle Spires (Y: 65 to 148)
    this.buildMidKeepAndRibs();

    // Tier 4: Upper Spire, Cantilevered Bartizans & The Dark Crown Saddle (Y: 128 to 170)
    this.buildUpperCrown();

    // Tier 5: Colossal Twin Crescent Horns Framing the Eye (Y: 148 to 209)
    this.buildSummitHorns();

    // Recessed Molten Lava Cracks & Asymmetric Forge Embrasures
    this.buildRecessedLavaCracks();
    this.buildAsymmetricEmbrasures();
  }

  /**
   * Helper: Swept tapered extrusion with multi-faceted blade cross-section
   */
  createTaperedSweepGeometry(curve, segments, radiusStart, radiusEnd, radialSides = 6, cragFactor = 0.35, aspectX = 0.65) {
    const frames = curve.computeFrenetFrames(segments, false);
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pt = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];

      const rBase = radiusStart * Math.pow(1.0 - u, 1.28) + radiusEnd * u;

      for (let j = 0; j < radialSides; j++) {
        const theta = (j / radialSides) * Math.PI * 2;
        const sharpMod = (j % 2 === 0) ? 1.24 : 0.74;
        const nVal = 1.0 + rockNoise3D(pt.x * 0.4 + j, pt.y * 0.4, pt.z * 0.4) * cragFactor * (1.0 - u * 0.45);

        const rx = Math.cos(theta) * rBase * aspectX * sharpMod * nVal;
        const ry = Math.sin(theta) * rBase * sharpMod * nVal;

        const vx = pt.x + N.x * rx + B.x * ry;
        const vy = pt.y + N.y * rx + B.y * ry;
        const vz = pt.z + N.z * rx + B.z * ry;

        positions.push(vx, vy, vz);
      }
    }

    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < radialSides; j++) {
        const nextJ = (j + 1) % radialSides;
        const a = i * radialSides + j;
        const b = i * radialSides + nextJ;
        const c = (i + 1) * radialSides + nextJ;
        const d = (i + 1) * radialSides + j;

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const tipCenterIdx = positions.length / 3;
    const tipPt = curve.getPointAt(1.0);
    positions.push(tipPt.x, tipPt.y, tipPt.z);
    const lastRingStart = segments * radialSides;
    for (let j = 0; j < radialSides; j++) {
      const nextJ = (j + 1) % radialSides;
      indices.push(lastRingStart + j, lastRingStart + nextJ, tipCenterIdx);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * 1. Colossal Mountain Foundation & Terraced Battered Base (Y: -8 to 55)
   * Constructs the central Gothic core with vertical fluted piers and setback terraces.
   */
  buildMountainFoundation() {
    const totalHeight = 164;
    // 32 radial segments with 44 vertical rings for fine architectural relief
    const spineGeom = new THREE.CylinderGeometry(1, 1, totalHeight, 32, 44, false);
    const pos = spineGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -82 to +82
      const vz = pos.getZ(i);
      const worldY = vy + 74; // -8 to +156
      const t = THREE.MathUtils.clamp((worldY + 8) / totalHeight, 0, 1);

      // Slender Gothic fortress spine profile
      const baseFlare = 28.0 * Math.pow(1.0 - t, 2.3);
      const upperTaper = 11.2 + 8.2 * Math.pow(1.0 - t, 1.25);
      let targetR = upperTaper + baseFlare;

      // Architectural setback ledges at Y=46, Y=92, and Y=132
      const ledge1 = smoothstepLedge(worldY, 44, 48) * 2.8;
      const ledge2 = smoothstepLedge(worldY, 90, 94) * 2.2;
      const ledge3 = smoothstepLedge(worldY, 130, 134) * 1.6;
      targetR += ledge1 + ledge2 + ledge3;

      const r = Math.hypot(vx, vz);
      if (r > 0.001) {
        const angle = Math.atan2(vz, vx);
        // 12 Gothic architectural fluting piers running vertically up the spine
        const gothicFluting = Math.cos(angle * 12.0) * (1.8 * (1.0 - t * 0.5));
        const crag = rockNoise3D(Math.cos(angle) * 3.5, worldY * 0.16, Math.sin(angle) * 3.5)
                   * (3.0 * (1.0 - t * 0.65) + 0.6);
        const asym = Math.sin(angle * 2.0 + 1.2) * 0.06 * (1.0 - t * 0.5);

        const finalR = Math.max(4.0, targetR * (1.0 + asym) + gothicFluting + crag);
        pos.setX(i, Math.cos(angle) * finalR);
        pos.setZ(i, Math.sin(angle) * finalR);
      }
    }

    function smoothstepLedge(y, y0, y1) {
      if (y < y0 || y > y1 + 6) return 0;
      if (y <= y1) return (y - y0) / (y1 - y0);
      return Math.max(0, 1.0 - (y - y1) / 6.0);
    }

    spineGeom.computeVertexNormals();
    const spineMesh = new THREE.Mesh(spineGeom, this.materials.basalt);
    spineMesh.position.y = 74;
    spineMesh.castShadow = true;
    spineMesh.receiveShadow = true;
    this.group.add(spineMesh);

    // Asymmetric flanking cliff massifs anchoring the mountain base into Gorgoroth
    const cliffMassifs = [
      { x0: -54, x1: -28, y0: -6, y1: 48, z0: 22,  z1: 12, rBot: 26 },
      { x0: 56,  x1: 29,  y0: -6, y1: 44, z0: 18,  z1: 10, rBot: 25 },
      { x0: -34, x1: -16, y0: -6, y1: 54, z0: 38,  z1: 18, rBot: 22 },
      { x0: 36,  x1: 17,  y0: -6, y1: 50, z0: 36,  z1: 17, rBot: 22 },
      { x0: -64, x1: -34, y0: -6, y1: 42, z0: -10, z1: -6, rBot: 28 },
      { x0: 66,  x1: 35,  y0: -6, y1: 44, z0: -8,  z1: -5, rBot: 27 },
    ];

    cliffMassifs.forEach((c) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(c.x0, c.y0, c.z0),
        new THREE.Vector3(c.x0 * 0.65 + c.x1 * 0.35, (c.y0 + c.y1) * 0.52, c.z0 * 0.65 + c.z1 * 0.35),
        new THREE.Vector3(c.x1, c.y1, c.z1),
      ]);
      const g = this.createTaperedSweepGeometry(curve, 14, c.rBot, 0.25, 7, 0.32, 0.85);
      const m = new THREE.Mesh(g, this.materials.basalt);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
    });

    // Eight Swept-Back Flying Wedge Buttresses clawing into the plain
    const buttressConfigs = [
      { angle: -0.38, reach: 74, h: 74, r0: 9.6 },
      { angle: 0.38,  reach: 72, h: 72, r0: 9.2 },
      { angle: -0.88, reach: 80, h: 68, r0: 10.0 },
      { angle: 0.92,  reach: 78, h: 66, r0: 9.8 },
      { angle: -1.45, reach: 70, h: 62, r0: 8.8 },
      { angle: 1.48,  reach: 72, h: 64, r0: 9.0 },
      { angle: -2.35, reach: 64, h: 56, r0: 8.2 },
      { angle: 2.35,  reach: 64, h: 56, r0: 8.2 },
    ];

    buttressConfigs.forEach((b) => {
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * b.reach, -4, sin * b.reach),
        new THREE.Vector3(cos * (b.reach * 0.70), b.h * 0.42, sin * (b.reach * 0.70)),
        new THREE.Vector3(cos * (b.reach * 0.46), b.h * 0.75, sin * (b.reach * 0.46)),
        new THREE.Vector3(cos * 17, b.h, sin * 17),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 16, b.r0, 0.4, 6, 0.32, 0.44);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  /**
   * 2. Lower Fortress Citadels, Prow Barbican & Asymmetric Bastions (Y: 20 to 110)
   */
  buildLowerCitadels() {
    // A. Front Prow Barbican: A faceted Gothic gate-bastion thrusting forward toward camera (Z=24..42)
    const barbicanCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -4, 46),
      new THREE.Vector3(0, 24, 38),
      new THREE.Vector3(0, 48, 28),
      new THREE.Vector3(0, 62, 22),
    ]);
    const barbicanGeom = this.createTaperedSweepGeometry(barbicanCurve, 14, 15.0, 0.6, 6, 0.28, 0.75);
    const barbicanMesh = new THREE.Mesh(barbicanGeom, this.materials.ironBasalt);
    barbicanMesh.castShadow = true;
    barbicanMesh.receiveShadow = true;
    this.group.add(barbicanMesh);

    // B. Engaged Asymmetric Bastion Spires rooted in the foundation, projecting boldly at Y=50..128
    const bastions = [
      { x0: -32, x1: -24, y0: 12, y1: 118, z0: 12, z1: 8,  rBot: 16.5 },
      { x0: 30,  x1: 23,  y0: 14, y1: 126, z0: 10, z1: 7,  rBot: 15.8 },
      { x0: -16, x1: -12, y0: 16, y1: 108, z0: 28, z1: 18, rBot: 14.0 },
      { x0: 17,  x1: 13,  y0: 18, y1: 112, z0: 26, z1: 17, rBot: 13.5 },
      { x0: -40, x1: -29, y0: 6,  y1: 94,  z0: -6, z1: -4, rBot: 16.5 },
      { x0: 39,  x1: 28,  y0: 8,  y1: 98,  z0: -8, z1: -5, rBot: 16.5 },
    ];

    bastions.forEach((b) => {
      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0, b.z0),
        new THREE.Vector3(b.x0 * 0.85 + b.x1 * 0.15, b.y0 + (b.y1 - b.y0) * 0.48, b.z0 * 0.85 + b.z1 * 0.15),
        new THREE.Vector3(b.x0 * 0.45 + b.x1 * 0.55, b.y0 + (b.y1 - b.y0) * 0.78, b.z0 * 0.45 + b.z1 * 0.55),
        new THREE.Vector3(b.x1, b.y1, b.z1),
      ]);
      const mainGeom = this.createTaperedSweepGeometry(mainCurve, 18, b.rBot, 0.22, 7, 0.30, 0.82);
      const mainMesh = new THREE.Mesh(mainGeom, this.materials.basalt);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      this.group.add(mainMesh);

      // Engaged outer barb pinnacle rooted deep inside the lower bastion mass
      const sideSign = Math.sign(b.x0) || 1;
      const barbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0 + 6, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 4.0, b.y0 + (b.y1 - b.y0) * 0.42, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 4.8, b.y0 + (b.y1 - b.y0) * 0.68, b.z0),
      ]);
      const barbGeom = this.createTaperedSweepGeometry(barbCurve, 12, b.rBot * 0.58, 0.16, 5, 0.24, 0.65);
      this.group.add(new THREE.Mesh(barbGeom, this.materials.ironBasalt));
    });
  }

  /**
   * 3. Mid Keep, Radial Blade Ribs & Clustered Needle Spires (Y: 65 to 148)
   */
  buildMidKeepAndRibs() {
    // 12 Swept Vertical Blade Buttresses (The ribbed iron-stone spine of Barad-dûr)
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + 0.14;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const asymH = 142 + (i % 4) * 5.0;

      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * 37, 26, sin * 37),
        new THREE.Vector3(cos * 27, 72, sin * 27),
        new THREE.Vector3(cos * 20.5, 112, sin * 20.5),
        new THREE.Vector3(cos * 14.0, asymH, sin * 14.0),
      ]);
      const ribGeom = this.createTaperedSweepGeometry(ribCurve, 18, 5.5, 0.45, 5, 0.32, 0.38);
      const ribMesh = new THREE.Mesh(ribGeom, this.materials.ironBasalt);
      ribMesh.castShadow = true;
      ribMesh.receiveShadow = true;
      this.group.add(ribMesh);
    }

    // Boldly Projecting Gothic Needle Spires flanking the Mid-Keep
    const needleSpires = [
      { x0: -23, x1: -20, yStart: 48, yEnd: 152, z: 8,  r0: 6.4 },
      { x0: 22,  x1: 19,  yStart: 52, yEnd: 156, z: 7,  r0: 6.2 },
      { x0: -28, x1: -24, yStart: 38, yEnd: 138, z: -4, r0: 7.0 },
      { x0: 27,  x1: 23,  yStart: 42, yEnd: 142, z: -3, r0: 6.8 },
      { x0: -16, x1: -14, yStart: 76, yEnd: 164, z: 10, r0: 5.0 },
      { x0: 16,  x1: 14,  yStart: 80, yEnd: 166, z: 9,  r0: 5.0 },
      { x0: -11, x1: -9.5, yStart: 96, yEnd: 158, z: 12, r0: 3.8 },
      { x0: 11,  x1: 9.8,  yStart: 98, yEnd: 160, z: 11, r0: 3.8 },
    ];

    needleSpires.forEach((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s.x0, s.yStart, s.z),
        new THREE.Vector3((s.x0 + s.x1) * 0.5, (s.yStart + s.yEnd) * 0.5, s.z * 0.95),
        new THREE.Vector3(s.x1, s.yEnd, s.z * 0.9),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 14, s.r0, 0.16, 5, 0.28, 0.62);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  /**
   * 4. Upper Spire, Cantilevered Bartizans & The Dark Crown Saddle (Y: 128 to 170)
   * Forms the architectural cradle beneath the Eye:
   * - Deep U-shaped saddle notch at Y=156 that dips in the center so the Eye's lower eyelid is completely unclipped
   * - Flanking crown talons framing the flame perimeter
   */
  buildUpperCrown() {
    // A. Concave U-Shaped Dark Crown Saddle at Y = 156
    const crownGeom = new THREE.CylinderGeometry(15.5, 11.2, 9, 20, 4, false);
    const cPos = crownGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      let vx = cPos.getX(i);
      let vy = cPos.getY(i);
      let vz = cPos.getZ(i);

      // Fluting and rock noise
      const angle = Math.atan2(vz, vx);
      const flute = Math.cos(angle * 12.0) * 0.14;
      const crag = rockNoise3D(vx * 0.4, vy * 0.4, vz * 0.4) * 0.9;
      const r = Math.hypot(vx, vz) * (1.0 + flute) + crag;
      vx = Math.cos(angle) * r;
      vz = Math.sin(angle) * r;

      // Deep U-shaped saddle notch in the front center so Eye lower eyelid is completely visible
      const centerProximity = Math.max(0.0, 1.0 - Math.pow(vx / 13.5, 2.0));
      vy -= centerProximity * 5.4;

      cPos.setXYZ(i, vx, vy, vz);
    }
    crownGeom.computeVertexNormals();
    const crownMesh = new THREE.Mesh(crownGeom, this.materials.summitHorn);
    crownMesh.position.y = 156;
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    this.group.add(crownMesh);

    // B. Flanking Crown Talons (positioned on the sides and back so they frame the Eye without occluding it)
    const crownTalons = [
      { x: -12.5, z: 6.5,  h: 21, tiltX: -0.24, tiltZ: 0.12 },
      { x: 12.5,  z: 6.5,  h: 22, tiltX: 0.24,  tiltZ: 0.12 },
      { x: -9.5,  z: 9.0,  h: 14, tiltX: -0.18, tiltZ: 0.18 },
      { x: 9.5,   z: 9.0,  h: 15, tiltX: 0.18,  tiltZ: 0.18 },
      { x: -13.5, z: -6.5, h: 25, tiltX: -0.25, tiltZ: -0.12 },
      { x: 13.5,  z: -6.5, h: 26, tiltX: 0.25,  tiltZ: -0.12 },
    ];

    crownTalons.forEach((t) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(t.x * 0.85, 152, t.z * 0.85),
        new THREE.Vector3(t.x + t.tiltX * 8, 152 + t.h * 0.55, t.z + t.tiltZ * 6),
        new THREE.Vector3(t.x + t.tiltX * 12, 152 + t.h, t.z + t.tiltZ * 9),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 10, 2.6, 0.16, 5, 0.25, 0.6);
      const mesh = new THREE.Mesh(geom, this.materials.summitHorn);
      this.group.add(mesh);
    });
  }

  /**
   * 5. Colossal Twin Crescent Horns Framing the Eye (Y: 148 to 209)
   * The iconic silhouette crowning Barad-dûr. Monumental, multi-faceted black iron horns
   * that curl inward to encircle and focus upon the Eye of Sauron.
   */
  buildSummitHorns() {
    // A. Massive Left Crescent Horn
    const leftHornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.8, 149, 0.2),
      new THREE.Vector3(-19.0, 161, 1.4),
      new THREE.Vector3(-27.2, 176, 2.2),
      new THREE.Vector3(-27.6, 192, 1.0),
      new THREE.Vector3(-22.2, 203, -0.5),
      new THREE.Vector3(-17.6, 208, -1.2),
    ]);
    const leftHornGeom = this.createTaperedSweepGeometry(leftHornCurve, 28, 7.0, 0.22, 6, 0.28, 0.62);
    const leftHornMesh = new THREE.Mesh(leftHornGeom, this.materials.summitHorn);
    leftHornMesh.castShadow = true;
    leftHornMesh.receiveShadow = true;
    this.group.add(leftHornMesh);

    // B. Massive Right Crescent Horn
    const rightHornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(8.8, 149, 0.2),
      new THREE.Vector3(19.2, 161, 1.4),
      new THREE.Vector3(27.5, 176, 2.2),
      new THREE.Vector3(27.8, 192, 1.0),
      new THREE.Vector3(22.5, 204, -0.5),
      new THREE.Vector3(17.9, 209, -1.2),
    ]);
    const rightHornGeom = this.createTaperedSweepGeometry(rightHornCurve, 28, 7.0, 0.22, 6, 0.28, 0.62);
    const rightHornMesh = new THREE.Mesh(rightHornGeom, this.materials.summitHorn);
    rightHornMesh.castShadow = true;
    rightHornMesh.receiveShadow = true;
    this.group.add(rightHornMesh);

    // C. Jagged Dorsal Barbs & Outer Serrations along both Horns
    const hornBarbs = [
      { p0: [-21.0, 163, 1.4], p1: [-30.5, 172, 1.8], r: 2.6 },
      { p0: [-26.6, 177, 2.0], p1: [-34.5, 188, 2.2], r: 2.3 },
      { p0: [-25.8, 191, 1.0], p1: [-31.0, 201, 0.5], r: 1.8 },
      { p0: [21.2,  164, 1.4], p1: [31.0,  173, 1.8], r: 2.6 },
      { p0: [26.8,  178, 2.0], p1: [35.0,  189, 2.2], r: 2.3 },
      { p0: [26.0,  192, 1.0], p1: [31.5,  202, 0.5], r: 1.8 },
    ];

    hornBarbs.forEach((b) => {
      const v0 = new THREE.Vector3(...b.p0);
      const v1 = new THREE.Vector3(...b.p1);
      const mid = v0.clone().lerp(v1, 0.5).add(new THREE.Vector3(0, -1.2, 0));
      const curve = new THREE.CatmullRomCurve3([v0, mid, v1]);
      const geom = this.createTaperedSweepGeometry(curve, 8, b.r, 0.15, 5, 0.22, 0.52);
      const mesh = new THREE.Mesh(geom, this.materials.summitHorn);
      this.group.add(mesh);
    });
  }

  /**
   * Recessed Molten Lava Cracks
   */
  buildRecessedLavaCracks() {
    const crackPaths = [
      // Left-front deep gully seam
      [
        new THREE.Vector3(-22, 0, 62),
        new THREE.Vector3(-19, 6, 53),
        new THREE.Vector3(-21, 13, 45),
      ],
      // Right-front deep gully seam
      [
        new THREE.Vector3(21, 0, 60),
        new THREE.Vector3(23, 7, 51),
        new THREE.Vector3(19, 14, 44),
      ],
      // Lower central fracture
      [
        new THREE.Vector3(-3, 0, 66),
        new THREE.Vector3(2, 5, 58),
        new THREE.Vector3(-1, 11, 50),
      ],
      // Western flank crevice
      [
        new THREE.Vector3(-42, 1, 46),
        new THREE.Vector3(-35, 9, 38),
      ],
      // Eastern flank crevice
      [
        new THREE.Vector3(44, 1, 44),
        new THREE.Vector3(36, 9, 36),
      ],
    ];

    crackPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geom = this.createTaperedSweepGeometry(curve, 12, 0.58, 0.12, 4, 0.45, 0.50);
      const mesh = new THREE.Mesh(geom, this.materials.lavaFissure);
      this.fissureMeshes.push(mesh);
      this.group.add(mesh);
    });
  }

  /**
   * Asymmetric Forge Embrasures
   */
  buildAsymmetricEmbrasures() {
    const slits = [
      { x: -23.8, y: 64,  z: 21.5, w: 0.16, h: 1.5 },
      { x: 22.8,  y: 73,  z: 18.2, w: 0.16, h: 1.6 },
      { x: -8.6,  y: 54,  z: 33.4, w: 0.15, h: 1.4 },
      { x: 10.6,  y: 61,  z: 30.2, w: 0.15, h: 1.3 },
      { x: -13.2, y: 88,  z: 20.4, w: 0.15, h: 1.4 },
      { x: 14.1,  y: 96,  z: 19.2, w: 0.15, h: 1.4 },
      { x: -4.4,  y: 105, z: 19.5, w: 0.14, h: 1.3 },
      { x: 5.9,   y: 114, z: 17.8, w: 0.14, h: 1.2 },
      { x: -2.9,  y: 138, z: 12.6, w: 0.13, h: 1.1 },
      { x: 3.4,   y: 144, z: 12.4, w: 0.13, h: 1.1 },
    ];

    slits.forEach((s) => {
      const geom = new THREE.BoxGeometry(s.w, s.h, 0.5);
      const mesh = new THREE.Mesh(geom, this.materials.embrasure);
      mesh.position.set(s.x, s.y, s.z);
      this.embrasureMeshes.push(mesh);
      this.group.add(mesh);
    });
  }

  update(time, eyeIntensity, flareBurst = 0, gazeDir = null) {
    const pulse = 1.65 + Math.sin(time * 1.9) * 0.30;
    this.materials.lavaFissure.emissiveIntensity = pulse * Math.max(0.75, eyeIntensity);

    const flicker = 1.85 + (Math.sin(time * 3.7) + Math.cos(time * 5.9)) * 0.22;
    this.materials.embrasure.emissiveIntensity = flicker * Math.max(0.75, eyeIntensity);

    // Update dynamic Eye radiance on fortress volcanic stone & iron materials
    const mats = [this.materials.basalt, this.materials.ironBasalt, this.materials.summitHorn];
    mats.forEach((mat) => {
      if (mat?.userData?.shader?.uniforms) {
        mat.userData.shader.uniforms.uEyeIntensity.value = eyeIntensity;
        mat.userData.shader.uniforms.uEyeFlare.value = flareBurst;
        if (gazeDir) {
          mat.userData.shader.uniforms.uEyeGazeDir.value.copy(gazeDir);
        }
      }
    });
  }
}

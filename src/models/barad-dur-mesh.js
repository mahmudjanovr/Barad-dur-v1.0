/**
 * 3D Barad-dûr Fortress — Colossal Dark Tower of Lugbúrz
 *
 * Cinematic visual reconstruction inspired by Peter Jackson / Alan Lee / John Howe:
 * - Colossal, menacing Gothic fortress forged from black volcanic basalt and dark obsidian.
 * - Deep structural depth: massive battered mountain base, asymmetric lower citadels,
 *   columnar basalt clusters, deep vertical shadow channels, stepped battlements,
 *   and flying blade buttress arches with open negative space.
 * - Layered silhouette: asymmetric secondary spires of varying height, width, and lean,
 *   cantilevered bartizans, and needle-sharp pinnacles.
 * - Iconic Dark Crown & Summit Horns: monumental U-shaped cradle saddle supporting the Eye
 *   with zero lower eyelid occlusion, flanked by twin faceted crescent horns with jagged dorsal barbs.
 * - Eye-driven architectural reveal: searchlight directional cone sweeps across basalt ridges,
 *   igniting warm amber highlights on protruding blade facets while deep crevices remain in shadow.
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
      color: new THREE.Color('#1c1724'),
      roughness: 0.72,
      metalness: 0.22,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.basalt, 1.0, 1.0);

    // 2. Forged Dark Mordor Iron & Structural Blade Ribs
    this.materials.ironBasalt = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#14101a'),
      roughness: 0.48,
      metalness: 0.58,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.ironBasalt, 0.85, 1.35);

    // 3. Summit Crown & Horns (catching searing radiant glow from the Eye)
    this.materials.summitHorn = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#18121c'),
      roughness: 0.42,
      metalness: 0.54,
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
   * Injects 3D world-space rock grain, facet edge relief, Eye radiance, and
   * synchronized searchlight architectural reveal into the dark volcanic PBR stone & iron.
   */
  applyVolcanicRockShader(material, detailScale = 1.0, rimStrength = 1.0) {
    material.onBeforeCompile = (shader) => {
      material.userData.shader = shader;
      shader.uniforms.uDetailScale = { value: detailScale };
      shader.uniforms.uRimStrength = { value: rimStrength };
      shader.uniforms.uEyeIntensity = { value: 1.0 };
      shader.uniforms.uEyeFlare = { value: 0.0 };
      shader.uniforms.uEyeGazeDir = { value: new THREE.Vector3(0, -0.1, 1) };
      shader.uniforms.uSearchlightMultiplier = { value: 1.0 };

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;
         uniform float uDetailScale;
         uniform float uRimStrength;
         uniform float uEyeIntensity;
         uniform float uEyeFlare;
         uniform vec3 uEyeGazeDir;
         uniform float uSearchlightMultiplier;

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
         float ridgeMask = clamp(0.55 + 0.65 * grain, 0.32, 1.30);

         // Grazing edge factor: highlights protruding architectural ridges across the tower
         float edgeFactor = pow(clamp(1.0 - max(0.0, normal.z), 0.0, 1.0), 1.5);
         float upwardLedge = pow(max(0.0, normal.y), 1.8);

         // 1. Subtle cold slate-iron sheen on left-facing facets & ridges
         float coldKey = pow(max(0.0, dot(normal, normalize(vec3(-0.85, 0.35, 0.38)))), 2.0) * (0.35 + 0.65 * edgeFactor);
         // 2. Subtle volcanic crimson sheen on right-facing facets
         float warmFill = pow(max(0.0, dot(normal, normalize(vec3(0.85, 0.25, 0.45)))), 2.0) * (0.35 + 0.65 * edgeFactor);

         // 3. Directional radiance from the Great Eye (Y = 177, Z = 14) onto the summit & upper ledges
         vec3 toEye = vec3(0.0, 177.0, 14.0) - vWorldPos;
         float eyeDist = length(toEye);
         vec3 eyeDir = toEye / max(0.001, eyeDist);
         float eyeFacing = max(0.0, dot(normal, eyeDir));

         // Dual-tier thermal radiance:
         // A. Hot incandescent core radiance on the summit horns & crown platform (dist < 75)
         float eyeProximityCore = pow(clamp(1.0 - eyeDist / 75.0, 0.0, 1.0), 1.8)
                                * (0.35 * edgeFactor + 0.65 * pow(eyeFacing, 1.4));
         // B. Cascading crimson-amber glow reaching down the upper keep buttresses (dist < 145)
         float eyeProximityBroad = pow(clamp(1.0 - eyeDist / 145.0, 0.0, 1.0), 1.5)
                                 * (0.50 * edgeFactor + 0.50 * pow(eyeFacing, 1.1));

         float dynIntensity = uEyeIntensity + uEyeFlare * 1.5;
         vec3 eyeCoreCol = vec3(0.38, 0.14, 0.018) * eyeProximityCore * dynIntensity;
         vec3 eyeBroadCol = vec3(0.18, 0.045, 0.006) * eyeProximityBroad * dynIntensity;

         // 4. Synchronized Atmospheric Searchlight Architectural Reveal:
         // As the Eye gazes across Mordor, its synchronized searchlight cone illuminates
         // basalt ridges, pinnacles, and blade buttresses in the direction of its gaze.
         vec3 beamOrigin = vec3(0.0, 177.0, 7.2);
         vec3 toVertex = vWorldPos - beamOrigin;
         float beamDist = length(toVertex);
         vec3 dirToVertex = toVertex / max(0.001, beamDist);

         // 4a. Forward volumetric beam cone alignment
         vec3 beamAxis = normalize(vec3(uEyeGazeDir.x * 0.68, -0.30 + uEyeGazeDir.y * 0.28, max(0.35, uEyeGazeDir.z)));
         float beamAlignment = dot(dirToVertex, beamAxis);
         float beamCone = smoothstep(0.78, 0.96, beamAlignment);

         // 4b. Lateral sector envelope: sweeps left/right across tower bastions and spires
         float fragAngle = atan(vWorldPos.x, max(1.0, vWorldPos.z + 16.0));
         float gazeAngle = uEyeGazeDir.x * 0.62;
         float angleDiff = abs(fragAngle - gazeAngle);
         float lateralEnvelope = smoothstep(0.68, 0.08, angleDiff);

         // 4c. Vertical elevation reach: lower bastions catch light when eye looks down
         float elevationMatch = clamp(1.0 - abs((vWorldPos.y - 100.0) / 95.0 - uEyeGazeDir.y * 0.7), 0.25, 1.0);

         // Combined directional gaze presence
         float gazePresence = max(beamCone, lateralEnvelope * elevationMatch * 0.85);

         // Physical surface interaction:
         // Surfaces facing the light catch warm amber illumination; grazing edges catch sharp highlights
         vec3 wNorm = normalize(vWorldNormal);
         vec3 toLight = -dirToVertex;
         float beamFacing = max(0.0, dot(wNorm, toLight));
         float beamEdgeCatch = pow(clamp(1.0 - abs(dot(normal, toLight)), 0.0, 1.0), 1.6);
         float beamDistFade = pow(clamp(1.0 - beamDist / 245.0, 0.0, 1.0), 1.15);

         float searchlightReveal = gazePresence * beamDistFade
                                 * (0.32 * beamFacing + 0.68 * beamEdgeCatch * edgeFactor)
                                 * (uSearchlightMultiplier * 1.15 + uEyeFlare * 1.4);

         // Warm amber-gold architectural reveal with smoldering crimson undertones
         vec3 searchlightCol = vec3(0.58, 0.28, 0.048) * searchlightReveal * ridgeMask;

         // 5. Lower volcanic canyon bounce from Gorgoroth (Y < 50)
         float lavaBounce = pow(clamp(1.0 - vWorldPos.y / 50.0, 0.0, 1.0), 1.6)
                          * max(0.0, -normal.y * 0.45 + 0.35 * edgeFactor);

         gl_FragColor.rgb *= (0.62 + 0.38 * grain);
         gl_FragColor.rgb += vec3(0.032, 0.038, 0.052) * coldKey * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.048, 0.016, 0.008) * warmFill * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.022, 0.026, 0.034) * upwardLedge * ridgeMask;
         gl_FragColor.rgb += (eyeCoreCol + eyeBroadCol) * ridgeMask;
         gl_FragColor.rgb += searchlightCol;
         gl_FragColor.rgb += vec3(0.055, 0.012, 0.003) * lavaBounce * ridgeMask;
         #include <dithering_fragment>`
      );
    };
  }

  buildFortress() {
    // Tier 1: Colossal Mountain Foundation & Terraced Battered Base (Y: -8 to 58)
    this.buildMountainFoundation();

    // Tier 2: Lower Fortress Citadels, Prow Barbican & Asymmetric Bastions (Y: 15 to 125)
    this.buildLowerCitadels();

    // Tier 3: Mid Keep, Radial Blade Ribs, Clustered Needle Spires & Flying Arches (Y: 55 to 154)
    this.buildMidKeepAndRibs();

    // Tier 4: Upper Spire, Cantilevered Bartizans & The Dark Crown Saddle (Y: 128 to 170)
    this.buildUpperCrown();

    // Tier 5: Colossal Asymmetric Basalt Summit Pylons Framing the Eye (Y: 140 to 218)
    this.buildSummitHorns();

    // Recessed Molten Lava Cracks & Asymmetric Forge Embrasures
    this.buildRecessedLavaCracks();
    this.buildAsymmetricEmbrasures();
  }

  /**
   * Helper: Swept tapered extrusion with multi-faceted blade cross-section,
   * procedural craggy rock noise, and optional stepped dorsal spine teeth.
   */
  createTaperedSweepGeometry(
    curve,
    segments,
    radiusStart,
    radiusEnd,
    radialSides = 6,
    cragFactor = 0.35,
    aspectX = 0.65,
    stepTeeth = 0
  ) {
    const frames = curve.computeFrenetFrames(segments, false);
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pt = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];

      const rBase = radiusStart * Math.pow(1.0 - u, 1.28) + radiusEnd * u;

      // Optional stepped dorsal teeth along spine
      let toothMod = 1.0;
      if (stepTeeth > 0 && u > 0.15 && u < 0.88) {
        const toothPhase = (u - 0.15) / 0.73 * stepTeeth;
        const toothFrac = toothPhase - Math.floor(toothPhase);
        toothMod = 1.0 + Math.pow(1.0 - toothFrac, 2.5) * 0.42;
      }

      for (let j = 0; j < radialSides; j++) {
        const theta = (j / radialSides) * Math.PI * 2;
        // Alternating sharp blade vertices and recessed flat facets
        const sharpMod = (j % 2 === 0) ? 1.28 : 0.74;
        const nVal = 1.0 + rockNoise3D(pt.x * 0.4 + j, pt.y * 0.4, pt.z * 0.4) * cragFactor * (1.0 - u * 0.45);

        const rx = Math.cos(theta) * rBase * aspectX * sharpMod * nVal * toothMod;
        const ry = Math.sin(theta) * rBase * sharpMod * nVal * toothMod;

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
   * Helper: Angular fractured basalt block for corbels, bartizans, and terraces
   */
  createFracturedBlock(w, h, d, crag = 0.25) {
    const geom = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = rockNoise3D(vx * 0.5, vy * 0.5, vz * 0.5) * crag;
      pos.setXYZ(i, vx * (1.0 + n * 0.22), vy + n * 0.35, vz * (1.0 + n * 0.22));
    }
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * 1. Colossal Mountain Foundation & Terraced Battered Base (Y: -8 to 58)
   */
  buildMountainFoundation() {
    const totalHeight = 164;
    // 36 radial segments with 54 vertical rings for fine architectural relief
    const spineGeom = new THREE.CylinderGeometry(1, 1, totalHeight, 36, 54, false);
    const pos = spineGeom.attributes.position;

    function smoothstepLedge(y, y0, y1) {
      if (y < y0 || y > y1 + 6) return 0;
      if (y <= y1) return (y - y0) / (y1 - y0);
      return Math.max(0, 1.0 - (y - y1) / 6.0);
    }

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -82 to +82
      const vz = pos.getZ(i);
      const worldY = vy + 74; // -8 to +156
      const t = THREE.MathUtils.clamp((worldY + 8) / totalHeight, 0, 1);

      // Slender Gothic fortress spine profile with heavy battered base
      const baseFlare = 33.0 * Math.pow(1.0 - t, 2.1);
      const upperTaper = 11.0 + 8.6 * Math.pow(1.0 - t, 1.25);
      let targetR = upperTaper + baseFlare;

      // Architectural setback ledges at Y=46, Y=92, and Y=132
      const ledge1 = smoothstepLedge(worldY, 44, 48) * 3.4;
      const ledge2 = smoothstepLedge(worldY, 90, 94) * 2.6;
      const ledge3 = smoothstepLedge(worldY, 130, 134) * 2.0;
      targetR += ledge1 + ledge2 + ledge3;

      const r = Math.hypot(vx, vz);
      if (r > 0.001) {
        const angle = Math.atan2(vz, vx);

        // 8 Deep vertical shadow channels cut into the core
        const shadowChannel = Math.pow(Math.max(0.0, Math.cos(angle * 4.0)), 2.6) * 2.5 * (1.0 - t * 0.45);
        // 12 Gothic architectural blade pilasters projecting outward
        const gothicBlade = Math.pow(Math.max(0.0, Math.cos(angle * 6.0 + 0.5)), 3.0) * 3.0 * (1.0 - t * 0.35);

        const crag = rockNoise3D(Math.cos(angle) * 3.5, worldY * 0.16, Math.sin(angle) * 3.5)
                   * (3.4 * (1.0 - t * 0.65) + 0.7);
        const asym = Math.sin(angle * 2.0 + 1.2) * 0.08 * (1.0 - t * 0.5);

        const finalR = Math.max(4.0, (targetR - shadowChannel + gothicBlade) * (1.0 + asym) + crag);
        pos.setX(i, Math.cos(angle) * finalR);
        pos.setZ(i, Math.sin(angle) * finalR);
      }
    }

    spineGeom.computeVertexNormals();
    const spineMesh = new THREE.Mesh(spineGeom, this.materials.basalt);
    spineMesh.position.y = 74;
    spineMesh.castShadow = true;
    spineMesh.receiveShadow = true;
    this.group.add(spineMesh);

    // Asymmetric flanking cliff massifs anchoring the mountain base into Gorgoroth
    const cliffMassifs = [
      { x0: -60, x1: -28, y0: -8, y1: 54, z0: 28,  z1: 14, rBot: 30 },
      { x0: 60,  x1: 30,  y0: -8, y1: 50, z0: 24,  z1: 12, rBot: 29 },
      { x0: -38, x1: -18, y0: -8, y1: 60, z0: 44,  z1: 20, rBot: 26 },
      { x0: 40,  x1: 18,  y0: -8, y1: 56, z0: 42,  z1: 19, rBot: 25 },
      { x0: -68, x1: -34, y0: -8, y1: 46, z0: -12, z1: -6, rBot: 32 },
      { x0: 70,  x1: 36,  y0: -8, y1: 48, z0: -10, z1: -5, rBot: 31 },
      { x0: -50, x1: -22, y0: -8, y1: 40, z0: 52,  z1: 28, rBot: 24 },
      { x0: 52,  x1: 24,  y0: -8, y1: 38, z0: 50,  z1: 26, rBot: 24 },
    ];

    cliffMassifs.forEach((c) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(c.x0, c.y0, c.z0),
        new THREE.Vector3(c.x0 * 0.65 + c.x1 * 0.35, (c.y0 + c.y1) * 0.52, c.z0 * 0.65 + c.z1 * 0.35),
        new THREE.Vector3(c.x1, c.y1, c.z1),
      ]);
      const g = this.createTaperedSweepGeometry(curve, 16, c.rBot, 0.30, 7, 0.36, 0.85);
      const m = new THREE.Mesh(g, this.materials.basalt);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
    });

    // Columnar Basalt Clusters: Groups of faceted volcanic columns at staggered heights
    const basaltColumns = [
      // Left cluster
      { x: -44, z: 28, h: 32, r: 4.2 },
      { x: -48, z: 22, h: 26, r: 3.8 },
      { x: -40, z: 34, h: 22, r: 3.5 },
      // Right cluster
      { x: 44,  z: 26, h: 30, r: 4.0 },
      { x: 48,  z: 20, h: 24, r: 3.6 },
      { x: 42,  z: 32, h: 20, r: 3.4 },
      // Front prow flank columns
      { x: -25, z: 46, h: 28, r: 3.8 },
      { x: 26,  z: 44, h: 26, r: 3.8 },
    ];

    basaltColumns.forEach((col) => {
      const geom = new THREE.CylinderGeometry(col.r * 0.82, col.r, col.h, 6, 2, false);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const n = rockNoise3D(vx * 0.4 + col.x, vy * 0.4, vz * 0.4 + col.z) * 0.45;
        pos.setXYZ(i, vx * (1.0 + n * 0.15), vy, vz * (1.0 + n * 0.15));
      }
      geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, this.materials.basalt);
      mesh.position.set(col.x, col.h * 0.5 - 6, col.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });

    // Ten Swept-Back Flying Blade Buttresses clawing into the plain with stepped dorsal spines
    const buttressConfigs = [
      { angle: -0.38, reach: 78, h: 78, r0: 10.5, teeth: 4 },
      { angle: 0.38,  reach: 76, h: 76, r0: 10.2, teeth: 4 },
      { angle: -0.88, reach: 84, h: 72, r0: 10.8, teeth: 4 },
      { angle: 0.92,  reach: 82, h: 70, r0: 10.5, teeth: 4 },
      { angle: -1.45, reach: 74, h: 66, r0: 9.5,  teeth: 3 },
      { angle: 1.48,  reach: 76, h: 68, r0: 9.8,  teeth: 3 },
      { angle: -2.35, reach: 68, h: 60, r0: 8.8,  teeth: 3 },
      { angle: 2.35,  reach: 68, h: 60, r0: 8.8,  teeth: 3 },
      { angle: -0.16, reach: 70, h: 54, r0: 8.5,  teeth: 3 },
      { angle: 0.16,  reach: 70, h: 54, r0: 8.5,  teeth: 3 },
    ];

    buttressConfigs.forEach((b) => {
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * b.reach, -4, sin * b.reach),
        new THREE.Vector3(cos * (b.reach * 0.70), b.h * 0.42, sin * (b.reach * 0.70)),
        new THREE.Vector3(cos * (b.reach * 0.46), b.h * 0.75, sin * (b.reach * 0.46)),
        new THREE.Vector3(cos * 17.5, b.h, sin * 17.5),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 18, b.r0, 0.44, 6, 0.34, 0.42, b.teeth);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  /**
   * 2. Lower Fortress Citadels, Prow Barbican & Asymmetric Bastions (Y: 15 to 125)
   */
  buildLowerCitadels() {
    // A. Front Prow Barbican (The Iron Gate Bastion): A multi-tiered faceted Gothic prow (Z=24..48)
    const barbicanCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -4, 48),
      new THREE.Vector3(0, 24, 40),
      new THREE.Vector3(0, 48, 30),
      new THREE.Vector3(0, 68, 23),
    ]);
    const barbicanGeom = this.createTaperedSweepGeometry(barbicanCurve, 16, 17.0, 0.70, 6, 0.28, 0.75, 3);
    const barbicanMesh = new THREE.Mesh(barbicanGeom, this.materials.ironBasalt);
    barbicanMesh.castShadow = true;
    barbicanMesh.receiveShadow = true;
    this.group.add(barbicanMesh);

    // Front Barbican Cantilevered Terrace Rampart at Y = 50
    const barbicanTerrace = this.createFracturedBlock(19, 5.0, 13, 0.22);
    const terraceMesh = new THREE.Mesh(barbicanTerrace, this.materials.basalt);
    terraceMesh.position.set(0, 50, 31);
    this.group.add(terraceMesh);

    // Recessed dark gate portal slot on the Barbican face (Y = 14 to 28, Z = 45)
    const portalCavity = new THREE.BoxGeometry(4.2, 12.0, 3.5);
    const portalMesh = new THREE.Mesh(portalCavity, new THREE.MeshBasicMaterial({ color: 0x020104 }));
    portalMesh.position.set(0, 16, 44.5);
    this.group.add(portalMesh);

    // B. Engaged Asymmetric Bastion Spires rooted in the foundation, projecting boldly at Y=50..138
    const bastions = [
      { x0: -34, x1: -25, y0: 12, y1: 136, z0: 14, z1: 8,  rBot: 18.5, sides: 7, aspect: 0.82 },
      { x0: 32,  x1: 24,  y0: 14, y1: 142, z0: 12, z1: 7,  rBot: 17.8, sides: 7, aspect: 0.82 },
      { x0: -17, x1: -12, y0: 16, y1: 118, z0: 30, z1: 18, rBot: 15.5, sides: 6, aspect: 0.80 },
      { x0: 18,  x1: 13,  y0: 18, y1: 122, z0: 28, z1: 17, rBot: 15.0, sides: 6, aspect: 0.80 },
      { x0: -44, x1: -32, y0: 6,  y1: 104, z0: -6, z1: -4, rBot: 18.5, sides: 7, aspect: 0.85 },
      { x0: 43,  x1: 30,  y0: 8,  y1: 108, z0: -8, z1: -5, rBot: 18.5, sides: 7, aspect: 0.85 },
    ];

    bastions.forEach((b) => {
      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0, b.z0),
        new THREE.Vector3(b.x0 * 0.85 + b.x1 * 0.15, b.y0 + (b.y1 - b.y0) * 0.48, b.z0 * 0.85 + b.z1 * 0.15),
        new THREE.Vector3(b.x0 * 0.45 + b.x1 * 0.55, b.y0 + (b.y1 - b.y0) * 0.78, b.z0 * 0.45 + b.z1 * 0.55),
        new THREE.Vector3(b.x1, b.y1, b.z1),
      ]);
      const mainGeom = this.createTaperedSweepGeometry(mainCurve, 18, b.rBot, 0.25, b.sides, 0.32, b.aspect);
      const mainMesh = new THREE.Mesh(mainGeom, this.materials.basalt);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      this.group.add(mainMesh);

      // Engaged outer barb pinnacle rooted deep inside the lower bastion mass
      const sideSign = Math.sign(b.x0) || 1;
      const barbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0 + 6, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 4.6, b.y0 + (b.y1 - b.y0) * 0.42, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 5.6, b.y0 + (b.y1 - b.y0) * 0.68, b.z0),
      ]);
      const barbGeom = this.createTaperedSweepGeometry(barbCurve, 14, b.rBot * 0.60, 0.18, 5, 0.26, 0.65);
      this.group.add(new THREE.Mesh(barbGeom, this.materials.ironBasalt));

      // Cantilevered lookout bartizan turret at Y = b.y0 + (b.y1 - b.y0) * 0.60
      const turretY = b.y0 + (b.y1 - b.y0) * 0.60;
      const turretBlock = this.createFracturedBlock(5.0, 6.5, 5.0, 0.28);
      const turretMesh = new THREE.Mesh(turretBlock, this.materials.ironBasalt);
      turretMesh.position.set(b.x0 * 0.7 + b.x1 * 0.3 + sideSign * 3.2, turretY, b.z0 * 0.7 + b.z1 * 0.3);
      this.group.add(turretMesh);
    });
  }

  /**
   * 3. Mid Keep, Radial Blade Ribs, Clustered Needle Spires & Flying Arches (Y: 55 to 154)
   */
  buildMidKeepAndRibs() {
    // 12 Swept Vertical Blade Buttresses (The ribbed iron-stone spine of Barad-dûr)
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + 0.14;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const asymH = 146 + (i % 4) * 5.5;

      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * 39, 26, sin * 39),
        new THREE.Vector3(cos * 29, 72, sin * 29),
        new THREE.Vector3(cos * 21.5, 114, sin * 21.5),
        new THREE.Vector3(cos * 15.0, asymH, sin * 15.0),
      ]);
      const ribGeom = this.createTaperedSweepGeometry(ribCurve, 20, 6.0, 0.45, 5, 0.32, 0.35, 4);
      const ribMesh = new THREE.Mesh(ribGeom, this.materials.ironBasalt);
      ribMesh.castShadow = true;
      ribMesh.receiveShadow = true;
      this.group.add(ribMesh);
    }

    // Boldly Projecting Gothic Needle Spires flanking the Mid-Keep with asymmetrical heights and lean
    const needleSpires = [
      // Major flanking watch-towers
      { x0: -26, x1: -21, yStart: 46, yEnd: 158, z: 8,  r0: 7.2 },
      { x0: 25,  x1: 20,  yStart: 50, yEnd: 164, z: 7,  r0: 7.0 },
      { x0: -31, x1: -25, yStart: 36, yEnd: 144, z: -4, r0: 7.5 },
      { x0: 30,  x1: 24,  yStart: 40, yEnd: 148, z: -3, r0: 7.2 },
      // Mid-elevation fore-pinnacles
      { x0: -18, x1: -14.5, yStart: 72, yEnd: 170, z: 10, r0: 5.5 },
      { x0: 17,  x1: 14.5,  yStart: 76, yEnd: 172, z: 9,  r0: 5.5 },
      { x0: -12, x1: -9.5,  yStart: 92, yEnd: 162, z: 13, r0: 4.2 },
      { x0: 12,  x1: 10.0,  yStart: 94, yEnd: 166, z: 12, r0: 4.2 },
      // High dagger-spires framing the upper neck
      { x0: -15, x1: -12.0, yStart: 106, yEnd: 168, z: 3, r0: 4.0 },
      { x0: 15,  x1: 12.0,  yStart: 110, yEnd: 170, z: 2, r0: 4.0 },
      { x0: -8,  x1: -6.0,  yStart: 116, yEnd: 164, z: 14, r0: 3.2 },
      { x0: 8,   x1: 6.0,   yStart: 118, yEnd: 166, z: 13, r0: 3.2 },
    ];

    needleSpires.forEach((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s.x0, s.yStart, s.z),
        new THREE.Vector3((s.x0 + s.x1) * 0.5, (s.yStart + s.yEnd) * 0.5, s.z * 0.95),
        new THREE.Vector3(s.x1, s.yEnd, s.z * 0.9),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 16, s.r0, 0.16, 5, 0.28, 0.56, 2);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });

    // Eight Mid-Keep Flying Arch Buttresses connecting lower bastions to the keep at Y=85..126
    const midArches = [
      { x0: -26, y0: 88, z0: 12, x1: -16, y1: 124, z1: 8 },
      { x0: 25,  y0: 92, z0: 10, x1: 16,  y1: 126, z1: 7 },
      { x0: -19, y0: 82, z0: 24, x1: -12, y1: 116, z1: 14 },
      { x0: 19,  y0: 84, z0: 22, x1: 12,  y1: 118, z1: 13 },
      // Side flank flying struts
      { x0: -32, y0: 78, z0: 0,  x1: -18, y1: 110, z1: 0 },
      { x0: 32,  y0: 80, z0: 0,  x1: 18,  y1: 112, z1: 0 },
      { x0: -24, y0: 72, z0: -14, x1: -14, y1: 106, z1: -8 },
      { x0: 24,  y0: 74, z0: -14, x1: 14,  y1: 108, z1: -8 },
    ];

    midArches.forEach((a) => {
      const mid = new THREE.Vector3(
        (a.x0 + a.x1) * 0.5 + Math.sign(a.x0) * 2.8,
        (a.y0 + a.y1) * 0.48 - 1.6,
        (a.z0 + a.z1) * 0.5 + 2.2
      );
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(a.x0, a.y0, a.z0),
        mid,
        new THREE.Vector3(a.x1, a.y1, a.z1),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 14, 3.4, 0.36, 5, 0.24, 0.45);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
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
    const crownGeom = new THREE.CylinderGeometry(15.8, 11.4, 9.5, 22, 5, false);
    const cPos = crownGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      let vx = cPos.getX(i);
      let vy = cPos.getY(i);
      let vz = cPos.getZ(i);

      // Fluting and rock noise
      const angle = Math.atan2(vz, vx);
      const flute = Math.cos(angle * 12.0) * 0.15;
      const crag = rockNoise3D(vx * 0.4, vy * 0.4, vz * 0.4) * 0.95;
      const r = Math.hypot(vx, vz) * (1.0 + flute) + crag;
      vx = Math.cos(angle) * r;
      vz = Math.sin(angle) * r;

      // Deep U-shaped saddle notch in the front center so Eye lower eyelid is completely visible
      const centerProximity = Math.max(0.0, 1.0 - Math.pow(vx / 13.5, 2.0));
      vy -= centerProximity * 5.6;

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
      { x: -12.8, z: 6.5,  h: 22, tiltX: -0.24, tiltZ: 0.12 },
      { x: 12.8,  z: 6.5,  h: 23, tiltX: 0.24,  tiltZ: 0.12 },
      { x: -9.8,  z: 9.2,  h: 15, tiltX: -0.18, tiltZ: 0.18 },
      { x: 9.8,   z: 9.2,  h: 16, tiltX: 0.18,  tiltZ: 0.18 },
      { x: -13.8, z: -6.5, h: 26, tiltX: -0.25, tiltZ: -0.12 },
      { x: 13.8,  z: -6.5, h: 27, tiltX: 0.25,  tiltZ: -0.12 },
      // Secondary rear crown spikes
      { x: -6.5,  z: -11.0, h: 20, tiltX: -0.12, tiltZ: -0.22 },
      { x: 6.5,   z: -11.0, h: 21, tiltX: 0.12,  tiltZ: -0.22 },
    ];

    crownTalons.forEach((t) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(t.x * 0.85, 152, t.z * 0.85),
        new THREE.Vector3(t.x + t.tiltX * 8, 152 + t.h * 0.55, t.z + t.tiltZ * 6),
        new THREE.Vector3(t.x + t.tiltX * 12, 152 + t.h, t.z + t.tiltZ * 9),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 10, 2.7, 0.16, 5, 0.25, 0.6);
      const mesh = new THREE.Mesh(geom, this.materials.summitHorn);
      this.group.add(mesh);
    });
  }

  /**
   * 5. Colossal Asymmetric Basalt Summit Pylons & Crown Crags Framing the Eye (Y: 140 to 218)
   * Monumental, angular black-basalt architectural ridges that grow seamlessly out of
   * the upper keep to frame the Eye of Sauron in a jagged volcanic chasm:
   * - Deep structural roots at Y=140..148 continuing the tower's sheer vertical buttress lines.
   * - Striking asymmetry: the Western (Left) Pylon rises as a monolithic blade crag to Y=214
   *   with an engaged outer buttress rib and stepped corbels; the Eastern (Right) Pylon features
   *   a broad front bastion (Y=209) paired with a soaring rear needle spire reaching Y=218.
   * - Layered stone masses, broken blade-like ridges, and recessed vertical shadow channels.
   * - Unobstructed view of the Eye of Sauron with zero occlusion of its fiery mantle.
   */
  buildSummitHorns() {
    // =========================================================================
    // WESTERN (LEFT) CROWN CRAG: Monumental Blade Pylon & Outer Buttress Rib
    // =========================================================================

    // A1. Primary Western Basalt Spire (Y: 142 to 214)
    // Multi-faceted angular blade spine with stepped dorsal teeth rising to Y = 214
    const leftMainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-17.0, 142, 0.8),
      new THREE.Vector3(-21.5, 160, 1.4),
      new THREE.Vector3(-25.0, 178, 1.0),
      new THREE.Vector3(-25.2, 196, -0.2),
      new THREE.Vector3(-22.8, 214, -1.2),
    ]);
    const leftMainGeom = this.createTaperedSweepGeometry(leftMainCurve, 26, 8.2, 0.25, 7, 0.32, 0.58, 4);
    const leftMainMesh = new THREE.Mesh(leftMainGeom, this.materials.summitHorn);
    leftMainMesh.castShadow = true;
    leftMainMesh.receiveShadow = true;
    this.group.add(leftMainMesh);

    // A2. Engaged Outer Buttress Rib (Y: 140 to 191)
    // Creates a layered double-wall silhouette with a deep vertical shadow channel
    const leftOuterCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-22.5, 140, 2.2),
      new THREE.Vector3(-27.2, 158, 2.4),
      new THREE.Vector3(-30.0, 175, 1.6),
      new THREE.Vector3(-28.2, 191, 0.4),
    ]);
    const leftOuterGeom = this.createTaperedSweepGeometry(leftOuterCurve, 18, 5.0, 0.20, 6, 0.30, 0.46, 3);
    const leftOuterMesh = new THREE.Mesh(leftOuterGeom, this.materials.ironBasalt);
    leftOuterMesh.castShadow = true;
    leftOuterMesh.receiveShadow = true;
    this.group.add(leftOuterMesh);

    // A3. Inner Secondary Flanking Ridge (Y: 148 to 180)
    // Recessed inner blade catching directional amber glow from the Eye
    const leftInnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13.5, 148, 3.2),
      new THREE.Vector3(-18.0, 165, 3.6),
      new THREE.Vector3(-20.5, 180, 2.8),
    ]);
    const leftInnerGeom = this.createTaperedSweepGeometry(leftInnerCurve, 14, 3.4, 0.18, 5, 0.25, 0.52);
    const leftInnerMesh = new THREE.Mesh(leftInnerGeom, this.materials.summitHorn);
    leftInnerMesh.castShadow = true;
    leftInnerMesh.receiveShadow = true;
    this.group.add(leftInnerMesh);

    // A4. Stepped Basalt Corbel Blocks bridging the western chasm
    const leftCorbel1 = this.createFracturedBlock(5.2, 4.2, 4.8, 0.28);
    const leftCorbel1Mesh = new THREE.Mesh(leftCorbel1, this.materials.ironBasalt);
    leftCorbel1Mesh.position.set(-24.5, 156, 1.8);
    this.group.add(leftCorbel1Mesh);

    const leftCorbel2 = this.createFracturedBlock(4.4, 3.6, 4.0, 0.26);
    const leftCorbel2Mesh = new THREE.Mesh(leftCorbel2, this.materials.summitHorn);
    leftCorbel2Mesh.position.set(-27.0, 172, 1.2);
    this.group.add(leftCorbel2Mesh);

    // A5. Western Summit Fang (Y: 194 to 206)
    // Sharp secondary pinnacle giving the western crest a fractured gothic fork
    const leftFangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-24.8, 194, -0.6),
      new THREE.Vector3(-26.0, 205, -1.2),
    ]);
    const leftFangGeom = this.createTaperedSweepGeometry(leftFangCurve, 8, 2.2, 0.14, 5, 0.24, 0.55);
    const leftFangMesh = new THREE.Mesh(leftFangGeom, this.materials.summitHorn);
    this.group.add(leftFangMesh);

    // =========================================================================
    // EASTERN (RIGHT) CROWN CRAG: One Dominant Basalt Bastion Pylon with Rear Depth
    // =========================================================================

    // B1. Primary Eastern Dominant Bastion Pylon (Y: 144 to 211)
    // The single commanding structural pillar on the right side:
    // Heavy hexagonal basalt column with stepped dorsal terraces crowning at Y = 211
    const rightMainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(17.8, 144, 0.6),
      new THREE.Vector3(22.6, 162, 1.0),
      new THREE.Vector3(25.8, 180, 0.6),
      new THREE.Vector3(25.0, 196, -0.4),
      new THREE.Vector3(22.4, 211, -1.2),
    ]);
    const rightMainGeom = this.createTaperedSweepGeometry(rightMainCurve, 26, 8.8, 0.26, 6, 0.34, 0.62, 3);
    const rightMainMesh = new THREE.Mesh(rightMainGeom, this.materials.summitHorn);
    rightMainMesh.castShadow = true;
    rightMainMesh.receiveShadow = true;
    this.group.add(rightMainMesh);

    // B2. Subordinate Rear Buttress Spine (Y: 146 to 202)
    // Reshaped and tucked directly behind the dominant pillar along the camera line of sight.
    // Provides layered 3D depth and shadow without competing as a duplicate vertical column.
    const rightRearCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(21.0, 146, -4.2),
      new THREE.Vector3(23.5, 168, -4.8),
      new THREE.Vector3(24.2, 186, -4.6),
      new THREE.Vector3(22.6, 202, -4.0),
    ]);
    const rightRearGeom = this.createTaperedSweepGeometry(rightRearCurve, 16, 3.4, 0.15, 5, 0.26, 0.45, 2);
    const rightRearMesh = new THREE.Mesh(rightRearGeom, this.materials.ironBasalt);
    rightRearMesh.castShadow = true;
    rightRearMesh.receiveShadow = true;
    this.group.add(rightRearMesh);

    // B3. Stepped Outer Bastion Spur (Y: 142 to 178)
    // Lower, heavily stepped outer bastion shoulder on the eastern flank
    const rightOuterCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(24.2, 142, 1.8),
      new THREE.Vector3(29.2, 156, 1.8),
      new THREE.Vector3(31.4, 168, 1.0),
      new THREE.Vector3(29.8, 178, 0.0),
    ]);
    const rightOuterGeom = this.createTaperedSweepGeometry(rightOuterCurve, 14, 4.4, 0.20, 6, 0.30, 0.50);
    const rightOuterMesh = new THREE.Mesh(rightOuterGeom, this.materials.ironBasalt);
    rightOuterMesh.castShadow = true;
    rightOuterMesh.receiveShadow = true;
    this.group.add(rightOuterMesh);

    // B4. Low Inner Embrasure Ridge (Y: 148 to 172)
    // Subordinate inner facet ridge framing the lower edge of the fiery void
    const rightInnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(15.2, 148, 2.6),
      new THREE.Vector3(18.8, 160, 2.4),
      new THREE.Vector3(21.2, 172, 1.6),
    ]);
    const rightInnerGeom = this.createTaperedSweepGeometry(rightInnerCurve, 12, 2.8, 0.16, 5, 0.22, 0.52);
    const rightInnerMesh = new THREE.Mesh(rightInnerGeom, this.materials.summitHorn);
    rightInnerMesh.castShadow = true;
    rightInnerMesh.receiveShadow = true;
    this.group.add(rightInnerMesh);

    // B5. Cantilevered Lookout Corbels bridging the outer flank
    const rightCorbel1 = this.createFracturedBlock(4.8, 3.8, 4.2, 0.25);
    const rightCorbel1Mesh = new THREE.Mesh(rightCorbel1, this.materials.ironBasalt);
    rightCorbel1Mesh.position.set(27.8, 164, 1.4);
    this.group.add(rightCorbel1Mesh);

    const rightCorbel2 = this.createFracturedBlock(3.6, 3.0, 3.2, 0.24);
    const rightCorbel2Mesh = new THREE.Mesh(rightCorbel2, this.materials.summitHorn);
    rightCorbel2Mesh.position.set(26.2, 180, 0.2);
    this.group.add(rightCorbel2Mesh);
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

  update(time, eyeIntensity, flareBurst = 0, gazeDir = null, searchlightMultiplier = 1.0) {
    const pulse = 1.65 + Math.sin(time * 1.9) * 0.30;
    this.materials.lavaFissure.emissiveIntensity = pulse * Math.max(0.75, eyeIntensity);

    const flicker = 1.85 + (Math.sin(time * 3.7) + Math.cos(time * 5.9)) * 0.22;
    this.materials.embrasure.emissiveIntensity = flicker * Math.max(0.75, eyeIntensity);

    // Update dynamic Eye radiance and searchlight reveal on fortress volcanic stone & iron materials
    const mats = [this.materials.basalt, this.materials.ironBasalt, this.materials.summitHorn];
    mats.forEach((mat) => {
      if (mat?.userData?.shader?.uniforms) {
        mat.userData.shader.uniforms.uEyeIntensity.value = eyeIntensity;
        mat.userData.shader.uniforms.uEyeFlare.value = flareBurst;
        if (gazeDir) {
          mat.userData.shader.uniforms.uEyeGazeDir.value.copy(gazeDir);
        }
        if (mat.userData.shader.uniforms.uSearchlightMultiplier) {
          mat.userData.shader.uniforms.uSearchlightMultiplier.value = searchlightMultiplier;
        }
      }
    });
  }
}

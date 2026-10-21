/**
 * 3D Barad-dûr Fortress — Colossal Dark Tower of Mordor
 *
 * Ground-up architectural & sculptural implementation inspired by
 * Peter Jackson / Alan Lee / John Howe's Barad-dûr:
 * - Watertight 3D continuous geological displacement (no random seam tearing)
 * - World-space normal & strata shader for chiseled metallic-basalt relief
 * - Massive volcanic mountain spur base merging into the Gorgoroth plain
 * - Asymmetric clustered bastions, flying wedge buttresses, and vertical blade ribs
 * - Concave U-shaped Dark Crown saddle at Y = 156 cradling the Great Eye at Y = 177
 * - Custom tapered, faceted crescent Horns (Y = 150..208) framing the Eye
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
    // 1. Primary Volcanic Basalt — deep obsidian-charcoal with 3D procedural grain & rim relief
    this.materials.basalt = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0f0d13'),
      roughness: 0.80,
      metalness: 0.30,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.basalt, 1.0, 1.0);

    // 2. Forged Dark Mordor Iron & Structural Blade Ribs
    this.materials.ironBasalt = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c0b10'),
      roughness: 0.54,
      metalness: 0.62,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.ironBasalt, 0.85, 1.35);

    // 3. Summit Crown & Horns (Black Mordor iron catching searing inner rim glow from the Eye)
    this.materials.summitHorn = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#110c10'),
      roughness: 0.46,
      metalness: 0.55,
      flatShading: true,
    });
    this.applyVolcanicRockShader(this.materials.summitHorn, 1.15, 1.30);

    // 4. Recessed Molten Lava Cracks (Restrained crimson-orange internal heat)
    this.materials.lavaFissure = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c81e00'),
      emissive: new THREE.Color('#ff3200'),
      emissiveIntensity: 1.55,
      roughness: 0.35,
    });

    // 5. Micro-scale Internal Forge Slits
    this.materials.embrasure = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff6a00'),
      emissive: new THREE.Color('#ff3d00'),
      emissiveIntensity: 1.75,
      roughness: 0.3,
    });
  }

  /**
   * Injects 3D world-space hash-noise rock grain, crevice darkening, grazing
   * silhouette rim highlights, and localized Eye/lava bounce into PBR stone & iron.
   */
  applyVolcanicRockShader(material, detailScale = 1.0, rimStrength = 1.0) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uDetailScale = { value: detailScale };
      shader.uniforms.uRimStrength = { value: rimStrength };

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
        `// Organic 3D volcanic grain & grazing facet rim highlights (zero periodic stripes)
         float grain = rockGrain(vWorldPos * uDetailScale);
         float ridgeMask = clamp(0.55 + 0.70 * grain, 0.30, 1.15);

         // True Fresnel grazing silhouette factor: strictly near edges of the tower (normal.z ~ 0)
         float fresnelRim = pow(clamp(1.0 - abs(normal.z), 0.0, 1.0), 2.8);
         float upwardLedge = pow(max(0.0, normal.y), 2.2);

         // 1. Subtle cold slate-iron rim on grazing left-side ridges (strictly silhouette edges)
         float coldRim = pow(max(0.0, dot(normal, normalize(vec3(-0.95, 0.25, -0.15)))), 3.2) * fresnelRim;
         // 2. Subtle deep crimson volcanic rim on grazing right-side ridges (strictly silhouette edges)
         float warmRim = pow(max(0.0, dot(normal, normalize(vec3(0.95, 0.15, -0.20)))), 3.2) * fresnelRim;

         // 3. Directional radiance from the Great Eye (Y = 177) on inward-facing horn & crown edges
         vec3 toEye = vec3(0.0, 177.0, 14.0) - vWorldPos;
         float eyeDist = length(toEye);
         vec3 eyeDir = toEye / max(0.001, eyeDist);
         float eyeFacing = clamp(dot(normal, normalize(vec3(eyeDir.x, eyeDir.y * 0.6, 0.45))), 0.0, 1.0);
         float eyeProximity = pow(clamp(1.0 - eyeDist / 68.0, 0.0, 1.0), 2.2) * (0.28 * fresnelRim + 0.72 * pow(eyeFacing, 1.5));

         // 4. Lower volcanic canyon bounce (Y < 42)
         float lavaBounce = pow(clamp(1.0 - vWorldPos.y / 42.0, 0.0, 1.0), 1.8) * max(0.0, -normal.y * 0.5 + 0.35 * fresnelRim);

         gl_FragColor.rgb *= (0.62 + 0.52 * grain);
         gl_FragColor.rgb += vec3(0.032, 0.040, 0.054) * coldRim * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.048, 0.014, 0.005) * warmRim * ridgeMask * uRimStrength;
         gl_FragColor.rgb += vec3(0.015, 0.018, 0.024) * upwardLedge * ridgeMask;
         gl_FragColor.rgb += vec3(0.220, 0.062, 0.008) * eyeProximity * ridgeMask;
         gl_FragColor.rgb += vec3(0.048, 0.010, 0.002) * lavaBounce * ridgeMask;
         #include <dithering_fragment>`
      );
    };
  }

  buildFortress() {
    // Tier 1: Colossal Volcanic Mountain Spur & Buttressed Base (Y: -8 to 55)
    this.buildVolcanicMountainBase();

    // Tier 2: Lower Fortress, Asymmetric Bastions & Flying Buttresses (Y: 35 to 102)
    this.buildLowerCitadel();

    // Tier 3: Mid Keep, Radial Blade Ribs & Clustered Needle Spires (Y: 85 to 145)
    this.buildMidKeepAndRibs();

    // Tier 4: Upper Spire & Concave Dark Crown of Lugbúrz (Y: 132 to 170)
    this.buildUpperCrown();

    // Tier 5: The Iconic Twin Crescent Horns Framing the Great Eye (Y: 148 to 208)
    this.buildSummitHorns();

    // Surface-Integrated Volcanic Cracks & Micro-Scale Forge Slits
    this.buildRecessedLavaCracks();
    this.buildAsymmetricEmbrasures();
  }

  sculptArchitecture(geom, { radialNoise = 1.5, verticalFlutes = 8, fluteDepth = 0.12, twist = 0.0 } = {}) {
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const angle = Math.atan2(z, x) + y * twist;
        const flute = Math.cos(angle * verticalFlutes) * fluteDepth;
        const crag = rockNoise3D(x * 0.35, y * 0.25, z * 0.35) * radialNoise;
        const strataStep = Math.sin(y * 0.55 + Math.cos(angle * 3.0)) * (radialNoise * 0.35);

        const scale = Math.max(0.25, 1.0 + flute + (crag + strataStep) / Math.max(4.0, r));
        x = Math.cos(angle) * r * scale;
        z = Math.sin(angle) * r * scale;
      }

      y += rockNoise3D(x * 0.5, y * 0.4, z * 0.5) * (radialNoise * 0.35);
      pos.setXYZ(i, x, y, z);
    }
    geom.computeVertexNormals();
    return geom;
  }

  createTaperedSweepGeometry(curve, segments, radiusStart, radiusEnd, radialSides = 6, cragFactor = 0.4, aspectX = 0.65) {
    const frames = curve.computeFrenetFrames(segments, false);
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pt = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];

      // Concave gothic blade taper toward razor-sharp tip
      const rBase = radiusStart * Math.pow(1.0 - u, 1.32) + radiusEnd * u;

      for (let j = 0; j < radialSides; j++) {
        const theta = (j / radialSides) * Math.PI * 2;
        const sharpMod = (j % 2 === 0) ? 1.22 : 0.72;
        const nVal = 1.0 + rockNoise3D(pt.x * 0.4 + j, pt.y * 0.4, pt.z * 0.4) * cragFactor * (1.0 - u * 0.5);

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

  buildVolcanicMountainBase() {
    // 1. Unified Continuous Mountain-to-Crown Core Spine (Y: -8 to 156, 40 vertical rings, zero horizontal cylinder ledges!)
    const totalHeight = 164;
    const spineGeom = new THREE.CylinderGeometry(1, 1, totalHeight, 28, 36, false);
    const pos = spineGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -82 to +82
      const vz = pos.getZ(i);
      const worldY = vy + 74; // -8 to +156
      const t = THREE.MathUtils.clamp((worldY + 8) / totalHeight, 0, 1);

      // Slender Gothic fortress spine (r=46 at base tapering to 11.2 at crown), allowing the 3D blade ribs & bastions to project boldly
      const baseFlare = 28.0 * Math.pow(1.0 - t, 2.4);
      const upperTaper = 11.2 + 8.5 * Math.pow(1.0 - t, 1.2);
      const targetR = upperTaper + baseFlare;

      const r = Math.hypot(vx, vz);
      if (r > 0.001) {
        const angle = Math.atan2(vz, vx);
        // Organic 3D volcanic crags & subtle architectural facets (no regular alternating stripes)
        const crag = rockNoise3D(Math.cos(angle) * 3.5, worldY * 0.16, Math.sin(angle) * 3.5) * (3.4 * (1.0 - t * 0.65) + 0.8);
        const asym = Math.sin(angle * 2.0 + 1.2) * 0.06 * (1.0 - t * 0.5);

        const finalR = Math.max(4.0, targetR * (1.0 + asym) + crag);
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

    // 2. Asymmetric flanking cliff massifs anchoring the mountain base into Gorgoroth
    const cliffMassifs = [
      { x0: -52, x1: -28, y0: -6, y1: 48, z0: 22,  z1: 12, rBot: 26 },
      { x0: 54,  x1: 29,  y0: -6, y1: 44, z0: 18,  z1: 10, rBot: 25 },
      { x0: -32, x1: -16, y0: -6, y1: 54, z0: 36,  z1: 18, rBot: 22 },
      { x0: 34,  x1: 17,  y0: -6, y1: 50, z0: 34,  z1: 17, rBot: 22 },
      { x0: -62, x1: -34, y0: -6, y1: 42, z0: -10, z1: -6, rBot: 28 },
      { x0: 64,  x1: 35,  y0: -6, y1: 44, z0: -8,  z1: -5, rBot: 27 },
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

    // 3. Eight Swept-Back Flying Wedge Buttresses clawing into the plain
    const buttressConfigs = [
      { angle: -0.38, reach: 72, h: 72, r0: 9.2 },
      { angle: 0.38,  reach: 70, h: 70, r0: 8.8 },
      { angle: -0.88, reach: 78, h: 66, r0: 9.6 },
      { angle: 0.92,  reach: 76, h: 64, r0: 9.4 },
      { angle: -1.45, reach: 68, h: 60, r0: 8.4 },
      { angle: 1.48,  reach: 70, h: 62, r0: 8.6 },
      { angle: -2.35, reach: 62, h: 54, r0: 7.8 },
      { angle: 2.35,  reach: 62, h: 54, r0: 7.8 },
    ];

    buttressConfigs.forEach((b) => {
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * b.reach, -4, sin * b.reach),
        new THREE.Vector3(cos * (b.reach * 0.68), b.h * 0.45, sin * (b.reach * 0.68)),
        new THREE.Vector3(cos * (b.reach * 0.45), b.h * 0.78, sin * (b.reach * 0.45)),
        new THREE.Vector3(cos * 16, b.h, sin * 16),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 16, b.r0, 0.35, 6, 0.32, 0.42);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  buildLowerCitadel() {
    // Engaged Asymmetric Secondary Bastion Spires (rooted inside the base, projecting boldly at Y=50..128)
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
      const mainGeom = this.createTaperedSweepGeometry(mainCurve, 18, b.rBot, 0.18, 7, 0.28, 0.82);
      const mainMesh = new THREE.Mesh(mainGeom, this.materials.basalt);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      this.group.add(mainMesh);

      // Engaged outer barb pinnacle rooted deep inside the lower bastion mass
      const sideSign = Math.sign(b.x0) || 1;
      const barbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0 + 6, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 3.8, b.y0 + (b.y1 - b.y0) * 0.42, b.z0),
        new THREE.Vector3(b.x0 + sideSign * 4.5, b.y0 + (b.y1 - b.y0) * 0.68, b.z0),
      ]);
      const barbGeom = this.createTaperedSweepGeometry(barbCurve, 12, b.rBot * 0.58, 0.14, 5, 0.22, 0.65);
      this.group.add(new THREE.Mesh(barbGeom, this.materials.ironBasalt));
    });
  }

  buildMidKeepAndRibs() {
    // 1. 12 Swept Vertical Blade Buttresses (The iconic ribbed iron-stone spine of Barad-dûr)
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + 0.12;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const asymH = 140 + (i % 4) * 5.0;

      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * 36, 28, sin * 36),
        new THREE.Vector3(cos * 26, 74, sin * 26),
        new THREE.Vector3(cos * 19.5, 112, sin * 19.5),
        new THREE.Vector3(cos * 13.5, asymH, sin * 13.5),
      ]);
      const ribGeom = this.createTaperedSweepGeometry(ribCurve, 18, 5.2, 0.45, 5, 0.3, 0.35);
      const ribMesh = new THREE.Mesh(ribGeom, this.materials.ironBasalt);
      ribMesh.castShadow = true;
      ribMesh.receiveShadow = true;
      this.group.add(ribMesh);
    }

    // 2. Boldly Projecting Gothic Needle Spires flanking the Mid-Keep (bases buried inside the lower bastions)
    const needleSpires = [
      { x0: -23, x1: -20, yStart: 48, yEnd: 152, z: 7,  r0: 6.2 },
      { x0: 22,  x1: 19,  yStart: 52, yEnd: 156, z: 6,  r0: 6.0 },
      { x0: -28, x1: -24, yStart: 38, yEnd: 138, z: -5, r0: 6.8 },
      { x0: 27,  x1: 23,  yStart: 42, yEnd: 142, z: -4, r0: 6.6 },
      { x0: -16, x1: -14, yStart: 76, yEnd: 164, z: 9,  r0: 4.8 },
      { x0: 16,  x1: 14,  yStart: 80, yEnd: 166, z: 8,  r0: 4.8 },
      { x0: -11, x1: -9.5, yStart: 96, yEnd: 158, z: 11, r0: 3.6 },
      { x0: 11,  x1: 9.8,  yStart: 98, yEnd: 160, z: 10, r0: 3.6 },
    ];

    needleSpires.forEach((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s.x0, s.yStart, s.z),
        new THREE.Vector3((s.x0 + s.x1) * 0.5, (s.yStart + s.yEnd) * 0.5, s.z * 0.95),
        new THREE.Vector3(s.x1, s.yEnd, s.z * 0.9),
      ]);
      const geom = this.createTaperedSweepGeometry(curve, 14, s.r0, 0.14, 5, 0.28, 0.62);
      const mesh = new THREE.Mesh(geom, this.materials.ironBasalt);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  buildUpperCrown() {

    // 2. Concave U-Shaped Dark Crown Saddle at Y = 156 (dips in front-center so Eye is never clipped!)
    const crownGeom = new THREE.CylinderGeometry(15.5, 11.2, 9, 18, 4, false);
    this.sculptArchitecture(crownGeom, { radialNoise: 1.1, verticalFlutes: 12, fluteDepth: 0.16 });
    const cPos = crownGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      // Carve a deep U-shaped saddle notch in the center so the lower eyelid of the Eye is fully visible
      const centerProximity = Math.max(0.0, 1.0 - Math.pow(vx / 13.0, 2.0));
      cPos.setY(i, vy - centerProximity * 5.2);
    }
    crownGeom.computeVertexNormals();
    const crownMesh = new THREE.Mesh(crownGeom, this.materials.summitHorn);
    crownMesh.position.y = 156;
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    this.group.add(crownMesh);

    // 3. Ring of Jagged Crown Talons (placed on the sides & back so they frame the Eye without blocking its center)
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
      const geom = this.createTaperedSweepGeometry(curve, 10, 2.5, 0.16, 5, 0.25, 0.6);
      const mesh = new THREE.Mesh(geom, this.materials.summitHorn);
      this.group.add(mesh);
    });
  }

  buildSummitHorns() {
    // 1. Massive Left Crescent Horn (grows from crown at Y=149, sweeps out to X=-27.5, curves in to X=-17.5 at Y=208)
    const leftHornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, 149, 0),
      new THREE.Vector3(-18.5, 161, 1.2),
      new THREE.Vector3(-26.8, 176, 2.0),
      new THREE.Vector3(-27.2, 192, 1.0),
      new THREE.Vector3(-22.0, 203, -0.5),
      new THREE.Vector3(-17.5, 208, -1.2),
    ]);
    const leftHornGeom = this.createTaperedSweepGeometry(leftHornCurve, 28, 6.6, 0.22, 6, 0.28, 0.62);
    const leftHornMesh = new THREE.Mesh(leftHornGeom, this.materials.summitHorn);
    leftHornMesh.castShadow = true;
    leftHornMesh.receiveShadow = true;
    this.group.add(leftHornMesh);

    // 2. Massive Right Crescent Horn
    const rightHornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(8.5, 149, 0),
      new THREE.Vector3(18.8, 161, 1.2),
      new THREE.Vector3(27.2, 176, 2.0),
      new THREE.Vector3(27.6, 192, 1.0),
      new THREE.Vector3(22.4, 204, -0.5),
      new THREE.Vector3(17.8, 209, -1.2),
    ]);
    const rightHornGeom = this.createTaperedSweepGeometry(rightHornCurve, 28, 6.6, 0.22, 6, 0.28, 0.62);
    const rightHornMesh = new THREE.Mesh(rightHornGeom, this.materials.summitHorn);
    rightHornMesh.castShadow = true;
    rightHornMesh.receiveShadow = true;
    this.group.add(rightHornMesh);

    // 3. Jagged Dorsal Barbs & Outer Serrations along both Horns
    const hornBarbs = [
      { p0: [-20.5, 163, 1.2], p1: [-30.0, 172, 1.6], r: 2.5 },
      { p0: [-26.2, 177, 1.8], p1: [-34.0, 188, 2.0], r: 2.2 },
      { p0: [-25.5, 191, 1.0], p1: [-30.5, 201, 0.5], r: 1.7 },
      { p0: [20.8,  164, 1.2], p1: [30.5,  173, 1.6], r: 2.5 },
      { p0: [26.5,  178, 1.8], p1: [34.5,  189, 2.0], r: 2.2 },
      { p0: [25.8,  192, 1.0], p1: [31.0,  202, 0.5], r: 1.7 },
    ];

    hornBarbs.forEach((b) => {
      const v0 = new THREE.Vector3(...b.p0);
      const v1 = new THREE.Vector3(...b.p1);
      const mid = v0.clone().lerp(v1, 0.5).add(new THREE.Vector3(0, -1.2, 0));
      const curve = new THREE.CatmullRomCurve3([v0, mid, v1]);
      const geom = this.createTaperedSweepGeometry(curve, 8, b.r, 0.14, 5, 0.2, 0.5);
      const mesh = new THREE.Mesh(geom, this.materials.summitHorn);
      this.group.add(mesh);
    });
  }

  buildRecessedLavaCracks() {
    // Short, jagged magma seams tucked deep inside the lower mountain gullies (partially occluded by rock)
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
      const geom = this.createTaperedSweepGeometry(curve, 12, 0.55, 0.12, 4, 0.45, 0.50);
      const mesh = new THREE.Mesh(geom, this.materials.lavaFissure);
      this.fissureMeshes.push(mesh);
      this.group.add(mesh);
    });
  }

  buildAsymmetricEmbrasures() {
    // Single, staggered ultra-narrow vertical gothic furnace slits (zero side-by-side || pairs)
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

  update(time, eyeIntensity) {
    const pulse = 1.65 + Math.sin(time * 1.9) * 0.30;
    this.materials.lavaFissure.emissiveIntensity = pulse * Math.max(0.75, eyeIntensity);

    const flicker = 1.85 + (Math.sin(time * 3.7) + Math.cos(time * 5.9)) * 0.22;
    this.materials.embrasure.emissiveIntensity = flicker * Math.max(0.75, eyeIntensity);
  }
}

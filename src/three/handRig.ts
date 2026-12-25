import * as THREE from 'three';
import type {
  ActiveHandState,
  PickAction,
  ScheduledNoteEvent,
  StringNumber,
  Technique,
} from '../types/music';
import { chordDiagramToTabNotes } from '../utils/musicTheory';
import {
  GUITAR_DIMS,
  fretPressX,
  fretWireX,
  neckBackZ,
  stringY,
  type FretGuideSpec,
  type StringDeformState,
} from './guitarBuilder';

export interface HandFrameOutput {
  stringStates: StringDeformState[];
  fretGuides: FretGuideSpec[];
  activeTechnique: Technique | null;
  hasBarre: boolean;
  /** Current smoothed guitar-local X coordinate of the fretting hand for live Left-Hand camera tracking */
  currentAnchorX: number;
}

export interface ArticulatedHandsRig {
  leftRoot: THREE.Group;
  rightRoot: THREE.Group;
  /** Lightweight invisible bone-attached hit proxies tagged with userData.handZone for exact posed raycasting */
  hitTargets: THREE.Object3D[];
  update: (
    handState: ActiveHandState,
    elapsedTime: number,
    dt: number,
    showLeft: boolean,
    showRight: boolean
  ) => HandFrameOutput;
  dispose: () => void;
}

// ============================================================================
// BLENDER CYCLES–GRADE PROCEDURAL SKIN PBR TEXTURES (ALBEDO + BUMP + ROUGHNESS)
// ============================================================================

interface SkinTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function createBlenderSkinTextures(): SkinTextureSet {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // 1. Rich warm natural skin albedo with subtle capillary peach-terracotta undertones
  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0.0, '#e2b595');
  baseGrad.addColorStop(0.35, '#d9a482');
  baseGrad.addColorStop(0.68, '#d49b7a');
  baseGrad.addColorStop(1.0, '#dfae8e');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Neutral mid-grey bump + natural skin roughness base (~0.52 = rgb 133)
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(138, 138, 138)';
  rCtx.fillRect(0, 0, size, size);

  // Soft subsurface capillary mottle & organic tonal variation
  for (let i = 0; i < 460; i++) {
    const x = (i * 151.3 + Math.sin(i * 0.7) * 28) % size;
    const y = (i * 239.7 + Math.cos(i * 1.1) * 24) % size;
    const r = 12 + (i % 30);
    const warm = i % 3 !== 0;

    const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(
      0,
      warm ? 'rgba(208, 114, 86, 0.075)' : 'rgba(248, 214, 186, 0.065)'
    );
    rg.addColorStop(1, 'rgba(210, 150, 118, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle roughness variation patches (slightly smoother oil sheen vs velvety matte skin)
    const rr = rCtx.createRadialGradient(x, y, 1, x, y, r);
    const rShade = warm ? 116 : 154;
    rr.addColorStop(0, `rgba(${rShade},${rShade},${rShade},0.22)`);
    rr.addColorStop(1, 'rgba(138,138,138,0)');
    rCtx.fillStyle = rr;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine organic skin micro-pores & dermal texture in bump + roughness
  for (let i = 0; i < 4800; i++) {
    const px = (i * 97.13) % size;
    const py = (i * 173.41) % size;
    const shade = 112 + ((i * 31) % 34);
    bCtx.fillStyle = `rgba(${shade},${shade},${shade},0.48)`;
    bCtx.fillRect(px, py, 1.8, 1.8);
  }

  // Delicate organic cross-skin micro-lines & subtle knuckle crease grain
  for (let y = 0; y < size; y += 11) {
    bCtx.strokeStyle = 'rgba(98, 98, 98, 0.18)';
    bCtx.lineWidth = 1.0;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 28) {
      bCtx.lineTo(x, y + Math.sin(x * 0.045 + y * 0.2) * 2.1);
    }
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap };
}

function createCuffFabricTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#231c1a';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(222, 190, 156, 0.065)' : 'rgba(8, 6, 5, 0.22)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(198, 160, 124, 0.055)' : 'rgba(8, 6, 5, 0.18)';
    ctx.fillRect(x, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createTortoisePickTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#311007';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 72; i++) {
    const cx = (i * 53.7) % size;
    const cy = (i * 91.3) % size;
    const r = 14 + (i % 26);
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(246, 158, 52, 0.90)' : 'rgba(182, 68, 22, 0.75)');
    g.addColorStop(1, 'rgba(38, 12, 6, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SEAMLESS BLENDER-SCULPTED CONTINUOUS THREE.SkinnedMesh FINGERS & THUMB
// (ZERO DISCONNECTED SEGMENT RINGS — SMOOTH COSINE-BLENDED KNUCKLE SKINNING!)
// ============================================================================

function smoothBlend(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

/**
 * Build a SINGLE continuous sculpted high-resolution SkinnedMesh finger/thumb
 * extending along local +Z from z = -0.075 (seamlessly flaring into the palm)
 * through joints at z = L1 and z = L1 + L2 to a sculpted fleshy fingertip dome at L1 + L2 + L3.
 *
 * Includes:
 *   - Smooth cosine-blended vertex skinWeights across PIP & DIP knuckles (no kinks or gaps!)
 *   - Organic knuckle condyle swells, palmar fleshy fingerpad cushion, dorsal nailbed taper
 *   - Vertex-color baked Blender AO in creases/webbing + rosy subsurface fingertip warmth!
 */
function createContinuousSkinnedFingerGeometry(
  L1: number,
  L2: number,
  L3: number,
  rBase: number,
  rTip: number,
  isThumb: boolean
): THREE.BufferGeometry {
  const totalLen = L1 + L2 + L3;
  const zStart = isThumb ? -0.10 : -0.075;
  const zTipCap = totalLen + rTip * 0.24;

  const rings = 44;
  const radialSegs = 22;
  const stride = radialSegs + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const rMid1 = THREE.MathUtils.lerp(rBase, rTip, 0.42);
  const rMid2 = THREE.MathUtils.lerp(rBase, rTip, 0.76);
  const joint1 = L1;
  const joint2 = L1 + L2;
  const blendHalf1 = rMid1 * 0.92;
  const blendHalf2 = rMid2 * 0.92;

  for (let i = 0; i <= rings; i++) {
    const uRing = i / rings;
    // Concentrate extra rings around the rounded fingertip dome for silky specular highlights
    const z =
      uRing <= 0.88
        ? THREE.MathUtils.lerp(zStart, totalLen, uRing / 0.88)
        : THREE.MathUtils.lerp(totalLen, zTipCap, (uRing - 0.88) / 0.12);

    const uNorm = THREE.MathUtils.clamp(z / totalLen, 0, 1);

    // Base continuous anatomical radius taper
    let r = THREE.MathUtils.lerp(rBase, rTip, Math.pow(uNorm, 0.88));

    // Gentle flare at base (z < 0.06) to merge seamlessly into the sculpted palm knuckle bridge
    if (z < 0.06) {
      const flareT = THREE.MathUtils.clamp((0.06 - z) / 0.14, 0, 1);
      r *= 1 + flareT * flareT * (isThumb ? 0.24 : 0.16);
    }

    // Subtle organic anatomical knuckle condyle swells at PIP & DIP + graceful mid-phalanx waists
    const pipDist = (z - joint1) / (rMid1 * 1.15);
    const dipDist = (z - joint2) / (rMid2 * 1.15);
    const pipSwell = Math.exp(-pipDist * pipDist) * 0.065;
    const dipSwell = Math.exp(-dipDist * dipDist) * 0.048;

    const p1u = THREE.MathUtils.clamp(z / L1, 0, 1);
    const p2u = THREE.MathUtils.clamp((z - L1) / L2, 0, 1);
    const waist =
      z > 0 && z < joint1
        ? -Math.sin(p1u * Math.PI) * 0.045
        : z >= joint1 && z < joint2
          ? -Math.sin(p2u * Math.PI) * 0.038
          : 0;
    r *= 1 + pipSwell + dipSwell + waist;

    // Smooth spherical dome cap at the fingertip (and clean pinch-free closure at final ring)
    let tipCapScale = 1.0;
    if (z > totalLen - rTip * 0.35) {
      const capU = THREE.MathUtils.clamp(
        (z - (totalLen - rTip * 0.35)) / (zTipCap - (totalLen - rTip * 0.35)),
        0,
        1
      );
      tipCapScale = i === rings ? 0.002 : Math.sqrt(Math.max(0.001, 1 - capU * capU * 0.985));
    }
    r *= tipCapScale;

    // Compute smooth cosine-blended bone skin weights across PIP (joint1) and DIP (joint2)!
    let w0 = 0;
    let w1 = 0;
    let w2 = 0;
    if (z <= joint1 - blendHalf1) {
      w0 = 1;
    } else if (z < joint1 + blendHalf1) {
      const t = smoothBlend((z - (joint1 - blendHalf1)) / (2 * blendHalf1));
      w0 = 1 - t;
      w1 = t;
    } else if (z <= joint2 - blendHalf2) {
      w1 = 1;
    } else if (z < joint2 + blendHalf2) {
      const t = smoothBlend((z - (joint2 - blendHalf2)) / (2 * blendHalf2));
      w1 = 1 - t;
      w2 = t;
    } else {
      w2 = 1;
    }

    // Distal fleshy pad progress (0..1 along distal phalanx)
    const distU = THREE.MathUtils.clamp((z - joint2) / L3, 0, 1);

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Natural oval anatomical cross-section (slightly wider laterally than dorso-palmarly)
      let x = cosT * r * 1.04;
      let y = sinT * r * 0.89;

      // Dorsal knuckle contour bump (+Y) right over PIP and DIP
      if (sinT > 0.2) {
        y += sinT * (pipSwell * 0.14 + dipSwell * 0.12) * rBase;
      }

      // Sculpted fleshy palmar fingertip pad (-Y) on distal phalanx & soft palmar belly on phalanges
      if (sinT < 0) {
        if (z > joint2 && z <= totalLen + rTip * 0.12) {
          const padCurve = Math.sin(distU * Math.PI);
          y += sinT * padCurve * rTip * 0.24 * tipCapScale;
        } else if (z > 0 && z < joint2) {
          const belly =
            z < joint1 ? Math.sin(p1u * Math.PI) : Math.sin(p2u * Math.PI);
          y += sinT * belly * rBase * 0.085;
        }
      }

      // Gentle dorsal nailbed flattening (+Y) on distal tip so curved glossy nail sits flush
      if (sinT > 0.25 && distU > 0.32 && z <= totalLen) {
        y *= 0.91;
      }

      positions.push(x, y, z);
      uvs.push(v * 1.4, uNorm * 2.2);

      // Baked Blender-style vertex color AO & rosy subsurface fingertip tint
      //   - Subtle darker AO near base webbing (z < 0.08) and inner palmar creases
      //   - Subtle warm rosy blush on fleshy fingertips & knuckles
      const baseAo = z < 0.08 ? THREE.MathUtils.lerp(0.86, 1.0, THREE.MathUtils.clamp((z - zStart) / 0.16, 0, 1)) : 1.0;
      const creaseAo =
        sinT < -0.3
          ? 1.0 - (Math.exp(-pipDist * pipDist * 2.5) * 0.08 + Math.exp(-dipDist * dipDist * 2.5) * 0.07)
          : 1.0;
      const tipBlush = THREE.MathUtils.clamp((uNorm - 0.65) / 0.35, 0, 1) * 0.08;
      const knuckleBlush = Math.max(0, sinT) * (pipSwell + dipSwell) * 0.7;

      const ao = baseAo * creaseAo;
      const cr = Math.min(1.0, ao * (1.0 + tipBlush * 0.6 + knuckleBlush * 0.4));
      const cg = Math.min(1.0, ao * (1.0 - tipBlush * 0.45 - knuckleBlush * 0.35));
      const cb = Math.min(1.0, ao * (1.0 - tipBlush * 0.55 - knuckleBlush * 0.4));
      colors.push(cr, cg, cb);

      skinIndices.push(0, 1, 2, 0);
      skinWeights.push(w0, w1, w2, 0);
    }
  }

  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Outward winding: (+Y) x (+Z) = +X at theta = 0!
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved semi-translucent glossy oval fingernail sitting flush on the distal bone (+Y dorsal side).
 */
function createFingernailGeometry(length: number, widthRadius: number): THREE.BufferGeometry {
  const nailLen = length * 0.56;
  const nailW = widthRadius * 0.84;
  const geom = new THREE.PlaneGeometry(nailW * 2, nailLen, 10, 10);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / nailW;
    const uy = pos.getY(i) / (nailLen * 0.5);

    const ovalScale = Math.sqrt(Math.max(0.08, 1 - uy * uy * 0.88)) * (0.86 + uy * 0.09);
    const x = ux * nailW * ovalScale;
    const z = length * 0.34 + (uy + 1) * 0.5 * nailLen;

    const archY =
      widthRadius * 0.82 -
      Math.pow(ux * ovalScale, 2) * widthRadius * 0.34 -
      Math.max(0, uy) * uy * widthRadius * 0.09;

    pos.setXYZ(i, x, archY, z);
  }
  pos.needsUpdate = true;

  // Reverse triangle winding so outward dorsal normal faces +Y!
  const idx = geom.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      idx.setX(i + 1, c);
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Sculpted anatomical palm core with vertex-color AO in palmar hollow & rosy side warmth.
 */
function createSculptedPalmGeometry(handSign: -1 | 1): THREE.BufferGeometry {
  const rings = 20;
  const radialSegs = 28;
  const palmLen = 0.84;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const z = THREE.MathUtils.lerp(-0.06, palmLen, u);

    const halfWidth = THREE.MathUtils.lerp(0.28, 0.438, Math.pow(u, 0.62));
    const endRound =
      u > 0.88 ? Math.sqrt(Math.max(0.05, 1 - Math.pow((u - 0.88) / 0.12, 2) * 0.78)) : 1;
    const startRound =
      u < 0.08 ? Math.sqrt(Math.max(0.22, 1 - Math.pow((0.08 - u) / 0.08, 2) * 0.55)) : 1;
    const capScale = endRound * startRound;

    const halfThick = THREE.MathUtils.lerp(0.162, 0.118, Math.pow(u, 0.85)) * capScale;
    const w = halfWidth * capScale;

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.82) * w;
      let sy = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.86) * halfThick;

      const normX = sx / Math.max(0.05, halfWidth);
      sy += (1 - normX * normX) * 0.032 * Math.sin(u * Math.PI);

      // Subtle sculpted hollow in central palmar fold (-Y)
      let palmHollow = 0;
      if (sinT < -0.2) {
        palmHollow = Math.exp(-normX * normX * 2.4) * Math.sin(u * Math.PI);
        sy += palmHollow * 0.034;
      }

      const pinkyFactor = THREE.MathUtils.clamp(-handSign * normX, 0, 1);
      const zMod = z - pinkyFactor * pinkyFactor * 0.11 * u;

      positions.push(sx, sy, zMod);
      uvs.push(v * 1.5, u * 1.5);

      // Subtle baked AO inside palmar fold & wrist transition + slight warm rosy outer rim
      const ao = 1.0 - palmHollow * 0.11 - (u > 0.86 ? (u - 0.86) * 0.5 : 0);
      const rimWarm = Math.abs(cosT) * 0.04;
      colors.push(
        Math.min(1, ao * (1 + rimWarm)),
        Math.min(1, ao * (1 - rimWarm * 0.5)),
        Math.min(1, ao * (1 - rimWarm * 0.6))
      );
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Helper to attach neutral white vertex colors to secondary organic skin meshes
 * so they seamlessly share the vertex-colored Blender Skin Material!
 */
function addUniformVertexColors(
  geom: THREE.BufferGeometry,
  r = 0.98,
  g = 0.96,
  b = 0.95
): THREE.BufferGeometry {
  const count = geom.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = r;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geom;
}

function createForearmGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = THREE.MathUtils.lerp(-1.42, 0.08, t);
    const r =
      THREE.MathUtils.lerp(0.325, 0.228, Math.pow(t, 0.72)) +
      Math.sin(t * Math.PI) * 0.025 * (1 - t);
    pts.push(new THREE.Vector2(i === steps ? 0.14 : r, z));
  }
  const geom = new THREE.LatheGeometry(pts, 22);
  geom.rotateX(Math.PI / 2);
  geom.scale(1.12, 0.76, 1.0);
  geom.computeVertexNormals();
  return addUniformVertexColors(geom, 0.97, 0.96, 0.95);
}

function createRolledCuffGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = THREE.MathUtils.lerp(-2.55, -1.08, t);
    const rollBulge = Math.exp(-Math.pow((t - 0.9) / 0.11, 2)) * 0.052;
    const r = THREE.MathUtils.lerp(0.40, 0.34, t) + rollBulge;
    pts.push(new THREE.Vector2(i === 0 ? 0.01 : r, z));
  }
  const geom = new THREE.LatheGeometry(pts, 22);
  geom.rotateX(Math.PI / 2);
  geom.scale(1.14, 0.82, 1.0);
  geom.computeVertexNormals();
  return geom;
}

function createPlectrumShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.158);
  s.bezierCurveTo(0.086, -0.095, 0.138, 0.025, 0.112, 0.102);
  s.bezierCurveTo(0.085, 0.155, -0.085, 0.155, -0.112, 0.102);
  s.bezierCurveTo(-0.138, 0.025, -0.086, -0.095, 0, -0.158);
  s.closePath();
  return s;
}

// ============================================================================
// ARTICULATED SKINNED-MESH HAND RIG STRUCTURE (15 JOINTS PER HAND)
// ============================================================================

interface SkinnedFingerChain {
  fingerNum: 1 | 2 | 3 | 4;
  mcpOffset: THREE.Vector3;
  L1: number;
  L2: number;
  L3: number;
  tipRadius: number;
  mcp: THREE.Bone;
  pip: THREE.Bone;
  dip: THREE.Bone;
  yaw: number;
  q1: number;
  q2: number;
  q3: number;
  // Smoothed 3D target coordinates & velocity for silky curved lift arcs
  smoothX: number;
  smoothY: number;
  smoothZ: number;
  initialized: boolean;
}

interface SkinnedThumbChain {
  cmc: THREE.Bone;
  mcp: THREE.Bone;
  ip: THREE.Bone;
  cmcEuler: THREE.Euler;
}

interface ArticulatedHandMesh {
  root: THREE.Group;
  palm: THREE.Group;
  forearmPivot: THREE.Group;
  fingers: [SkinnedFingerChain, SkinnedFingerChain, SkinnedFingerChain, SkinnedFingerChain];
  thumb: SkinnedThumbChain;
  pickMesh?: THREE.Mesh;
  hitTargets: THREE.Object3D[];
}

interface FingerDimensionSpec {
  fingerNum: 1 | 2 | 3 | 4;
  radialX: number;
  mcpY: number;
  mcpZ: number;
  L1: number;
  L2: number;
  L3: number;
  rBase: number;
  rTip: number;
}

const FINGER_SPECS: FingerDimensionSpec[] = [
  { fingerNum: 1, radialX: 0.315, mcpY: 0.012, mcpZ: 0.79, L1: 0.43, L2: 0.27, L3: 0.22, rBase: 0.082, rTip: 0.062 },
  { fingerNum: 2, radialX: 0.105, mcpY: 0.030, mcpZ: 0.84, L1: 0.47, L2: 0.30, L3: 0.23, rBase: 0.084, rTip: 0.064 },
  { fingerNum: 3, radialX: -0.115, mcpY: 0.020, mcpZ: 0.80, L1: 0.44, L2: 0.28, L3: 0.22, rBase: 0.079, rTip: 0.060 },
  { fingerNum: 4, radialX: -0.318, mcpY: -0.010, mcpZ: 0.71, L1: 0.35, L2: 0.22, L3: 0.19, rBase: 0.069, rTip: 0.053 },
];

function buildSkinnedSculptedHand(
  handSign: -1 | 1,
  handZone: 'leftHand' | 'rightHand',
  skinMat: THREE.MeshPhysicalMaterial,
  nailMat: THREE.MeshPhysicalMaterial,
  cuffMat: THREE.MeshPhysicalMaterial,
  pickMat: THREE.MeshPhysicalMaterial | null,
  hitProxyMat: THREE.MeshBasicMaterial,
  track: <T extends { dispose: () => void }>(d: T) => T
): ArticulatedHandMesh {
  const root = new THREE.Group();
  root.name = handZone === 'leftHand' ? 'LeftFrettingHand' : 'RightPickingHand';
  root.userData.handZone = handZone;

  const hitTargets: THREE.Object3D[] = [];
  const addHitCapsule = (
    parent: THREE.Object3D,
    radius: number,
    length: number,
    posX: number,
    posY: number,
    posZ: number,
    scaleX = 1,
    scaleY = 1,
    scaleZ = 1
  ): void => {
    const geom = track(new THREE.CapsuleGeometry(radius, Math.max(0.02, length), 3, 6));
    geom.rotateX(Math.PI / 2);
    const proxy = new THREE.Mesh(geom, hitProxyMat);
    proxy.position.set(posX, posY, posZ);
    proxy.scale.set(scaleX, scaleY, scaleZ);
    proxy.userData.handZone = handZone;
    parent.add(proxy);
    hitTargets.push(proxy);
  };

  const palm = new THREE.Group();
  root.add(palm);

  // Invisible palm hit-proxy capsule (moves rigidly with palm root, zero GPU draw cost)
  addHitCapsule(palm, 0.27, 0.44, 0, -0.01, 0.42, 1.48, 0.68, 1.0);

  // 1. Sculpted Organic Palm Core
  const palmMesh = new THREE.Mesh(track(createSculptedPalmGeometry(handSign)), skinMat);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  palm.add(palmMesh);

  // 2. Fleshy Thenar Eminence (thumb muscle pad) & Soft Thumb Webbing Saddle
  const thenarGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.185, 18, 14)),
    0.99,
    0.95,
    0.93
  );
  thenarGeom.scale(0.95, 0.72, 1.50);
  const thenarMesh = new THREE.Mesh(thenarGeom, skinMat);
  thenarMesh.position.set(handSign * 0.22, -0.072, 0.29);
  thenarMesh.rotation.set(0.18, handSign * 0.28, handSign * 0.14);
  thenarMesh.castShadow = true;
  thenarMesh.receiveShadow = true;
  palm.add(thenarMesh);

  // Soft thumb-index interdigital web bridge
  const thumbWebGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.115, 14, 12)),
    0.92,
    0.89,
    0.88
  );
  thumbWebGeom.scale(1.15, 0.56, 1.35);
  const thumbWeb = new THREE.Mesh(thumbWebGeom, skinMat);
  thumbWeb.position.set(handSign * 0.30, -0.025, 0.54);
  thumbWeb.rotation.y = handSign * 0.35;
  palm.add(thumbWeb);

  // 3. Sculpted Hypothenar Pad (outer ulnar muscle pad)
  const hypoGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.142, 16, 12)),
    0.98,
    0.95,
    0.94
  );
  hypoGeom.scale(0.78, 0.72, 1.88);
  const hypoMesh = new THREE.Mesh(hypoGeom, skinMat);
  hypoMesh.position.set(-handSign * 0.26, -0.052, 0.34);
  hypoMesh.rotation.set(0.08, -handSign * 0.12, 0);
  hypoMesh.castShadow = true;
  hypoMesh.receiveShadow = true;
  palm.add(hypoMesh);

  // 4. Articulated Neutral-Wrist Forearm Pivot (keeps palm level while forearm flows naturally!)
  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, -0.01, -0.02);
  palm.add(forearmPivot);

  const wristBlendGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.24, 18, 14)),
    0.96,
    0.94,
    0.93
  );
  wristBlendGeom.scale(1.12, 0.74, 0.82);
  const wristBlend = new THREE.Mesh(wristBlendGeom, skinMat);
  forearmPivot.add(wristBlend);

  const forearmMesh = new THREE.Mesh(track(createForearmGeometry()), skinMat);
  forearmMesh.castShadow = true;
  forearmMesh.receiveShadow = true;
  forearmPivot.add(forearmMesh);

  const cuffMesh = new THREE.Mesh(track(createRolledCuffGeometry()), cuffMat);
  cuffMesh.castShadow = true;
  cuffMesh.receiveShadow = true;
  forearmPivot.add(cuffMesh);

  // Invisible forearm + cuff hit-proxy capsule (follows forearmPivot rigidly)
  addHitCapsule(forearmPivot, 0.30, 1.95, 0, 0, -1.25, 1.15, 0.85, 1.0);

  // 5. Dorsal Metacarpal Knuckle Bridges, Tendons & Interdigital Finger Webbing
  const knuckleGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.084, 14, 12)),
    1.0,
    0.95,
    0.93
  );
  knuckleGeom.scale(1.08, 0.74, 1.06);

  const tendonGeom = addUniformVertexColors(
    track(new THREE.CylinderGeometry(0.021, 0.015, 0.56, 8)),
    0.99,
    0.97,
    0.96
  );
  tendonGeom.rotateX(Math.PI / 2);

  const webGeom = addUniformVertexColors(
    track(new THREE.SphereGeometry(0.068, 12, 10)),
    0.89,
    0.86,
    0.85
  );
  webGeom.scale(1.25, 0.58, 1.45);

  // 6. Build 4 Continuous Seamless SkinnedMesh Fingers (Index=1..Pinky=4)
  const builtFingers: SkinnedFingerChain[] = [];
  for (let sIdx = 0; sIdx < FINGER_SPECS.length; sIdx++) {
    const spec = FINGER_SPECS[sIdx];
    const mcpX = handSign * spec.radialX;
    const mcpOffset = new THREE.Vector3(mcpX, spec.mcpY, spec.mcpZ);

    // Subtle dorsal knuckle crest & metacarpal tendon
    const knuckle = new THREE.Mesh(knuckleGeom, skinMat);
    knuckle.position.set(mcpX, spec.mcpY + 0.044, spec.mcpZ - 0.025);
    palm.add(knuckle);

    const tendon = new THREE.Mesh(tendonGeom, skinMat);
    tendon.position.set(mcpX * 0.74, spec.mcpY + 0.084, spec.mcpZ * 0.52);
    tendon.rotation.y = Math.atan2(mcpX * 0.55, spec.mcpZ);
    palm.add(tendon);

    // Smooth blended webbing between adjacent MCP knuckles
    if (sIdx < FINGER_SPECS.length - 1) {
      const nextSpec = FINGER_SPECS[sIdx + 1];
      const nextX = handSign * nextSpec.radialX;
      const web = new THREE.Mesh(webGeom, skinMat);
      web.position.set(
        (mcpX + nextX) * 0.5,
        (spec.mcpY + nextSpec.mcpY) * 0.5 - 0.015,
        Math.min(spec.mcpZ, nextSpec.mcpZ) + 0.01
      );
      palm.add(web);
    }

    // Build ONE continuous smooth SkinnedMesh bound to a 3-bone Skeleton [MCP -> PIP -> DIP]
    const fingerGeom = track(
      createContinuousSkinnedFingerGeometry(
        spec.L1,
        spec.L2,
        spec.L3,
        spec.rBase,
        spec.rTip,
        false
      )
    );
    const fingerSkinned = new THREE.SkinnedMesh(fingerGeom, skinMat);
    fingerSkinned.position.copy(mcpOffset);
    fingerSkinned.castShadow = true;
    fingerSkinned.receiveShadow = true;
    fingerSkinned.frustumCulled = false;

    const boneRoot = new THREE.Bone();
    boneRoot.position.set(0, 0, 0);
    boneRoot.rotation.order = 'YXZ';
    const pipLocal = new THREE.Bone();
    pipLocal.position.set(0, 0, spec.L1);
    boneRoot.add(pipLocal);
    const dipLocal = new THREE.Bone();
    dipLocal.position.set(0, 0, spec.L2);
    pipLocal.add(dipLocal);

    // Attach glossy curved fingernail directly to the distal bone!
    const nailMesh = new THREE.Mesh(track(createFingernailGeometry(spec.L3, spec.rTip)), nailMat);
    dipLocal.add(nailMesh);

    fingerSkinned.add(boneRoot);
    // CRITICAL: propagate bone rest transforms into matrixWorld BEFORE binding so boneInverses are exact!
    fingerSkinned.updateMatrixWorld(true);
    const skeleton = track(new THREE.Skeleton([boneRoot, pipLocal, dipLocal]));
    fingerSkinned.bind(skeleton);
    palm.add(fingerSkinned);

    // Lightweight bone-attached hit proxies so posed SkinnedMesh fingers always raycast accurately!
    const rMid = THREE.MathUtils.lerp(spec.rBase, spec.rTip, 0.5);
    addHitCapsule(boneRoot, spec.rBase * 1.25, spec.L1 * 0.82, 0, 0, spec.L1 * 0.5);
    addHitCapsule(pipLocal, rMid * 1.25, spec.L2 * 0.82, 0, 0, spec.L2 * 0.5);
    addHitCapsule(dipLocal, spec.rTip * 1.32, spec.L3 * 0.85, 0, 0, spec.L3 * 0.52);

    builtFingers.push({
      fingerNum: spec.fingerNum,
      mcpOffset,
      L1: spec.L1,
      L2: spec.L2,
      L3: spec.L3,
      tipRadius: spec.rTip,
      mcp: boneRoot,
      pip: pipLocal,
      dip: dipLocal,
      yaw: 0,
      q1: 0.45,
      q2: 0.55,
      q3: 0.35,
      smoothX: 0,
      smoothY: 0,
      smoothZ: 0.15,
      initialized: false,
    });
  }

  // 7. Continuous Seamless SkinnedMesh Thumb (3-Bone CMC -> MCP -> IP + Thumbnail!)
  const thumbL0 = 0.36;
  const thumbL1 = 0.31;
  const thumbL2 = 0.25;
  const thumbOrigin = new THREE.Vector3(handSign * 0.27, -0.062, 0.21);

  const thumbGeom = track(
    createContinuousSkinnedFingerGeometry(thumbL0, thumbL1, thumbL2, 0.116, 0.075, true)
  );
  const thumbSkinned = new THREE.SkinnedMesh(thumbGeom, skinMat);
  thumbSkinned.position.copy(thumbOrigin);
  thumbSkinned.castShadow = true;
  thumbSkinned.receiveShadow = true;
  thumbSkinned.frustumCulled = false;

  const cmcBone = new THREE.Bone();
  cmcBone.rotation.order = 'YXZ';
  const thumbMcpBone = new THREE.Bone();
  thumbMcpBone.position.set(0, 0, thumbL0);
  cmcBone.add(thumbMcpBone);
  const thumbIpBone = new THREE.Bone();
  thumbIpBone.position.set(0, 0, thumbL1);
  thumbMcpBone.add(thumbIpBone);

  const thumbNailMesh = new THREE.Mesh(track(createFingernailGeometry(thumbL2, 0.076)), nailMat);
  thumbIpBone.add(thumbNailMesh);

  thumbSkinned.add(cmcBone);
  // Propagate rest-pose bone matrices before binding so thumb CMC/MCP/IP inverses are exact!
  thumbSkinned.updateMatrixWorld(true);
  const thumbSkeleton = track(new THREE.Skeleton([cmcBone, thumbMcpBone, thumbIpBone]));
  thumbSkinned.bind(thumbSkeleton);
  palm.add(thumbSkinned);

  // Bone-attached thumb hit proxies (follow posed thumb bones without stale SkinnedMesh bounds)
  addHitCapsule(cmcBone, 0.125, thumbL0 * 0.82, 0, 0, thumbL0 * 0.5);
  addHitCapsule(thumbMcpBone, 0.105, (thumbL1 + thumbL2) * 0.78, 0, 0, (thumbL1 + thumbL2) * 0.48);

  const thumb: SkinnedThumbChain = {
    cmc: cmcBone,
    mcp: thumbMcpBone,
    ip: thumbIpBone,
    cmcEuler: new THREE.Euler(0.65, handSign * 0.22, handSign * 0.55, 'YXZ'),
  };

  // 8. Sculpted Tortoiseshell Guitar Plectrum (Right Hand only!)
  let pickMesh: THREE.Mesh | undefined;
  if (handZone === 'rightHand' && pickMat) {
    const pickGeom = track(
      new THREE.ExtrudeGeometry(createPlectrumShape(), {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2,
        curveSegments: 16,
      })
    );
    pickGeom.computeBoundingBox();
    const bb = pickGeom.boundingBox!;
    const pAttr = pickGeom.attributes.position;
    const uvAttr = pickGeom.attributes.uv;
    for (let i = 0; i < pAttr.count; i++) {
      uvAttr.setXY(
        i,
        (pAttr.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1),
        (pAttr.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1)
      );
    }
    uvAttr.needsUpdate = true;

    pickMesh = new THREE.Mesh(pickGeom, pickMat);
    pickMesh.castShadow = true;
    // Pinched cleanly between radial Thumb & curled Index, beveled tip aimed squarely at strings!
    pickMesh.position.set(handSign * 0.30, -0.51, 1.03);
    pickMesh.rotation.set(0.16, handSign * -0.14, handSign * -0.16);
    pickMesh.visible = false;
    palm.add(pickMesh);
    hitTargets.push(pickMesh);
  }

  // Tag EVERY mesh, hit proxy & skinned mesh with `userData.handZone` for Click-to-Zoom!
  root.traverse((obj) => {
    obj.userData.handZone = handZone;
  });

  return {
    root,
    palm,
    forearmPivot,
    fingers: builtFingers as [
      SkinnedFingerChain,
      SkinnedFingerChain,
      SkinnedFingerChain,
      SkinnedFingerChain,
    ],
    thumb,
    pickMesh,
    hitTargets,
  };
}

// ============================================================================
// ANALYTICAL 3-SEGMENT FINGER INVERSE KINEMATICS (ZERO ALLOCATIONS)
// ============================================================================

interface IKResult {
  yaw: number;
  q1: number;
  q2: number;
  q3: number;
}

const _ikResult: IKResult = { yaw: 0, q1: 0.4, q2: 0.5, q3: 0.35 };

function solveFingerIK(
  chain: SkinnedFingerChain,
  targetInPalm: THREE.Vector3,
  desiredTipAngle: number,
  out: IKResult = _ikResult
): IKResult {
  const vx = targetInPalm.x - chain.mcpOffset.x;
  const vy = targetInPalm.y - chain.mcpOffset.y;
  const vz = targetInPalm.z - chain.mcpOffset.z;

  const yaw = THREE.MathUtils.clamp(Math.atan2(vx, Math.max(0.22, vz + 0.14)), -0.44, 0.44);

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const u = vx * sinY + vz * cosY;
  const w = -vy;

  const { L1, L2, L3 } = chain;
  const totalReach = L1 + L2 + L3;
  const targetDist = Math.hypot(u, w);

  const directAngle = Math.atan2(w, u);
  const stretchRatio = THREE.MathUtils.clamp(
    (targetDist - totalReach * 0.72) / (totalReach * 0.28),
    0,
    1
  );
  let phiTip = THREE.MathUtils.lerp(desiredTipAngle, directAngle, stretchRatio * 0.78);

  let uDip = u - L3 * Math.cos(phiTip);
  let wDip = w - L3 * Math.sin(phiTip);
  let d = Math.hypot(uDip, wDip);

  const maxD = (L1 + L2) * 0.992;
  const minD = Math.abs(L1 - L2) + 0.03;

  if (d > maxD) {
    phiTip = THREE.MathUtils.lerp(phiTip, directAngle, 0.65);
    uDip = u - L3 * Math.cos(phiTip);
    wDip = w - L3 * Math.sin(phiTip);
    d = Math.hypot(uDip, wDip);
  }

  const dClamped = THREE.MathUtils.clamp(d, minD, maxD);
  const cosQ2 = THREE.MathUtils.clamp(
    (dClamped * dClamped - L1 * L1 - L2 * L2) / (2 * L1 * L2),
    -1,
    1
  );
  let q2 = Math.acos(cosQ2);
  q2 = THREE.MathUtils.clamp(q2, 0.06, 1.88);

  const beta = Math.atan2(wDip, uDip);
  const gamma = Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  const q1 = THREE.MathUtils.clamp(beta - gamma, -0.32, 1.52);
  const q3 = THREE.MathUtils.clamp(phiTip - (q1 + q2), 0.04, 1.38);

  out.yaw = yaw;
  out.q1 = q1;
  out.q2 = q2;
  out.q3 = q3;
  return out;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ============================================================================
// MAIN ARTICULATED HANDS CONTROLLER (LEVEL POSTURE + MILLIMETER STRING CONTACT)
// ============================================================================

interface ActiveFingerTarget {
  stringNum: StringNumber;
  fret: number;
  technique?: Technique;
  ageBeats: number;
  durationBeats: number;
  bendOffsetY: number;
  isBarre: boolean;
  barreMinString: StringNumber;
  barreMaxString: StringNumber;
}

export function createArticulatedHandsRig(): ArticulatedHandsRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const skinTex = createBlenderSkinTextures();
  track(skinTex.map);
  track(skinTex.bumpMap);
  track(skinTex.roughnessMap);

  const cuffTex = track(createCuffFabricTexture());
  const pickTex = track(createTortoisePickTexture());

  // Blender Cycles–Tuned Subsurface-Look Skin Physical Material
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      map: skinTex.map,
      bumpMap: skinTex.bumpMap,
      bumpScale: 0.0075,
      roughnessMap: skinTex.roughnessMap,
      roughness: 0.96, // Multiplied by roughnessMap (~0.46..0.58 effective roughness!)
      metalness: 0.0,
      vertexColors: true,
      color: new THREE.Color('#f4d9c5'),
      sheen: 0.56,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color('#ffb38a'),
      clearcoat: 0.06,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.95,
    })
  );

  // Sleek Semi-Translucent Curved Ivory-Pink Fingernail Material
  const nailMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f6ddd0'),
      roughness: 0.2,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      sheen: 0.2,
      sheenColor: new THREE.Color('#ffe8dc'),
      envMapIntensity: 1.05,
    })
  );

  // Rolled Vintage Studio Linen Cuff Material
  const cuffMat = track(
    new THREE.MeshPhysicalMaterial({
      map: cuffTex,
      color: new THREE.Color('#3a2e29'),
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.28,
      sheenColor: new THREE.Color('#c89c78'),
    })
  );

  // Glossy Tortoiseshell Guitar Plectrum Material
  const pickMat = track(
    new THREE.MeshPhysicalMaterial({
      map: pickTex,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    })
  );

  // Zero-draw-call invisible material for bone-attached Click-to-Zoom hit proxies
  const hitProxyMat = track(
    new THREE.MeshBasicMaterial({
      visible: false,
    })
  );

  const leftHand = buildSkinnedSculptedHand(
    1,
    'leftHand',
    skinMat,
    nailMat,
    cuffMat,
    null,
    hitProxyMat,
    track
  );
  const rightHand = buildSkinnedSculptedHand(
    -1,
    'rightHand',
    skinMat,
    nailMat,
    cuffMat,
    pickMat,
    hitProxyMat,
    track
  );

  // Set natural, level neutral-wrist forearm angles!
  //   Left forearm drops gracefully down & back toward left elbow while keeping palm & knuckles 100% LEVEL!
  leftHand.forearmPivot.rotation.set(0.32, 0.16, -0.06);
  //   Right forearm sits cleanly in-line with the shallow ~27° arm drape across the upper-right guitar bout!
  rightHand.forearmPivot.rotation.set(0.06, -0.04, 0.0);

  // --- Persistent Smoothed Kinematic State ---
  let leftAnchorFretSmooth = 3.0;
  let leftAnchorFretVel = 0.0;
  let leftStringYSmooth = 0.0;
  let leftBarreBlend = 0.0;
  let leftVibratoPhase = 0.0;
  let leftMutedBlend = 0.0;

  let rightPickModeBlend = 0.0;
  let rightPalmMuteBlend = 0.0;
  let rightTargetY = 0.0;
  let rightStrumSweepY = 0.0;
  let rightStrumVelY = 0.0;
  let rightWristTwist = 0.0;
  let rightPickImpulse = 0.0;

  const fingerPluckEnv = { p: 0, i: 0, m: 0, a: 0 };
  let rightThumbTargetString: StringNumber = 6;

  const seenPluckIds = new Set<string>();
  const activePluckIds = new Set<string>();
  let lastPreviewChordName: string | null = null;

  // Pre-allocated math scratch objects (zero per-frame allocations)
  const _leftWristPos = new THREE.Vector3();
  const _leftPalmQuat = new THREE.Quaternion();
  const _leftPalmMat = new THREE.Matrix4();
  const _leftPalmInv = new THREE.Matrix4();
  const _axisX = new THREE.Vector3();
  const _axisY = new THREE.Vector3();
  const _axisZ = new THREE.Vector3();
  const _rotMat = new THREE.Matrix4();
  const _targetLocal = new THREE.Vector3();
  const _targetInPalm = new THREE.Vector3();

  const _rightWristPos = new THREE.Vector3();
  const _rightPalmQuat = new THREE.Quaternion();
  const _rightUpHint = new THREE.Vector3();

  const stringStates: StringDeformState[] = [6, 5, 4, 3, 2, 1].map((s) => ({
    stringNum: s as StringNumber,
    frettedFret: 0,
    bendOffsetY: 0,
    technique: undefined,
    pluckImpulse: 0,
    isActive: false,
  }));
  const fretGuides: FretGuideSpec[] = [];

  const fingerTargets: Array<ActiveFingerTarget | null> = [null, null, null, null, null];
  const fingerTargetPool: ActiveFingerTarget[] = [0, 1, 2, 3, 4].map(() => ({
    stringNum: 1,
    fret: 0,
    technique: undefined,
    ageBeats: 0,
    durationBeats: 1,
    bendOffsetY: 0,
    isBarre: false,
    barreMinString: 1,
    barreMaxString: 6,
  }));

  const stateIdxForString = (s: StringNumber): number => 6 - s;

  const update = (
    handState: ActiveHandState,
    elapsedTime: number,
    dt: number,
    showLeft: boolean,
    showRight: boolean
  ): HandFrameOutput => {
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.05);
    leftHand.root.visible = showLeft;
    rightHand.root.visible = showRight;

    for (let i = 0; i < 6; i++) {
      stringStates[i].frettedFret = 0;
      stringStates[i].bendOffsetY = 0;
      stringStates[i].technique = undefined;
      stringStates[i].pluckImpulse = 0;
      stringStates[i].isActive = false;
    }
    fretGuides.length = 0;
    for (let f = 1; f <= 4; f++) fingerTargets[f] = null;

    let activeTechnique: Technique | null = null;
    let hasBarre = false;
    let hasPalmMute = false;
    let hasVibrato = false;
    let hasMutedSlap = false;

    // --------------------------------------------------------------------------
    // 1. RESOLVE ACTIVE FRETTING TARGETS (Preview Chord overrides Playback)
    // --------------------------------------------------------------------------

    let previewJustChanged = false;
    const previewChord = handState.previewChord;
    if (previewChord) {
      if (lastPreviewChordName !== previewChord.name) {
        lastPreviewChordName = previewChord.name;
        previewJustChanged = true;
      }

      const chordNotes = chordDiagramToTabNotes(previewChord);
      for (let i = 0; i < chordNotes.length; i++) {
        const cn = chordNotes[i];
        const st = stringStates[stateIdxForString(cn.string)];
        st.frettedFret = cn.fret;
        st.isActive = true;
        st.technique = 'letRing';
        if (previewJustChanged) st.pluckImpulse = 0.85;

        fretGuides.push({
          stringNum: cn.string,
          fret: cn.fret,
          finger: cn.finger,
          kind: 'preview',
          barre: cn.barre,
        });

        if (cn.fret > 0 && cn.finger >= 1 && cn.finger <= 4) {
          const slot = fingerTargetPool[cn.finger];
          const existing = fingerTargets[cn.finger];
          const isBarreFinger =
            cn.finger === 1 &&
            ((previewChord.barre !== undefined && cn.fret === previewChord.barre.fret) ||
              (existing !== null && existing.fret === cn.fret));

          if (!existing) {
            slot.stringNum = cn.string;
            slot.fret = cn.fret;
            slot.technique = 'letRing';
            slot.ageBeats = 0.4;
            slot.durationBeats = 2.0;
            slot.bendOffsetY = 0;
            slot.isBarre = isBarreFinger;
            slot.barreMinString = previewChord.barre ? previewChord.barre.toString : cn.string;
            slot.barreMaxString = previewChord.barre ? previewChord.barre.fromString : cn.string;
            fingerTargets[cn.finger] = slot;
          } else if (cn.finger === 1 && existing.fret === cn.fret) {
            existing.isBarre = true;
            existing.barreMinString = Math.min(existing.barreMinString, cn.string) as StringNumber;
            existing.barreMaxString = Math.max(existing.barreMaxString, cn.string) as StringNumber;
          }
          if (isBarreFinger) hasBarre = true;
        }
      }

      if (previewJustChanged) {
        rightStrumVelY = -4.2;
        rightPickImpulse = 1.0;
        fingerPluckEnv.p = 0.9;
        fingerPluckEnv.i = 0.75;
        fingerPluckEnv.m = 0.75;
        fingerPluckEnv.a = 0.75;
      }
    } else {
      lastPreviewChordName = null;

      const active = handState.activeNotes;
      for (let i = 0; i < active.length; i++) {
        const ev = active[i];
        const note = ev.note;
        const tech = note.technique;
        if (tech && tech !== 'normal' && tech !== 'letRing' && !activeTechnique) {
          activeTechnique = tech;
        }
        if (tech === 'palmMute') hasPalmMute = true;
        if (tech === 'vibrato') hasVibrato = true;
        if (tech === 'muted') hasMutedSlap = true;

        const dur = Math.max(0.18, ev.endGlobalBeat - ev.globalBeat);
        const ageBeats = Math.max(0, handState.currentBeat - ev.globalBeat);
        const prog = THREE.MathUtils.clamp(ageBeats / dur, 0, 1);

        let effectiveFret = note.fret;
        if ((tech === 'slideUp' || tech === 'slideDown') && note.slideTo !== undefined) {
          const slideProg = THREE.MathUtils.clamp((prog - 0.1) / 0.72, 0, 1);
          effectiveFret = THREE.MathUtils.lerp(note.fret, note.slideTo, easeInOutCubic(slideProg));
        }

        let bendOffsetY = 0;
        if (tech === 'bend') {
          const steps = note.slideTo !== undefined ? Math.max(1, Math.abs(note.slideTo - note.fret)) : 1;
          const bendRamp = easeInOutCubic(THREE.MathUtils.clamp(prog / 0.34, 0, 1));
          const bendVibrato = prog > 0.42 ? Math.sin(elapsedTime * 34) * 0.008 : 0;
          const dir = note.string <= 3 ? 1 : -1;
          bendOffsetY = dir * (0.036 * Math.min(2, steps) * bendRamp + bendVibrato);
        } else if (tech === 'vibrato') {
          bendOffsetY = Math.sin(elapsedTime * Math.PI * 2 * 5.6) * 0.015;
        }

        const st = stringStates[stateIdxForString(note.string)];
        st.frettedFret = effectiveFret;
        st.bendOffsetY = bendOffsetY;
        st.technique = tech;
        st.isActive = true;

        fretGuides.push({
          stringNum: note.string,
          fret: effectiveFret,
          finger: note.finger,
          kind: 'active',
          barre: note.barre,
        });

        let fNum = note.finger;
        if (fNum === 0 && effectiveFret > 0) fNum = 1;
        if (fNum >= 1 && fNum <= 4 && effectiveFret > 0) {
          const slot = fingerTargetPool[fNum];
          const existing = fingerTargets[fNum];
          const isBarre = Boolean(
            (note.barre && note.barre > 0 && fNum === 1) ||
              (existing && fNum === 1 && Math.abs(existing.fret - effectiveFret) < 0.4)
          );
          if (!existing) {
            slot.stringNum = note.string;
            slot.fret = effectiveFret;
            slot.technique = tech;
            slot.ageBeats = ageBeats;
            slot.durationBeats = dur;
            slot.bendOffsetY = bendOffsetY;
            slot.isBarre = isBarre;
            slot.barreMinString = isBarre ? 1 : note.string;
            slot.barreMaxString = note.string;
            fingerTargets[fNum] = slot;
          } else if (fNum === 1 && Math.abs(existing.fret - effectiveFret) < 0.5) {
            existing.isBarre = true;
            existing.barreMinString = Math.min(existing.barreMinString, note.string) as StringNumber;
            existing.barreMaxString = Math.max(existing.barreMaxString, note.string) as StringNumber;
          }
          if (isBarre) hasBarre = true;
        }
      }

      const upcoming = handState.upcomingNotes;
      for (let i = 0; i < Math.min(5, upcoming.length); i++) {
        const up = upcoming[i].note;
        const st = stringStates[stateIdxForString(up.string)];
        if (st.isActive && Math.abs(st.frettedFret - up.fret) < 0.5) continue;
        fretGuides.push({
          stringNum: up.string,
          fret: up.fret,
          finger: up.finger,
          kind: 'upcoming',
        });
      }
    }

    // --------------------------------------------------------------------------
    // 2. RECENT PLUCKS -> STRING EXCITATION & EXACT RIGHT-HAND PLUCK SYNC
    // --------------------------------------------------------------------------

    if (seenPluckIds.size > 120) seenPluckIds.clear();
    activePluckIds.clear();

    const recentPlucks = handState.recentPlucks;
    let newestPluckEvent: ScheduledNoteEvent | null = null;
    let newestPluckAge = Infinity;

    for (let i = 0; i < recentPlucks.length; i++) {
      const rp = recentPlucks[i];
      const ev = rp.event;
      activePluckIds.add(ev.id);

      if (rp.ageBeats < newestPluckAge) {
        newestPluckAge = rp.ageBeats;
        newestPluckEvent = ev;
      }

      if (!seenPluckIds.has(ev.id)) {
        seenPluckIds.add(ev.id);
        const velocity = ev.note.velocity ?? 0.82;
        const st = stringStates[stateIdxForString(ev.note.string)];
        st.pluckImpulse = Math.max(st.pluckImpulse, velocity);

        const pickAct: PickAction =
          ev.note.pick ??
          (handState.pickingStyle === 'pick'
            ? 'down'
            : ev.note.string >= 4
              ? 'p'
              : ev.note.string === 3
                ? 'i'
                : ev.note.string === 2
                  ? 'm'
                  : 'a');

        if (pickAct === 'p') {
          fingerPluckEnv.p = 1.0;
          rightThumbTargetString = ev.note.string;
        } else if (pickAct === 'i') {
          fingerPluckEnv.i = 1.0;
        } else if (pickAct === 'm') {
          fingerPluckEnv.m = 1.0;
        } else if (pickAct === 'a') {
          fingerPluckEnv.a = 1.0;
        } else if (pickAct === 'down') {
          rightStrumVelY = -4.2 * velocity;
          rightPickImpulse = 1.0;
          rightWristTwist = 0.24;
          fingerPluckEnv.p = Math.max(fingerPluckEnv.p, 0.88);
        } else if (pickAct === 'up') {
          rightStrumVelY = 3.9 * velocity;
          rightPickImpulse = -1.0;
          rightWristTwist = -0.22;
          fingerPluckEnv.i = Math.max(fingerPluckEnv.i, 0.82);
        }
      }
    }

    for (const id of seenPluckIds) {
      if (!activePluckIds.has(id)) seenPluckIds.delete(id);
    }

    // --------------------------------------------------------------------------
    // 3. LEFT (FRETTING) HAND — LEVEL NECK ALIGNMENT, CRITICALLY DAMPED GLIDE & EXACT CONTACT
    // --------------------------------------------------------------------------

    let anchorSum = 0;
    let anchorWeight = 0;
    let ySum = 0;
    let yCount = 0;

    for (let f = 1; f <= 4; f++) {
      const t = fingerTargets[f];
      if (!t) continue;
      anchorSum += t.fret - (f - 2.25);
      anchorWeight += 1;
      ySum += stringY(t.stringNum, fretPressX(t.fret));
      yCount += 1;
    }

    // Smooth lookahead anticipation (~0.48 beats ahead)
    let lookaheadAnchorSum = 0;
    let lookaheadWeight = 0;
    let lookaheadYSum = 0;
    let lookaheadYCount = 0;

    if (!previewChord && handState.upcomingNotes.length > 0) {
      for (let i = 0; i < handState.upcomingNotes.length; i++) {
        const upEv = handState.upcomingNotes[i];
        const un = upEv.note;
        if (un.fret <= 0) continue;
        const beatsAhead = upEv.globalBeat - handState.currentBeat;
        if (anchorWeight === 0) {
          const f = un.finger > 0 ? un.finger : 1;
          lookaheadAnchorSum += un.fret - (f - 2.25);
          lookaheadWeight += 1;
          lookaheadYSum += stringY(un.string, fretPressX(un.fret));
          lookaheadYCount += 1;
          break;
        } else if (beatsAhead > 0.0 && beatsAhead <= 0.48) {
          const f = un.finger > 0 ? un.finger : 1;
          const proximity = 1 - beatsAhead / 0.48;
          const w = easeInOutCubic(proximity) * 0.44;
          lookaheadAnchorSum += (un.fret - (f - 2.25)) * w;
          lookaheadWeight += w;
          lookaheadYSum += stringY(un.string, fretPressX(un.fret)) * w;
          lookaheadYCount += w;
        }
      }
    }

    let desiredAnchorFret = leftAnchorFretSmooth;
    let desiredStringY = 0.0;

    if (anchorWeight > 0) {
      const totalW = anchorWeight + lookaheadWeight;
      desiredAnchorFret = THREE.MathUtils.clamp(
        (anchorSum + lookaheadAnchorSum) / totalW,
        1.4,
        18.5
      );
      desiredStringY = (ySum + lookaheadYSum) / (yCount + lookaheadYCount);
    } else if (lookaheadWeight > 0) {
      desiredAnchorFret = THREE.MathUtils.clamp(lookaheadAnchorSum / lookaheadWeight, 1.4, 18.5);
      desiredStringY = lookaheadYSum / lookaheadYCount;
    }

    // Critically damped spring-damper along the neck (silky smooth velocity continuity, ZERO jitter/pops!)
    const omega = 13.5;
    const fErr = leftAnchorFretSmooth - desiredAnchorFret;
    const expDecay = Math.exp(-omega * clampedDt);
    const nextErr = (fErr + (leftAnchorFretVel + omega * fErr) * clampedDt) * expDecay;
    leftAnchorFretVel = (leftAnchorFretVel - (leftAnchorFretVel + omega * fErr) * omega * clampedDt) * expDecay;
    leftAnchorFretSmooth = desiredAnchorFret + nextErr;

    leftStringYSmooth += (desiredStringY - leftStringYSmooth) * (1 - Math.exp(-9.0 * clampedDt));
    leftBarreBlend += ((hasBarre ? 1 : 0) - leftBarreBlend) * (1 - Math.exp(-11 * clampedDt));
    leftMutedBlend += ((hasMutedSlap ? 1 : 0) - leftMutedBlend) * (1 - Math.exp(-13 * clampedDt));

    if (hasVibrato) {
      leftVibratoPhase += clampedDt * Math.PI * 2 * 5.6;
    }
    const vibRoll = hasVibrato ? Math.sin(leftVibratoPhase) * 0.048 : 0;
    const vibShiftX = hasVibrato ? Math.sin(leftVibratoPhase) * 0.025 : 0;

    const anchorX = fretPressX(leftAnchorFretSmooth) + vibShiftX;
    const highFretRatio = THREE.MathUtils.clamp((leftAnchorFretSmooth - 13.0) / 5.5, 0, 1);

    // 100% LEVEL Left Palm frame parallel to the guitar neck X-axis (NO awkward slope or twist!):
    //   +X_palm (Index/Thumb side) -> straight -X_world (LEFT toward Nut!)
    //   -X_palm (Pinky side)       -> straight +X_world (RIGHT toward Bridge!)
    //   +Z_palm (wrist->knuckles)  -> clean level upward curve around bottom neck edge (0, +0.26, +0.965)
    //   +Y_palm (dorsal)           -> Z x X = (0, -0.965, +0.26)
    //   -Y_palm (palmar flexion)   -> (0, +0.965, -0.26) curling cleanly UP across strings & IN onto fretboard!
    _axisX.set(-1.0, 0.0, -vibRoll).normalize();
    _axisZ
      .set(0.0, 0.26 + leftBarreBlend * 0.08 - highFretRatio * 0.04, 0.965 - leftBarreBlend * 0.03)
      .normalize();
    _axisY.crossVectors(_axisZ, _axisX).normalize();
    _axisX.crossVectors(_axisY, _axisZ).normalize();

    _rotMat.makeBasis(_axisX, _axisY, _axisZ);
    _leftPalmQuat.setFromRotationMatrix(_rotMat);

    // Knuckles sit evenly parallel right beneath the bottom (-Y) High-e fretboard edge
    const reachLowEBias = THREE.MathUtils.clamp(leftStringYSmooth / 0.24, 0, 1);
    const knuckleTargetX = anchorX;
    const knuckleTargetY =
      -0.52 + reachLowEBias * 0.13 + leftBarreBlend * 0.11 - highFretRatio * 0.04;
    const knuckleTargetZ =
      0.19 + reachLowEBias * 0.06 - leftBarreBlend * 0.05 + highFretRatio * 0.07;

    _leftWristPos
      .set(knuckleTargetX, knuckleTargetY, knuckleTargetZ)
      .addScaledVector(_axisZ, -0.84);

    leftHand.root.position.copy(_leftWristPos);
    leftHand.root.quaternion.copy(_leftPalmQuat);

    _leftPalmMat.compose(_leftWristPos, _leftPalmQuat, _unitScale);
    _leftPalmInv.copy(_leftPalmMat).invert();

    // Left Thumb anchored cleanly & firmly behind the satin maple C-neck (-Z, zero clipping!)
    const neckDepthHere = neckBackZ(anchorX);
    const thumbLeverage = leftBarreBlend * 0.16 + reachLowEBias * 0.14;
    const thumbTargetCmcX = 1.06 + thumbLeverage * 0.18 - (neckDepthHere + 0.23) * 0.35;
    const thumbTargetCmcY = 0.14 + thumbLeverage * 0.08;
    const thumbTargetCmcZ = 2.48 - thumbLeverage * 0.10;
    const jointLerp = 1 - Math.exp(-16 * clampedDt);

    leftHand.thumb.cmcEuler.x += (thumbTargetCmcX - leftHand.thumb.cmcEuler.x) * jointLerp;
    leftHand.thumb.cmcEuler.y += (thumbTargetCmcY - leftHand.thumb.cmcEuler.y) * jointLerp;
    leftHand.thumb.cmcEuler.z += (thumbTargetCmcZ - leftHand.thumb.cmcEuler.z) * jointLerp;
    leftHand.thumb.cmc.rotation.copy(leftHand.thumb.cmcEuler);
    leftHand.thumb.mcp.rotation.x += (-0.15 - thumbLeverage * 0.08 - leftHand.thumb.mcp.rotation.x) * jointLerp;
    leftHand.thumb.ip.rotation.x += (-0.10 - leftHand.thumb.ip.rotation.x) * jointLerp;

    // Solve Analytical IK for each Continuous Skinned Left Finger (1..4) with EXACT String Contact!
    for (let idx = 0; idx < 4; idx++) {
      const chain = leftHand.fingers[idx];
      const fNum = chain.fingerNum;
      const target = fingerTargets[fNum];

      let desiredYaw = 0;
      let desiredQ1 = 0.52;
      let desiredQ2 = 0.62;
      let desiredQ3 = 0.38;

      if (target && target.isBarre && fNum === 1) {
        // BARRE CHORD: Straight radial Index finger resting flush across barred strings from toString..fromString!
        const bx = fretPressX(target.fret);
        const byTop = stringY(target.barreMaxString, bx);
        const contactZ = GUITAR_DIMS.FRET_WIRE_HEIGHT + chain.tipRadius * 0.85;
        _targetLocal.set(bx, byTop, contactZ);
        _targetInPalm.copy(_targetLocal).applyMatrix4(_leftPalmInv);

        const vx = _targetInPalm.x - chain.mcpOffset.x;
        const vy = _targetInPalm.y - chain.mcpOffset.y;
        const span = Math.max(0.45, Math.abs(vy));
        desiredYaw = THREE.MathUtils.clamp(Math.atan2(vx, span), -0.30, 0.30);
        desiredQ1 = 1.24;
        desiredQ2 = 0.08;
        desiredQ3 = 0.05;
        chain.smoothX = bx;
        chain.smoothY = byTop;
        chain.smoothZ = contactZ;
        chain.initialized = true;
      } else {
        let rawTx = 0;
        let rawTy = 0;
        let rawTz = 0.20;
        let approachAngle = 1.72;

        if (target) {
          const isHarmonic = target.technique === 'harmonic';
          rawTx =
            (isHarmonic ? fretWireX(target.fret) : fretPressX(target.fret)) +
            (target.technique === 'vibrato' ? vibShiftX * 0.9 : 0);

          // Exact palmar fingertip pad offset compensation so the fleshy pad skin surface
          // presses flush onto the depressed string at z = FRET_WIRE_HEIGHT (~0.016) with ZERO air gap!
          const padContactOffsetY = chain.tipRadius * 0.34;
          const padContactOffsetZ = chain.tipRadius * 0.84;

          rawTy = stringY(target.stringNum, rawTx) + target.bendOffsetY + padContactOffsetY;
          rawTz = GUITAR_DIMS.FRET_WIRE_HEIGHT + padContactOffsetZ;
          approachAngle = 1.76;

          if (target.technique === 'hammerOn' && target.ageBeats < 0.22) {
            const hProg = target.ageBeats / 0.22;
            rawTz += hProg < 0.35 ? Math.sin((hProg / 0.35) * Math.PI) * 0.20 : 0;
          } else if (target.technique === 'pullOff' && target.ageBeats > target.durationBeats * 0.65) {
            const pProg =
              (target.ageBeats - target.durationBeats * 0.65) / (target.durationBeats * 0.35);
            rawTz += pProg * 0.10;
          } else if (isHarmonic) {
            rawTz += 0.016 + Math.min(0.075, target.ageBeats * 0.065);
            approachAngle = 1.44;
          } else if (target.technique === 'muted') {
            rawTz += 0.022;
            approachAngle = 0.95;
          }
        } else {
          // Relaxed hovering arch neatly aligned over consecutive frets
          const hoverFret = THREE.MathUtils.clamp(leftAnchorFretSmooth + (fNum - 2.25), 0.7, 20);
          rawTx = fretPressX(hoverFret);
          rawTy = THREE.MathUtils.clamp(leftStringYSmooth - (fNum - 2.5) * 0.032, -0.20, 0.18) + chain.tipRadius * 0.25;
          const breathe = Math.sin(elapsedTime * 2.0 + fNum * 0.85) * 0.012;
          rawTz = 0.19 + (fNum === 4 ? 0.035 : 0) - leftMutedBlend * 0.12 + breathe;
          approachAngle = leftMutedBlend > 0.5 ? 0.88 : 1.38;
        }

        if (!chain.initialized) {
          chain.smoothX = rawTx;
          chain.smoothY = rawTy;
          chain.smoothZ = rawTz;
          chain.initialized = true;
        } else {
          const tipSpeed = target?.technique === 'hammerOn' ? 30 : 21;
          const tipAlpha = 1 - Math.exp(-tipSpeed * clampedDt);
          chain.smoothX += (rawTx - chain.smoothX) * tipAlpha;
          chain.smoothY += (rawTy - chain.smoothY) * tipAlpha;
          chain.smoothZ += (rawTz - chain.smoothZ) * tipAlpha;
        }

        // Smooth curved parabolic +Z lift arc whenever shifting frets/strings (stays pressed on slides!)
        const travelRem = Math.hypot(rawTx - chain.smoothX, rawTy - chain.smoothY);
        const liftArc =
          target && (target.technique === 'slideUp' || target.technique === 'slideDown')
            ? 0
            : Math.min(0.15, Math.max(0, travelRem - 0.032) * 0.55);

        _targetLocal.set(chain.smoothX, chain.smoothY, chain.smoothZ + liftArc);
        _targetInPalm.copy(_targetLocal).applyMatrix4(_leftPalmInv);

        const ik = solveFingerIK(chain, _targetInPalm, approachAngle);
        desiredYaw = ik.yaw;
        desiredQ1 = ik.q1;
        desiredQ2 = ik.q2;
        desiredQ3 = ik.q3;
      }

      const jSpeed = target?.technique === 'hammerOn' ? 30 : 20;
      const alpha = 1 - Math.exp(-jSpeed * clampedDt);
      chain.yaw += (desiredYaw - chain.yaw) * alpha;
      chain.q1 += (desiredQ1 - chain.q1) * alpha;
      chain.q2 += (desiredQ2 - chain.q2) * alpha;
      chain.q3 += (desiredQ3 - chain.q3) * alpha;

      chain.mcp.rotation.set(chain.q1, chain.yaw, 0, 'YXZ');
      chain.pip.rotation.x = chain.q2;
      chain.dip.rotation.x = chain.q3;
    }

    // --------------------------------------------------------------------------
    // 4. RIGHT (PICKING / STRUMMING) HAND — SHALLOW ~27° NATURAL ARM DRAPE & EXACT STRING KISS!
    // --------------------------------------------------------------------------

    const isPickMode = handState.pickingStyle === 'pick';
    rightPickModeBlend +=
      ((isPickMode ? 1 : 0) - rightPickModeBlend) * (1 - Math.exp(-9.5 * clampedDt));
    rightPalmMuteBlend +=
      ((hasPalmMute ? 1 : 0) - rightPalmMuteBlend) * (1 - Math.exp(-9.5 * clampedDt));

    if (rightHand.pickMesh) {
      rightHand.pickMesh.visible = rightPickModeBlend > 0.35;
    }

    // Track exact string Y of currently plucked note so pick/fingers physically meet the active string!
    if (newestPluckEvent) {
      const targetPluckX = THREE.MathUtils.lerp(2.02, GUITAR_DIMS.BRIDGE_X - 0.14, rightPalmMuteBlend);
      const sY = stringY(newestPluckEvent.note.string, targetPluckX);
      rightTargetY += (sY - rightTargetY) * (1 - Math.exp(-18 * clampedDt));
    } else {
      rightTargetY += (0 - rightTargetY) * (1 - Math.exp(-4.5 * clampedDt));
    }

    // Critically damped strum sweep + fluid follow-through
    rightStrumSweepY += rightStrumVelY * clampedDt;
    rightStrumVelY += (-rightStrumSweepY * 86 - rightStrumVelY * 15.5) * clampedDt;
    rightStrumSweepY = THREE.MathUtils.clamp(rightStrumSweepY, -0.32, 0.32);

    rightWristTwist *= Math.exp(-12 * clampedDt);
    rightPickImpulse *= Math.exp(-14 * clampedDt);

    const envDecay = Math.exp(-11.5 * clampedDt);
    fingerPluckEnv.p *= envDecay;
    fingerPluckEnv.i *= envDecay;
    fingerPluckEnv.m *= envDecay;
    fingerPluckEnv.a *= envDecay;

    // Right Arm drapes at a NATURAL SHALLOW ~27° angle along the upper-right sunburst forearm contour!
    //   NOT steep/vertical from overhead! Wrist floats parallel to guitar top right over the pickups/bridge!
    const breatheRight = Math.sin(elapsedTime * 1.9) * 0.012;
    // Slight momentary downward string-contact dip right as a pluck fires
    const pluckDipZ =
      Math.max(
        Math.sin(fingerPluckEnv.p * Math.PI),
        Math.sin(fingerPluckEnv.i * Math.PI),
        Math.sin(fingerPluckEnv.m * Math.PI),
        Math.sin(fingerPluckEnv.a * Math.PI),
        Math.abs(rightPickImpulse) * 0.65
      ) * 0.022;

    const baseRightX =
      THREE.MathUtils.lerp(3.04, GUITAR_DIMS.BRIDGE_X + 0.56, rightPalmMuteBlend) +
      rightPickModeBlend * 0.06;
    const baseRightY =
      0.46 -
      rightPickModeBlend * 0.14 +
      rightTargetY * (0.42 + rightPickModeBlend * 0.44) +
      rightStrumSweepY * (0.35 + rightPickModeBlend * 0.65);
    const baseRightZ =
      0.74 - rightPalmMuteBlend * 0.16 - rightPickModeBlend * 0.04 - pluckDipZ + breatheRight;

    _rightWristPos.set(baseRightX, baseRightY, baseRightZ);

    // Orthonormal Right Palm frame (handSign = -1, det = +1.000):
    //   +Z_r (wrist -> knuckles) -> SHALLOW ~27° angle (-0.88, -0.46, -0.05) across the pickups!
    //   +Y_r (dorsal back)       -> LEVEL & parallel to the guitar top (+Z) with fluid strum twist!
    //   -X_r (radial Thumb/Idx)  -> UP toward Low E (+Y) & LEFT toward neck (-X)!
    _axisZ
      .set(
        -0.88 + rightPickModeBlend * 0.02,
        -0.46 + rightPickModeBlend * 0.03,
        -0.05 - rightPalmMuteBlend * 0.08
      )
      .normalize();
    _rightUpHint
      .set(0.05 + rightWristTwist * 0.38, 0.04 - rightStrumSweepY * 0.30, 0.996)
      .normalize();
    _axisX.crossVectors(_rightUpHint, _axisZ).normalize();
    _axisY.crossVectors(_axisZ, _axisX).normalize();

    _rotMat.makeBasis(_axisX, _axisY, _axisZ);
    _rightPalmQuat.setFromRotationMatrix(_rotMat);

    rightHand.root.position.copy(_rightWristPos);
    rightHand.root.quaternion.copy(_rightPalmQuat);

    // Pose Right Thumb & Continuous Skinned Fingers (`p-i-m-a` vs Tortoiseshell Pick!)
    const rLerp = 1 - Math.exp(-22 * clampedDt);

    // Right Thumb (`p` plucking bass strings 6/5/4 vs pinching tortoiseshell pick!)
    const bassStringOffset = (rightThumbTargetString - 5) * 0.07;
    const thumbPluckArc = Math.sin(fingerPluckEnv.p * Math.PI) * 0.36;
    const fsThumbCmcX = 0.62 + thumbPluckArc - bassStringOffset;
    const fsThumbCmcY = -0.26 + thumbPluckArc * 0.22;
    const fsThumbCmcZ = 0.56;

    const pickThumbCmcX = 0.66 + rightPickImpulse * 0.07;
    const pickThumbCmcY = -0.14;
    const pickThumbCmcZ = 0.76;

    const tCmcX = THREE.MathUtils.lerp(fsThumbCmcX, pickThumbCmcX, rightPickModeBlend);
    const tCmcY = THREE.MathUtils.lerp(fsThumbCmcY, pickThumbCmcY, rightPickModeBlend);
    const tCmcZ = THREE.MathUtils.lerp(fsThumbCmcZ, pickThumbCmcZ, rightPickModeBlend);

    rightHand.thumb.cmcEuler.x += (tCmcX - rightHand.thumb.cmcEuler.x) * rLerp;
    rightHand.thumb.cmcEuler.y += (tCmcY - rightHand.thumb.cmcEuler.y) * rLerp;
    rightHand.thumb.cmcEuler.z += (tCmcZ - rightHand.thumb.cmcEuler.z) * rLerp;
    rightHand.thumb.cmc.rotation.copy(rightHand.thumb.cmcEuler);

    const tMcp = THREE.MathUtils.lerp(0.16 + thumbPluckArc * 0.30, 0.30, rightPickModeBlend);
    const tIp = THREE.MathUtils.lerp(0.10 + thumbPluckArc * 0.22, 0.22, rightPickModeBlend);
    rightHand.thumb.mcp.rotation.x += (tMcp - rightHand.thumb.mcp.rotation.x) * rLerp;
    rightHand.thumb.ip.rotation.x += (tIp - rightHand.thumb.ip.rotation.x) * rLerp;

    const pluckEnvs = [fingerPluckEnv.i, fingerPluckEnv.m, fingerPluckEnv.a, fingerPluckEnv.a * 0.35];
    for (let idx = 0; idx < 4; idx++) {
      const chain = rightHand.fingers[idx];
      const env = pluckEnvs[idx];
      const pluckCurl = Math.sin(env * Math.PI) * 0.54;

      // Fingerstyle: arched fingers hovering 1-2mm above G (3), B (2), e (1), kissing & curling smoothly on pluck!
      const fsQ1 = 0.52 + idx * 0.04 + pluckCurl * 0.60;
      const fsQ2 = 0.64 + idx * 0.05 + pluckCurl * 0.80;
      const fsQ3 = 0.38 + pluckCurl * 0.46;
      const fsYaw = -(1.5 - idx) * 0.045;

      // Pick mode: Index curved snugly behind tortoiseshell pick; m/a/pinky relaxed gracefully open!
      const isPickIndex = idx === 0;
      const pkQ1 = isPickIndex ? 0.88 + rightPickImpulse * 0.06 : 0.40 + idx * 0.08;
      const pkQ2 = isPickIndex ? 1.12 : 0.46 + idx * 0.09;
      const pkQ3 = isPickIndex ? 0.70 : 0.25 + idx * 0.06;
      const pkYaw = isPickIndex ? -0.05 : 0.05 * idx;

      const q1T = THREE.MathUtils.lerp(fsQ1, pkQ1, rightPickModeBlend);
      const q2T = THREE.MathUtils.lerp(fsQ2, pkQ2, rightPickModeBlend);
      const q3T = THREE.MathUtils.lerp(fsQ3, pkQ3, rightPickModeBlend);
      const yawT = THREE.MathUtils.lerp(fsYaw, pkYaw, rightPickModeBlend);

      chain.yaw += (yawT - chain.yaw) * rLerp;
      chain.q1 += (q1T - chain.q1) * rLerp;
      chain.q2 += (q2T - chain.q2) * rLerp;
      chain.q3 += (q3T - chain.q3) * rLerp;

      chain.mcp.rotation.set(chain.q1, chain.yaw, 0, 'YXZ');
      chain.pip.rotation.x = chain.q2;
      chain.dip.rotation.x = chain.q3;
    }

    if (rightHand.pickMesh && rightHand.pickMesh.visible) {
      rightHand.pickMesh.rotation.z = 0.16 + rightPickImpulse * 0.24;
      rightHand.pickMesh.position.y = -0.51 + rightPickImpulse * 0.024;
    }

    return {
      stringStates,
      fretGuides,
      activeTechnique,
      hasBarre,
      currentAnchorX: anchorX,
    };
  };

  const dispose = (): void => {
    for (let i = 0; i < disposables.length; i++) {
      disposables[i].dispose();
    }
  };

  return {
    leftRoot: leftHand.root,
    rightRoot: rightHand.root,
    hitTargets: [...leftHand.hitTargets, ...rightHand.hitTargets],
    update,
    dispose,
  };
}

const _unitScale = new THREE.Vector3(1, 1, 1);

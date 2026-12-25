import * as THREE from 'three';
import type { FingerNumber, StringNumber, Technique } from '../types/music';

/**
 * Shared 3D coordinate system (1 world unit = 100 mm / 10 cm) — DIRECT RIGHT-HANDED ORIENTATION:
 *   X-axis : Nut at NUT_X (-3.45, LEFT) -> Bridge saddles at BRIDGE_X (+3.03, RIGHT), SCALE_LENGTH = 6.48 (25.5" Fender scale)
 *   Y-axis : String 6 (Low E, thickest .046) at +Y (TOP),
 *            String 1 (High e, thinnest .010) at -Y (BOTTOM)
 *   Z-axis : Rosewood fretboard face at z = 0 (+Z toward viewer/camera), maple neck back & solid electric body into -Z
 */
export const GUITAR_DIMS = {
  SCALE_LENGTH: 6.48,
  NUT_X: -3.45,
  BRIDGE_X: 3.03, // NUT_X + SCALE_LENGTH
  FRET_COUNT: 20,
  FRETBOARD_END_X: 1.08, // 20-fret vintage overhang into body neck pocket
  BODY_JOIN_X: 0.72, // Vintage 16/17-fret electric body neck pocket
  BODY_TAIL_X: 4.66,
  NECK_PICKUP_X: 1.44,
  BRIDGE_PICKUP_X: 2.66,
  FRETBOARD_SURFACE_Z: 0.0,
  FRET_WIRE_HEIGHT: 0.015,
  BODY_TOP_Z: -0.068,
  BODY_THICKNESS: 0.452, // 45.2 mm classic Fender alder slab thickness
  STRING_NUT_Z: 0.023,
  STRING_BRIDGE_Z: 0.054,
  NUT_STRING_HALF_SPREAD: 0.178, // 35.6 mm nut string spread
  BRIDGE_STRING_HALF_SPREAD: 0.270, // 54.0 mm vintage electric saddle spread
  NUT_HALF_WIDTH: 0.216,
  FRETBOARD_END_HALF_WIDTH: 0.292,
} as const;

export const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19] as const;

/**
 * True equal-temperament X position of fret wire `fret` (0 = nut, 1..20 = fret wires).
 */
export function fretWireX(fret: number): number {
  const clamped = Math.max(0, Math.min(24, fret));
  if (clamped <= 0) return GUITAR_DIMS.NUT_X;
  return GUITAR_DIMS.NUT_X + GUITAR_DIMS.SCALE_LENGTH * (1 - Math.pow(2, -clamped / 12));
}

/**
 * Optimal finger press X coordinate slightly behind the fret wire (~72% from fret n-1 to fret n).
 * Supports continuous fractional fret numbers for smooth slides & bends.
 */
export function fretPressX(fret: number): number {
  if (fret <= 0.001) return GUITAR_DIMS.NUT_X;
  if (fret < 1) {
    const f0 = fretWireX(0);
    const f1 = fretWireX(1);
    return f0 + (f1 - f0) * 0.72 * fret;
  }
  const lowFret = Math.floor(fret);
  const frac = fret - lowFret;
  const pressLow = fretWireX(lowFret - 1) + (fretWireX(lowFret) - fretWireX(lowFret - 1)) * 0.72;
  if (frac <= 0.0001) return pressLow;
  const pressHigh = fretWireX(lowFret) + (fretWireX(lowFret + 1) - fretWireX(lowFret)) * 0.72;
  return pressLow + (pressHigh - pressLow) * frac;
}

/**
 * Fretboard half-width along Y at any X coordinate from nut to fretboard overhang end.
 */
export function fretboardHalfWidth(x: number): number {
  const t = THREE.MathUtils.clamp(
    (x - GUITAR_DIMS.NUT_X) / (GUITAR_DIMS.FRETBOARD_END_X - GUITAR_DIMS.NUT_X),
    0,
    1
  );
  return THREE.MathUtils.lerp(GUITAR_DIMS.NUT_HALF_WIDTH, GUITAR_DIMS.FRETBOARD_END_HALF_WIDTH, t);
}

/**
 * Exact Z depth of the satin maple C-profile electric neck back center at X.
 */
export function neckBackZ(x: number): number {
  const t = THREE.MathUtils.clamp(
    (x - GUITAR_DIMS.NUT_X) / (GUITAR_DIMS.BODY_JOIN_X - GUITAR_DIMS.NUT_X),
    0,
    1
  );
  // Slim fast vintage C-neck: 21.0 mm at nut thickening smoothly to 24.8 mm at heel
  const baseDepth = THREE.MathUtils.lerp(-0.210, -0.248, t);
  if (t > 0.88) {
    const heelT = (t - 0.88) / 0.12;
    return baseDepth - heelT * heelT * 0.16;
  }
  return baseDepth;
}

/**
 * Exact Y coordinate of guitar string `stringNum`:
 *   String 6 (Low E, thickest) = +Y (TOP)
 *   String 1 (High e, thinnest) = -Y (BOTTOM)
 */
export function stringY(stringNum: StringNumber, x: number): number {
  const t = THREE.MathUtils.clamp((x - GUITAR_DIMS.NUT_X) / GUITAR_DIMS.SCALE_LENGTH, 0, 1);
  const halfSpread = THREE.MathUtils.lerp(
    GUITAR_DIMS.NUT_STRING_HALF_SPREAD,
    GUITAR_DIMS.BRIDGE_STRING_HALF_SPREAD,
    t
  );
  // 6 -> +1.0 (+Y TOP), 1 -> -1.0 (-Y BOTTOM)
  const u = (stringNum - 3.5) / 2.5;
  return u * halfSpread;
}

/**
 * Unfretted resting Z height of an electric string above the fretboard face (`z = 0`).
 */
export function stringRestZ(x: number): number {
  const t = THREE.MathUtils.clamp((x - GUITAR_DIMS.NUT_X) / GUITAR_DIMS.SCALE_LENGTH, 0, 1);
  return THREE.MathUtils.lerp(GUITAR_DIMS.STRING_NUT_Z, GUITAR_DIMS.STRING_BRIDGE_Z, t);
}

/**
 * Exact 3D guitar-local coordinate for pressing `(stringNum, fret)` (continuous fret supported).
 */
export function getStringFretPosition(
  stringNum: StringNumber,
  fret: number,
  out: THREE.Vector3 = new THREE.Vector3(),
  onFretWire = false
): THREE.Vector3 {
  const x = onFretWire ? fretWireX(fret) : fretPressX(fret);
  const y = stringY(stringNum, x);
  const z = fret <= 0 ? GUITAR_DIMS.STRING_NUT_Z : GUITAR_DIMS.FRET_WIRE_HEIGHT + 0.004;
  return out.set(x, y, z);
}

/**
 * Convert a raycast hit point in guitar local coordinates into `(stringNum, fret)`.
 */
export function worldPointToStringFret(
  localPoint: THREE.Vector3
): { stringNum: StringNumber; fret: number } | null {
  const { NUT_X, FRETBOARD_END_X, FRET_COUNT } = GUITAR_DIMS;
  if (localPoint.x < NUT_X - 0.16 || localPoint.x > FRETBOARD_END_X + 0.05) return null;
  const halfW = fretboardHalfWidth(localPoint.x) + 0.05;
  if (Math.abs(localPoint.y) > halfW) return null;

  let bestString: StringNumber = 1;
  let bestDist = Infinity;
  for (let s = 1; s <= 6; s++) {
    const sy = stringY(s as StringNumber, localPoint.x);
    const d = Math.abs(localPoint.y - sy);
    if (d < bestDist) {
      bestDist = d;
      bestString = s as StringNumber;
    }
  }

  let fret = 0;
  if (localPoint.x > NUT_X + 0.03) {
    fret = FRET_COUNT;
    for (let f = 1; f <= FRET_COUNT; f++) {
      if (localPoint.x <= fretWireX(f)) {
        fret = f;
        break;
      }
    }
  }

  return { stringNum: bestString, fret };
}

export interface StringDeformState {
  stringNum: StringNumber;
  frettedFret: number;
  bendOffsetY: number;
  technique?: Technique;
  pluckImpulse: number;
  isActive: boolean;
}

export interface FretGuideSpec {
  stringNum: StringNumber;
  fret: number;
  finger: FingerNumber;
  kind: 'active' | 'upcoming' | 'preview';
  barre?: number;
}

export interface GuitarAssembly {
  root: THREE.Group;
  fretboardHitMesh: THREE.Mesh;
  updateStrings: (states: StringDeformState[], elapsedTime: number, dt: number) => void;
  updateFretGuides: (guides: FretGuideSpec[], visible: boolean, elapsedTime: number) => void;
  triggerVisualPluck: (stringNum: StringNumber, fret: number, strength?: number) => void;
  dispose: () => void;
}

// ============================================================================
// PROCEDURAL PBR TEXTURES (2-TONE VINTAGE SUNBURST ALDER, MAPLE, ROSEWOOD, TORTOISE, KNURL)
// ============================================================================

function createVintageSunburstTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm vintage golden-honey alder / swamp-ash nitrocellulose base
  ctx.fillStyle = '#e59d3c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Expressive vintage swamp-ash / alder longitudinal woodgrain cathedrals along X
  for (let y = 0; y < size; y++) {
    const dy = (y - size * 0.5) / (size * 0.5);
    const wave =
      Math.sin(y * 0.12 + Math.sin(y * 0.018) * 4.2 + dy * dy * 5.0) * 0.52 +
      Math.sin(y * 0.36 + Math.cos(y * 0.04) * 2.0) * 0.30 +
      Math.sin(y * 0.05) * 0.18;
    const ridge = Math.max(0, wave);
    const alpha = 0.04 + ridge * 0.18;
    ctx.fillStyle = `rgba(104, 52, 14, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, size, 1.2);

    const bv = Math.round(124 + wave * 14);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  // Subtle translucent golden highlight grain shimmer in the ash center
  for (let i = 0; i < 48; i++) {
    const gy = (i / 48) * size;
    ctx.fillStyle = 'rgba(255, 218, 128, 0.045)';
    ctx.fillRect(0, gy, size, 5);
  }

  // Iconic Fender Vintage 2-Tone Tobacco Sunburst radial contour
  // Center glows rich honey-gold; transitions through burnt sienna into deep espresso-black rim
  const grad = ctx.createRadialGradient(
    size * 0.52,
    size * 0.50,
    size * 0.12,
    size * 0.50,
    size * 0.50,
    size * 0.51
  );
  grad.addColorStop(0.0, 'rgba(255, 206, 98, 0.28)');
  grad.addColorStop(0.36, 'rgba(226, 134, 34, 0.22)');
  grad.addColorStop(0.58, 'rgba(148, 52, 14, 0.62)');
  grad.addColorStop(0.76, 'rgba(42, 16, 7, 0.90)');
  grad.addColorStop(0.92, 'rgba(15, 7, 4, 0.97)');
  grad.addColorStop(1.0, 'rgba(10, 5, 3, 1.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createVintageMapleTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  // Classic amber-tinted vintage maple lacquer
  ctx.fillStyle = '#d9ac6d';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine straight maple grain along neck
  for (let y = 0; y < size; y += 2) {
    const g = Math.sin(y * 0.16 + Math.sin(y * 0.03) * 1.8) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(142, 86, 36, ${(0.05 + g * 0.11).toFixed(3)})`;
    ctx.fillRect(0, y, size, 2);
    const bv = Math.round(122 + g * 12);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Subtle vintage flame maple chatoyance ripples across neck length
  for (let x = 0; x < size; x += 18) {
    const flame = ctx.createLinearGradient(x, 0, x + 18, 0);
    flame.addColorStop(0, 'rgba(255, 232, 186, 0.0)');
    flame.addColorStop(0.5, 'rgba(255, 224, 168, 0.11)');
    flame.addColorStop(1, 'rgba(255, 232, 186, 0.0)');
    ctx.fillStyle = flame;
    ctx.fillRect(x, 0, 18, size);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createRosewoodTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#2d1912';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const streak =
      Math.sin(y * 0.14 + Math.sin(y * 0.025) * 3.1) * 0.55 + Math.sin(y * 0.47) * 0.45;
    if (streak > 0.15) {
      ctx.fillStyle = `rgba(92, 48, 32, ${(streak * 0.28).toFixed(3)})`;
      ctx.fillRect(0, y, size, 1.2);
    } else {
      ctx.fillStyle = `rgba(14, 7, 5, ${((-streak + 0.15) * 0.38).toFixed(3)})`;
      ctx.fillRect(0, y, size, 1.2);
    }
    const bv = Math.round(124 + streak * 22);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 1200; i++) {
    const px = (i * 131.7) % size;
    const py = (i * 211.3) % size;
    ctx.fillStyle = 'rgba(10, 5, 3, 0.34)';
    ctx.fillRect(px, py, 6 + (i % 14), 1);
    bCtx.fillStyle = 'rgba(54, 54, 54, 0.55)';
    bCtx.fillRect(px, py, 6 + (i % 14), 1);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createTortoiseshellTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#240b07';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 210; i++) {
    const cx = ((i * 73.1 + Math.sin(i * 1.9) * 40) % size + size) % size;
    const cy = ((i * 137.5 + Math.cos(i * 2.3) * 35) % size + size) % size;
    const rx = 14 + (i % 34);
    const ry = 10 + ((i * 7) % 24);
    const rot = (i * 0.67) % Math.PI;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
    if (i % 3 === 0) {
      g.addColorStop(0, 'rgba(235, 138, 44, 0.88)');
      g.addColorStop(0.55, 'rgba(156, 48, 16, 0.65)');
      g.addColorStop(1, 'rgba(36, 11, 7, 0)');
    } else {
      g.addColorStop(0, 'rgba(178, 62, 22, 0.74)');
      g.addColorStop(0.65, 'rgba(92, 24, 10, 0.48)');
      g.addColorStop(1, 'rgba(28, 8, 5, 0)');
    }
    ctx.fillStyle = g;
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createKnurledBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createHeadstockDecalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = '#3a1e0b';
  ctx.font = 'italic bold 44px Georgia, serif';
  ctx.fillText('Sonido Custom', 36, 72);
  ctx.fillStyle = '#8d5724';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('VINTAGE DESERT ELECTRIC', 40, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFingerBadgeTexture(label: string, bg: string, fg: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#fff5e6';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = 'bold 64px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SCULPTED SOLID-BODY ELECTRIC GUITAR GEOMETRIES
// ============================================================================

/**
 * Classic Vintage Fender Telecaster / Offset Jazzmaster Solid-Body Silhouette in XY:
 *   +Y (TOP)    = Rounded bass upper horn & shoulder (Low E side)
 *   -Y (BOTTOM) = Deep sculpted lower treble cutaway & offset lower bout (High e side)
 */
function createVintageElectricBodyShape(): THREE.Shape {
  const s = new THREE.Shape();

  // Start at neck pocket top-left (+Y bass side)
  s.moveTo(0.72, 0.29);

  // Classic graceful rounded Tele/Jazzmaster upper bass shoulder (+Y)
  s.bezierCurveTo(0.52, 0.68, 0.44, 1.18, 0.92, 1.38);
  s.bezierCurveTo(1.36, 1.54, 1.56, 1.16, 1.98, 1.16);

  // Generous offset upper-right lower bout swelling cleanly toward the tail (+Y)
  s.bezierCurveTo(2.58, 1.16, 3.06, 1.76, 3.74, 1.72);
  s.bezierCurveTo(4.36, 1.68, 4.66, 0.96, 4.66, -0.02);

  // Sweeping vintage offset tail around to lower treble bout (-Y)
  s.bezierCurveTo(4.66, -1.06, 4.24, -1.72, 3.52, -1.74);
  s.bezierCurveTo(2.86, -1.75, 2.42, -1.16, 1.92, -1.16);

  // Deep sculpted Tele/Strat lower cutaway horn (-Y) giving effortless fret 15..20 access!
  s.bezierCurveTo(1.52, -1.16, 1.24, -1.44, 0.88, -1.32);
  s.bezierCurveTo(0.58, -1.22, 0.56, -0.84, 0.78, -0.62);
  s.bezierCurveTo(0.95, -0.44, 0.88, -0.31, 0.72, -0.29);

  s.closePath();
  return s;
}

/**
 * Vintage 3-ply contoured Telecaster / Offset Pickguard hugging the neck pocket,
 * sweeping across the upper bout (+Y) and cradling the chrome bridge & control plate (-Y).
 */
function createElectricPickguardShape(): THREE.Shape {
  const s = new THREE.Shape();

  // Upper edge wrapping around neck pocket (+Y)
  s.moveTo(0.96, 0.29);
  s.bezierCurveTo(0.72, 0.66, 0.72, 1.14, 1.16, 1.22);
  s.bezierCurveTo(1.58, 1.30, 1.78, 0.96, 2.18, 0.96);
  // Meet bridge plate cleanly along top edge
  s.bezierCurveTo(2.42, 0.96, 2.52, 0.68, 2.52, 0.42);
  // Straight seam along front edge of chrome bridge plate
  s.lineTo(2.52, -0.44);
  // Sweep along front of chrome control plate down into lower treble horn (-Y)
  s.bezierCurveTo(2.26, -0.48, 2.10, -0.78, 1.98, -1.00);
  s.bezierCurveTo(1.62, -1.02, 1.32, -1.22, 0.98, -1.12);
  s.bezierCurveTo(0.78, -1.04, 0.80, -0.76, 1.00, -0.56);
  s.bezierCurveTo(1.12, -0.42, 1.08, -0.30, 0.96, -0.29);
  s.closePath();
  return s;
}

/**
 * Sleek Vintage 6-in-Line Electric Headstock (local X = 0 at nut extending to -1.78):
 *   +Y (TOP)    = Straight line housing 6 chrome tuning machines
 *   -Y (BOTTOM) = Classic contoured Fender Tele/Strat scoop & rounded hook tip!
 */
function createSixInLineHeadstockShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Start at nut (+Y top bass side)
  s.moveTo(0.0, 0.22);
  // Subtle flare up to straight 6-in-line tuner edge along +Y
  s.bezierCurveTo(-0.16, 0.24, -0.24, 0.33, -0.40, 0.33);
  s.lineTo(-1.58, 0.34);
  // Iconic rounded Tele/Strat headstock tip hook sweeping down into -Y
  s.bezierCurveTo(-1.76, 0.34, -1.84, 0.14, -1.76, -0.08);
  s.bezierCurveTo(-1.68, -0.30, -1.44, -0.42, -1.16, -0.36);
  // Sleek concave belly scoop along -Y back to the nut!
  s.bezierCurveTo(-0.84, -0.28, -0.42, -0.21, 0.0, -0.22);
  s.closePath();
  return s;
}

/**
 * Normalize planar UVs of an extruded XY shape onto [0..1] for crisp sunburst & tortoise mapping.
 */
function applyPlanarBodyUVs(geom: THREE.BufferGeometry): void {
  geom.computeBoundingBox();
  const bb = geom.boundingBox!;
  const dx = bb.max.x - bb.min.x || 1;
  const dy = bb.max.y - bb.min.y || 1;
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x - bb.min.x) / dx, (y - bb.min.y) / dy);
  }
  uv.needsUpdate = true;
}

/**
 * Subtle sculpted Strat/Jazzmaster-style forearm comfort contour on the upper-right face (+X, +Y, +Z)
 * and tummy contour on the back (-Z) of the extruded solid electric body!
 */
function sculptElectricBodyContours(geom: THREE.BufferGeometry, topFaceZ: number): void {
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    // Subtle forearm contour along upper-right bout (+X > 2.9, +Y > 0.72) on front face
    if (z > topFaceZ - 0.12 && x > 2.85 && y > 0.68) {
      const fx = THREE.MathUtils.clamp((x - 2.85) / 1.4, 0, 1);
      const fy = THREE.MathUtils.clamp((y - 0.68) / 0.95, 0, 1);
      const slope = fx * fy * 0.068;
      z -= slope;
    }

    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
}

/**
 * Sculpted satin maple C-profile electric guitar neck with clean heel block.
 */
function createSculptedMapleNeckGeometry(): THREE.BufferGeometry {
  const stations = 30;
  const profilePts = 18;
  const xStart = GUITAR_DIMS.NUT_X - 0.04;
  const xEnd = GUITAR_DIMS.BODY_JOIN_X + 0.34;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const u = i / stations;
    const x = THREE.MathUtils.lerp(xStart, xEnd, u);
    const halfW = fretboardHalfWidth(x) * 0.985;
    const backZ = neckBackZ(x);
    const topZ = GUITAR_DIMS.BODY_TOP_Z + 0.008;
    const depth = topZ - backZ;

    for (let j = 0; j <= profilePts; j++) {
      const v = j / profilePts;
      const angle = Math.PI * v;
      const y = -Math.cos(angle) * halfW;
      const sinA = Math.sin(angle);
      const z = topZ - Math.pow(sinA, 0.88) * depth;

      positions.push(x, y, z);
      uvs.push(u * 3.0, v);
    }
  }

  const ringStride = profilePts + 1;
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < profilePts; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Tapered rosewood electric fretboard with authentic 9.5" Fender cylindrical radius crown.
 */
function createFretboardGeometry(): THREE.BufferGeometry {
  const x0 = GUITAR_DIMS.NUT_X;
  const x1 = GUITAR_DIMS.FRETBOARD_END_X;
  const w0 = GUITAR_DIMS.NUT_HALF_WIDTH;
  const w1 = GUITAR_DIMS.FRETBOARD_END_HALF_WIDTH;
  const zBottom = GUITAR_DIMS.BODY_TOP_Z + 0.006;

  const segX = 24;
  const segY = 8;
  const geom = new THREE.BoxGeometry(1, 1, 1, segX, segY, 1);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) + 0.5;
    const uy = pos.getY(i) * 2;
    const uz = pos.getZ(i) + 0.5;

    const x = THREE.MathUtils.lerp(x0, x1, ux);
    const halfW = THREE.MathUtils.lerp(w0, w1, ux);
    const y = uy * halfW;
    const crownDrop = 0.0065 * uy * uy;
    const zTop = GUITAR_DIMS.FRETBOARD_SURFACE_Z - crownDrop;
    const z = THREE.MathUtils.lerp(zBottom, zTop, uz);

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw, hh);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  s.closePath();
  return s;
}

// ============================================================================
// DEFORMABLE 6-STRING NICKEL-STEEL ELECTRIC STRING PHYSICS
// ============================================================================

const STRING_SEGMENTS = 64;
const STRING_RADIAL = 6;

interface InternalStringRig {
  stringNum: StringNumber;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  geom: THREE.BufferGeometry;
  radius: number;
  amplitude: number;
  phase: number;
  visFreq: number;
  decayRate: number;
  activeFretSmooth: number;
  bendSmooth: number;
  cx: Float32Array;
  cy: Float32Array;
  cz: Float32Array;
}

function createDeformableStringMesh(
  stringNum: StringNumber,
  radius: number,
  colorHex: number,
  metalness: number,
  roughness: number
): InternalStringRig {
  const vertCount = (STRING_SEGMENTS + 1) * (STRING_RADIAL + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  const stride = STRING_RADIAL + 1;
  for (let i = 0; i < STRING_SEGMENTS; i++) {
    for (let j = 0; j < STRING_RADIAL; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setIndex(indices);

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    metalness,
    roughness,
    emissive: new THREE.Color('#ffd391'),
    emissiveIntensity: 0,
  });

  const mesh = new THREE.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;

  const visFreqTable: Record<StringNumber, number> = {
    6: 26,
    5: 31,
    4: 38,
    3: 45,
    2: 53,
    1: 62,
  };

  const rig: InternalStringRig = {
    stringNum,
    mesh,
    material,
    geom,
    radius,
    amplitude: 0,
    phase: stringNum * 1.13,
    visFreq: visFreqTable[stringNum],
    decayRate: 1.45 + (6 - stringNum) * 0.14,
    activeFretSmooth: 0,
    bendSmooth: 0,
    cx: new Float32Array(STRING_SEGMENTS + 1),
    cy: new Float32Array(STRING_SEGMENTS + 1),
    cz: new Float32Array(STRING_SEGMENTS + 1),
  };

  rebuildStringGeometry(rig, 0, 0, 0, undefined);
  return rig;
}

const COS_TABLE = new Float32Array(STRING_RADIAL + 1);
const SIN_TABLE = new Float32Array(STRING_RADIAL + 1);
for (let j = 0; j <= STRING_RADIAL; j++) {
  const a = (j / STRING_RADIAL) * Math.PI * 2;
  COS_TABLE[j] = Math.cos(a);
  SIN_TABLE[j] = Math.sin(a);
}

function rebuildStringGeometry(
  rig: InternalStringRig,
  fret: number,
  bendY: number,
  vibAmp: number,
  technique?: Technique
): void {
  const { NUT_X, BRIDGE_X, FRET_WIRE_HEIGHT } = GUITAR_DIMS;
  const nutY = stringY(rig.stringNum, NUT_X);
  const bridgeY = stringY(rig.stringNum, BRIDGE_X);
  const nutZ = GUITAR_DIMS.STRING_NUT_Z;
  const bridgeZ = GUITAR_DIMS.STRING_BRIDGE_Z;

  const isFretted = fret > 0.15;
  const isHarmonic = technique === 'harmonic';
  const speakStartX = isFretted && !isHarmonic ? fretWireX(fret) : NUT_X;
  const pressX = isFretted ? fretPressX(fret) : NUT_X;
  const speakLen = Math.max(0.2, BRIDGE_X - speakStartX);

  for (let i = 0; i <= STRING_SEGMENTS; i++) {
    const t = i / STRING_SEGMENTS;
    const x = NUT_X + (BRIDGE_X - NUT_X) * t;
    let y = nutY + (bridgeY - nutY) * t;
    let z = nutZ + (bridgeZ - nutZ) * t;

    if (isFretted && !isHarmonic) {
      if (x <= speakStartX) {
        const uBack = THREE.MathUtils.clamp((x - NUT_X) / Math.max(0.05, pressX - NUT_X), 0, 1);
        const targetPressZ = FRET_WIRE_HEIGHT - 0.002;
        if (x <= pressX) {
          z = THREE.MathUtils.lerp(nutZ, targetPressZ, uBack);
        } else {
          const uFret = (x - pressX) / Math.max(0.01, speakStartX - pressX);
          z = THREE.MathUtils.lerp(targetPressZ, FRET_WIRE_HEIGHT + 0.001, uFret);
        }
      } else {
        const uSpeak = (x - speakStartX) / speakLen;
        z = THREE.MathUtils.lerp(FRET_WIRE_HEIGHT + 0.001, bridgeZ, uSpeak);
      }
    }

    if (Math.abs(bendY) > 0.0005 && isFretted) {
      if (x <= pressX) {
        const u = THREE.MathUtils.clamp((x - NUT_X) / Math.max(0.05, pressX - NUT_X), 0, 1);
        y += bendY * u;
      } else {
        const u = THREE.MathUtils.clamp((BRIDGE_X - x) / Math.max(0.05, BRIDGE_X - pressX), 0, 1);
        y += bendY * u;
      }
    }

    if (vibAmp > 0.00015 && x >= speakStartX) {
      const uSpeak = THREE.MathUtils.clamp((x - speakStartX) / speakLen, 0, 1);
      const envelope = isHarmonic
        ? Math.sin(Math.PI * 2 * uSpeak) * 0.72
        : Math.sin(Math.PI * uSpeak);
      const secondHarm = isHarmonic ? 0 : Math.sin(Math.PI * 2 * uSpeak) * 0.28;
      const waveY =
        envelope * Math.cos(rig.phase) + secondHarm * Math.cos(rig.phase * 2.02 + 0.6);
      const waveZ =
        envelope * Math.sin(rig.phase * 0.99) * 0.62 +
        secondHarm * Math.sin(rig.phase * 2.02) * 0.2;
      y += waveY * vibAmp;
      z += waveZ * vibAmp;
    }

    rig.cx[i] = x;
    rig.cy[i] = y;
    rig.cz[i] = z;
  }

  const posAttr = rig.geom.attributes.position as THREE.BufferAttribute;
  const normAttr = rig.geom.attributes.normal as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;
  const r = rig.radius;

  let vIdx = 0;
  for (let i = 0; i <= STRING_SEGMENTS; i++) {
    const px = rig.cx[i];
    const py = rig.cy[i];
    const pz = rig.cz[i];

    for (let j = 0; j <= STRING_RADIAL; j++) {
      const ny = COS_TABLE[j];
      const nz = SIN_TABLE[j];
      const base = vIdx * 3;
      posArr[base] = px;
      posArr[base + 1] = py + ny * r;
      posArr[base + 2] = pz + nz * r;
      normArr[base] = 0;
      normArr[base + 1] = ny;
      normArr[base + 2] = nz;
      vIdx++;
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}

// ============================================================================
// MAIN VINTAGE SOLID-BODY ELECTRIC GUITAR BUILDER
// ============================================================================

export function buildElectroAcousticGuitar(): GuitarAssembly {
  const root = new THREE.Group();
  root.name = 'VintageElectricGuitarRoot';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Procedural PBR Textures ---
  const sunburstTex = createVintageSunburstTextures();
  track(sunburstTex.map);
  track(sunburstTex.bumpMap);

  const mapleTex = createVintageMapleTextures();
  track(mapleTex.map);
  track(mapleTex.bumpMap);

  const rosewoodTex = createRosewoodTextures();
  track(rosewoodTex.map);
  track(rosewoodTex.bumpMap);

  const tortoiseTex = track(createTortoiseshellTexture());
  const knurlBumpTex = track(createKnurledBumpTexture());
  const decalTex = track(createHeadstockDecalTexture());

  // --- Vintage Electric Guitar PBR Materials ---
  const bodySunburstMat = track(
    new THREE.MeshPhysicalMaterial({
      map: sunburstTex.map,
      bumpMap: sunburstTex.bumpMap,
      bumpScale: 0.0028,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.94,
      clearcoatRoughness: 0.09,
    })
  );

  const bodyRimDarkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#130a06'),
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    })
  );

  const mapleNeckMat = track(
    new THREE.MeshPhysicalMaterial({
      map: mapleTex.map,
      bumpMap: mapleTex.bumpMap,
      bumpScale: 0.003,
      roughness: 0.36,
      metalness: 0.01,
      clearcoat: 0.36,
      clearcoatRoughness: 0.28,
    })
  );

  const rosewoodMat = track(
    new THREE.MeshPhysicalMaterial({
      map: rosewoodTex.map,
      bumpMap: rosewoodTex.bumpMap,
      bumpScale: 0.006,
      roughness: 0.50,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.48,
    })
  );

  const tortoiseshellMat = track(
    new THREE.MeshPhysicalMaterial({
      map: tortoiseTex,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    })
  );

  const creamPlyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4e8ce,
      roughness: 0.36,
      metalness: 0.02,
    })
  );

  const boneNutMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5ebd5,
      roughness: 0.28,
      clearcoat: 0.24,
    })
  );

  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe8e9ec,
      metalness: 0.96,
      roughness: 0.13,
    })
  );

  const knurledChromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3e4e8,
      metalness: 0.95,
      roughness: 0.22,
      bumpMap: knurlBumpTex,
      bumpScale: 0.015,
    })
  );

  const nickelFretMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe8e8ee,
      metalness: 0.93,
      roughness: 0.18,
    })
  );

  const brassSaddleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9b874,
      metalness: 0.90,
      roughness: 0.20,
    })
  );

  const pickupBobbinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161517,
      roughness: 0.58,
      metalness: 0.08,
    })
  );

  const magnetPoleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcfd2d8,
      metalness: 0.94,
      roughness: 0.20,
    })
  );

  const pearlInlayMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf2eee6,
      emissive: 0x35504d,
      emissiveIntensity: 0.12,
      roughness: 0.18,
      metalness: 0.18,
      iridescence: 0.65,
      clearcoat: 0.65,
    })
  );

  // ============================================================================
  // 1. CONTOURED SOLID-BODY VINTAGE 2-TONE SUNBURST ELECTRIC BODY
  // ============================================================================

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyShape = createVintageElectricBodyShape();
  const bevelThick = 0.064;
  const coreDepth = GUITAR_DIMS.BODY_THICKNESS - bevelThick * 2;

  const bodyGeom = track(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelThickness: bevelThick,
      bevelSize: 0.056,
      bevelSegments: 6,
      curveSegments: 48,
    })
  );
  applyPlanarBodyUVs(bodyGeom);
  const topLocalZ = coreDepth + bevelThick;
  sculptElectricBodyContours(bodyGeom, topLocalZ);

  // Use sunburst lacquer on front/back faces and deep espresso lacquer on rim extrude group
  const bodyMesh = new THREE.Mesh(bodyGeom, [bodySunburstMat, bodyRimDarkMat]);
  bodyMesh.position.z = GUITAR_DIMS.BODY_TOP_Z - topLocalZ;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // ============================================================================
  // 2. VINTAGE 3-PLY TORTOISESHELL / CREAM PICKGUARD + CHROME MOUNTING SCREWS
  // ============================================================================

  const pgShape = createElectricPickguardShape();
  const pgCreamBackGeom = track(
    new THREE.ExtrudeGeometry(pgShape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.010,
      bevelSegments: 2,
      curveSegments: 32,
    })
  );
  const pgCreamMesh = new THREE.Mesh(pgCreamBackGeom, creamPlyMat);
  pgCreamMesh.position.z = GUITAR_DIMS.BODY_TOP_Z + 0.001;
  pgCreamMesh.receiveShadow = true;
  bodyGroup.add(pgCreamMesh);

  const pgTortoiseGeom = track(
    new THREE.ExtrudeGeometry(pgShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 32,
    })
  );
  applyPlanarBodyUVs(pgTortoiseGeom);
  const pgTortoiseMesh = new THREE.Mesh(pgTortoiseGeom, tortoiseshellMat);
  pgTortoiseMesh.position.z = GUITAR_DIMS.BODY_TOP_Z + 0.009;
  pgTortoiseMesh.receiveShadow = true;
  bodyGroup.add(pgTortoiseMesh);

  // 8 Tiny Gleaming Chrome Pickguard Screws
  const screwGeom = track(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 10));
  const pgScrewCoords: Array<[number, number]> = [
    [1.06, 0.44],
    [0.92, 0.96],
    [1.48, 1.12],
    [2.26, 0.84],
    [2.38, 0.24],
    [2.38, -0.34],
    [1.82, -0.92],
    [1.04, -0.96],
  ];
  for (const [sx, sy] of pgScrewCoords) {
    const screw = new THREE.Mesh(screwGeom, chromeMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, sy, GUITAR_DIMS.BODY_TOP_Z + 0.020);
    bodyGroup.add(screw);
  }

  // ============================================================================
  // 3. TWO VINTAGE SINGLE-COIL PICKUPS (CHROME NECK + ANGLED BRIDGE WITH 6 POLES)
  // ============================================================================

  // 3a. Iconic Chrome-Covered Vintage Tele Neck Single-Coil Pickup
  const neckPickupGroup = new THREE.Group();
  neckPickupGroup.position.set(GUITAR_DIMS.NECK_PICKUP_X, 0, GUITAR_DIMS.BODY_TOP_Z + 0.018);
  bodyGroup.add(neckPickupGroup);

  const neckPuCoverGeom = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.19, 0.72, 0.085), {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 14,
    })
  );
  const neckPuCover = new THREE.Mesh(neckPuCoverGeom, chromeMat);
  neckPuCover.castShadow = true;
  neckPuCover.receiveShadow = true;
  neckPickupGroup.add(neckPuCover);

  // Subtle dark mounting bevel ring around neck pickup
  const neckPuBezelGeom = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.225, 0.76, 0.095), {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 14,
    })
  );
  const neckPuBezel = new THREE.Mesh(neckPuBezelGeom, pickupBobbinMat);
  neckPuBezel.position.z = -0.002;
  neckPickupGroup.add(neckPuBezel);

  // ============================================================================
  // 4. CHROME ELECTRIC BRIDGE PLATE, ANGLED BRIDGE PICKUP (6 POLES) & 6 SADDLES
  // ============================================================================

  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(GUITAR_DIMS.BRIDGE_X - 0.16, 0, GUITAR_DIMS.BODY_TOP_Z + 0.002);
  bodyGroup.add(bridgeGroup);

  // Polished Chrome Telecaster Ashtray Bridge Plate
  const plateGeom = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.84, 0.80, 0.055), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 12,
    })
  );
  const plateMesh = new THREE.Mesh(plateGeom, chromeMat);
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  bridgeGroup.add(plateMesh);

  // Subtle raised ashtray side rails on top (+Y) & bottom (-Y) & tail (+X) of bridge plate
  const railSideGeom = track(new THREE.BoxGeometry(0.82, 0.024, 0.058));
  const railTop = new THREE.Mesh(railSideGeom, chromeMat);
  railTop.position.set(0, 0.39, 0.036);
  bridgeGroup.add(railTop);

  const railBot = new THREE.Mesh(railSideGeom, chromeMat);
  railBot.position.set(0, -0.39, 0.036);
  bridgeGroup.add(railBot);

  const railTailGeom = track(new THREE.BoxGeometry(0.028, 0.80, 0.068));
  const railTail = new THREE.Mesh(railTailGeom, chromeMat);
  railTail.position.set(0.405, 0, 0.042);
  bridgeGroup.add(railTail);

  // Angled Vintage Bridge Single-Coil Pickup with 6 Individual Steel Pole Pieces!
  const bridgePuGroup = new THREE.Group();
  bridgePuGroup.position.set(GUITAR_DIMS.BRIDGE_PICKUP_X - (GUITAR_DIMS.BRIDGE_X - 0.16), 0, 0.025);
  // Iconic vintage treble-bright 8.5° pickup slant (treble -Y closer to bridge, bass +Y closer to neck)
  bridgePuGroup.rotation.z = -0.145;
  bridgeGroup.add(bridgePuGroup);

  const bridgeBobbinGeom = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.21, 0.72, 0.095), {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 14,
    })
  );
  const bridgeBobbin = new THREE.Mesh(bridgeBobbinGeom, pickupBobbinMat);
  bridgeBobbin.castShadow = true;
  bridgePuGroup.add(bridgeBobbin);

  // 6 Staggered Gleaming Alnico Steel Magnetic Pole Pieces
  const poleGeom = track(new THREE.CylinderGeometry(0.024, 0.024, 0.066, 14));
  for (let s = 1; s <= 6; s++) {
    const sy = stringY(s as StringNumber, GUITAR_DIMS.BRIDGE_PICKUP_X);
    const pole = new THREE.Mesh(poleGeom, magnetPoleMat);
    pole.rotation.x = Math.PI / 2;
    // Slight vintage Alnico stagger on D & G poles
    const staggerZ = s === 3 || s === 4 ? 0.036 : 0.031;
    pole.position.set(0, sy * 1.01, staggerZ);
    bridgePuGroup.add(pole);
  }

  // 6 Individual Adjustable Brass/Chrome Electric Bridge Saddles at exact BRIDGE_X!
  const saddleLocalX = GUITAR_DIMS.BRIDGE_X - (GUITAR_DIMS.BRIDGE_X - 0.16);
  const saddleTopLocalZ = GUITAR_DIMS.STRING_BRIDGE_Z - (GUITAR_DIMS.BODY_TOP_Z + 0.002);
  const saddleBlockGeom = track(new THREE.BoxGeometry(0.115, 0.088, 0.056));
  const saddleRollerGeom = track(new THREE.CylinderGeometry(0.026, 0.026, 0.084, 12));
  const intonScrewGeom = track(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8));

  for (let s = 1; s <= 6; s++) {
    const sy = stringY(s as StringNumber, GUITAR_DIMS.BRIDGE_X);
    // Subtle authentic intonation stair-step compensation
    const compX = (s - 3.5) * 0.012;

    const saddle = new THREE.Mesh(saddleBlockGeom, chromeMat);
    saddle.position.set(saddleLocalX + compX, sy, saddleTopLocalZ - 0.034);
    saddle.castShadow = true;
    bridgeGroup.add(saddle);

    // Vintage compensated brass barrel ridge where the string breaks cleanly!
    const barrel = new THREE.Mesh(saddleRollerGeom, brassSaddleMat);
    barrel.position.set(saddleLocalX + compX - 0.012, sy, saddleTopLocalZ - 0.016);
    bridgeGroup.add(barrel);

    // Intonation adjustment screw extending back through the tail wall
    const screw = new THREE.Mesh(intonScrewGeom, chromeMat);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(saddleLocalX + 0.16, sy, saddleTopLocalZ - 0.034);
    bridgeGroup.add(screw);
  }

  // 6 Chrome String-Through Ferrules on the back of the solid body
  const ferruleBackGeom = track(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 14));
  for (let s = 1; s <= 6; s++) {
    const sy = stringY(s as StringNumber, GUITAR_DIMS.BRIDGE_X);
    const fer = new THREE.Mesh(ferruleBackGeom, chromeMat);
    fer.rotation.x = Math.PI / 2;
    fer.position.set(
      GUITAR_DIMS.BRIDGE_X + 0.14,
      sy,
      GUITAR_DIMS.BODY_TOP_Z - GUITAR_DIMS.BODY_THICKNESS - 0.002
    );
    bodyGroup.add(fer);
  }

  // ============================================================================
  // 5. CHROME CONTROL PLATE (VOLUME & TONE KNURLED KNOBS + 3-WAY SELECTOR SWITCH)
  // ============================================================================

  const ctrlGroup = new THREE.Group();
  // Positioned cleanly on the lower treble bout (-Y) right below the bridge!
  ctrlGroup.position.set(2.86, -0.98, GUITAR_DIMS.BODY_TOP_Z + 0.004);
  ctrlGroup.rotation.z = 0.06;
  bodyGroup.add(ctrlGroup);

  const ctrlPlateGeom = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(1.22, 0.27, 0.13), {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 16,
    })
  );
  const ctrlPlate = new THREE.Mesh(ctrlPlateGeom, chromeMat);
  ctrlPlate.castShadow = true;
  ctrlPlate.receiveShadow = true;
  ctrlGroup.add(ctrlPlate);

  // 3-Way Pickup Selector Blade Switch + Vintage Cream Top-Hat Tip
  const slotGeom = track(new THREE.BoxGeometry(0.22, 0.022, 0.008));
  const slotMesh = new THREE.Mesh(slotGeom, pickupBobbinMat);
  slotMesh.position.set(-0.36, 0, 0.021);
  ctrlGroup.add(slotMesh);

  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(-0.36, 0, 0.02);
  bladeGroup.rotation.y = -0.18; // Middle/Neck warm Hermanos Gutiérrez switch position!
  ctrlGroup.add(bladeGroup);

  const bladeShaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.014, 0.095)), chromeMat);
  bladeShaft.position.z = 0.048;
  bladeGroup.add(bladeShaft);

  const switchTipGeom = track(new THREE.CylinderGeometry(0.036, 0.028, 0.088, 14));
  const switchTip = new THREE.Mesh(switchTipGeom, creamPlyMat);
  switchTip.rotation.x = Math.PI / 2;
  switchTip.position.z = 0.115;
  switchTip.castShadow = true;
  bladeGroup.add(switchTip);

  // 2 Knurled Machined Chrome Volume & Tone Flat-Top Knobs
  const knobBodyGeom = track(new THREE.CylinderGeometry(0.086, 0.088, 0.125, 24));
  const knobCapGeom = track(new THREE.CylinderGeometry(0.078, 0.086, 0.016, 24));
  const knobPositionsX = [0.04, 0.38];

  for (const kx of knobPositionsX) {
    const knob = new THREE.Mesh(knobBodyGeom, knurledChromeMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0, 0.082);
    knob.castShadow = true;
    ctrlGroup.add(knob);

    const cap = new THREE.Mesh(knobCapGeom, chromeMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(kx, 0, 0.148);
    ctrlGroup.add(cap);
  }

  // Control plate end mounting screws
  for (const sx of [-0.54, 0.54]) {
    const sc = new THREE.Mesh(screwGeom, chromeMat);
    sc.rotation.x = Math.PI / 2;
    sc.position.set(sx, 0, 0.022);
    ctrlGroup.add(sc);
  }

  // Recessed Chrome Output Jack Cup on Lower-Tail Rim (-Y) + 2 Chrome Strap Buttons
  const jackCupGeom = track(new THREE.CylinderGeometry(0.085, 0.075, 0.048, 20));
  const jackCup = new THREE.Mesh(jackCupGeom, chromeMat);
  jackCup.position.set(3.56, -1.73, GUITAR_DIMS.BODY_TOP_Z - GUITAR_DIMS.BODY_THICKNESS * 0.5);
  jackCup.rotation.z = 0.14;
  bodyGroup.add(jackCup);

  const jackHole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.036, 0.056, 14)),
    pickupBobbinMat
  );
  jackHole.position.copy(jackCup.position);
  jackHole.rotation.copy(jackCup.rotation);
  bodyGroup.add(jackHole);

  const strapBtnGeom = track(new THREE.CylinderGeometry(0.042, 0.026, 0.07, 16));
  const strapBtnTail = new THREE.Mesh(strapBtnGeom, chromeMat);
  strapBtnTail.rotation.z = -Math.PI / 2;
  strapBtnTail.position.set(
    GUITAR_DIMS.BODY_TAIL_X + 0.06,
    -0.02,
    GUITAR_DIMS.BODY_TOP_Z - GUITAR_DIMS.BODY_THICKNESS * 0.5
  );
  bodyGroup.add(strapBtnTail);

  const strapBtnHorn = new THREE.Mesh(strapBtnGeom, chromeMat);
  strapBtnHorn.rotation.z = 0.65;
  strapBtnHorn.position.set(
    0.58,
    1.28,
    GUITAR_DIMS.BODY_TOP_Z - GUITAR_DIMS.BODY_THICKNESS * 0.5
  );
  bodyGroup.add(strapBtnHorn);

  // Vintage Chrome 4-Bolt Neck Plate on the Back of the Electric Body
  const neckPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.44, 0.014)), chromeMat);
  neckPlate.position.set(
    GUITAR_DIMS.BODY_JOIN_X + 0.30,
    0,
    GUITAR_DIMS.BODY_TOP_Z - GUITAR_DIMS.BODY_THICKNESS - 0.004
  );
  bodyGroup.add(neckPlate);

  // ============================================================================
  // 6. VINTAGE TINTED MAPLE NECK, ROSEWOOD FRETBOARD, 20 FRETS & INLAYS
  // ============================================================================

  const neckGroup = new THREE.Group();
  root.add(neckGroup);

  const neckGeom = track(createSculptedMapleNeckGeometry());
  const neckMesh = new THREE.Mesh(neckGeom, mapleNeckMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neckGroup.add(neckMesh);

  // Rosewood Fretboard
  const fbGeom = track(createFretboardGeometry());
  const fretboardMesh = new THREE.Mesh(fbGeom, rosewoodMat);
  fretboardMesh.castShadow = true;
  fretboardMesh.receiveShadow = true;
  neckGroup.add(fretboardMesh);

  // Bone Nut at NUT_X
  const nutGeom = track(new THREE.BoxGeometry(0.044, GUITAR_DIMS.NUT_HALF_WIDTH * 2.01, 0.040));
  const nutMesh = new THREE.Mesh(nutGeom, boneNutMat);
  nutMesh.position.set(GUITAR_DIMS.NUT_X - 0.020, 0, 0.010);
  nutMesh.castShadow = true;
  neckGroup.add(nutMesh);

  // 20 Crowned Nickel-Silver Fret Wires (True Equal-Temperament Spacing!)
  const fretWireUnitGeom = track(new THREE.CylinderGeometry(0.0082, 0.0092, 1.0, 10));
  for (let f = 1; f <= GUITAR_DIMS.FRET_COUNT; f++) {
    const fx = fretWireX(f);
    const width = fretboardHalfWidth(fx) * 1.98;
    const fretWire = new THREE.Mesh(fretWireUnitGeom, nickelFretMat);
    fretWire.scale.set(1, width, 1.4);
    fretWire.position.set(fx, 0, GUITAR_DIMS.FRET_WIRE_HEIGHT * 0.45);
    fretWire.receiveShadow = true;
    neckGroup.add(fretWire);
  }

  // Pearloid Dot Inlays + Side Position Dots on TOP (+Y) Neck Edge!
  const inlayGeom = track(new THREE.CylinderGeometry(0.031, 0.031, 0.004, 18));
  const sideDotGeom = track(new THREE.SphereGeometry(0.012, 8, 8));

  for (const fret of INLAY_FRETS) {
    const midX = (fretWireX(fret - 1) + fretWireX(fret)) * 0.5;
    if (fret === 12) {
      const yOff = fretboardHalfWidth(midX) * 0.42;
      for (const sgn of [-1, 1]) {
        const dot = new THREE.Mesh(inlayGeom, pearlInlayMat);
        dot.rotation.x = Math.PI / 2;
        dot.position.set(midX, sgn * yOff, 0.0008);
        neckGroup.add(dot);
      }
      for (const dx of [-0.04, 0.04]) {
        const sDot = new THREE.Mesh(sideDotGeom, creamPlyMat);
        sDot.position.set(midX + dx, fretboardHalfWidth(midX) + 0.002, -0.026);
        neckGroup.add(sDot);
      }
    } else {
      const dot = new THREE.Mesh(inlayGeom, pearlInlayMat);
      dot.rotation.x = Math.PI / 2;
      dot.position.set(midX, 0, 0.0012);
      neckGroup.add(dot);

      const sDot = new THREE.Mesh(sideDotGeom, creamPlyMat);
      sDot.position.set(midX, fretboardHalfWidth(midX) + 0.002, -0.026);
      neckGroup.add(sDot);
    }
  }

  // Invisible Raycast Hit Plane covering all strings & frets 0..20
  const hitPlaneLen = GUITAR_DIMS.FRETBOARD_END_X - (GUITAR_DIMS.NUT_X - 0.14);
  const hitPlaneGeom = track(new THREE.PlaneGeometry(hitPlaneLen, 0.66));
  const hitPlaneMat = track(
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  const fretboardHitMesh = new THREE.Mesh(hitPlaneGeom, hitPlaneMat);
  fretboardHitMesh.position.set((GUITAR_DIMS.NUT_X - 0.14 + GUITAR_DIMS.FRETBOARD_END_X) * 0.5, 0, 0.02);
  fretboardHitMesh.name = 'FretboardHitTarget';
  neckGroup.add(fretboardHitMesh);

  // ============================================================================
  // 7. SLEEK 6-IN-LINE VINTAGE ELECTRIC HEADSTOCK, 6 CHROME TUNERS & STRING TREE
  // ============================================================================

  const headstockGroup = new THREE.Group();
  // Classic Fender stepped maple headstock (drops cleanly -0.075 behind nut plane!)
  headstockGroup.position.set(GUITAR_DIMS.NUT_X - 0.035, 0, -0.078);
  neckGroup.add(headstockGroup);

  const headGeom = track(
    new THREE.ExtrudeGeometry(createSixInLineHeadstockShape(), {
      depth: 0.132,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 3,
      curveSegments: 24,
    })
  );
  applyPlanarBodyUVs(headGeom);
  const headMesh = new THREE.Mesh(headGeom, mapleNeckMat);
  headMesh.position.z = -0.144;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headstockGroup.add(headMesh);

  // Smooth maple transition ramp bridging stepped headstock cleanly into nut & neck heel
  const scoopGeom = track(
    new THREE.CylinderGeometry(0.068, 0.068, GUITAR_DIMS.NUT_HALF_WIDTH * 1.95, 14, 1, false, 0, Math.PI)
  );
  const scoopMesh = new THREE.Mesh(scoopGeom, mapleNeckMat);
  scoopMesh.position.set(-0.015, 0, 0.004);
  headstockGroup.add(scoopMesh);

  // Vintage script headstock decal
  const decalMat = track(
    new THREE.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  const decalMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.23)), decalMat);
  decalMesh.position.set(-1.05, -0.08, 0.004);
  headstockGroup.add(decalMesh);

  // 6 In-Line Chrome Vintage Tuning Machines along +Y (TOP) Edge!
  const postGeom = track(new THREE.CylinderGeometry(0.026, 0.030, 0.145, 14));
  const ferruleGeom = track(new THREE.CylinderGeometry(0.048, 0.052, 0.020, 16));
  const gearBoxGeom = track(new THREE.BoxGeometry(0.14, 0.14, 0.105));
  const stemGeom = track(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 10));
  const buttonGeom = track(new THREE.SphereGeometry(0.068, 14, 12));
  buttonGeom.scale(0.92, 0.44, 1.16);

  // String 6 (Low E) closest to nut -> String 1 (High e) furthest toward headstock tip!
  const tunerPostPositions: Record<StringNumber, THREE.Vector3> = {
    6: new THREE.Vector3(-0.38, 0.20, 0.055),
    5: new THREE.Vector3(-0.61, 0.205, 0.055),
    4: new THREE.Vector3(-0.84, 0.21, 0.055),
    3: new THREE.Vector3(-1.07, 0.215, 0.055),
    2: new THREE.Vector3(-1.30, 0.22, 0.055),
    1: new THREE.Vector3(-1.53, 0.225, 0.055),
  };

  for (let s = 1; s <= 6; s++) {
    const sNum = s as StringNumber;
    const p = tunerPostPositions[sNum];

    const ferrule = new THREE.Mesh(ferruleGeom, chromeMat);
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.set(p.x, p.y, 0.010);
    headstockGroup.add(ferrule);

    const post = new THREE.Mesh(postGeom, chromeMat);
    post.rotation.x = Math.PI / 2;
    post.position.set(p.x, p.y, 0.068);
    post.castShadow = true;
    headstockGroup.add(post);

    const gearBox = new THREE.Mesh(gearBoxGeom, chromeMat);
    gearBox.position.set(p.x, p.y + 0.02, -0.19);
    headstockGroup.add(gearBox);

    const stem = new THREE.Mesh(stemGeom, chromeMat);
    stem.position.set(p.x, p.y + 0.15, -0.19);
    headstockGroup.add(stem);

    const button = new THREE.Mesh(buttonGeom, chromeMat);
    button.position.set(p.x, p.y + 0.245, -0.19);
    button.castShadow = true;
    headstockGroup.add(button);
  }

  // Gleaming Chrome Butterfly String Tree guiding B & High e strings!
  const treePost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 10)), chromeMat);
  treePost.rotation.x = Math.PI / 2;
  treePost.position.set(-0.92, -0.02, 0.028);
  headstockGroup.add(treePost);

  const treeWing = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.095, 0.014)), chromeMat);
  treeWing.position.set(-0.92, -0.02, 0.055);
  headstockGroup.add(treeWing);

  // ============================================================================
  // 8. 6 BRIGHT NICKEL-WOUND STEEL ELECTRIC STRINGS (.046 to .010 GAUGE)
  // ============================================================================

  const stringSpecs: Array<{
    num: StringNumber;
    radius: number;
    color: number;
    metalness: number;
    roughness: number;
  }> = [
    { num: 6, radius: 0.0102, color: 0xd4d6dc, metalness: 0.92, roughness: 0.26 },
    { num: 5, radius: 0.0084, color: 0xd9dbe1, metalness: 0.92, roughness: 0.24 },
    { num: 4, radius: 0.0068, color: 0xdfe1e7, metalness: 0.93, roughness: 0.22 },
    { num: 3, radius: 0.0054, color: 0xe6e8ee, metalness: 0.94, roughness: 0.19 },
    { num: 2, radius: 0.0044, color: 0xedeff4, metalness: 0.95, roughness: 0.16 },
    { num: 1, radius: 0.0037, color: 0xf4f6fa, metalness: 0.96, roughness: 0.14 },
  ];

  const stringRigs: InternalStringRig[] = [];
  const stringsGroup = new THREE.Group();
  root.add(stringsGroup);

  headstockGroup.updateMatrix();

  for (const spec of stringSpecs) {
    const rig = createDeformableStringMesh(
      spec.num,
      spec.radius,
      spec.color,
      spec.metalness,
      spec.roughness
    );
    track(rig.geom);
    track(rig.material);
    stringsGroup.add(rig.mesh);
    stringRigs.push(rig);

    // Headstock string segment from nut to 6-in-line chrome tuning post
    const nutPt = new THREE.Vector3(
      GUITAR_DIMS.NUT_X,
      stringY(spec.num, GUITAR_DIMS.NUT_X),
      GUITAR_DIMS.STRING_NUT_Z
    );
    const postLocal = tunerPostPositions[spec.num].clone();
    postLocal.z = 0.088;
    const postInGuitar = postLocal.applyMatrix4(headstockGroup.matrix);
    const headSegCurve = new THREE.LineCurve3(nutPt, postInGuitar);
    const headSegGeom = track(new THREE.TubeGeometry(headSegCurve, 4, spec.radius * 0.95, 5, false));
    stringsGroup.add(new THREE.Mesh(headSegGeom, rig.material));

    // Short tail break segment behind bridge saddle down into chrome bridge plate
    const saddlePt = new THREE.Vector3(
      GUITAR_DIMS.BRIDGE_X,
      stringY(spec.num, GUITAR_DIMS.BRIDGE_X),
      GUITAR_DIMS.STRING_BRIDGE_Z
    );
    const anchorPt = new THREE.Vector3(
      GUITAR_DIMS.BRIDGE_X + 0.12,
      stringY(spec.num, GUITAR_DIMS.BRIDGE_X),
      GUITAR_DIMS.BODY_TOP_Z + 0.025
    );
    const tailSegGeom = track(
      new THREE.TubeGeometry(new THREE.LineCurve3(saddlePt, anchorPt), 2, spec.radius * 0.95, 5, false)
    );
    stringsGroup.add(new THREE.Mesh(tailSegGeom, rig.material));
  }

  // ============================================================================
  // 9. INTERACTIVE FRETBOARD GUIDE MARKERS (UPRIGHT ORIENTATION, ZERO ALLOCATIONS)
  // ============================================================================

  const guidesGroup = new THREE.Group();
  root.add(guidesGroup);

  const badgePalette: Record<FingerNumber, { bg: string; fg: string }> = {
    0: { bg: '#3aa193', fg: '#fff8ec' },
    1: { bg: '#e3873f', fg: '#160d08' },
    2: { bg: '#f2be6b', fg: '#160d08' },
    3: { bg: '#d96b38', fg: '#fff8ec' },
    4: { bg: '#c64e44', fg: '#fff8ec' },
  };

  const badgeTextures: Record<FingerNumber, THREE.CanvasTexture> = {
    0: track(createFingerBadgeTexture('O', badgePalette[0].bg, badgePalette[0].fg)),
    1: track(createFingerBadgeTexture('1', badgePalette[1].bg, badgePalette[1].fg)),
    2: track(createFingerBadgeTexture('2', badgePalette[2].bg, badgePalette[2].fg)),
    3: track(createFingerBadgeTexture('3', badgePalette[3].bg, badgePalette[3].fg)),
    4: track(createFingerBadgeTexture('4', badgePalette[4].bg, badgePalette[4].fg)),
  };

  const upcomingDiscMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x3aa193,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );

  const guideDiscGeom = track(new THREE.CircleGeometry(0.055, 24));
  const guideHaloGeom = track(new THREE.RingGeometry(0.060, 0.086, 28));

  interface GuideNode {
    group: THREE.Group;
    disc: THREE.Mesh;
    discMat: THREE.MeshBasicMaterial;
    halo: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
  }

  const GUIDE_POOL_SIZE = 18;
  const guidePool: GuideNode[] = [];

  for (let i = 0; i < GUIDE_POOL_SIZE; i++) {
    const g = new THREE.Group();
    g.visible = false;

    const discMat = track(
      new THREE.MeshBasicMaterial({
        map: badgeTextures[1],
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      })
    );
    const disc = new THREE.Mesh(guideDiscGeom, discMat);
    // Direct upright orientation (no 180° flip needed!)
    g.add(disc);

    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf2be6b,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const halo = new THREE.Mesh(guideHaloGeom, haloMat);
    g.add(halo);

    guidesGroup.add(g);
    guidePool.push({ group: g, disc, discMat, halo, haloMat });
  }

  const barreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe89444,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  const barreMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.082, 0.50)), barreMat);
  barreMesh.visible = false;
  guidesGroup.add(barreMesh);

  // ============================================================================
  // UPDATE METHODS (ZERO PER-FRAME ALLOCATIONS)
  // ============================================================================

  const stateByString = new Map<StringNumber, StringDeformState>();

  const updateStrings = (states: StringDeformState[], _elapsedTime: number, dt: number): void => {
    stateByString.clear();
    for (let i = 0; i < states.length; i++) {
      stateByString.set(states[i].stringNum, states[i]);
    }

    const clampedDt = Math.min(dt, 0.05);
    const fretLerp = 1 - Math.exp(-26 * clampedDt);
    const bendLerp = 1 - Math.exp(-20 * clampedDt);

    for (let i = 0; i < stringRigs.length; i++) {
      const rig = stringRigs[i];
      const st = stateByString.get(rig.stringNum);

      const targetFret = st ? st.frettedFret : 0;
      const targetBend = st ? st.bendOffsetY : 0;
      const tech = st?.technique;

      if (Math.abs(targetFret - rig.activeFretSmooth) > 2.2) {
        rig.activeFretSmooth = targetFret;
      } else {
        rig.activeFretSmooth += (targetFret - rig.activeFretSmooth) * fretLerp;
      }
      rig.bendSmooth += (targetBend - rig.bendSmooth) * bendLerp;

      if (st && st.pluckImpulse > 0) {
        const maxExcursion = 0.016 + (rig.stringNum - 1) * 0.0036;
        const dampedScale = tech === 'muted' ? 0.25 : tech === 'palmMute' ? 0.45 : 1.0;
        rig.amplitude = Math.max(rig.amplitude, maxExcursion * st.pluckImpulse * dampedScale);
      }

      const decayMult = tech === 'muted' ? 6.5 : tech === 'palmMute' ? 3.2 : 1.0;
      rig.amplitude *= Math.exp(-rig.decayRate * decayMult * clampedDt);
      if (rig.amplitude < 0.00012) rig.amplitude = 0;

      rig.phase += clampedDt * rig.visFreq * Math.PI * 2;
      if (rig.phase > Math.PI * 200) rig.phase -= Math.PI * 200;

      const shimmer = Math.min(1, rig.amplitude * 28);
      rig.material.emissiveIntensity = shimmer * 0.46 + (st?.isActive ? 0.09 : 0);

      rebuildStringGeometry(rig, rig.activeFretSmooth, rig.bendSmooth, rig.amplitude, tech);
    }
  };

  const triggerVisualPluck = (stringNum: StringNumber, fret: number, strength = 0.9): void => {
    const rig = stringRigs.find((r) => r.stringNum === stringNum);
    if (!rig) return;
    const maxExcursion = 0.016 + (rig.stringNum - 1) * 0.0036;
    rig.amplitude = Math.max(rig.amplitude, maxExcursion * strength);
    if (fret >= 0) rig.activeFretSmooth = fret;
  };

  const updateFretGuides = (
    guides: FretGuideSpec[],
    visible: boolean,
    elapsedTime: number
  ): void => {
    guidesGroup.visible = visible;
    if (!visible) return;

    let barreFret = 0;
    let barreMinY = Infinity;
    let barreMaxY = -Infinity;

    const count = Math.min(GUIDE_POOL_SIZE, guides.length);
    for (let i = 0; i < GUIDE_POOL_SIZE; i++) {
      const node = guidePool[i];
      if (i >= count) {
        node.group.visible = false;
        continue;
      }

      const g = guides[i];
      const gx = g.fret <= 0 ? GUITAR_DIMS.NUT_X + 0.045 : fretPressX(g.fret);
      const gy = stringY(g.stringNum, gx);
      const gz = GUITAR_DIMS.FRET_WIRE_HEIGHT + 0.004;

      node.group.visible = true;
      node.group.position.set(gx, gy, gz);

      if (g.kind === 'upcoming') {
        node.disc.material = upcomingDiscMat;
        node.haloMat.color.setHex(0x3aa193);
        const pulse = 0.84 + Math.sin(elapsedTime * 5.2 + i) * 0.14;
        node.group.scale.setScalar(0.76 * pulse);
        node.haloMat.opacity = 0.36;
      } else {
        node.discMat.map = badgeTextures[g.finger] ?? badgeTextures[1];
        node.disc.material = node.discMat;
        node.haloMat.color.setHex(g.kind === 'preview' ? 0x3ee5cb : 0xf2be6b);
        const pulse = 1.0 + Math.sin(elapsedTime * 7.5 + i * 0.7) * 0.07;
        node.group.scale.setScalar(pulse);
        node.haloMat.opacity = 0.76;

        if (g.barre && g.barre > 0 && Math.abs(g.fret - g.barre) < 0.5) {
          barreFret = g.barre;
          barreMinY = Math.min(barreMinY, gy);
          barreMaxY = Math.max(barreMaxY, gy);
        }
      }
    }

    if (barreFret > 0 && barreMaxY > barreMinY) {
      const bx = fretPressX(barreFret);
      barreMesh.visible = true;
      barreMesh.position.set(bx, (barreMinY + barreMaxY) * 0.5, GUITAR_DIMS.FRET_WIRE_HEIGHT + 0.002);
      barreMesh.scale.set(1, (barreMaxY - barreMinY + 0.11) / 0.50, 1);
    } else {
      barreMesh.visible = false;
    }
  };

  const dispose = (): void => {
    for (let i = 0; i < disposables.length; i++) {
      disposables[i].dispose();
    }
  };

  return {
    root,
    fretboardHitMesh,
    updateStrings,
    updateFretGuides,
    triggerVisualPluck,
    dispose,
  };
}

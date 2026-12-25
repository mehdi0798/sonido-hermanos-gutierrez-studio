import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  ActiveHandState,
  CameraPresetId,
  SongData,
  StringNumber,
} from '../types/music';
import { buildElectroAcousticGuitar, worldPointToStringFret } from '../three/guitarBuilder';
import { createArticulatedHandsRig } from '../three/handRig';

export interface GuitarStage3DProps {
  song: SongData;
  handState: ActiveHandState;
  cameraPreset: CameraPresetId;
  onCameraPresetChange: (preset: CameraPresetId) => void;
  showLeftHand: boolean;
  showRightHand: boolean;
  showFretboardGuides: boolean;
  onFretClick?: (stringNum: StringNumber, fret: number) => void;
}

const ZOOM_BUTTONS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'leftHand', label: 'Left Hand' },
  { id: 'full', label: 'Full Guitar' },
  { id: 'rightHand', label: 'Right Hand' },
];

const STATIC_PRESETS: Record<
  'full' | 'rightHand',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: {
    pos: [0.02, 0.24, 9.45],
    target: [-0.04, -0.02, -0.10],
  },
  rightHand: {
    pos: [2.44, 0.24, 3.30],
    target: [2.36, 0.0, 0.05],
  },
};

function getPresetPose(
  preset: CameraPresetId,
  anchorX: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
): void {
  if (preset === 'leftHand') {
    const clampedX = THREE.MathUtils.clamp(anchorX, -2.95, 0.72);
    outPos.set(clampedX + 0.10, 0.20, 3.05);
    outTarget.set(clampedX, -0.02, 0.02);
    return;
  }
  const cfg = STATIC_PRESETS[preset] ?? STATIC_PRESETS.full;
  outPos.set(...cfg.pos);
  outTarget.set(...cfg.target);
}

/**
 * Feathered radial softbox canvas texture for buttery Blender Cycles–style specular reflections.
 */
function createSoftboxPanelTexture(centerColor: string, edgeColor: string): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.06, size * 0.5, size * 0.5, size * 0.5);
  g.addColorStop(0.0, centerColor);
  g.addColorStop(0.55, centerColor);
  g.addColorStop(1.0, edgeColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural Blender Cycles Softbox Studio HDRI (PMREM environment map):
 * Large feathered overhead warm diffuser, cool slate-blue studio side bounce,
 * crisp golden rim strip, and warm floor bounce for lifelike skin, chrome & sunburst lacquer shading.
 */
function createBlenderStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#120c0b');

  const panelGeoms: THREE.BufferGeometry[] = [];
  const panelMats: THREE.Material[] = [];
  const panelTexs: THREE.Texture[] = [];

  const addFeatheredSoftbox = (
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number],
    centerHex: string,
    intensity: number
  ) => {
    const tex = createSoftboxPanelTexture(centerHex, '#000000');
    const g = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(centerHex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    envScene.add(mesh);
    panelGeoms.push(g);
    panelMats.push(m);
    panelTexs.push(tex);
  };

  // Large overhead warm Blender key softbox diffuser
  addFeatheredSoftbox([1.2, 8.2, 5.2], [Math.PI / 2.35, 0, 0], [13, 7, 1], '#fff1dc', 2.9);
  // Subtle front-right fill softbox sculpting the vintage sunburst body & picking hand
  addFeatheredSoftbox([7.4, 2.0, 5.4], [0, -Math.PI / 2.6, 0], [8, 5.5, 1], '#ffe0bc', 1.45);
  // Cool slate-blue studio side bounce (warm-vs-cool cinema contrast on chrome & skin!)
  addFeatheredSoftbox([-8.2, -0.8, 4.8], [0, Math.PI / 2.35, 0], [9, 6.5, 1], '#70a8cc', 1.45);
  // Crisp golden sunset rim strip catching knuckles, nails & guitar edge bevels
  addFeatheredSoftbox([-2.2, 5.2, -7.2], [0.42, 0.3, 0], [11, 3.8, 1], '#ffaa56', 2.65);
  // Warm mahogany studio floor bounce keeping underside shadows rich & sculpted
  addFeatheredSoftbox([0, -7.5, 2.2], [-Math.PI / 2, 0, 0], [14, 11, 1], '#5c321c', 0.85);

  const envRT = pmrem.fromScene(envScene, 0.035);

  panelGeoms.forEach((g) => g.dispose());
  panelMats.forEach((m) => m.dispose());
  panelTexs.forEach((t) => t.dispose());
  pmrem.dispose();

  return envRT;
}

function createDesertBackdropTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, '#09070a');
  vGrad.addColorStop(0.32, '#130d10');
  vGrad.addColorStop(0.54, '#24140e');
  vGrad.addColorStop(0.74, '#170d0a');
  vGrad.addColorStop(1.0, '#0a0706');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const glow1 = ctx.createRadialGradient(w * 0.5, h * 0.52, 12, w * 0.5, h * 0.52, w * 0.36);
  glow1.addColorStop(0, 'rgba(227, 135, 63, 0.16)');
  glow1.addColorStop(0.5, 'rgba(168, 72, 34, 0.07)');
  glow1.addColorStop(1, 'rgba(16, 10, 8, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.24, h * 0.44, 10, w * 0.24, h * 0.44, w * 0.28);
  glow2.addColorStop(0, 'rgba(72, 148, 172, 0.10)');
  glow2.addColorStop(1, 'rgba(16, 10, 8, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const GuitarStage3D: React.FC<GuitarStage3DProps> = ({
  song,
  handState,
  cameraPreset,
  onCameraPresetChange,
  showLeftHand,
  showRightHand,
  showFretboardGuides,
  onFretClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredHandZone, setHoveredHandZone] = useState<'leftHand' | 'rightHand' | null>(null);

  const handStateRef = useRef<ActiveHandState>(handState);
  handStateRef.current = handState;

  const cameraPresetRef = useRef<CameraPresetId>(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const showLeftRef = useRef<boolean>(showLeftHand);
  showLeftRef.current = showLeftHand;

  const showRightRef = useRef<boolean>(showRightHand);
  showRightRef.current = showRightHand;

  const showGuidesRef = useRef<boolean>(showFretboardGuides);
  showGuidesRef.current = showFretboardGuides;

  const onFretClickRef = useRef(onFretClick);
  onFretClickRef.current = onFretClick;

  const onCameraPresetChangeRef = useRef(onCameraPresetChange);
  onCameraPresetChangeRef.current = onCameraPresetChange;

  const camControlRef = useRef<{
    transitionActive: boolean;
    userOverrodeOrbit: boolean;
    trackedAnchorX: number;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    transitionActive: false,
    userOverrodeOrbit: false,
    trackedAnchorX: -2.1,
    targetPos: new THREE.Vector3(...STATIC_PRESETS.full.pos),
    targetLook: new THREE.Vector3(...STATIC_PRESETS.full.target),
  });

  useEffect(() => {
    const cc = camControlRef.current;
    cc.userOverrodeOrbit = false;
    cc.transitionActive = true;
    getPresetPose(cameraPreset, cc.trackedAnchorX, cc.targetPos, cc.targetLook);
  }, [cameraPreset]);

  // Main Three.js WebGL initialization & 60fps render loop (runs ONCE on mount!)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // --- Scene & Blender Softbox Studio HDRI ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0e0908');

    const envRT = createBlenderStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const backdropTex = createDesertBackdropTexture();
    const backdropGeom = new THREE.SphereGeometry(42, 32, 20);
    const backdropMat = new THREE.MeshBasicMaterial({
      map: backdropTex,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(backdropGeom, backdropMat));

    // Subtle drifting warm desert studio dust motes
    const dustCount = 60;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (((i * 73.1) % 100) / 100 - 0.5) * 14;
      dustPositions[i * 3 + 1] = (((i * 41.7) % 100) / 100 - 0.5) * 8;
      dustPositions[i * 3 + 2] = (((i * 29.3) % 100) / 100 - 0.5) * 6 - 1.2;
    }
    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xf4c382,
      size: 0.038,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeom, dustMat);
    scene.add(dustPoints);

    // --- Camera & OrbitControls (+Z front, +Y up) ---
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const initPos = new THREE.Vector3();
    const initLook = new THREE.Vector3();
    getPresetPose(cameraPresetRef.current, camControlRef.current.trackedAnchorX, initPos, initLook);
    camera.position.copy(initPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initLook);
    controls.enableDamping = true;
    controls.dampingFactor = 0.068;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.9;
    controls.panSpeed = 0.65;
    controls.minDistance = 1.55;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.update();

    const onControlStart = () => {
      camControlRef.current.transitionActive = false;
      camControlRef.current.userOverrodeOrbit = true;
    };
    controls.addEventListener('start', onControlStart);

    // --- Blender Cycles–Inspired 3-Point Studio Lighting + Tight Contact Shadows ---
    scene.add(new THREE.HemisphereLight(0xffebd6, 0x26150d, 0.68));

    // 1. Tight Orthographic Softbox Key DirectionalLight (~0.56mm texel contact shadows!)
    //    Casts delicate contact shadows from fingertips directly onto the rosewood fretboard & sunburst body!
    const keyLight = new THREE.DirectionalLight(0xffdfbe, 2.45);
    keyLight.position.set(2.4, 5.4, 7.8);
    keyLight.target.position.set(0.0, 0.0, 0.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -5.8;
    keyLight.shadow.camera.right = 5.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -2.8;
    keyLight.shadow.camera.near = 2.0;
    keyLight.shadow.camera.far = 16.5;
    keyLight.shadow.bias = -0.00028;
    keyLight.shadow.normalBias = 0.011;
    keyLight.shadow.radius = 2.8;
    scene.add(keyLight);
    scene.add(keyLight.target);

    // 2. Cool Slate-Blue Studio Fill Light (warm-vs-cool sculpting across knuckles & chrome)
    const fillLight = new THREE.DirectionalLight(0x70accb, 0.96);
    fillLight.position.set(-6.0, -1.2, 5.4);
    scene.add(fillLight);

    // 3. Crisp Golden Desert Rim Light highlighting skin subsurface sheen, nails & sunburst bevel
    const rimLight = new THREE.SpotLight(0xffa04a, 78, 32, Math.PI * 0.44, 0.72, 1.35);
    rimLight.position.set(-1.4, 5.0, -6.2);
    rimLight.target.position.set(0.1, 0.0, 0.0);
    scene.add(rimLight);
    scene.add(rimLight.target);

    // 4. Soft warm lower studio bounce bringing out the tobacco sunburst woodgrain & chrome bridge
    const pickupBounce = new THREE.PointLight(0xffcf94, 3.8, 11, 1.8);
    pickupBounce.position.set(2.3, -1.2, 3.1);
    scene.add(pickupBounce);

    // --- Direct Right-Handed Straight Level Vintage Electric Guitar + Skinned Hands Rig ---
    // 100% horizontally level (rotZ = 0) so neither the guitar nor the hands look sloped!
    const stageRigGroup = new THREE.Group();
    stageRigGroup.rotation.set(-0.04, 0, 0.0);
    scene.add(stageRigGroup);

    const guitar = buildElectroAcousticGuitar();
    const hands = createArticulatedHandsRig();
    stageRigGroup.add(guitar.root);
    stageRigGroup.add(hands.leftRoot);
    stageRigGroup.add(hands.rightRoot);

    const handHitTargets = hands.hitTargets;

    // --- Interactive Click-to-Zoom Hands & Click-to-Pluck Fretboard Raycasting ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const localHitPt = new THREE.Vector3();
    let pointerDownPos = { x: 0, y: 0 };

    const setPointerFromEvent = (ev: PointerEvent): boolean => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return true;
    };

    const hitHandZone = (): 'leftHand' | 'rightHand' | null => {
      const hits = raycaster.intersectObjects(handHitTargets, false);
      for (let i = 0; i < hits.length; i++) {
        const obj = hits[i].object;
        if (!obj.visible) continue;
        let visibleChain = true;
        let cur: THREE.Object3D | null = obj;
        let zone: 'leftHand' | 'rightHand' | null = null;
        while (cur) {
          if (!cur.visible) {
            visibleChain = false;
            break;
          }
          if (
            !zone &&
            (cur.userData.handZone === 'leftHand' || cur.userData.handZone === 'rightHand')
          ) {
            zone = cur.userData.handZone;
          }
          cur = cur.parent;
        }
        if (visibleChain && zone) return zone;
      }
      return null;
    };

    const hitFretboard = (): { stringNum: StringNumber; fret: number } | null => {
      const hits = raycaster.intersectObject(guitar.fretboardHitMesh, false);
      if (hits.length === 0) return null;
      localHitPt.copy(hits[0].point);
      guitar.root.worldToLocal(localHitPt);
      return worldPointToStringFret(localHitPt);
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerMove = (ev: PointerEvent) => {
      if (ev.buttons !== 0) return;
      if (!setPointerFromEvent(ev)) return;

      const handZone = hitHandZone();
      if (handZone) {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredHandZone((prev) => (prev === handZone ? prev : handZone));
        return;
      }

      setHoveredHandZone((prev) => (prev === null ? prev : null));
      const fretHit = hitFretboard();
      renderer.domElement.style.cursor = fretHit ? 'pointer' : 'grab';
    };

    const handlePointerLeave = () => {
      setHoveredHandZone(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist >= 6) return;
      if (!setPointerFromEvent(ev)) return;

      const handZone = hitHandZone();
      if (handZone) {
        const nextPreset: CameraPresetId =
          cameraPresetRef.current === handZone ? 'full' : handZone;
        onCameraPresetChangeRef.current(nextPreset);
        return;
      }

      const fretHit = hitFretboard();
      if (fretHit) {
        guitar.triggerVisualPluck(fretHit.stringNum, fretHit.fret, 0.95);
        onFretClickRef.current?.(fretHit.stringNum, fretHit.fret);
        return;
      }

      if (cameraPresetRef.current !== 'full') {
        const bodyHits = raycaster.intersectObject(guitar.root, true);
        if (bodyHits.length === 0) {
          onCameraPresetChangeRef.current('full');
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // --- ResizeObserver ---
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 240);
        const h = Math.max(Math.floor(entry.contentRect.height), 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    // --- 60fps Animation Loop (Zero React re-renders, zero per-frame allocations) ---
    let rafId = 0;
    let lastTs = performance.now();
    let elapsedTime = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsedTime += dt;

      // 1. Update Articulated Skinned Hands + Electric String Physics + Fret Guides
      const frame = hands.update(
        handStateRef.current,
        elapsedTime,
        dt,
        showLeftRef.current,
        showRightRef.current
      );
      guitar.updateStrings(frame.stringStates, elapsedTime, dt);
      guitar.updateFretGuides(frame.fretGuides, showGuidesRef.current, elapsedTime);

      // 2. Smoothly damped camera preset glide + Live Left-Hand Neck Tracking
      const cc = camControlRef.current;
      const trackAlpha = 1 - Math.exp(-4.8 * dt);
      cc.trackedAnchorX += (frame.currentAnchorX - cc.trackedAnchorX) * trackAlpha;

      const activePreset = cameraPresetRef.current;
      if (activePreset === 'leftHand' && !cc.userOverrodeOrbit) {
        getPresetPose('leftHand', cc.trackedAnchorX, cc.targetPos, cc.targetLook);
        const camAlpha = 1 - Math.exp(-5.8 * dt);
        camera.position.lerp(cc.targetPos, camAlpha);
        controls.target.lerp(cc.targetLook, camAlpha);
      } else if (cc.transitionActive) {
        const camAlpha = 1 - Math.exp(-6.2 * dt);
        camera.position.lerp(cc.targetPos, camAlpha);
        controls.target.lerp(cc.targetLook, camAlpha);
        if (
          camera.position.distanceToSquared(cc.targetPos) < 0.0004 &&
          controls.target.distanceToSquared(cc.targetLook) < 0.0004
        ) {
          camera.position.copy(cc.targetPos);
          controls.target.copy(cc.targetLook);
          cc.transitionActive = false;
        }
      }
      controls.update();

      // 3. Subtle ambient studio dust drift
      dustPoints.rotation.y = elapsedTime * 0.015;
      dustPoints.position.y = Math.sin(elapsedTime * 0.35) * 0.1;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);

      controls.dispose();
      guitar.dispose();
      hands.dispose();
      backdropGeom.dispose();
      backdropMat.dispose();
      backdropTex.dispose();
      dustGeom.dispose();
      dustMat.dispose();
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeChordLabel = handState.previewChord?.name || handState.currentChord || song.key;
  const isPreviewingChord = handState.previewChord !== null;

  const hoverCueText = hoveredHandZone
    ? cameraPreset === hoveredHandZone
      ? 'Click to return · Full Guitar'
      : `Click to zoom · ${hoveredHandZone === 'leftHand' ? 'Left Hand' : 'Right Hand'}`
    : null;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-desert-bark/70 bg-desert-obsidian shadow-[0_24px_70px_rgba(0,0,0,0.65)] select-none">
      {/* Three.js WebGL Mount Container */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Subtle inner studio edge rim */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-desert-amber/15" />

      {/* MINIMAL TOP-LEFT PILL: Active Chord + Section · Measure */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-3 rounded-xl border border-desert-bark/80 bg-desert-obsidian/75 px-3.5 py-2 backdrop-blur-md shadow-lg">
        <span
          className={`font-display text-2xl font-semibold leading-none tracking-wide ${
            isPreviewingChord ? 'text-desert-turquoise' : 'text-desert-gold'
          }`}
        >
          {activeChordLabel}
        </span>
        <span className="h-4 w-px bg-desert-bark/90" />
        <div className="flex items-center gap-1.5 text-xs text-desert-sand/90">
          <span className="font-medium text-desert-parchment">
            {isPreviewingChord ? 'Chord Preview' : handState.currentSection || 'Intro'}
          </span>
          {!isPreviewingChord && (
            <>
              <span className="text-desert-sand/40">·</span>
              <span className="font-mono text-[11px] text-desert-sand">
                M{handState.currentMeasure}
              </span>
            </>
          )}
        </div>
      </div>

      {/* SUBTLE HOVER CUE PILL WHEN HOVERING EITHER 3D HAND */}
      {hoverCueText && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full border border-desert-amber/45 bg-desert-obsidian/80 px-3.5 py-1 text-[11px] font-medium text-desert-parchment backdrop-blur-md shadow-lg">
          {hoverCueText}
        </div>
      )}

      {/* CLEAN BOTTOM-CENTER 3-BUTTON ZOOM SELECTOR */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-desert-bark/85 bg-desert-obsidian/82 p-1 backdrop-blur-md shadow-xl">
          {ZOOM_BUTTONS.map((btn) => {
            const active = cameraPreset === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onCameraPresetChange(btn.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-desert-amber to-desert-sunset text-desert-obsidian font-semibold shadow-[0_0_16px_rgba(227,135,63,0.42)]'
                    : 'text-desert-sand/85 hover:bg-desert-mahogany/80 hover:text-desert-parchment'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
        <span className="text-[10px] tracking-wide text-desert-sand/65 drop-shadow">
          Click either hand to zoom
        </span>
      </div>
    </div>
  );
};

export default GuitarStage3D;

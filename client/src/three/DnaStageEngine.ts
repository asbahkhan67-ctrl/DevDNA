import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import type { DnaRenderData, DnaRung, StageMode } from '@devdna/shared';
import { getSharpLanguageSpec } from '@/components/icons/LanguageIcon';
import type {
  HelixCameraPreset,
  HelixColorMode,
  HelixOrientation,
} from '@/store/dnaStageStore';

// Slender, airy, long-wavelength proportions matching DNA structure.mp4 (00:00, 00:06, 00:07)
const HELIX_HEIGHT = 15.2;
const BASE_RADIUS = 1.04;
const DISPLAY_RUNG_COUNT = 18;
const MAX_RUNGS = 32;
const MAX_STAR_COUNT = 600;

function createCrispDustTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.26, 'rgba(147,197,253,0.65)');
  grad.addColorStop(0.6, 'rgba(37,99,235,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface DnaStageCallbacks {
  onHoverRung: (rung: DnaRung | null) => void;
  onSelectRung: (rung: DnaRung | null) => void;
  onPerfUpdate: (fps: number, bloomActive: boolean) => void;
}

/**
 * Smoked-Glass Precision 3D DNA Engine v3 (Three.js r185.1) — Faithfully matched to `DNA structure.mp4`.
 *
 * Key visual refinements over v2:
 * - LOW-metalness (0.08) Dark Smoked Optical Glass rails & slim half-struts (eliminates metallic chrome look!)
 * - Long, graceful, open-wavelength helix (15.2 units, ~1.35 turns, 18 cleanly spaced slim rungs)
 * - Flush illuminated backbone segment micro-bands instead of clunky oversized collars
 * - Dual concentric glowing coupler rings facing across a crisp precision center air-gap
 * - True-hue Programming Language colors (or pure Molten Amber-Gold) with razor-sharp selective bloom
 * - Iconic Wide Diagonal Sweep -> Extreme Macro Coupler Dive camera presets
 */
export class DnaStageEngine {
  private container: HTMLElement;
  private callbacks: DnaStageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private timer: THREE.Timer;

  // Scene hierarchy
  private rootGroup: THREE.Group;
  private orientGroup: THREE.Group;
  private helixGroup: THREE.Group;
  private backboneMeshA: THREE.Mesh | null = null;
  private backboneMeshB: THREE.Mesh | null = null;
  private backboneMat: THREE.MeshPhysicalMaterial;

  // Slender smoked-glass & glowing coupler geometries/materials (created ONCE)
  private strutGeo: THREE.CylinderGeometry;
  private socketRimGeo: THREE.CylinderGeometry;
  private seamRingGeo: THREE.TorusGeometry;
  private couplerRingGeo: THREE.TorusGeometry;
  private couplerCoreGeo: THREE.TorusGeometry;
  private arcGeo: THREE.CylinderGeometry;
  private hitRungGeo: THREE.CylinderGeometry;

  private strutMat: THREE.MeshPhysicalMaterial;
  private socketRimMat: THREE.MeshPhysicalMaterial;
  private seamRingMat: THREE.MeshBasicMaterial;
  private couplerRingMat: THREE.MeshBasicMaterial;
  private couplerCoreMat: THREE.MeshBasicMaterial;
  private arcMat: THREE.MeshBasicMaterial;
  private hitRungMat: THREE.MeshBasicMaterial;

  // Instanced meshes (single draw call per sub-part -> locked 60fps!)
  private strutLeftMesh: THREE.InstancedMesh;
  private strutRightMesh: THREE.InstancedMesh;
  private socketRimLeftMesh: THREE.InstancedMesh;
  private socketRimRightMesh: THREE.InstancedMesh;
  private seamRingAMesh: THREE.InstancedMesh;
  private seamRingBMesh: THREE.InstancedMesh;
  private couplerRingLeftMesh: THREE.InstancedMesh;
  private couplerRingRightMesh: THREE.InstancedMesh;
  private couplerCoreLeftMesh: THREE.InstancedMesh;
  private couplerCoreRightMesh: THREE.InstancedMesh;
  private arcMesh: THREE.InstancedMesh;
  private hitRungMesh: THREE.InstancedMesh;

  // Selection focus reticle
  private selectionRing: THREE.Mesh;
  private selectionRingMat: THREE.MeshBasicMaterial;

  // Ultra-subtle ambient micro-dust (keeps dark navy void deep and clean)
  private particleTex: THREE.CanvasTexture;
  private starsGeo: THREE.BufferGeometry;
  private starsMat: THREE.PointsMaterial;
  private starsPoints: THREE.Points;

  // Studio glass rim lights
  private keyLight: THREE.DirectionalLight;
  private sapphireRimLight: THREE.DirectionalLight;
  private lowerSapphireLight: THREE.DirectionalLight;
  private warmBounceLight: THREE.PointLight;

  // Raycasting
  private raycaster: THREE.Raycaster;
  private pointerNdc: THREE.Vector2;
  private pointerInside = false;
  private pointerDownPos = new THREE.Vector2();
  private hoveredIndex = -1;
  private hoverMissTimer = 0;
  private selectedIndex = -1;

  // State & GSAP scalars
  private genome: DnaRenderData;
  private displayRungs: DnaRung[] = [];
  private filterLanguage: string | null = null;
  private mode: StageMode = 'hero';
  private colorMode: HelixColorMode = 'language';
  private orientation: HelixOrientation = 'diagonal';
  private animState = {
    explode: 0,
    spinBoost: 0,
    tiltZ: -1.16, // Graceful wide diagonal sweep matching DNA structure.mp4 00:00 / 00:07
    tiltX: 0.14,
  };
  private reducedMotion = false;
  private bloomEnabled = true;
  private frameCounter = 0;
  private fpsAccum = 0;
  private lowFpsStrikes = 0;
  private disposed = false;

  // Scratch math objects
  private dummyObj = new THREE.Object3D();
  private tmpMid = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();
  private tmpNegDir = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpZAxis = new THREE.Vector3(0, 0, 1);
  private tmpQuatY = new THREE.Quaternion();
  private tmpQuatNegY = new THREE.Quaternion();
  private tmpQuatZ = new THREE.Quaternion();
  private tmpColor = new THREE.Color();
  private dimColor = new THREE.Color('#0c172b');
  private moltenGold = new THREE.Color('#ff9d1c');
  private moltenCore = new THREE.Color('#ffe08a');
  private seamGold = new THREE.Color('#ff9a1f');
  private rungCenters: THREE.Vector3[] = [];
  private rungDirs: THREE.Vector3[] = [];

  // Cleanup handles
  private ro: ResizeObserver;
  private motionMq: MediaQueryList;
  private activeTweens: gsap.core.Tween[] = [];
  private cameraTweens: gsap.core.Tween[] = [];

  constructor(
    container: HTMLElement,
    initialGenome: DnaRenderData,
    callbacks: DnaStageCallbacks,
    initialOptions?: { colorMode?: HelixColorMode; orientation?: HelixOrientation },
  ) {
    this.container = container;
    this.genome = initialGenome;
    this.callbacks = callbacks;
    if (initialOptions?.colorMode) this.colorMode = initialOptions.colorMode;
    if (initialOptions?.orientation) {
      this.orientation = initialOptions.orientation;
      this.animState.tiltZ = initialOptions.orientation === 'diagonal' ? -1.16 : 0;
      this.animState.tiltX = initialOptions.orientation === 'diagonal' ? 0.14 : 0;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D Smoked-Glass Developer DNA Double Helix. Drag to orbit or click any glowing coupler ring to dive into macro close-up.',
    );
    container.appendChild(this.renderer.domElement);

    // 2. Scene + Subtle Low-Intensity Studio Reflection Map (smoked glass, NEVER chrome gray!)
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030916, 0.018);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();

    // 3. Camera + OrbitControls (cinematic 38° lens, allows extreme macro close-up to 0.85!)
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.06, 120);
    this.camera.position.set(0.0, 0.2, 7.6);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.058;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.85;
    this.controls.maxDistance = 16;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.addEventListener('start', this.onControlsStart);

    // 4. Glass-Sculpting Studio Lights (Electric Sapphire Edge Highlights on Deep Midnight Glass!)
    const ambient = new THREE.AmbientLight(0x1e3a8a, 0.22);
    this.scene.add(ambient);

    // Soft cool top specular streak (restrained so glass stays deep smoked ink-obsidian!)
    this.keyLight = new THREE.DirectionalLight(0xe0f2fe, 0.46);
    this.keyLight.position.set(5, 8, 7);
    this.scene.add(this.keyLight);

    // Iconic electric cobalt-blue refraction streak along the dark glass tubes (DNA structure.mp4 00:01 & 00:06!)
    this.sapphireRimLight = new THREE.DirectionalLight(0x1d7bff, 4.6);
    this.sapphireRimLight.position.set(-7.5, 4.8, -3.2);
    this.scene.add(this.sapphireRimLight);

    this.lowerSapphireLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    this.lowerSapphireLight.position.set(6.5, -5.5, -4.5);
    this.scene.add(this.lowerSapphireLight);

    // Gentle warm amber inner glow bounce
    this.warmBounceLight = new THREE.PointLight(0xff921c, 1.35, 16);
    this.warmBounceLight.position.set(2.2, -1.6, 3.8);
    this.scene.add(this.warmBounceLight);

    // 5. Surgical Selective Bloom (ONLY HDR glowing coupler rings + flush seam bands glow!)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.38,
      0.24,
      0.92,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 6. Scene Hierarchy (slight upward lift keeps bottom-left editorial Hero typography crisp!)
    this.rootGroup = new THREE.Group();
    this.orientGroup = new THREE.Group();
    this.orientGroup.position.y = this.orientation === 'diagonal' ? 0.55 : 0;
    this.orientGroup.rotation.z = this.animState.tiltZ;
    this.orientGroup.rotation.x = this.animState.tiltX;
    this.helixGroup = new THREE.Group();
    this.orientGroup.add(this.helixGroup);
    this.rootGroup.add(this.orientGroup);
    this.scene.add(this.rootGroup);

    // 7. Silky Smoked-Obsidian Optical Glass Material (deep dark ink-glass, sapphire specular rim!)
    this.backboneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#030816'),
      metalness: 0.06,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.52,
      reflectivity: 0.95,
      transparent: true,
      opacity: 0.95,
      envMapIntensity: 0.24,
    });

    // 8. Ultra-Sleek Slender Geometries (ZERO clunky collars or fat pipes!)
    // Slender smoked-glass half-rod tapering gracefully toward the glowing center socket
    this.strutGeo = new THREE.CylinderGeometry(0.027, 0.034, 1.0, 20);
    // Subtle dark smoked-glass socket lip right at the air-gap
    this.socketRimGeo = new THREE.CylinderGeometry(0.045, 0.038, 0.044, 24);
    // Flush luminous seam micro-bands integrated smoothly into the glass backbone (DNA structure.mp4 00:00, 00:06!)
    this.seamRingGeo = new THREE.TorusGeometry(0.0565, 0.0068, 12, 28);
    // Dual concentric glowing coupler rings facing across the tiny precision air-gap (00:03-00:04!)
    this.couplerRingGeo = new THREE.TorusGeometry(0.037, 0.0082, 14, 32);
    this.couplerCoreGeo = new THREE.TorusGeometry(0.019, 0.0046, 10, 24);
    // Hairline plasma contact filament across the center gap on hover/selection
    this.arcGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 1.0, 8);
    // Generous invisible full-span hit-proxy cylinder for effortless hover & click
    this.hitRungGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.0, 8);

    // Matching low-metalness dark smoked optical glass for rods & socket rims
    this.strutMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#040a19'),
      metalness: 0.08,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.5,
      reflectivity: 0.94,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 0.26,
    });

    this.socketRimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#091326'),
      metalness: 0.14,
      roughness: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.34,
    });

    // Pure HDR emissive materials (toneMapped: false => surgical glow ONLY on rings!)
    this.seamRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });

    this.couplerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });

    this.couplerCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });

    this.arcMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    });

    this.hitRungMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    this.strutLeftMesh = new THREE.InstancedMesh(this.strutGeo, this.strutMat, MAX_RUNGS);
    this.strutRightMesh = new THREE.InstancedMesh(this.strutGeo, this.strutMat, MAX_RUNGS);
    this.socketRimLeftMesh = new THREE.InstancedMesh(this.socketRimGeo, this.socketRimMat, MAX_RUNGS);
    this.socketRimRightMesh = new THREE.InstancedMesh(this.socketRimGeo, this.socketRimMat, MAX_RUNGS);
    this.seamRingAMesh = new THREE.InstancedMesh(this.seamRingGeo, this.seamRingMat, MAX_RUNGS);
    this.seamRingBMesh = new THREE.InstancedMesh(this.seamRingGeo, this.seamRingMat, MAX_RUNGS);
    this.couplerRingLeftMesh = new THREE.InstancedMesh(this.couplerRingGeo, this.couplerRingMat, MAX_RUNGS);
    this.couplerRingRightMesh = new THREE.InstancedMesh(this.couplerRingGeo, this.couplerRingMat, MAX_RUNGS);
    this.couplerCoreLeftMesh = new THREE.InstancedMesh(this.couplerCoreGeo, this.couplerCoreMat, MAX_RUNGS);
    this.couplerCoreRightMesh = new THREE.InstancedMesh(this.couplerCoreGeo, this.couplerCoreMat, MAX_RUNGS);
    this.arcMesh = new THREE.InstancedMesh(this.arcGeo, this.arcMat, MAX_RUNGS);
    this.hitRungMesh = new THREE.InstancedMesh(this.hitRungGeo, this.hitRungMat, MAX_RUNGS);

    const allInstanced = [
      this.strutLeftMesh,
      this.strutRightMesh,
      this.socketRimLeftMesh,
      this.socketRimRightMesh,
      this.seamRingAMesh,
      this.seamRingBMesh,
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.arcMesh,
      this.hitRungMesh,
    ];
    allInstanced.forEach((m) => {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
    });

    this.helixGroup.add(...allInstanced);

    // 9. Hairline Selection Focus Reticle
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xffa629,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.0055, 12, 48),
      this.selectionRingMat,
    );
    this.selectionRing.visible = false;
    this.helixGroup.add(this.selectionRing);

    // 10. Minimal Deep-Space Dust
    this.particleTex = createCrispDustTexture();
    this.starsGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_STAR_COUNT * 3);
    const colors = new Float32Array(MAX_STAR_COUNT * 3);
    this.starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starsMat = new THREE.PointsMaterial({
      size: 0.065,
      map: this.particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starsPoints = new THREE.Points(this.starsGeo, this.starsMat);
    this.rootGroup.add(this.starsPoints);

    // 11. Raycaster & Timer
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2(-9, -9);
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    // 12. Reduced Motion Listener
    this.motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.motionMq.matches;
    this.motionMq.addEventListener('change', this.onMotionChange);

    // 13. Events & ResizeObserver
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.renderer.domElement.addEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.ro = new ResizeObserver(this.onResize);
    this.ro.observe(this.container);

    this.applyGenomeGeometry(initialGenome, false);
    this.renderer.setAnimationLoop(this.animate);
  }

  /** Samples an airy, cleanly spaced set of up to 18 unique rungs across the helix. */
  private sampleCleanRungs(genome: DnaRenderData): DnaRung[] {
    const src = genome.rungs;
    if (src.length === 0) return [];
    if (src.length <= DISPLAY_RUNG_COUNT) {
      return src.map((base, i) => ({
        ...base,
        normalizedY:
          src.length === 1 ? 0.5 : 0.04 + (i / (src.length - 1)) * 0.92,
      }));
    }
    const picked: DnaRung[] = [];
    for (let i = 0; i < DISPLAY_RUNG_COUNT; i++) {
      const idx = Math.round((i / (DISPLAY_RUNG_COUNT - 1)) * (src.length - 1));
      const base = src[idx];
      picked.push({
        ...base,
        normalizedY: 0.04 + (i / (DISPLAY_RUNG_COUNT - 1)) * 0.92,
      });
    }
    return picked;
  }

  private getEffectiveTwist(): number {
    // Long, open, graceful sine wave (~1.35 turns across 15.2 units, matching DNA structure.mp4)
    return 1.32 + Math.max(-0.2, Math.min(0.25, (this.genome.twistRate - 2.1) * 0.14));
  }

  private getRungEmissiveColor(rung: DnaRung, target: THREE.Color): THREE.Color {
    if (this.colorMode === 'molten') {
      return target.copy(this.moltenGold);
    }
    const spec = getSharpLanguageSpec(rung.language);
    return target.set(spec.color);
  }

  private onMotionChange = (e: MediaQueryListEvent) => {
    this.reducedMotion = e.matches;
  };

  private onControlsStart = () => {
    this.cameraTweens.forEach((t) => t.kill());
    this.cameraTweens = [];
  };

  private onVisibilityChange = () => {
    if (this.disposed) return;
    if (document.hidden) {
      this.renderer.setAnimationLoop(null);
    } else {
      this.renderer.setAnimationLoop(this.animate);
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 240);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerInside = true;
  };

  private onPointerLeave = () => {
    this.pointerInside = false;
    this.pointerNdc.set(-9, -9);
    if (this.hoveredIndex !== -1) {
      this.hoveredIndex = -1;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverRung(null);
      this.updateRungInstances();
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 7) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.hitRungMesh, false);

    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      const idx = hits[0].instanceId;
      const rung = this.displayRungs[idx];
      if (rung) {
        this.focusDisplayIndex(idx, true);
        return;
      }
    }

    if (this.selectedIndex !== -1) {
      this.clearSelection(true);
    }
  };

  public setMode(mode: StageMode) {
    this.mode = mode;
    if (this.selectedIndex !== -1) return;
    const targetPos =
      mode === 'dashboard'
        ? { x: 0.2, y: 0.2, z: 9.2 }
        : mode === 'sequencing' || mode === 'scanner'
          ? { x: 0, y: -2.0, z: 4.5 }
          : { x: 0.0, y: 0.2, z: 7.6 };

    this.trackCameraTween(
      gsap.to(this.camera.position, {
        ...targetPos,
        duration: this.reducedMotion ? 0.05 : 1.0,
        ease: 'expo.inOut',
      }),
    );
  }

  public setColorMode(mode: HelixColorMode) {
    if (this.colorMode === mode) return;
    this.colorMode = mode;
    this.updateRungInstances();
  }

  public setOrientation(orientation: HelixOrientation) {
    if (this.orientation === orientation) return;
    this.orientation = orientation;
    const targetZ = orientation === 'diagonal' ? -1.16 : 0;
    const targetX = orientation === 'diagonal' ? 0.14 : 0;
    const targetCamZ = orientation === 'diagonal' ? 7.6 : 11.2;

    this.trackTween(
      gsap.to(this.animState, {
        tiltZ: targetZ,
        tiltX: targetX,
        duration: this.reducedMotion ? 0.05 : 0.95,
        ease: 'expo.inOut',
        onUpdate: () => {
          this.orientGroup.rotation.z = this.animState.tiltZ;
          this.orientGroup.rotation.x = this.animState.tiltX;
          this.orientGroup.position.y = orientation === 'diagonal' ? 0.55 : 0;
        },
      }),
    );

    if (this.selectedIndex === -1) {
      this.trackCameraTween(
        gsap.to(this.camera.position, {
          x: 0,
          y: 0.2,
          z: targetCamZ,
          duration: this.reducedMotion ? 0.05 : 0.95,
          ease: 'expo.inOut',
        }),
      );
    }
  }

  /**
   * Triggers choreographed DNA structure.mp4 camera chapters:
   * - 'wide': sweeping edge-to-edge diagonal strand (00:00 / 00:07)
   * - 'macro': extreme close-up dive straight onto the center glowing coupler ring (00:03-00:04)
   * - 'vertical': tall architectural strand view
   */
  public applyCameraPreset(preset: HelixCameraPreset) {
    if (preset === 'macro') {
      const centerIdx = Math.floor(this.displayRungs.length / 2);
      this.focusDisplayIndex(centerIdx, true);
      return;
    }

    this.selectedIndex = -1;
    this.callbacks.onSelectRung(null);
    this.selectionRing.visible = false;
    this.selectionRingMat.opacity = 0;
    this.updateRungInstances();

    const isVertical = preset === 'vertical';
    this.orientation = isVertical ? 'vertical' : 'diagonal';
    const targetZ = isVertical ? 0 : -1.16;
    const targetX = isVertical ? 0 : 0.14;

    this.trackTween(
      gsap.to(this.animState, {
        tiltZ: targetZ,
        tiltX: targetX,
        duration: this.reducedMotion ? 0.05 : 1.0,
        ease: 'expo.inOut',
        onUpdate: () => {
          this.orientGroup.rotation.z = this.animState.tiltZ;
          this.orientGroup.rotation.x = this.animState.tiltX;
        },
      }),
    );

    this.trackCameraTween(
      gsap.to(this.camera.position, {
        x: 0,
        y: 0.2,
        z: isVertical ? 11.2 : 7.6,
        duration: this.reducedMotion ? 0.05 : 1.0,
        ease: 'expo.inOut',
      }),
    );
    this.trackCameraTween(
      gsap.to(this.controls.target, {
        x: 0,
        y: 0,
        z: 0,
        duration: this.reducedMotion ? 0.05 : 1.0,
        ease: 'expo.inOut',
      }),
    );
  }

  public setGenome(genome: DnaRenderData, animateMorph = true) {
    this.genome = genome;
    this.selectedIndex = -1;
    this.hoveredIndex = -1;
    this.filterLanguage = null;
    this.selectionRing.visible = false;
    this.applyGenomeGeometry(genome, animateMorph);
  }

  public setFilterLanguage(language: string | null) {
    this.filterLanguage = language;
    this.updateRungInstances();
  }

  public setExploded(exploded: boolean) {
    this.trackTween(
      gsap.to(this.animState, {
        explode: exploded ? 1 : 0,
        duration: this.reducedMotion ? 0.05 : 0.85,
        ease: 'expo.inOut',
        onUpdate: () => {
          this.rebuildBackboneCurves();
          this.updateRungInstances();
        },
      }),
    );
  }

  public focusRung(rung: DnaRung, notify = false) {
    const idx = this.displayRungs.findIndex((r) => r.id === rung.id);
    this.focusDisplayIndex(idx !== -1 ? idx : Math.floor(this.displayRungs.length / 2), notify);
  }

  /**
   * Extreme Macro Dive directly onto the dual concentric glowing coupler rings
   * (exact cinema framing of DNA structure.mp4 00:03-00:04).
   */
  private focusDisplayIndex(displayIdx: number, notify: boolean) {
    const rung = this.displayRungs[displayIdx];
    if (!rung) return;

    this.selectedIndex = displayIdx;
    if (notify) this.callbacks.onSelectRung(rung);
    this.updateRungInstances();

    const localCenter = this.rungCenters[displayIdx];
    const localDir = this.rungDirs[displayIdx];
    if (!localCenter || !localDir) return;

    this.rootGroup.updateMatrixWorld(true);
    const worldCenter = localCenter.clone().applyMatrix4(this.helixGroup.matrixWorld);
    const worldDir = localDir
      .clone()
      .transformDirection(this.helixGroup.matrixWorld)
      .normalize();

    const up = new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(worldDir, up);
    if (perp.lengthSq() < 0.01) perp.set(0, 0, 1);
    perp.normalize();
    if (perp.z < 0) perp.negate();

    // Tight cinema macro lens (~1.25 units from glowing circular socket!)
    const targetCamPos = worldCenter
      .clone()
      .addScaledVector(perp, 1.18)
      .addScaledVector(worldDir, 0.56)
      .add(new THREE.Vector3(0, 0.16, 0.35));

    const sharpColor = this.getRungEmissiveColor(rung, new THREE.Color());
    this.selectionRing.visible = true;
    this.selectionRing.position.copy(localCenter);
    this.selectionRing.quaternion.setFromUnitVectors(this.tmpZAxis, localDir);
    this.selectionRingMat.color.copy(sharpColor).multiplyScalar(1.5);

    this.trackTween(
      gsap.to(this.selectionRingMat, {
        opacity: 0.85,
        duration: 0.35,
        ease: 'power2.out',
      }),
    );
    this.trackCameraTween(
      gsap.to(this.camera.position, {
        x: targetCamPos.x,
        y: targetCamPos.y,
        z: targetCamPos.z,
        duration: this.reducedMotion ? 0.05 : 1.05,
        ease: 'expo.inOut',
      }),
    );
    this.trackCameraTween(
      gsap.to(this.controls.target, {
        x: worldCenter.x,
        y: worldCenter.y,
        z: worldCenter.z,
        duration: this.reducedMotion ? 0.05 : 1.05,
        ease: 'expo.inOut',
      }),
    );
  }

  public clearSelection(notify = false) {
    this.selectedIndex = -1;
    if (notify) this.callbacks.onSelectRung(null);
    this.updateRungInstances();
    this.trackTween(
      gsap.to(this.selectionRingMat, {
        opacity: 0,
        duration: 0.25,
        onComplete: () => {
          this.selectionRing.visible = false;
        },
      }),
    );
    const camZ = this.orientation === 'diagonal' ? 7.6 : 11.2;
    this.trackCameraTween(
      gsap.to(this.camera.position, {
        x: 0,
        y: 0.2,
        z: camZ,
        duration: this.reducedMotion ? 0.05 : 0.9,
        ease: 'expo.inOut',
      }),
    );
    this.trackCameraTween(
      gsap.to(this.controls.target, {
        x: 0,
        y: 0,
        z: 0,
        duration: this.reducedMotion ? 0.05 : 0.9,
        ease: 'expo.inOut',
      }),
    );
  }

  private trackTween(tween: gsap.core.Tween) {
    this.activeTweens.push(tween);
    if (this.activeTweens.length > 28) {
      this.activeTweens = this.activeTweens.filter((t) => t.isActive());
    }
  }

  private trackCameraTween(tween: gsap.core.Tween) {
    this.cameraTweens.push(tween);
    this.trackTween(tween);
    if (this.cameraTweens.length > 10) {
      this.cameraTweens = this.cameraTweens.filter((t) => t.isActive());
    }
  }

  private applyGenomeGeometry(genome: DnaRenderData, animateMorph: boolean) {
    this.displayRungs = this.sampleCleanRungs(genome);
    this.rebuildBackboneCurves();
    this.updateRungInstances();
    this.rebuildStarfield(genome);

    if (animateMorph && !this.reducedMotion) {
      this.animState.spinBoost = 2.6;
      this.trackTween(
        gsap.to(this.animState, {
          spinBoost: 0,
          duration: 1.05,
          ease: 'expo.out',
        }),
      );
    }
  }

  private getStrandPoint(normalizedY: number, strandIndex: 0 | 1): THREE.Vector3 {
    const y = (normalizedY - 0.5) * HELIX_HEIGHT;
    const phase = (this.genome.seed % 360) * (Math.PI / 180);
    const angle =
      normalizedY * Math.PI * 2 * this.getEffectiveTwist() + phase + strandIndex * Math.PI;
    const explodeOffset = this.animState.explode * 0.78;
    const r = BASE_RADIUS + explodeOffset;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  }

  private rebuildBackboneCurves() {
    if (this.backboneMeshA) {
      this.helixGroup.remove(this.backboneMeshA);
      this.backboneMeshA.geometry.dispose();
    }
    if (this.backboneMeshB) {
      this.helixGroup.remove(this.backboneMeshB);
      this.backboneMeshB.geometry.dispose();
    }

    const sampleCount = 96;
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      ptsA.push(this.getStrandPoint(t, 0));
      ptsB.push(this.getStrandPoint(t, 1));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    // Sleek slender dark smoked-glass rails (radius 0.056 -> ultra-refined, zero chunkiness!)
    const tubeGeoA = new THREE.TubeGeometry(curveA, 200, 0.056, 22, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 200, 0.056, 22, false);

    this.backboneMeshA = new THREE.Mesh(tubeGeoA, this.backboneMat);
    this.backboneMeshB = new THREE.Mesh(tubeGeoB, this.backboneMat);
    this.helixGroup.add(this.backboneMeshA, this.backboneMeshB);
  }

  private updateRungInstances() {
    const rungs = this.displayRungs;
    const count = rungs.length;

    this.strutLeftMesh.count = count;
    this.strutRightMesh.count = count;
    this.socketRimLeftMesh.count = count;
    this.socketRimRightMesh.count = count;
    this.seamRingAMesh.count = count;
    this.seamRingBMesh.count = count;
    this.couplerRingLeftMesh.count = count;
    this.couplerRingRightMesh.count = count;
    this.couplerCoreLeftMesh.count = count;
    this.couplerCoreRightMesh.count = count;
    this.arcMesh.count = count;
    this.hitRungMesh.count = count;

    this.rungCenters = [];
    this.rungDirs = [];

    for (let i = 0; i < count; i++) {
      const rung = rungs[i];
      const pA = this.getStrandPoint(rung.normalizedY, 0);
      const pB = this.getStrandPoint(rung.normalizedY, 1);
      this.tmpMid.copy(pA).add(pB).multiplyScalar(0.5);

      this.tmpDir.copy(pB).sub(pA);
      const fullDist = this.tmpDir.length();
      this.tmpDir.normalize();
      this.tmpNegDir.copy(this.tmpDir).negate();

      this.rungCenters.push(this.tmpMid.clone());
      this.rungDirs.push(this.tmpDir.clone());

      const isHovered = this.hoveredIndex === i;
      const isSelected = this.selectedIndex === i;
      const isFilteredOut =
        this.filterLanguage !== null && rung.language !== this.filterLanguage;
      const isDimmedBySelection = this.selectedIndex !== -1 && !isSelected;

      this.tmpQuatY.setFromUnitVectors(this.tmpUp, this.tmpDir);
      this.tmpQuatNegY.setFromUnitVectors(this.tmpUp, this.tmpNegDir);
      this.tmpQuatZ.setFromUnitVectors(this.tmpZAxis, this.tmpDir);

      // Delicate precision air-gap that separates smoothly on hover/click (detaching gene feel!)
      const popGap = isSelected ? 0.085 : isHovered ? 0.048 : 0;
      const centerHalfGap = 0.056 + popGap + this.animState.explode * 0.36;
      const anchorInset = 0.052;
      const rimLen = 0.044;
      const halfSpan = Math.max(0.2, fullDist * 0.5 - centerHalfGap - anchorInset);
      const rodLen = Math.max(0.14, halfSpan - rimLen * 0.5);

      const radialScale = isSelected ? 1.18 : isHovered ? 1.1 : isFilteredOut ? 0.88 : 1.0;

      // 1. Sleek Smoked-Glass Half-Struts (Left & Right)
      const leftRodCenter = pA.clone().addScaledVector(this.tmpDir, anchorInset + rodLen * 0.5);
      this.dummyObj.position.copy(leftRodCenter);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(radialScale, rodLen, radialScale);
      this.dummyObj.updateMatrix();
      this.strutLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      const rightRodCenter = pB.clone().addScaledVector(this.tmpDir, -(anchorInset + rodLen * 0.5));
      this.dummyObj.position.copy(rightRodCenter);
      this.dummyObj.quaternion.copy(this.tmpQuatNegY);
      this.dummyObj.scale.set(radialScale, rodLen, radialScale);
      this.dummyObj.updateMatrix();
      this.strutRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 2. Slim Optical Socket Rims framing the glowing coupler rings
      const leftFace = this.tmpMid.clone().addScaledVector(this.tmpDir, -centerHalfGap);
      const rightFace = this.tmpMid.clone().addScaledVector(this.tmpDir, centerHalfGap);

      this.dummyObj.position.copy(leftFace).addScaledVector(this.tmpDir, -rimLen * 0.48);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(radialScale, 1, radialScale);
      this.dummyObj.updateMatrix();
      this.socketRimLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.copy(rightFace).addScaledVector(this.tmpDir, rimLen * 0.48);
      this.dummyObj.quaternion.copy(this.tmpQuatNegY);
      this.dummyObj.scale.set(radialScale, 1, radialScale);
      this.dummyObj.updateMatrix();
      this.socketRimRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 3. Flush Illuminated Backbone Segment Seam Bands (positioned cleanly halfway between rungs on rails!)
      const seamT = Math.min(0.98, rung.normalizedY + 0.025);
      const seamPosA = this.getStrandPoint(seamT, 0);
      const seamNextA = this.getStrandPoint(Math.min(1, seamT + 0.012), 0);
      const tanA = seamNextA.sub(seamPosA).normalize();
      this.dummyObj.position.copy(seamPosA);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpZAxis, tanA);
      this.dummyObj.scale.setScalar(1);
      this.dummyObj.updateMatrix();
      this.seamRingAMesh.setMatrixAt(i, this.dummyObj.matrix);

      const seamPosB = this.getStrandPoint(seamT, 1);
      const seamNextB = this.getStrandPoint(Math.min(1, seamT + 0.012), 1);
      const tanB = seamNextB.sub(seamPosB).normalize();
      this.dummyObj.position.copy(seamPosB);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpZAxis, tanB);
      this.dummyObj.scale.setScalar(1);
      this.dummyObj.updateMatrix();
      this.seamRingBMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 4. Dual Concentric Glowing Coupler Rings (exact DNA structure.mp4 00:03-00:04 socket!)
      this.dummyObj.position.copy(leftFace).addScaledVector(this.tmpDir, -0.004);
      this.dummyObj.quaternion.copy(this.tmpQuatZ);
      this.dummyObj.scale.setScalar(radialScale);
      this.dummyObj.updateMatrix();
      this.couplerRingLeftMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.couplerCoreLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.copy(rightFace).addScaledVector(this.tmpDir, 0.004);
      this.dummyObj.quaternion.copy(this.tmpQuatZ);
      this.dummyObj.scale.setScalar(radialScale);
      this.dummyObj.updateMatrix();
      this.couplerRingRightMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.couplerCoreRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 5. Hairline Contact Energy Spark on hover/click
      const showArc = (isSelected || isHovered) && !isFilteredOut && !isDimmedBySelection;
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(
        showArc ? 1.2 : 0.0001,
        showArc ? centerHalfGap * 1.7 : 0.0001,
        showArc ? 1.2 : 0.0001,
      );
      this.dummyObj.updateMatrix();
      this.arcMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 6. Invisible Full-Span Hit-Proxy Cylinder
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(1, fullDist, 1);
      this.dummyObj.updateMatrix();
      this.hitRungMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 7. Crisp True-Hue Coupler Colors + Subtle Warm Backbone Seam Glow
      this.getRungEmissiveColor(rung, this.tmpColor);
      const coreColor = this.tmpColor
        .clone()
        .lerp(this.colorMode === 'molten' ? this.moltenCore : new THREE.Color('#ffffff'), 0.42);
      const seamCol =
        this.colorMode === 'molten'
          ? this.seamGold.clone()
          : this.tmpColor.clone().lerp(this.seamGold, 0.45);

      if (isFilteredOut || isDimmedBySelection) {
        this.tmpColor.lerp(this.dimColor, 0.9);
        coreColor.lerp(this.dimColor, 0.92);
        seamCol.lerp(this.dimColor, 0.9);
      } else {
        const hdr = isSelected ? 1.85 : isHovered ? 1.6 : 1.38;
        this.tmpColor.multiplyScalar(hdr);
        coreColor.multiplyScalar(hdr * 1.1);
        seamCol.multiplyScalar(1.12);
      }

      this.couplerRingLeftMesh.setColorAt(i, this.tmpColor);
      this.couplerRingRightMesh.setColorAt(i, this.tmpColor);
      this.couplerCoreLeftMesh.setColorAt(i, coreColor);
      this.couplerCoreRightMesh.setColorAt(i, coreColor);
      this.seamRingAMesh.setColorAt(i, seamCol);
      this.seamRingBMesh.setColorAt(i, seamCol);
      this.arcMesh.setColorAt(i, coreColor);
    }

    const allMeshes = [
      this.strutLeftMesh,
      this.strutRightMesh,
      this.socketRimLeftMesh,
      this.socketRimRightMesh,
      this.seamRingAMesh,
      this.seamRingBMesh,
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.arcMesh,
      this.hitRungMesh,
    ];
    allMeshes.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });

    this.hitRungMesh.computeBoundingSphere();
    this.hitRungMesh.computeBoundingBox();

    const colored = [
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.seamRingAMesh,
      this.seamRingBMesh,
      this.arcMesh,
    ];
    colored.forEach((m) => {
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }

  private rebuildStarfield(genome: DnaRenderData) {
    const activeCount = Math.round(180 + genome.starfieldDensity * (MAX_STAR_COUNT - 180));
    const posArr = this.starsGeo.attributes.position.array as Float32Array;
    const colArr = this.starsGeo.attributes.color.array as Float32Array;

    const palette = [
      new THREE.Color('#60a5fa'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#e2e8f0'),
      new THREE.Color('#fbbf24'),
    ];

    let s = genome.seed + 1337;
    const rand = () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < MAX_STAR_COUNT; i++) {
      const i3 = i * 3;
      if (i >= activeCount) {
        posArr[i3] = 0;
        posArr[i3 + 1] = 0;
        posArr[i3 + 2] = -999;
        continue;
      }
      const radius = 4.6 + rand() * 14;
      const theta = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 16;
      posArr[i3] = Math.cos(theta) * radius;
      posArr[i3 + 1] = y;
      posArr[i3 + 2] = Math.sin(theta) * radius;

      const c = palette[Math.floor(rand() * palette.length)];
      colArr[i3] = c.r;
      colArr[i3 + 1] = c.g;
      colArr[i3 + 2] = c.b;
    }

    this.starsGeo.setDrawRange(0, activeCount);
    this.starsGeo.attributes.position.needsUpdate = true;
    this.starsGeo.attributes.color.needsUpdate = true;
  }

  private animate = (timestamp: number) => {
    if (this.disposed) return;

    this.timer.update(timestamp);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const elapsed = this.timer.getElapsed();

    if (!this.reducedMotion) {
      const baseSpin =
        this.selectedIndex !== -1 ? 0 : this.mode === 'sequencing' ? 1.15 : 0.22;
      this.helixGroup.rotation.y += dt * (baseSpin + this.animState.spinBoost);
      this.helixGroup.position.y = Math.sin(elapsed * 0.65) * 0.08;

      const targetRotX = this.pointerInside ? this.pointerNdc.y * 0.055 : 0;
      const targetRotY = this.pointerInside ? this.pointerNdc.x * 0.07 : 0;
      this.rootGroup.rotation.x += (targetRotX - this.rootGroup.rotation.x) * 0.05;
      this.rootGroup.rotation.y += (targetRotY - this.rootGroup.rotation.y) * 0.05;

      this.starsPoints.rotation.y -= dt * 0.02;

      if (this.selectionRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 3.8) * 0.055;
        this.selectionRing.scale.setScalar(pulse);
      }
    }

    if (this.pointerInside) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObject(this.hitRungMesh, false);
      const hitIdx = hits.length > 0 && hits[0].instanceId !== undefined ? hits[0].instanceId : -1;
      if (hitIdx !== -1) {
        this.hoverMissTimer = 0;
        if (hitIdx !== this.hoveredIndex) {
          this.hoveredIndex = hitIdx;
          this.renderer.domElement.style.cursor = 'pointer';
          this.callbacks.onHoverRung(this.displayRungs[hitIdx] ?? null);
          this.updateRungInstances();
        }
      } else if (this.hoveredIndex !== -1) {
        // Brief grace window prevents flicker as a gently rotating rung passes under a stationary cursor
        this.hoverMissTimer += dt;
        if (this.hoverMissTimer >= 0.14) {
          this.hoverMissTimer = 0;
          this.hoveredIndex = -1;
          this.renderer.domElement.style.cursor = 'grab';
          this.callbacks.onHoverRung(null);
          this.updateRungInstances();
        }
      }
    }

    this.controls.update();

    if (this.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.frameCounter++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 1.0) {
      const currentFps = Math.round(this.frameCounter / this.fpsAccum);
      this.frameCounter = 0;
      this.fpsAccum = 0;

      if (currentFps < 34 && this.bloomEnabled) {
        this.lowFpsStrikes++;
        if (this.lowFpsStrikes >= 3) {
          this.bloomEnabled = false;
        }
      } else {
        this.lowFpsStrikes = 0;
      }
      this.callbacks.onPerfUpdate(currentFps, this.bloomEnabled);
    }
  };

  public dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.activeTweens.forEach((t) => t.kill());
    this.activeTweens = [];
    this.cameraTweens = [];

    this.controls.removeEventListener('start', this.onControlsStart);
    this.ro.disconnect();
    this.motionMq.removeEventListener('change', this.onMotionChange);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);

    this.controls.dispose();
    this.composer.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();

    this.backboneMeshA?.geometry.dispose();
    this.backboneMeshB?.geometry.dispose();
    this.backboneMat.dispose();

    this.strutGeo.dispose();
    this.socketRimGeo.dispose();
    this.seamRingGeo.dispose();
    this.couplerRingGeo.dispose();
    this.couplerCoreGeo.dispose();
    this.arcGeo.dispose();
    this.hitRungGeo.dispose();

    this.strutMat.dispose();
    this.socketRimMat.dispose();
    this.seamRingMat.dispose();
    this.couplerRingMat.dispose();
    this.couplerCoreMat.dispose();
    this.arcMat.dispose();
    this.hitRungMat.dispose();

    this.selectionRing.geometry.dispose();
    this.selectionRingMat.dispose();

    this.particleTex.dispose();
    this.starsGeo.dispose();
    this.starsMat.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

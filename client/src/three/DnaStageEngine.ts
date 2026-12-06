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
import type { HelixColorMode, HelixOrientation } from '@/store/dnaStageStore';

const HELIX_HEIGHT = 8.4;
const BASE_RADIUS = 1.28;
const MAX_RUNGS = 72;
const MAX_STAR_COUNT = 1200;

function createCrispParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.24, 'rgba(186,230,253,0.82)');
  grad.addColorStop(0.55, 'rgba(37,99,235,0.18)');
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
 * Precision 3D DNA Engine v2 (Three.js r185.1) — Matched to `DNA structure.mp4`.
 *
 * Visual Architecture:
 * - Dark Obsidian-Titanium Clearcoat Backbone Rails (MeshPhysicalMaterial + RoomEnvironment)
 * - Segmented Metallic Junction Collars at every base-pair anchor
 * - Opposing Machined Cylindrical Half-Struts with a razor-sharp center air-gap
 * - Dual Recessed Glowing Coupler Rings + Inner Energy Cores (toneMapped: false HDR)
 *   glowing in crisp true-hue Programming Language colors (or Molten Amber-Gold)
 * - Tight Selective Bloom (threshold 0.90) so ONLY the glowing rings emit halo light
 *   while all dark metallic edges stay surgical-sharp
 * - Extreme Macro Click-to-Zoom Dive directly onto the glowing circular coupler face
 *   + radial Gene Pop-Out separation on hover/selection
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
  private satelliteGroup: THREE.Group;
  private backboneMeshA: THREE.Mesh | null = null;
  private backboneMeshB: THREE.Mesh | null = null;
  private backboneMat: THREE.MeshPhysicalMaterial;

  // Precision instanced hardware geometries & materials (created ONCE, reused cleanly)
  private strutGeo: THREE.CylinderGeometry;
  private socketLipGeo: THREE.CylinderGeometry;
  private collarGeo: THREE.CylinderGeometry;
  private couplerRingGeo: THREE.TorusGeometry;
  private couplerCoreGeo: THREE.TorusGeometry;
  private arcGeo: THREE.CylinderGeometry;
  private hitRungGeo: THREE.CylinderGeometry;
  private mutationRingGeo: THREE.TorusGeometry;

  private strutMat: THREE.MeshPhysicalMaterial;
  private socketLipMat: THREE.MeshPhysicalMaterial;
  private collarMat: THREE.MeshPhysicalMaterial;
  private couplerRingMat: THREE.MeshBasicMaterial;
  private couplerCoreMat: THREE.MeshBasicMaterial;
  private arcMat: THREE.MeshBasicMaterial;
  private hitRungMat: THREE.MeshBasicMaterial;
  private mutationRingMat: THREE.MeshBasicMaterial;

  // Instanced meshes
  private strutLeftMesh: THREE.InstancedMesh;
  private strutRightMesh: THREE.InstancedMesh;
  private socketLipLeftMesh: THREE.InstancedMesh;
  private socketLipRightMesh: THREE.InstancedMesh;
  private collarAMesh: THREE.InstancedMesh;
  private collarBMesh: THREE.InstancedMesh;
  private couplerRingLeftMesh: THREE.InstancedMesh;
  private couplerRingRightMesh: THREE.InstancedMesh;
  private couplerCoreLeftMesh: THREE.InstancedMesh;
  private couplerCoreRightMesh: THREE.InstancedMesh;
  private arcMesh: THREE.InstancedMesh;
  private hitRungMesh: THREE.InstancedMesh;
  private mutationRingMesh: THREE.InstancedMesh;

  // Precision selection reticle
  private selectionRing: THREE.Mesh;
  private selectionRingMat: THREE.MeshBasicMaterial;

  // Minimal deep-space dust field
  private particleTex: THREE.CanvasTexture;
  private starsGeo: THREE.BufferGeometry;
  private starsMat: THREE.PointsMaterial;
  private starsPoints: THREE.Points;

  // Cinema studio lights (Sapphire Rim + Ice Key + Molten Warm Fill)
  private keyLight: THREE.DirectionalLight;
  private sapphireRimLight: THREE.DirectionalLight;
  private warmBounceLight: THREE.PointLight;
  private coreBackLight: THREE.PointLight;

  // Raycasting
  private raycaster: THREE.Raycaster;
  private pointerNdc: THREE.Vector2;
  private pointerInside = false;
  private pointerDownPos = new THREE.Vector2();
  private hoveredIndex = -1;
  private selectedIndex = -1;

  // State & GSAP scalars
  private genome: DnaRenderData;
  private filterLanguage: string | null = null;
  private mode: StageMode = 'hero';
  private colorMode: HelixColorMode = 'language';
  private orientation: HelixOrientation = 'diagonal';
  private animState = {
    explode: 0,
    spinBoost: 0,
    tiltZ: -0.96, // Sleek diagonal cinema sweep matching DNA structure.mp4 00:00 / 00:07
    tiltX: 0.16,
  };
  private reducedMotion = false;
  private bloomEnabled = true;
  private frameCounter = 0;
  private fpsAccum = 0;
  private lowFpsStrikes = 0;
  private disposed = false;

  // Scratch math objects (zero per-frame GC allocations)
  private dummyObj = new THREE.Object3D();
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpMid = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpZAxis = new THREE.Vector3(0, 0, 1);
  private tmpQuatY = new THREE.Quaternion();
  private tmpQuatZ = new THREE.Quaternion();
  private tmpColor = new THREE.Color();
  private dimColor = new THREE.Color('#0f1a2e');
  private moltenGold = new THREE.Color('#ff9d1c');
  private moltenCore = new THREE.Color('#ffd36e');
  private rungCenters: THREE.Vector3[] = [];
  private rungDirs: THREE.Vector3[] = [];
  private mutationRungIndices: number[] = [];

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
      this.animState.tiltZ = initialOptions.orientation === 'diagonal' ? -0.96 : 0;
      this.animState.tiltX = initialOptions.orientation === 'diagonal' ? 0.16 : 0;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // 1. Renderer — crisp ACES filmic tone mapping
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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D Precision Developer DNA Helix. Drag to rotate, click any glowing base-pair coupler to dive into macro view.',
    );
    container.appendChild(this.renderer.domElement);

    // 2. Scene + Studio Reflection Map (gives obsidian-titanium razor-sharp highlights)
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030816, 0.022);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmremGenerator.fromScene(roomEnv, 0.03);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();

    // 3. Camera + OrbitControls (allows extreme macro close-up to 1.35 units!)
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.08, 120);
    this.camera.position.set(0.25, 0.15, 9.6);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.35;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.addEventListener('start', this.onControlsStart);

    // 4. Precision Cinema Lighting (Sapphire Rim + Crisp Ice Key + Warm Amber Core)
    const ambient = new THREE.AmbientLight(0x93c5fd, 0.24);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xf1f7ff, 1.12);
    this.keyLight.position.set(6.5, 9.5, 8.5);
    this.scene.add(this.keyLight);

    this.sapphireRimLight = new THREE.DirectionalLight(0x2584ff, 3.0);
    this.sapphireRimLight.position.set(-7.5, 4.2, -4.5);
    this.scene.add(this.sapphireRimLight);

    this.warmBounceLight = new THREE.PointLight(0xff9822, 2.4, 20);
    this.warmBounceLight.position.set(4.5, -2.5, 4.2);
    this.scene.add(this.warmBounceLight);

    this.coreBackLight = new THREE.PointLight(0x38bdf8, 2.8, 24);
    this.coreBackLight.position.set(-4.2, -3.4, -4.5);
    this.scene.add(this.coreBackLight);

    // 5. Tight Selective Bloom — ONLY HDR coupler rings (> 0.90 luminance) bloom!
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.34,
      0.26,
      0.9,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 6. Scene Hierarchy (root parallax -> orientation tilt -> spinning helix)
    this.rootGroup = new THREE.Group();
    this.orientGroup = new THREE.Group();
    this.orientGroup.rotation.z = this.animState.tiltZ;
    this.orientGroup.rotation.x = this.animState.tiltX;
    this.helixGroup = new THREE.Group();
    this.satelliteGroup = new THREE.Group();
    this.helixGroup.add(this.satelliteGroup);
    this.orientGroup.add(this.helixGroup);
    this.rootGroup.add(this.orientGroup);
    this.scene.add(this.rootGroup);

    // 7. Precision Obsidian-Titanium Clearcoat Backbone Material
    this.backboneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0a1222'),
      metalness: 0.9,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.95,
      envMapIntensity: 1.32,
    });

    // 8. Precision Machined Strut, Collar, Socket Lip & Dual Glowing Coupler Geometries
    // Tapered machined barrel: slightly wider at backbone anchor, sleek toward center coupler
    this.strutGeo = new THREE.CylinderGeometry(0.052, 0.064, 1.0, 20);
    // Machined outer socket bezel lip framing the glowing coupler ring
    this.socketLipGeo = new THREE.CylinderGeometry(0.084, 0.072, 0.088, 24);
    // Backbone T-joint mechanical collar sleeve
    this.collarGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.19, 20);
    // Razor-sharp recessed outer glowing coupler ring (faces across the center air-gap!)
    this.couplerRingGeo = new THREE.TorusGeometry(0.062, 0.0155, 14, 28);
    // Concentric inner glowing micro-ring (gives the exact turbine-socket look from DNA structure.mp4)
    this.couplerCoreGeo = new THREE.TorusGeometry(0.032, 0.0085, 10, 24);
    // Hairline energy spark filament across the center gap
    this.arcGeo = new THREE.CylinderGeometry(0.009, 0.009, 1.0, 8);
    // Generous invisible hit-proxy cylinder for effortless clicking
    this.hitRungGeo = new THREE.CylinderGeometry(0.19, 0.19, 1.0, 8);
    // Mutation halo ring
    this.mutationRingGeo = new THREE.TorusGeometry(0.24, 0.009, 10, 36);

    // Dark brushed-titanium hardware materials
    this.strutMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0f192d'),
      metalness: 0.9,
      roughness: 0.17,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.65,
    });

    this.socketLipMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1c2a44'),
      metalness: 0.95,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.0,
    });

    this.collarMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#16233a'),
      metalness: 0.94,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.85,
    });

    // HDR emissive materials (toneMapped: false => pure crisp true-hue glow into UnrealBloomPass!)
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
      opacity: 0.72,
      toneMapped: false,
    });

    this.hitRungMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    this.mutationRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      toneMapped: false,
    });

    // InstancedMeshes
    this.strutLeftMesh = new THREE.InstancedMesh(this.strutGeo, this.strutMat, MAX_RUNGS);
    this.strutRightMesh = new THREE.InstancedMesh(this.strutGeo, this.strutMat, MAX_RUNGS);
    this.socketLipLeftMesh = new THREE.InstancedMesh(this.socketLipGeo, this.socketLipMat, MAX_RUNGS);
    this.socketLipRightMesh = new THREE.InstancedMesh(this.socketLipGeo, this.socketLipMat, MAX_RUNGS);
    this.collarAMesh = new THREE.InstancedMesh(this.collarGeo, this.collarMat, MAX_RUNGS);
    this.collarBMesh = new THREE.InstancedMesh(this.collarGeo, this.collarMat, MAX_RUNGS);
    this.couplerRingLeftMesh = new THREE.InstancedMesh(this.couplerRingGeo, this.couplerRingMat, MAX_RUNGS);
    this.couplerRingRightMesh = new THREE.InstancedMesh(this.couplerRingGeo, this.couplerRingMat, MAX_RUNGS);
    this.couplerCoreLeftMesh = new THREE.InstancedMesh(this.couplerCoreGeo, this.couplerCoreMat, MAX_RUNGS);
    this.couplerCoreRightMesh = new THREE.InstancedMesh(this.couplerCoreGeo, this.couplerCoreMat, MAX_RUNGS);
    this.arcMesh = new THREE.InstancedMesh(this.arcGeo, this.arcMat, MAX_RUNGS);
    this.hitRungMesh = new THREE.InstancedMesh(this.hitRungGeo, this.hitRungMat, MAX_RUNGS);
    this.mutationRingMesh = new THREE.InstancedMesh(this.mutationRingGeo, this.mutationRingMat, MAX_RUNGS);

    const allInstanced = [
      this.strutLeftMesh,
      this.strutRightMesh,
      this.socketLipLeftMesh,
      this.socketLipRightMesh,
      this.collarAMesh,
      this.collarBMesh,
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.arcMesh,
      this.hitRungMesh,
      this.mutationRingMesh,
    ];
    allInstanced.forEach((m) => {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
    });

    this.helixGroup.add(...allInstanced);

    // 9. Precision Selection Reticle (thin glowing ring around selected coupler)
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.011, 12, 48),
      this.selectionRingMat,
    );
    this.selectionRing.visible = false;
    this.helixGroup.add(this.selectionRing);

    // 10. Subtle Deep-Space Micro-Dust Field
    this.particleTex = createCrispParticleTexture();
    this.starsGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_STAR_COUNT * 3);
    const colors = new Float32Array(MAX_STAR_COUNT * 3);
    this.starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starsMat = new THREE.PointsMaterial({
      size: 0.095,
      map: this.particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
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

    // 12. Reduced Motion Reactive Listener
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

    // Build initial precision DNA & start render loop
    this.applyGenomeGeometry(initialGenome, false);
    this.renderer.setAnimationLoop(this.animate);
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
    if (dist > 7) return; // User was orbiting, not clicking

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.hitRungMesh, false);

    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      const idx = hits[0].instanceId;
      const rung = this.genome.rungs[idx];
      if (rung) {
        this.focusRung(rung, true);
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
          ? { x: 0, y: -2.4, z: 4.8 }
          : { x: 0.25, y: 0.15, z: 9.6 };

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
    const targetZ = orientation === 'diagonal' ? -0.96 : 0;
    const targetX = orientation === 'diagonal' ? 0.16 : 0;
    this.trackTween(
      gsap.to(this.animState, {
        tiltZ: targetZ,
        tiltX: targetX,
        duration: this.reducedMotion ? 0.05 : 0.95,
        ease: 'expo.inOut',
        onUpdate: () => {
          this.orientGroup.rotation.z = this.animState.tiltZ;
          this.orientGroup.rotation.x = this.animState.tiltX;
        },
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

  /**
   * Extreme Macro Dive directly onto the selected glowing coupler joint
   * (inspired by DNA structure.mp4 00:03-00:04).
   */
  public focusRung(rung: DnaRung, notify = false) {
    this.selectedIndex = rung.index;
    if (notify) this.callbacks.onSelectRung(rung);
    this.updateRungInstances();

    const localCenter = this.rungCenters[rung.index];
    const localDir = this.rungDirs[rung.index];
    if (!localCenter || !localDir) return;

    this.rootGroup.updateMatrixWorld(true);
    const worldCenter = localCenter.clone().applyMatrix4(this.helixGroup.matrixWorld);
    const worldDir = localDir
      .clone()
      .transformDirection(this.helixGroup.matrixWorld)
      .normalize();

    // Position camera at a dramatic ~35° oblique angle looking right into the glowing coupler socket!
    const up = new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(worldDir, up);
    if (perp.lengthSq() < 0.01) perp.set(0, 0, 1);
    perp.normalize();
    if (perp.z < 0) perp.negate(); // Prefer camera on viewer's side

    const targetCamPos = worldCenter
      .clone()
      .addScaledVector(perp, 1.85)
      .addScaledVector(worldDir, 0.72)
      .add(new THREE.Vector3(0, 0.24, 0.45));

    const sharpColor = this.getRungEmissiveColor(rung, new THREE.Color());
    this.selectionRing.visible = true;
    this.selectionRing.position.copy(localCenter);
    this.selectionRing.quaternion.setFromUnitVectors(this.tmpZAxis, localDir);
    this.selectionRingMat.color.copy(sharpColor).multiplyScalar(1.55);

    this.trackTween(
      gsap.to(this.selectionRingMat, {
        opacity: 0.9,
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
    this.trackCameraTween(
      gsap.to(this.camera.position, {
        x: 0.25,
        y: 0.15,
        z: 9.6,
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
    // Keep sapphire rim crisp; softly warm-shift bounce light toward dominant language hue
    const topLang = genome.languages[0]?.name ?? 'TypeScript';
    const topSpec = getSharpLanguageSpec(topLang);
    const bounceTarget =
      this.colorMode === 'molten' ? this.moltenGold.clone() : new THREE.Color(topSpec.color);
    const dur = animateMorph && !this.reducedMotion ? 0.85 : 0.01;

    this.trackTween(
      gsap.to(this.warmBounceLight.color, {
        r: bounceTarget.r,
        g: bounceTarget.g,
        b: bounceTarget.b,
        duration: dur,
      }),
    );

    this.rebuildBackboneCurves();
    this.updateRungInstances();
    this.rebuildSatellites(genome);
    this.rebuildStarfield(genome);

    if (animateMorph && !this.reducedMotion) {
      this.animState.spinBoost = 3.2;
      this.trackTween(
        gsap.to(this.animState, {
          spinBoost: 0,
          duration: 1.1,
          ease: 'expo.out',
        }),
      );
      this.trackTween(
        gsap.fromTo(
          this.helixGroup.scale,
          { x: 0.93, y: 0.93, z: 0.93 },
          { x: 1, y: 1, z: 1, duration: 0.72, ease: 'elastic.out(1, 0.58)' },
        ),
      );
    }
  }

  private getStrandPoint(normalizedY: number, strandIndex: 0 | 1, radiusScale = 1): THREE.Vector3 {
    const y = (normalizedY - 0.5) * HELIX_HEIGHT;
    const phase = (this.genome.seed % 360) * (Math.PI / 180);
    const angle =
      normalizedY * Math.PI * 2 * this.genome.twistRate + phase + strandIndex * Math.PI;
    const explodeOffset = this.animState.explode * 0.92;
    const r = BASE_RADIUS * radiusScale + explodeOffset;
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

    const sampleCount = 84;
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      ptsA.push(this.getStrandPoint(t, 0, 1));
      ptsB.push(this.getStrandPoint(t, 1, 1));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    const tubeGeoA = new THREE.TubeGeometry(curveA, 180, 0.088, 20, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 180, 0.088, 20, false);

    this.backboneMeshA = new THREE.Mesh(tubeGeoA, this.backboneMat);
    this.backboneMeshB = new THREE.Mesh(tubeGeoB, this.backboneMat);
    this.helixGroup.add(this.backboneMeshA, this.backboneMeshB);
  }

  private updateRungInstances() {
    const rungs = this.genome.rungs.slice(0, MAX_RUNGS);
    const count = rungs.length;

    this.strutLeftMesh.count = count;
    this.strutRightMesh.count = count;
    this.socketLipLeftMesh.count = count;
    this.socketLipRightMesh.count = count;
    this.collarAMesh.count = count;
    this.collarBMesh.count = count;
    this.couplerRingLeftMesh.count = count;
    this.couplerRingRightMesh.count = count;
    this.couplerCoreLeftMesh.count = count;
    this.couplerCoreRightMesh.count = count;
    this.arcMesh.count = count;
    this.hitRungMesh.count = count;

    this.rungCenters = [];
    this.rungDirs = [];
    this.mutationRungIndices = [];

    for (let i = 0; i < count; i++) {
      const rung = rungs[i];
      const pA = this.getStrandPoint(rung.normalizedY, 0, 1);
      const pB = this.getStrandPoint(rung.normalizedY, 1, 1);
      this.tmpVecA.copy(pA);
      this.tmpVecB.copy(pB);
      this.tmpMid.copy(pA).add(pB).multiplyScalar(0.5);

      this.tmpDir.copy(pB).sub(pA);
      const fullDist = this.tmpDir.length();
      this.tmpDir.normalize();

      this.rungCenters.push(this.tmpMid.clone());
      this.rungDirs.push(this.tmpDir.clone());

      const isHovered = this.hoveredIndex === i;
      const isSelected = this.selectedIndex === i;
      const isFilteredOut =
        this.filterLanguage !== null && rung.language !== this.filterLanguage;
      const isDimmedBySelection = this.selectedIndex !== -1 && !isSelected;

      // Orient cylinders (Y-axis -> tmpDir) and torus coupler rings (Z-axis -> tmpDir)
      this.tmpQuatY.setFromUnitVectors(this.tmpUp, this.tmpDir);
      this.tmpQuatZ.setFromUnitVectors(this.tmpZAxis, this.tmpDir);

      // Precision center air-gap widens crisply on hover/click (detaching gene feel!) & X-Ray explode
      const popGap = isSelected ? 0.14 : isHovered ? 0.08 : 0;
      const centerHalfGap = 0.095 + popGap + this.animState.explode * 0.42;
      const anchorInset = 0.085;
      const lipLen = 0.088;
      const halfSpan = Math.max(0.24, fullDist * 0.5 - centerHalfGap - anchorInset);
      const barrelLen = Math.max(0.16, halfSpan - lipLen * 0.5);

      const radialScale = isSelected ? 1.24 : isHovered ? 1.12 : isFilteredOut ? 0.85 : 0.94 + (rung.pci / 100) * 0.22;

      // 1. Machined Titanium Half-Strut Left (pA -> center gap)
      const leftBarrelCenter = pA.clone().addScaledVector(this.tmpDir, anchorInset + barrelLen * 0.5);
      this.dummyObj.position.copy(leftBarrelCenter);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(radialScale, barrelLen, radialScale);
      this.dummyObj.updateMatrix();
      this.strutLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 2. Machined Titanium Half-Strut Right (pB -> center gap, flipped so taper stays symmetric)
      const rightBarrelCenter = pB.clone().addScaledVector(this.tmpDir, -(anchorInset + barrelLen * 0.5));
      this.dummyObj.position.copy(rightBarrelCenter);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpUp, this.tmpDir.clone().negate());
      this.dummyObj.scale.set(radialScale, barrelLen, radialScale);
      this.dummyObj.updateMatrix();
      this.strutRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 3. Machined Socket Bezel Lips right at the gap boundary
      const leftFacePos = this.tmpMid.clone().addScaledVector(this.tmpDir, -centerHalfGap);
      const rightFacePos = this.tmpMid.clone().addScaledVector(this.tmpDir, centerHalfGap);

      this.dummyObj.position.copy(leftFacePos).addScaledVector(this.tmpDir, -lipLen * 0.48);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(radialScale, 1, radialScale);
      this.dummyObj.updateMatrix();
      this.socketLipLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.copy(rightFacePos).addScaledVector(this.tmpDir, lipLen * 0.48);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpUp, this.tmpDir.clone().negate());
      this.dummyObj.scale.set(radialScale, 1, radialScale);
      this.dummyObj.updateMatrix();
      this.socketLipRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 4. Backbone Junction Collars aligned cleanly to rail tangent
      const nextA = this.getStrandPoint(Math.min(1, rung.normalizedY + 0.015), 0, 1);
      const tanA = nextA.sub(pA).normalize();
      this.dummyObj.position.copy(pA);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpUp, tanA);
      this.dummyObj.scale.setScalar(isSelected ? 1.18 : 1.0);
      this.dummyObj.updateMatrix();
      this.collarAMesh.setMatrixAt(i, this.dummyObj.matrix);

      const nextB = this.getStrandPoint(Math.min(1, rung.normalizedY + 0.015), 1, 1);
      const tanB = nextB.sub(pB).normalize();
      this.dummyObj.position.copy(pB);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpUp, tanB);
      this.dummyObj.scale.setScalar(isSelected ? 1.18 : 1.0);
      this.dummyObj.updateMatrix();
      this.collarBMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 5. Recessed Glowing Coupler Rings & Concentric Inner Cores facing across the gap
      this.dummyObj.position.copy(leftFacePos).addScaledVector(this.tmpDir, -0.008);
      this.dummyObj.quaternion.copy(this.tmpQuatZ);
      this.dummyObj.scale.setScalar(radialScale);
      this.dummyObj.updateMatrix();
      this.couplerRingLeftMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.couplerCoreLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.copy(rightFacePos).addScaledVector(this.tmpDir, 0.008);
      this.dummyObj.quaternion.copy(this.tmpQuatZ);
      this.dummyObj.scale.setScalar(radialScale);
      this.dummyObj.updateMatrix();
      this.couplerRingRightMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.couplerCoreRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 6. Center Energy Arc Filament (visible crisp spark when hovered, selected, or mutation)
      const showArc = (isSelected || isHovered || rung.isMutation) && !isFilteredOut && !isDimmedBySelection;
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(
        showArc ? (isSelected ? 1.6 : 1.1) : 0.0001,
        showArc ? centerHalfGap * 1.85 : 0.0001,
        showArc ? (isSelected ? 1.6 : 1.1) : 0.0001,
      );
      this.dummyObj.updateMatrix();
      this.arcMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 7. Generous Invisible Full-Span Hit-Proxy Cylinder
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.quaternion.copy(this.tmpQuatY);
      this.dummyObj.scale.set(1, fullDist, 1);
      this.dummyObj.updateMatrix();
      this.hitRungMesh.setMatrixAt(i, this.dummyObj.matrix);

      // 8. Razor-Sharp True-Hue HDR Coupler Ring Color (strictly controlled bloom intensity!)
      this.getRungEmissiveColor(rung, this.tmpColor);
      const coreColor = this.tmpColor.clone().lerp(
        this.colorMode === 'molten' ? this.moltenCore : new THREE.Color('#ffffff'),
        0.38,
      );

      if (isFilteredOut || isDimmedBySelection) {
        this.tmpColor.lerp(this.dimColor, 0.88);
        coreColor.lerp(this.dimColor, 0.9);
      } else {
        // HDR boost just over bloom threshold (0.90) -> crisp true hue with surgical halo!
        const hdrBoost = isSelected ? 1.78 : isHovered ? 1.56 : 1.32;
        this.tmpColor.multiplyScalar(hdrBoost);
        coreColor.multiplyScalar(hdrBoost * 1.08);
      }

      this.couplerRingLeftMesh.setColorAt(i, this.tmpColor);
      this.couplerRingRightMesh.setColorAt(i, this.tmpColor);
      this.couplerCoreLeftMesh.setColorAt(i, coreColor);
      this.couplerCoreRightMesh.setColorAt(i, coreColor);
      this.arcMesh.setColorAt(i, coreColor);

      if (rung.isMutation) {
        this.mutationRungIndices.push(i);
      }
    }

    // Precision mutation indicator rings
    this.mutationRingMesh.count = this.mutationRungIndices.length;
    this.mutationRungIndices.forEach((rungIdx, mIdx) => {
      const center = this.rungCenters[rungIdx];
      const dir = this.rungDirs[rungIdx];
      if (!center || !dir) return;
      this.dummyObj.position.copy(center);
      this.dummyObj.quaternion.setFromUnitVectors(this.tmpZAxis, dir);
      this.dummyObj.scale.setScalar(1 + this.animState.explode * 0.35);
      this.dummyObj.updateMatrix();
      this.mutationRingMesh.setMatrixAt(mIdx, this.dummyObj.matrix);
    });

    const matricesToFlag = [
      this.strutLeftMesh,
      this.strutRightMesh,
      this.socketLipLeftMesh,
      this.socketLipRightMesh,
      this.collarAMesh,
      this.collarBMesh,
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.arcMesh,
      this.hitRungMesh,
      this.mutationRingMesh,
    ];
    matricesToFlag.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });

    this.hitRungMesh.computeBoundingSphere();
    this.hitRungMesh.computeBoundingBox();

    const coloredMeshes = [
      this.couplerRingLeftMesh,
      this.couplerRingRightMesh,
      this.couplerCoreLeftMesh,
      this.couplerCoreRightMesh,
      this.arcMesh,
    ];
    coloredMeshes.forEach((m) => {
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }

  private rebuildSatellites(genome: DnaRenderData) {
    while (this.satelliteGroup.children.length > 0) {
      const child = this.satelliteGroup.children[0];
      this.satelliteGroup.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    genome.satellites.forEach((sat) => {
      const anchorIdx = Math.min(sat.anchorRungIndex, Math.max(0, genome.rungs.length - 1));
      const anchor = this.rungCenters[anchorIdx] ?? new THREE.Vector3(0, 0, 0);
      const satPos = new THREE.Vector3(
        Math.cos(sat.orbitAngle) * sat.orbitRadius,
        anchor.y + 0.32,
        Math.sin(sat.orbitAngle) * sat.orbitRadius,
      );

      const midCtrl = anchor
        .clone()
        .lerp(satPos, 0.5)
        .add(new THREE.Vector3(0, 0.38, 0));
      const arcCurve = new THREE.QuadraticBezierCurve3(anchor, midCtrl, satPos);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(24));
      const arcMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
      });
      this.satelliteGroup.add(new THREE.Line(arcGeo, arcMat));

      const satGeo = new THREE.SphereGeometry(0.058, 16, 16);
      const satMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0c162b'),
        emissive: new THREE.Color(sat.color),
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.9,
        clearcoat: 1.0,
      });
      const satMesh = new THREE.Mesh(satGeo, satMat);
      satMesh.position.copy(satPos);
      satMesh.userData = { baseY: satPos.y, phase: sat.orbitAngle };
      this.satelliteGroup.add(satMesh);
    });
  }

  private rebuildStarfield(genome: DnaRenderData) {
    const activeCount = Math.round(380 + genome.starfieldDensity * (MAX_STAR_COUNT - 380));
    const posArr = this.starsGeo.attributes.position.array as Float32Array;
    const colArr = this.starsGeo.attributes.color.array as Float32Array;

    const palette = [
      new THREE.Color('#93c5fd'),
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
      const radius = 4.2 + rand() * 14;
      const theta = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 14;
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
      // Smooth axial precision rotation (freezes cleanly during macro coupler inspection!)
      const baseSpin =
        this.selectedIndex !== -1 ? 0 : this.mode === 'sequencing' ? 1.25 : 0.24;
      this.helixGroup.rotation.y += dt * (baseSpin + this.animState.spinBoost);
      this.helixGroup.position.y = Math.sin(elapsed * 0.72) * 0.09;

      // Subtle pointer parallax on rootGroup
      const targetRotX = this.pointerInside ? this.pointerNdc.y * 0.065 : 0;
      const targetRotY = this.pointerInside ? this.pointerNdc.x * 0.08 : 0;
      this.rootGroup.rotation.x += (targetRotX - this.rootGroup.rotation.x) * 0.05;
      this.rootGroup.rotation.y += (targetRotY - this.rootGroup.rotation.y) * 0.05;

      this.starsPoints.rotation.y -= dt * 0.025;

      this.satelliteGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && typeof child.userData.baseY === 'number') {
          child.position.y =
            child.userData.baseY + Math.sin(elapsed * 1.4 + child.userData.phase) * 0.07;
          child.rotation.y += dt * 0.9;
        }
      });

      if (this.selectionRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 4.0) * 0.06;
        this.selectionRing.scale.setScalar(pulse);
      }
    }

    // Raycast once per frame for effortless hover pop-out
    if (this.pointerInside) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObject(this.hitRungMesh, false);
      const hitIdx = hits.length > 0 && hits[0].instanceId !== undefined ? hits[0].instanceId : -1;
      if (hitIdx !== this.hoveredIndex) {
        this.hoveredIndex = hitIdx;
        this.renderer.domElement.style.cursor = hitIdx !== -1 ? 'pointer' : 'grab';
        this.callbacks.onHoverRung(hitIdx !== -1 ? (this.genome.rungs[hitIdx] ?? null) : null);
        this.updateRungInstances();
      }
    }

    this.controls.update();

    if (this.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Rolling FPS monitor + automatic GPU safeguard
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
    this.socketLipGeo.dispose();
    this.collarGeo.dispose();
    this.couplerRingGeo.dispose();
    this.couplerCoreGeo.dispose();
    this.arcGeo.dispose();
    this.hitRungGeo.dispose();
    this.mutationRingGeo.dispose();

    this.strutMat.dispose();
    this.socketLipMat.dispose();
    this.collarMat.dispose();
    this.couplerRingMat.dispose();
    this.couplerCoreMat.dispose();
    this.arcMat.dispose();
    this.hitRungMat.dispose();
    this.mutationRingMat.dispose();

    this.selectionRing.geometry.dispose();
    this.selectionRingMat.dispose();

    this.particleTex.dispose();
    this.starsGeo.dispose();
    this.starsMat.dispose();

    this.satelliteGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

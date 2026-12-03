import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import type { DnaRenderData, DnaRung, RarityTier, StageMode } from '@devdna/shared';
import { createBackboneShaderMaterial } from './shaders/backboneShader';

const HELIX_HEIGHT = 7.4;
const BASE_RADIUS = 1.26;
const MAX_RUNGS = 72;
const MAX_STAR_COUNT = 1800;

function rarityToLevel(tier: RarityTier): number {
  switch (tier) {
    case 'common':
      return 0.15;
    case 'uncommon':
      return 0.35;
    case 'rare':
      return 0.62;
    case 'epic':
      return 0.82;
    case 'legendary':
      return 1.0;
  }
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(220,235,255,0.75)');
  grad.addColorStop(0.65, 'rgba(139,92,246,0.22)');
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
 * Single Persistent Three.js (r185.1) WebGL Stage Engine for DevDNA.
 * - Single WebGLRenderer + capped DPR <= 2 + ResizeObserver + visibility pause
 * - InstancedMesh (CapsuleGeometry + SphereGeometry + TorusGeometry) for 60fps
 * - Custom GLSL Fresnel + Rarity Holographic Foil backbone shader
 * - GSAP camera & morph choreography (Archetype shockwave, click-to-zoom, X-Ray explode)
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
  private helixGroup: THREE.Group;
  private satelliteGroup: THREE.Group;
  private backboneMeshA: THREE.Mesh | null = null;
  private backboneMeshB: THREE.Mesh | null = null;
  private backboneMatA: THREE.ShaderMaterial;
  private backboneMatB: THREE.ShaderMaterial;

  // Instanced geometry & meshes (created ONCE, updated in place)
  private rungGeo: THREE.CapsuleGeometry;
  private hitRungGeo: THREE.CylinderGeometry;
  private nodeGeo: THREE.SphereGeometry;
  private bondGeo: THREE.OctahedronGeometry;
  private ringGeo: THREE.TorusGeometry;
  private rungMat: THREE.MeshStandardMaterial;
  private hitRungMat: THREE.MeshBasicMaterial;
  private nodeMat: THREE.MeshStandardMaterial;
  private bondMat: THREE.MeshStandardMaterial;
  private ringMat: THREE.MeshBasicMaterial;
  private rungLeftMesh: THREE.InstancedMesh;
  private rungRightMesh: THREE.InstancedMesh;
  private hitRungMesh: THREE.InstancedMesh;
  private nodeAMesh: THREE.InstancedMesh;
  private nodeBMesh: THREE.InstancedMesh;
  private bondMesh: THREE.InstancedMesh;
  private mutationRingMesh: THREE.InstancedMesh;

  // Selection highlight reticle
  private selectionRing: THREE.Mesh;
  private selectionRingMat: THREE.MeshBasicMaterial;

  // Starfield
  private particleTex: THREE.CanvasTexture;
  private starsGeo: THREE.BufferGeometry;
  private starsMat: THREE.PointsMaterial;
  private starsPoints: THREE.Points;

  // Dynamic lights
  private keyLight: THREE.DirectionalLight;
  private rimLightA: THREE.PointLight;
  private rimLightB: THREE.PointLight;

  // Raycasting (single shared instance per threejs.csv rule #25)
  private raycaster: THREE.Raycaster;
  private pointerNdc: THREE.Vector2;
  private pointerInside = false;
  private pointerDownPos = new THREE.Vector2();
  private hoveredIndex = -1;
  private selectedIndex = -1;

  // State & GSAP-animated scalars
  private genome: DnaRenderData;
  private filterLanguage: string | null = null;
  private mode: StageMode = 'hero';
  private animState = {
    explode: 0,
    spinBoost: 0,
    shockProgress: 0,
  };
  private reducedMotion = false;
  private bloomEnabled = true;
  private frameCounter = 0;
  private fpsAccum = 0;
  private lowFpsStrikes = 0;
  private disposed = false;

  // Reusable math scratch objects (zero per-frame GC churn)
  private dummyObj = new THREE.Object3D();
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpMid = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpQuat = new THREE.Quaternion();
  private tmpColor = new THREE.Color();
  private dimColor = new THREE.Color('#1d2038');
  private rungCenters: THREE.Vector3[] = [];
  private mutationRungIndices: number[] = [];

  // Cleanup handles
  private ro: ResizeObserver;
  private motionMq: MediaQueryList;
  private activeTweens: gsap.core.Tween[] = [];

  constructor(
    container: HTMLElement,
    initialGenome: DnaRenderData,
    callbacks: DnaStageCallbacks,
  ) {
    this.container = container;
    this.genome = initialGenome;
    this.callbacks = callbacks;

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
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D Developer DNA Double Helix. Drag to rotate, click any base pair to zoom and inspect.',
    );
    container.appendChild(this.renderer.domElement);

    // 2. Scene + Baked Studio Environment (zero network assets!)
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050510, 0.035);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();

    // 3. Camera + Controls
    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 120);
    this.camera.position.set(0.4, 0.2, 10.6);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 16;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.78;

    // 4. Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.32);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
    this.keyLight.position.set(6, 9, 8);
    this.scene.add(this.keyLight);

    this.rimLightA = new THREE.PointLight(initialGenome.palette.strandA, 2.4, 22);
    this.rimLightA.position.set(-5.2, 3.2, -3.5);
    this.scene.add(this.rimLightA);

    this.rimLightB = new THREE.PointLight(initialGenome.palette.strandB, 2.4, 22);
    this.rimLightB.position.set(5.2, -2.8, 3.5);
    this.scene.add(this.rimLightB);

    // 5. Postprocessing (Selective UnrealBloom — keeps jewel colors crisp)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.26,
      0.42,
      0.78,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 6. Root & Helix groups
    this.rootGroup = new THREE.Group();
    this.helixGroup = new THREE.Group();
    this.satelliteGroup = new THREE.Group();
    this.helixGroup.add(this.satelliteGroup);
    this.rootGroup.add(this.helixGroup);
    this.scene.add(this.rootGroup);

    // 7. Backbone Shaders
    this.backboneMatA = createBackboneShaderMaterial(
      initialGenome.palette.strandA,
      initialGenome.palette.strandB,
      initialGenome.palette.glow,
    );
    this.backboneMatB = createBackboneShaderMaterial(
      initialGenome.palette.strandB,
      initialGenome.palette.strandA,
      initialGenome.palette.glow,
    );

    // 8. Shared Geometries & Materials (created ONCE)
    this.rungGeo = new THREE.CapsuleGeometry(0.044, 0.85, 6, 12);
    this.hitRungGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.0, 8);
    this.nodeGeo = new THREE.SphereGeometry(0.095, 16, 16);
    this.bondGeo = new THREE.OctahedronGeometry(0.062, 1);
    this.ringGeo = new THREE.TorusGeometry(0.32, 0.015, 8, 32);

    this.rungMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.48,
      emissive: new THREE.Color('#0c0a20'),
      emissiveIntensity: 0.22,
    });
    this.hitRungMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    this.nodeMat = new THREE.MeshStandardMaterial({
      color: 0xeef2ff,
      roughness: 0.18,
      metalness: 0.78,
      emissive: new THREE.Color('#1d1448'),
      emissiveIntensity: 0.3,
    });
    this.bondMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.3,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.65,
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.72,
    });

    this.rungLeftMesh = new THREE.InstancedMesh(this.rungGeo, this.rungMat, MAX_RUNGS);
    this.rungRightMesh = new THREE.InstancedMesh(this.rungGeo, this.rungMat, MAX_RUNGS);
    this.hitRungMesh = new THREE.InstancedMesh(this.hitRungGeo, this.hitRungMat, MAX_RUNGS);
    this.nodeAMesh = new THREE.InstancedMesh(this.nodeGeo, this.nodeMat, MAX_RUNGS);
    this.nodeBMesh = new THREE.InstancedMesh(this.nodeGeo, this.nodeMat, MAX_RUNGS);
    this.bondMesh = new THREE.InstancedMesh(this.bondGeo, this.bondMat, MAX_RUNGS);
    this.mutationRingMesh = new THREE.InstancedMesh(this.ringGeo, this.ringMat, MAX_RUNGS);

    [
      this.rungLeftMesh,
      this.rungRightMesh,
      this.hitRungMesh,
      this.nodeAMesh,
      this.nodeBMesh,
      this.bondMesh,
      this.mutationRingMesh,
    ].forEach((m) => {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
    });

    this.helixGroup.add(
      this.rungLeftMesh,
      this.rungRightMesh,
      this.hitRungMesh,
      this.nodeAMesh,
      this.nodeBMesh,
      this.bondMesh,
      this.mutationRingMesh,
    );

    // 9. Selection Reticle Ring
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.024, 12, 48),
      this.selectionRingMat,
    );
    this.selectionRing.visible = false;
    this.helixGroup.add(this.selectionRing);

    // 10. Ambient Starfield (BufferGeometry + Points)
    this.particleTex = createSoftParticleTexture();
    this.starsGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_STAR_COUNT * 3);
    const colors = new Float32Array(MAX_STAR_COUNT * 3);
    this.starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starsMat = new THREE.PointsMaterial({
      size: 0.14,
      map: this.particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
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

    // Initial genome build & start render loop
    this.applyGenomeGeometry(initialGenome, false);
    this.renderer.setAnimationLoop(this.animate);
  }

  private onMotionChange = (e: MediaQueryListEvent) => {
    this.reducedMotion = e.matches;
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
    if (dist > 7) return; // User was dragging orbit, not clicking!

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

    // Clicked empty canvas while zoomed in -> gracefully zoom back out
    if (this.selectedIndex !== -1) {
      this.clearSelection(true);
    }
  };

  public setMode(mode: StageMode) {
    this.mode = mode;
    if (this.selectedIndex !== -1) return;
    const targetPos =
      mode === 'dashboard'
        ? { x: 0.2, y: 0.3, z: 9.8 }
        : mode === 'sequencing'
          ? { x: 0, y: -3.2, z: 4.5 }
          : { x: 0.4, y: 0.2, z: 10.6 };

    this.trackTween(
      gsap.to(this.camera.position, {
        ...targetPos,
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
    this.selectedIndex = rung.index;
    if (notify) this.callbacks.onSelectRung(rung);
    this.updateRungInstances();

    const localCenter = this.rungCenters[rung.index];
    if (!localCenter) return;

    // Convert rung center from helixGroup local space into world space
    const worldCenter = localCenter.clone().applyMatrix4(this.helixGroup.matrixWorld);
    const outDir = new THREE.Vector3(worldCenter.x, 0, worldCenter.z);
    if (outDir.lengthSq() < 0.01) outDir.set(0.35, 0, 1);
    outDir.normalize();

    const targetCamPos = worldCenter
      .clone()
      .addScaledVector(outDir, 3.6)
      .add(new THREE.Vector3(0.45, 0.35, 2.2));

    this.selectionRing.visible = true;
    this.selectionRing.position.copy(localCenter);
    this.selectionRingMat.color.set(rung.color);

    this.trackTween(
      gsap.to(this.selectionRingMat, {
        opacity: 0.92,
        duration: 0.35,
        ease: 'power2.out',
      }),
    );
    this.trackTween(
      gsap.to(this.camera.position, {
        x: targetCamPos.x,
        y: targetCamPos.y,
        z: targetCamPos.z,
        duration: this.reducedMotion ? 0.05 : 0.95,
        ease: 'expo.inOut',
      }),
    );
    this.trackTween(
      gsap.to(this.controls.target, {
        x: worldCenter.x,
        y: worldCenter.y,
        z: worldCenter.z,
        duration: this.reducedMotion ? 0.05 : 0.95,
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
    this.trackTween(
      gsap.to(this.camera.position, {
        x: 0.4,
        y: 0.2,
        z: 10.6,
        duration: this.reducedMotion ? 0.05 : 0.9,
        ease: 'expo.inOut',
      }),
    );
    this.trackTween(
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
    if (this.activeTweens.length > 24) {
      this.activeTweens = this.activeTweens.filter((t) => t.isActive());
    }
  }

  private applyGenomeGeometry(genome: DnaRenderData, animateMorph: boolean) {
    // Smoothly transition lighting & shader palette
    const colA = new THREE.Color(genome.palette.strandA);
    const colB = new THREE.Color(genome.palette.strandB);
    const glow = new THREE.Color(genome.palette.glow);
    const rarityLevel = rarityToLevel(genome.rarityTier);

    const dur = animateMorph && !this.reducedMotion ? 0.85 : 0.01;
    this.trackTween(
      gsap.to(this.backboneMatA.uniforms.uColorPrimary.value, { r: colA.r, g: colA.g, b: colA.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.backboneMatA.uniforms.uColorSecondary.value, { r: colB.r, g: colB.g, b: colB.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.backboneMatA.uniforms.uGlowColor.value, { r: glow.r, g: glow.g, b: glow.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.backboneMatB.uniforms.uColorPrimary.value, { r: colB.r, g: colB.g, b: colB.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.backboneMatB.uniforms.uColorSecondary.value, { r: colA.r, g: colA.g, b: colA.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.backboneMatB.uniforms.uGlowColor.value, { r: glow.r, g: glow.g, b: glow.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.rimLightA.color, { r: colA.r, g: colA.g, b: colA.b, duration: dur }),
    );
    this.trackTween(
      gsap.to(this.rimLightB.color, { r: colB.r, g: colB.g, b: colB.b, duration: dur }),
    );

    this.backboneMatA.uniforms.uRarityLevel.value = rarityLevel;
    this.backboneMatB.uniforms.uRarityLevel.value = rarityLevel;
    const pulseSpeed = genome.rhythmLabel === 'Deadline Sprinter' ? 3.8 : 2.1;
    this.backboneMatA.uniforms.uPulseSpeed.value = pulseSpeed;
    this.backboneMatB.uniforms.uPulseSpeed.value = pulseSpeed;

    this.rebuildBackboneCurves();
    this.updateRungInstances();
    this.rebuildSatellites(genome);
    this.rebuildStarfield(genome);

    if (animateMorph && !this.reducedMotion) {
      // Bioluminescent morph shockwave bottom -> top + snappy helix twist burst
      this.animState.shockProgress = 0.01;
      this.animState.spinBoost = 3.6;
      this.trackTween(
        gsap.fromTo(
          this.animState,
          { shockProgress: 0.01 },
          {
            shockProgress: 1.0,
            duration: 0.95,
            ease: 'power2.inOut',
            onUpdate: () => {
              this.backboneMatA.uniforms.uShockProgress.value = this.animState.shockProgress;
              this.backboneMatB.uniforms.uShockProgress.value = this.animState.shockProgress;
            },
            onComplete: () => {
              this.backboneMatA.uniforms.uShockProgress.value = 0;
              this.backboneMatB.uniforms.uShockProgress.value = 0;
            },
          },
        ),
      );
      this.trackTween(
        gsap.to(this.animState, {
          spinBoost: 0,
          duration: 1.15,
          ease: 'expo.out',
        }),
      );
      this.trackTween(
        gsap.fromTo(
          this.helixGroup.scale,
          { x: 0.92, y: 0.92, z: 0.92 },
          { x: 1, y: 1, z: 1, duration: 0.75, ease: 'elastic.out(1, 0.55)' },
        ),
      );
    }
  }

  private getStrandPoint(normalizedY: number, strandIndex: 0 | 1, radiusScale = 1): THREE.Vector3 {
    const y = (normalizedY - 0.5) * HELIX_HEIGHT;
    const phase = (this.genome.seed % 360) * (Math.PI / 180);
    const angle =
      normalizedY * Math.PI * 2 * this.genome.twistRate + phase + strandIndex * Math.PI;
    const explodeOffset = this.animState.explode * 0.95;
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

    const sampleCount = 72;
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      ptsA.push(this.getStrandPoint(t, 0, 1));
      ptsB.push(this.getStrandPoint(t, 1, 1));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    const tubeGeoA = new THREE.TubeGeometry(curveA, 140, 0.072, 12, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 140, 0.072, 12, false);

    this.backboneMeshA = new THREE.Mesh(tubeGeoA, this.backboneMatA);
    this.backboneMeshB = new THREE.Mesh(tubeGeoB, this.backboneMatB);
    this.helixGroup.add(this.backboneMeshA, this.backboneMeshB);
  }

  private updateRungInstances() {
    const rungs = this.genome.rungs.slice(0, MAX_RUNGS);
    const count = rungs.length;

    this.rungLeftMesh.count = count;
    this.rungRightMesh.count = count;
    this.hitRungMesh.count = count;
    this.nodeAMesh.count = count;
    this.nodeBMesh.count = count;
    this.bondMesh.count = count;

    this.rungCenters = [];
    this.mutationRungIndices = [];

    const colStrandA = new THREE.Color(this.genome.palette.strandA);
    const colStrandB = new THREE.Color(this.genome.palette.strandB);

    for (let i = 0; i < count; i++) {
      const rung = rungs[i];
      const pA = this.getStrandPoint(rung.normalizedY, 0, rung.radiusScale);
      const pB = this.getStrandPoint(rung.normalizedY, 1, rung.radiusScale);
      this.tmpVecA.copy(pA);
      this.tmpVecB.copy(pB);
      this.tmpMid.copy(pA).add(pB).multiplyScalar(0.5);
      this.rungCenters.push(this.tmpMid.clone());

      const isHovered = this.hoveredIndex === i;
      const isSelected = this.selectedIndex === i;
      const isFilteredOut =
        this.filterLanguage !== null && rung.language !== this.filterLanguage;
      const isDimmedBySelection = this.selectedIndex !== -1 && !isSelected;

      const highlightScale = isSelected ? 1.48 : isHovered ? 1.28 : isFilteredOut ? 0.68 : 1.0;
      const thick = rung.thickness * highlightScale;

      // Orient capsule from A -> B
      this.tmpDir.copy(pB).sub(pA);
      const fullDist = this.tmpDir.length();
      this.tmpDir.normalize();
      this.tmpQuat.setFromUnitVectors(this.tmpUp, this.tmpDir);

      // Left half-rung (from pA toward center; splits outward during X-Ray Explode!)
      const gap = 0.08 + this.animState.explode * 0.45;
      const halfLen = Math.max(0.22, (fullDist - gap * 2) * 0.44);

      const leftCenter = pA.clone().addScaledVector(this.tmpDir, halfLen * 0.52);
      this.dummyObj.position.copy(leftCenter);
      this.dummyObj.quaternion.copy(this.tmpQuat);
      this.dummyObj.scale.set(thick, halfLen / 0.97, thick);
      this.dummyObj.updateMatrix();
      this.rungLeftMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Right half-rung (from pB toward center)
      const rightCenter = pB.clone().addScaledVector(this.tmpDir, -halfLen * 0.52);
      this.dummyObj.position.copy(rightCenter);
      this.dummyObj.quaternion.copy(this.tmpQuat);
      this.dummyObj.scale.set(thick, halfLen / 0.97, thick);
      this.dummyObj.updateMatrix();
      this.rungRightMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Generous invisible full-span hit-proxy cylinder for effortless clicking/hovering
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.quaternion.copy(this.tmpQuat);
      this.dummyObj.scale.set(1, fullDist, 1);
      this.dummyObj.updateMatrix();
      this.hitRungMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Backbone anchor beads A & B
      const nodeScale = isSelected ? 1.45 : isHovered ? 1.24 : 1.0;
      this.dummyObj.position.copy(pA);
      this.dummyObj.quaternion.identity();
      this.dummyObj.scale.setScalar(nodeScale);
      this.dummyObj.updateMatrix();
      this.nodeAMesh.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.copy(pB);
      this.dummyObj.updateMatrix();
      this.nodeBMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Central hydrogen-bond crystal node
      const bondScale = isSelected ? 1.85 : isHovered ? 1.45 : rung.isMutation ? 1.3 : 0.85;
      this.dummyObj.position.copy(this.tmpMid);
      this.dummyObj.rotation.set(i * 0.4, i * 0.7, 0);
      this.dummyObj.scale.setScalar(bondScale);
      this.dummyObj.updateMatrix();
      this.bondMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Per-instance color (dimmed to deep obsidian-indigo if filtered out)
      this.tmpColor.set(rung.color);
      if (isFilteredOut || isDimmedBySelection) {
        this.tmpColor.lerp(this.dimColor, 0.82);
      } else if (isSelected || isHovered) {
        this.tmpColor.lerp(new THREE.Color('#ffffff'), 0.32);
      }
      this.rungLeftMesh.setColorAt(i, this.tmpColor);

      // Subtle complementary shift on right half-rung for rich depth
      const rightCol = this.tmpColor.clone().lerp(colStrandB, 0.18);
      this.rungRightMesh.setColorAt(i, rightCol);

      this.nodeAMesh.setColorAt(i, isFilteredOut ? this.dimColor : colStrandA);
      this.nodeBMesh.setColorAt(i, isFilteredOut ? this.dimColor : colStrandB);
      this.bondMesh.setColorAt(i, isFilteredOut ? this.dimColor : this.tmpColor);

      if (rung.isMutation) {
        this.mutationRungIndices.push(i);
      }
    }

    // Mutation plasma rings
    this.mutationRingMesh.count = this.mutationRungIndices.length;
    this.mutationRungIndices.forEach((rungIdx, mIdx) => {
      const center = this.rungCenters[rungIdx];
      this.dummyObj.position.copy(center);
      this.dummyObj.rotation.set(Math.PI * 0.35, rungIdx * 0.5, 0);
      this.dummyObj.scale.setScalar(1 + this.animState.explode * 0.35);
      this.dummyObj.updateMatrix();
      this.mutationRingMesh.setMatrixAt(mIdx, this.dummyObj.matrix);
    });

    this.rungLeftMesh.instanceMatrix.needsUpdate = true;
    this.rungRightMesh.instanceMatrix.needsUpdate = true;
    this.hitRungMesh.instanceMatrix.needsUpdate = true;
    this.nodeAMesh.instanceMatrix.needsUpdate = true;
    this.nodeBMesh.instanceMatrix.needsUpdate = true;
    this.bondMesh.instanceMatrix.needsUpdate = true;
    this.mutationRingMesh.instanceMatrix.needsUpdate = true;

    this.hitRungMesh.computeBoundingSphere();
    this.hitRungMesh.computeBoundingBox();

    if (this.rungLeftMesh.instanceColor) this.rungLeftMesh.instanceColor.needsUpdate = true;
    if (this.rungRightMesh.instanceColor) this.rungRightMesh.instanceColor.needsUpdate = true;
    if (this.nodeAMesh.instanceColor) this.nodeAMesh.instanceColor.needsUpdate = true;
    if (this.nodeBMesh.instanceColor) this.nodeBMesh.instanceColor.needsUpdate = true;
    if (this.bondMesh.instanceColor) this.bondMesh.instanceColor.needsUpdate = true;
  }

  private rebuildSatellites(genome: DnaRenderData) {
    // Explicitly dispose prior satellite geometries & materials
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
        anchor.y + 0.35,
        Math.sin(sat.orbitAngle) * sat.orbitRadius,
      );

      // Luminous filament arc from helix rung -> partner satellite node
      const midCtrl = anchor
        .clone()
        .lerp(satPos, 0.5)
        .add(new THREE.Vector3(0, 0.45, 0));
      const arcCurve = new THREE.QuadraticBezierCurve3(anchor, midCtrl, satPos);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(24));
      const arcMat = new THREE.LineBasicMaterial({
        color: sat.color,
        transparent: true,
        opacity: 0.48,
      });
      this.satelliteGroup.add(new THREE.Line(arcGeo, arcMat));

      // Satellite crystal node
      const satGeo = new THREE.OctahedronGeometry(0.14, 0);
      const satMat = new THREE.MeshStandardMaterial({
        color: sat.color,
        emissive: new THREE.Color(sat.color),
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.6,
      });
      const satMesh = new THREE.Mesh(satGeo, satMat);
      satMesh.position.copy(satPos);
      satMesh.userData = { baseY: satPos.y, phase: sat.orbitAngle };
      this.satelliteGroup.add(satMesh);
    });
  }

  private rebuildStarfield(genome: DnaRenderData) {
    const activeCount = Math.round(550 + genome.starfieldDensity * (MAX_STAR_COUNT - 550));
    const posArr = this.starsGeo.attributes.position.array as Float32Array;
    const colArr = this.starsGeo.attributes.color.array as Float32Array;

    const palette = [
      new THREE.Color(genome.palette.strandA),
      new THREE.Color(genome.palette.strandB),
      new THREE.Color('#f0f2fa'),
      new THREE.Color('#f472b6'),
    ];

    // Deterministic seeded LCG so same developer always gets exact same constellation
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
      const radius = 3.2 + rand() * 14.5;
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

    // Update shader time uniforms
    this.backboneMatA.uniforms.uTime.value = elapsed;
    this.backboneMatB.uniforms.uTime.value = elapsed;

    if (!this.reducedMotion) {
      // Smooth continuous rotation (slows gracefully when inspecting a clicked base pair)
      const baseSpin = this.selectedIndex !== -1 ? 0.08 : this.mode === 'sequencing' ? 1.4 : 0.32;
      this.helixGroup.rotation.y += dt * (baseSpin + this.animState.spinBoost);
      this.helixGroup.position.y = Math.sin(elapsed * 0.85) * 0.12;

      // Subtle pointer parallax tilt on root group
      const targetRotX = this.pointerInside ? this.pointerNdc.y * 0.08 : 0;
      const targetRotZ = this.pointerInside ? -this.pointerNdc.x * 0.06 : 0;
      this.rootGroup.rotation.x += (targetRotX - this.rootGroup.rotation.x) * 0.05;
      this.rootGroup.rotation.z += (targetRotZ - this.rootGroup.rotation.z) * 0.05;

      // Gentle starfield drift
      this.starsPoints.rotation.y -= dt * 0.035;

      // Bob satellite crystals
      this.satelliteGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && typeof child.userData.baseY === 'number') {
          child.position.y =
            child.userData.baseY + Math.sin(elapsed * 1.6 + child.userData.phase) * 0.09;
          child.rotation.y += dt * 1.1;
        }
      });

      if (this.selectionRing.visible) {
        this.selectionRing.rotation.z += dt * 1.4;
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
        this.selectionRing.scale.setScalar(pulse);
      }
    }

    // Raycasting ONCE per frame inside animate()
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

    // Render with optional adaptive bloom
    if (this.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Rolling FPS monitor + automatic GPU protection (disables bloom if FPS stays < 34)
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
    this.backboneMatA.dispose();
    this.backboneMatB.dispose();

    this.rungGeo.dispose();
    this.hitRungGeo.dispose();
    this.nodeGeo.dispose();
    this.bondGeo.dispose();
    this.ringGeo.dispose();
    this.rungMat.dispose();
    this.hitRungMat.dispose();
    this.nodeMat.dispose();
    this.bondMat.dispose();
    this.ringMat.dispose();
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

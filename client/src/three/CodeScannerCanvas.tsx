import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/utils';

/**
 * 3D Digital Code-Scanner Helix Canvas (Three.js r185.1)
 * Faithfully recreates `Comparing_Searching profile section.mp4` live at 60fps:
 * - Extreme diagonal close-up double helix with luminous electric-cyan outer rails
 * - High-contrast glowing monospace code/hex/commit glyph rungs packed with the
 *   live searched username & language tokens
 * - Molten-orange / hot-amber scanning pulse bands sweeping dynamically across
 *   individual code blocks as the helix rotates
 */

export interface CodeScannerCanvasProps {
  /** Username being sequenced — woven directly into the scrolling glyph rungs! */
  username?: string;
  /** Active sequencing stage (0..6) subtly accelerates scan speed & energy intensity. */
  stageProgress?: number;
  /** Switches scan pulse to rose-amber alert tint if an error state occurs. */
  status?: 'scanning' | 'complete' | 'error';
  className?: string;
}

const GLYPH_POOL = '0123456789ABCDEF{}[]<>/;:+=*#@';

function buildCodeGlyphAtlas(username: string): THREE.CanvasTexture {
  const width = 1024;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  const cleanTag = username.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 12) || 'DEVDNA';
  const tokenStream = `${cleanTag}  TS  PY  RS  GO  GIT  COMMIT  0x7F  AST  `;

  const rows = 8;
  const cols = 42;
  const cellW = width / cols;
  const cellH = height / rows;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';

  let seed = 4219;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Leave crisp breathing gaps so code blocks look authentic and readable
      if (rand() < 0.14) continue;

      const x = c * cellW + cellW * 0.5;
      const y = r * cellH + cellH * 0.5;
      const isHighlightBox = rand() > 0.72;
      const char =
        r % 3 === 0
          ? tokenStream[(c + r * 7) % tokenStream.length]
          : GLYPH_POOL[Math.floor(rand() * GLYPH_POOL.length)];

      if (char === ' ') continue;

      if (isHighlightBox) {
        // Crisp glowing mini square box around active code tokens (exact look of Comparing_Searching.mp4!)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(x - cellW * 0.4, y - cellH * 0.34, cellW * 0.8, cellH * 0.68);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(x - cellW * 0.4, y - cellH * 0.34, cellW * 0.8, cellH * 0.68);
      }

      ctx.fillStyle = isHighlightBox ? '#ffffff' : 'rgba(224, 242, 254, 0.86)';
      ctx.fillText(char, x, y);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const CODE_RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    vDepth = -mvPos.z;
  }
`;

const CODE_RIBBON_FRAG = /* glsl */ `
  uniform sampler2D uGlyphMap;
  uniform float uTime;
  uniform float uScanSpeed;
  uniform vec3 uBaseCyan;
  uniform vec3 uHotPulse;
  uniform float uErrorMode;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    // Scroll glyph strip subtly across each rung
    vec2 uv = vec2(vUv.x * 1.45 - uTime * 0.08, vUv.y);
    vec4 glyph = texture2D(uGlyphMap, uv);

    // Sweeping molten-orange / amber scan waves moving along the helix length (vUv.y) & rung (vUv.x)
    float wave1 = sin(vUv.y * 16.0 - uTime * uScanSpeed + vUv.x * 4.5);
    float wave2 = cos(vUv.y * 9.0 + uTime * (uScanSpeed * 0.65) - vUv.x * 6.0);
    float hotMask = smoothstep(0.62, 0.96, wave1 * 0.65 + wave2 * 0.35);

    // Soft glowing backdrop ribbon strip + sharp bright characters
    float edgeGlow = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 0.55);
    float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);

    // Depth fade so distant backside helix turns feel cinematic & soft while foreground pops razor-sharp
    float depthFocus = smoothstep(11.5, 4.2, vDepth);

    vec3 baseCol = mix(uBaseCyan, uHotPulse, uErrorMode * 0.65);
    vec3 finalCol = mix(baseCol, uHotPulse * 1.45, hotMask);

    // Character luminance + crisp cyan edge energy
    float glyphStrength = glyph.a * (1.15 + hotMask * 0.85);
    float railEdge = smoothstep(0.41, 0.5, abs(vUv.x - 0.5)) * 0.65;
    float alpha = (glyphStrength * 0.92 + edgeGlow * 0.12 + railEdge) * endFade * (0.28 + 0.72 * depthFocus);

    if (alpha < 0.02) discard;

    gl_FragColor = vec4(finalCol * (0.95 + glyphStrength * 0.55 + railEdge * 0.8), clamp(alpha, 0.0, 1.0));
  }
`;

function buildCodeLadderGeometry(rungCount: number, height: number, radius: number, turns: number) {
  // Build crisp flat horizontal glyph strips bridging Strand A <-> Strand B at each step
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const stripHalfH = 0.095;
  let vIndex = 0;

  for (let i = 0; i < rungCount; i++) {
    const t = i / (rungCount - 1);
    const y = (t - 0.5) * height;
    const angle = t * Math.PI * 2 * turns;

    const ax = Math.cos(angle) * radius;
    const az = Math.sin(angle) * radius;
    const bx = Math.cos(angle + Math.PI) * radius;
    const bz = Math.sin(angle + Math.PI) * radius;

    // 4 vertices for a crisp horizontal code-data rung quad
    positions.push(
      ax, y - stripHalfH, az,
      bx, y - stripHalfH, bz,
      bx, y + stripHalfH, bz,
      ax, y + stripHalfH, az,
    );

    const vRow0 = (i % 8) / 8;
    const vRow1 = vRow0 + 1 / 8;
    uvs.push(
      0, vRow0,
      1, vRow0,
      1, vRow1,
      0, vRow1,
    );

    indices.push(vIndex, vIndex + 1, vIndex + 2, vIndex, vIndex + 2, vIndex + 3);
    vIndex += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function checkWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export function CodeScannerCanvas({
  username = 'devdna',
  stageProgress = 0.35,
  status = 'scanning',
  className,
}: CodeScannerCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef(status);
  const progressRef = useRef(stageProgress);
  const [webglOk, setWebglOk] = useState<boolean>(() => checkWebGL());

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    progressRef.current = stageProgress;
  }, [stageProgress]);

  useEffect(() => {
    if (!webglOk) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglOk(false);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x020612, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020612, 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0.0, 0.0, 5.4);
    camera.lookAt(0, 0, 0);

    const helixGroup = new THREE.Group();
    // Diagonal close-up macro tilt matching Comparing_Searching profile section.mp4!
    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = -0.68;
    tiltGroup.rotation.x = 0.22;
    tiltGroup.add(helixGroup);
    scene.add(tiltGroup);

    const HELIX_LEN = 14.0;
    const HELIX_RAD = 1.52;
    const TURNS = 2.05;

    // 1. Dynamic code-glyph ladder geometry & glowing scan shader
    const glyphTex = buildCodeGlyphAtlas(username);
    const ladderGeo = buildCodeLadderGeometry(46, HELIX_LEN, HELIX_RAD, TURNS);
    const ladderMat = new THREE.ShaderMaterial({
      vertexShader: CODE_RIBBON_VERT,
      fragmentShader: CODE_RIBBON_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uGlyphMap: { value: glyphTex },
        uTime: { value: 0 },
        uScanSpeed: { value: 2.8 },
        uBaseCyan: { value: new THREE.Color('#0ea5e9') },
        uHotPulse: { value: new THREE.Color('#ff6b2b') },
        uErrorMode: { value: 0.0 },
      },
    });
    const ladderMesh = new THREE.Mesh(ladderGeo, ladderMat);
    helixGroup.add(ladderMesh);

    // 2. Twin luminous electric-cyan outer energy rails
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const y = (t - 0.5) * HELIX_LEN;
      const angle = t * Math.PI * 2 * TURNS;
      ptsA.push(new THREE.Vector3(Math.cos(angle) * HELIX_RAD, y, Math.sin(angle) * HELIX_RAD));
      ptsB.push(
        new THREE.Vector3(
          Math.cos(angle + Math.PI) * HELIX_RAD,
          y,
          Math.sin(angle + Math.PI) * HELIX_RAD,
        ),
      );
    }
    const railGeoA = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 140, 0.045, 12, false);
    const railGeoB = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 140, 0.045, 12, false);
    const railGlowGeoA = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 140, 0.11, 10, false);
    const railGlowGeoB = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 140, 0.11, 10, false);

    const railCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const railHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#0284c7'),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    helixGroup.add(
      new THREE.Mesh(railGeoA, railCoreMat),
      new THREE.Mesh(railGeoB, railCoreMat),
      new THREE.Mesh(railGlowGeoA, railHaloMat),
      new THREE.Mesh(railGlowGeoB, railHaloMat),
    );

    // 3. Ambient deep-space glowing specks
    const dustCount = 260;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color('#38bdf8'),
      size: 0.045,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionMq.matches;
    const onMotion = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionMq.addEventListener('change', onMotion);

    const timer = new THREE.Timer();
    timer.connect(document);
    let disposed = false;

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const cyanColor = new THREE.Color('#7dd3fc');
    const errColor = new THREE.Color('#fb7185');
    const doneColor = new THREE.Color('#34d399');

    const animate = (ts: number) => {
      if (disposed) return;
      timer.update(ts);
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();

      const targetErr = statusRef.current === 'error' ? 1.0 : 0.0;
      ladderMat.uniforms.uErrorMode.value +=
        (targetErr - ladderMat.uniforms.uErrorMode.value) * 0.08;

      const targetRail =
        statusRef.current === 'error'
          ? errColor
          : statusRef.current === 'complete'
            ? doneColor
            : cyanColor;
      railCoreMat.color.lerp(targetRail, 0.06);

      if (!reducedMotion) {
        const speedMult =
          statusRef.current === 'error'
            ? 0.25
            : 0.65 + progressRef.current * 0.6;
        ladderMat.uniforms.uTime.value = elapsed;
        helixGroup.rotation.y += dt * speedMult;
        helixGroup.position.y = Math.sin(elapsed * 0.5) * 0.28;
        dustPoints.rotation.y -= dt * 0.03;
      }

      renderer.render(scene, camera);
    };

    const onVis = () => {
      if (disposed) return;
      if (document.hidden) renderer.setAnimationLoop(null);
      else renderer.setAnimationLoop(animate);
    };
    document.addEventListener('visibilitychange', onVis);

    renderer.setAnimationLoop(animate);

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      motionMq.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVis);

      glyphTex.dispose();
      ladderGeo.dispose();
      ladderMat.dispose();
      railGeoA.dispose();
      railGeoB.dispose();
      railGlowGeoA.dispose();
      railGlowGeoB.dispose();
      railCoreMat.dispose();
      railHaloMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglOk, username]);

  if (!webglOk) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'relative h-full w-full bg-[radial-gradient(ellipse_at_50%_45%,rgba(14,165,233,0.24),transparent_60%),radial-gradient(ellipse_at_60%_55%,rgba(255,107,43,0.18),transparent_55%),#020612]',
          className,
        )}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative h-full w-full overflow-hidden bg-[#020612]', className)}
    />
  );
}

export default CodeScannerCanvas;

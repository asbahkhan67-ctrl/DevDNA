import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/utils';

/**
 * Live 3D Particle-Wave Silk Ribbon WebGL Canvas (Three.js r185.1)
 * Recreates the exact shallow-DOF silver-white & electric-sapphire flowing dot
 * wave topology of `Alive_Sign up page 2.mp4` blended with the luminous sapphire
 * vertical ribbon glow of `Alive_Sign up page 3.mp4` — 100% procedural, 60fps,
 * zero video bloat, interactive mouse parallax, and live form-typing energy pulse.
 */

export interface ParticleWaveCanvasProps {
  /** Increment to send a subtle luminous wave pulse across the 3D ribbons (e.g. while typing). */
  pulseNonce?: number;
  /** Switches subtle ribbon energy tint between 'signup' (ice-sapphire) and 'login' (sapphire-gold). */
  mode?: 'signup' | 'login';
  className?: string;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPulse;
  uniform float uFocusDist;
  uniform vec2 uPointer;
  uniform float uLayer;

  attribute float aRow;
  attribute float aCol;

  varying float vCrest;
  varying float vBlur;
  varying float vDepthFade;
  varying float vEdgeFade;
  varying float vPulseGlow;

  // Lightweight deterministic harmonic wave field (multi-octave silk folds)
  float waveField(vec2 p, float t, float layerOffset) {
    float w1 = sin(p.x * 0.72 + t * 0.58 + layerOffset) * cos(p.y * 0.55 - t * 0.34);
    float w2 = sin(p.x * 1.48 - p.y * 0.92 + t * 0.85) * 0.52;
    float w3 = cos(p.x * 0.42 + p.y * 1.35 + t * 0.44) * 0.65;
    float fold = sin((p.x * 0.9 + p.y * 0.7) + sin(p.y * 0.8 - t * 0.4) * 1.4) * 0.58;
    return (w1 + w2 + w3 + fold) * 0.68;
  }

  void main() {
    vec3 pos = position;
    float t = uTime;
    float layerPhase = uLayer * 2.15;

    // Sculpt undulating 3D silk topology (matches Sign up 2.mp4 curling ribbons)
    float h = waveField(pos.xz, t, layerPhase);
    float lateralCurl = sin(pos.z * 0.68 + t * 0.48 + layerPhase) * 0.72;
    pos.x += lateralCurl * (0.35 + abs(pos.z) * 0.14);
    pos.y += h * (uLayer > 0.5 ? 1.15 : 0.95);

    // Subtle pointer attraction/repulsion ripple
    vec2 ptrWorld = uPointer * vec2(3.6, 2.2);
    float ptrDist = length(pos.xz - ptrWorld);
    pos.y += exp(-ptrDist * 0.42) * 0.42;

    // Live typing / mode-toggle energy ripple sweeping left -> right
    float waveFront = sin(pos.x * 1.6 - t * 4.5) * 0.5 + 0.5;
    float pulseBoost = uPulse * (0.35 + 0.65 * waveFront);
    pos.y += pulseBoost * 0.24;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float dist = max(1.2, -mvPosition.z);

    // Shallow camera depth-of-field factor (0 = razor sharp, 1 = dreamy cinema bokeh)
    float dof = clamp(abs(dist - uFocusDist) / 4.2, 0.0, 1.0);
    vBlur = dof;
    vCrest = clamp((h + 1.15) * 0.46, 0.0, 1.0);
    vDepthFade = smoothstep(14.5, 4.2, dist);
    vPulseGlow = pulseBoost;

    // Softly feather outer ribbon boundaries so no hard mesh edges ever show
    float edgeU = smoothstep(0.0, 0.14, aCol) * smoothstep(1.0, 0.86, aCol);
    float edgeV = smoothstep(0.0, 0.16, aRow) * smoothstep(1.0, 0.84, aRow);
    vEdgeFade = edgeU * edgeV;

    // Sharp fine particles at focal plane, slightly softer larger bokeh off-focus
    float baseSize = mix(19.5, 38.0, dof) * (0.85 + vCrest * 0.4);
    gl_PointSize = clamp((baseSize * uPixelRatio) / dist, 1.8, 24.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLow;
  uniform vec3 uColorMid;
  uniform vec3 uColorHigh;
  uniform vec3 uColorPulse;
  uniform float uOpacity;

  varying float vCrest;
  varying float vBlur;
  varying float vDepthFade;
  varying float vEdgeFade;
  varying float vPulseGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp pinpoint core when in focus; soft glowing bokeh disc when out of focus
    float sharpness = mix(0.18, 0.48, vBlur);
    float alpha = 1.0 - smoothstep(0.5 - sharpness, 0.5, d);
    alpha = pow(alpha, mix(1.4, 2.2, vBlur));

    // Rich silver-white -> electric ice-sapphire gradient along wave height
    vec3 col = mix(uColorLow, uColorMid, smoothstep(0.12, 0.62, vCrest));
    col = mix(col, uColorHigh, smoothstep(0.58, 0.96, vCrest));
    col = mix(col, uColorPulse, clamp(vPulseGlow * 0.65, 0.0, 0.65));

    // Boost brightness on sharp focal dots so they sparkle cleanly like Sign up 2.mp4
    float focalBoost = mix(1.28, 0.52, vBlur);
    float finalAlpha = alpha * vDepthFade * vEdgeFade * uOpacity * focalBoost;

    gl_FragColor = vec4(col * (1.0 + vCrest * 0.25), clamp(finalAlpha, 0.0, 1.0));
  }
`;

function buildWaveGeometry(cols: number, rows: number, width: number, depth: number, yOffset: number) {
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const aCol = new Float32Array(count);
  const aRow = new Float32Array(count);

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const z = (v - 0.5) * depth;
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const x = (u - 0.5) * width;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = yOffset;
      positions[idx * 3 + 2] = z;
      aCol[idx] = u;
      aRow[idx] = v;
      idx++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aCol', new THREE.BufferAttribute(aCol, 1));
  geo.setAttribute('aRow', new THREE.BufferAttribute(aRow, 1));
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

export function ParticleWaveCanvas({
  pulseNonce = 0,
  mode = 'signup',
  className,
}: ParticleWaveCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pulseTargetRef = useRef(0);
  const modeRef = useRef(mode);
  const [webglOk, setWebglOk] = useState<boolean>(() => checkWebGL());

  useEffect(() => {
    modeRef.current = mode;
    pulseTargetRef.current = Math.min(1, pulseTargetRef.current + 0.7);
  }, [mode]);

  useEffect(() => {
    if (pulseNonce > 0) {
      pulseTargetRef.current = Math.min(1, pulseTargetRef.current + 0.55);
    }
  }, [pulseNonce]);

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

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x02050d, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    camera.position.set(0.0, 1.95, 7.6);
    camera.lookAt(0, -0.35, 0);

    // Layer 1: Dense sweeping silver-white & pale ice-cyan silk dot wave (Sign up 2.mp4)
    const geoPrimary = buildWaveGeometry(168, 82, 11.8, 7.6, -0.85);
    const matPrimary = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uPulse: { value: 0 },
        uFocusDist: { value: 7.2 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uLayer: { value: 0.0 },
        uColorLow: { value: new THREE.Color('#1d4ed8') },
        uColorMid: { value: new THREE.Color('#7dd3fc') },
        uColorHigh: { value: new THREE.Color('#ffffff') },
        uColorPulse: { value: new THREE.Color('#38bdf8') },
        uOpacity: { value: 0.94 },
      },
    });
    const pointsPrimary = new THREE.Points(geoPrimary, matPrimary);
    pointsPrimary.rotation.x = 0.24;
    pointsPrimary.rotation.z = -0.14;
    scene.add(pointsPrimary);

    // Layer 2: Upper electric-sapphire ethereal crest ribbon (blends Sign up 2.mp4 + 3.mp4)
    const geoCrest = buildWaveGeometry(124, 48, 10.2, 5.8, 0.78);
    const matCrest = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uPulse: { value: 0 },
        uFocusDist: { value: 7.9 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uLayer: { value: 1.0 },
        uColorLow: { value: new THREE.Color('#1e40af') },
        uColorMid: { value: new THREE.Color('#3b82f6') },
        uColorHigh: { value: new THREE.Color('#e0f2fe') },
        uColorPulse: { value: new THREE.Color('#fbbf24') },
        uOpacity: { value: 0.84 },
      },
    });
    const pointsCrest = new THREE.Points(geoCrest, matCrest);
    pointsCrest.rotation.x = 0.36;
    pointsCrest.rotation.z = 0.22;
    scene.add(pointsCrest);

    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const signupPulseColor = new THREE.Color('#38bdf8');
    const loginPulseColor = new THREE.Color('#f59e0b');

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionMq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionMq.addEventListener('change', onMotionChange);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerTarget.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const timer = new THREE.Timer();
    timer.connect(document);
    let disposed = false;

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      matPrimary.uniforms.uPixelRatio.value = nextDpr;
      matCrest.uniforms.uPixelRatio.value = nextDpr;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const animate = (timestamp: number) => {
      if (disposed) return;
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();

      // Smooth pointer & pulse decay
      pointerSmooth.lerp(pointerTarget, 0.045);
      pulseTargetRef.current = Math.max(0, pulseTargetRef.current - dt * 1.15);

      const targetTint = modeRef.current === 'login' ? loginPulseColor : signupPulseColor;
      matPrimary.uniforms.uColorPulse.value.lerp(targetTint, 0.06);

      const tVal = reducedMotion ? 1.8 : elapsed * 0.72;
      matPrimary.uniforms.uTime.value = tVal;
      matCrest.uniforms.uTime.value = tVal * 0.88 + 1.4;
      matPrimary.uniforms.uPulse.value = pulseTargetRef.current;
      matCrest.uniforms.uPulse.value = pulseTargetRef.current;
      matPrimary.uniforms.uPointer.value.copy(pointerSmooth);
      matCrest.uniforms.uPointer.value.copy(pointerSmooth);

      if (!reducedMotion) {
        camera.position.x = pointerSmooth.x * 0.55;
        camera.position.y = 1.95 + pointerSmooth.y * 0.35;
        camera.lookAt(0, -0.32, 0);
      }

      renderer.render(scene, camera);
    };

    const onVisibility = () => {
      if (disposed) return;
      if (document.hidden) {
        renderer.setAnimationLoop(null);
      } else {
        renderer.setAnimationLoop(animate);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    renderer.setAnimationLoop(animate);

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      motionMq.removeEventListener('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      geoPrimary.dispose();
      matPrimary.dispose();
      geoCrest.dispose();
      matCrest.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglOk]);

  if (!webglOk) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'relative h-full w-full bg-[radial-gradient(ellipse_at_60%_45%,rgba(37,99,235,0.28),transparent_62%),radial-gradient(ellipse_at_30%_75%,rgba(56,189,248,0.18),transparent_55%),#02050d]',
          className,
        )}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative h-full w-full overflow-hidden bg-[#02050d]', className)}
    />
  );
}

export default ParticleWaveCanvas;

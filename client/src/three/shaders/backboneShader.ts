import * as THREE from 'three';

const BACKBONE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BACKBONE_FRAG = /* glsl */ `
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;
  uniform vec3 uGlowColor;
  uniform float uTime;
  uniform float uRarityLevel;
  uniform float uPulseSpeed;
  uniform float uShockProgress;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  vec3 cosinePalette(float t) {
    vec3 a = vec3(0.55, 0.52, 0.65);
    vec3 b = vec3(0.45, 0.42, 0.45);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.05, 0.35, 0.68);
    return a + b * cos(6.28318 * (c * t + d));
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);

    // Fresnel bioluminescent glass rim
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    // Base smooth strand gradient along tube length (vUv.x: 0 bottom -> 1 top)
    vec3 baseCol = mix(uColorPrimary, uColorSecondary, smoothstep(0.05, 0.95, vUv.x));

    // Iridescent / Holographic foil boost driven by Rarity Tier
    float holoPhase = vUv.x * 2.5 + (1.0 - ndotv) * 1.6 - uTime * 0.35;
    vec3 holoCol = cosinePalette(holoPhase);
    float holoMix = smoothstep(0.35, 1.0, uRarityLevel) * (0.28 + 0.55 * fresnel);
    vec3 col = mix(baseCol, holoCol, holoMix);

    // Commit Rhythm breathing energy pulse climbing up the helix
    float wave = sin(vUv.x * 14.0 - uTime * uPulseSpeed) * 0.5 + 0.5;
    float pulse = pow(wave, 5.0) * 0.48;

    // Archetype / Sequencing morph shockwave ring
    float shockDist = abs(vUv.x - uShockProgress);
    float shockBand = smoothstep(0.14, 0.0, shockDist) * step(0.001, uShockProgress) * step(uShockProgress, 0.999);

    vec3 emissive = col * (0.38 + pulse) + uGlowColor * (fresnel * 1.15) + vec3(0.75, 0.96, 1.0) * (shockBand * 1.65);
    float alpha = clamp(uOpacity * (0.58 + fresnel * 0.42 + shockBand * 0.35), 0.12, 1.0);

    gl_FragColor = vec4(emissive, alpha);
  }
`;

export interface BackboneShaderUniforms {
  uColorPrimary: { value: THREE.Color };
  uColorSecondary: { value: THREE.Color };
  uGlowColor: { value: THREE.Color };
  uTime: { value: number };
  uRarityLevel: { value: number };
  uPulseSpeed: { value: number };
  uShockProgress: { value: number };
  uOpacity: { value: number };
}

export function createBackboneShaderMaterial(
  primaryHex: string,
  secondaryHex: string,
  glowHex: string,
): THREE.ShaderMaterial {
  const uniforms: BackboneShaderUniforms = {
    uColorPrimary: { value: new THREE.Color(primaryHex) },
    uColorSecondary: { value: new THREE.Color(secondaryHex) },
    uGlowColor: { value: new THREE.Color(glowHex) },
    uTime: { value: 0 },
    uRarityLevel: { value: 0.7 },
    uPulseSpeed: { value: 2.2 },
    uShockProgress: { value: 0 },
    uOpacity: { value: 0.94 },
  };

  return new THREE.ShaderMaterial({
    vertexShader: BACKBONE_VERT,
    fragmentShader: BACKBONE_FRAG,
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}

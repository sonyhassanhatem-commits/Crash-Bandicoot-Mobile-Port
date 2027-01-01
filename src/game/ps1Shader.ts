import * as THREE from 'three';

export const ps1Uniforms = {
  uSnapGrid: { value: new THREE.Vector2(220, 160) },
  uDitherStrength: { value: 1.0 },
};

export function applyPs1Options(ps1Dither: boolean, vertexJitter: boolean): void {
  ps1Uniforms.uDitherStrength.value = ps1Dither ? 1.0 : 0.0;
  if (vertexJitter) {
    ps1Uniforms.uSnapGrid.value.set(220, 160);
  } else {
    ps1Uniforms.uSnapGrid.value.set(0, 0);
  }
}

export function patchPs1Shader(material: THREE.Material): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSnapGrid = ps1Uniforms.uSnapGrid;
    shader.uniforms.uDitherStrength = ps1Uniforms.uDitherStrength;

    // Guard w > 0.15 so behind-camera vertices NEVER invert or collapse floor polygons
    shader.vertexShader =
      'uniform vec2 uSnapGrid;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if (uSnapGrid.x > 1.0 && gl_Position.w > 0.15) {
          vec4 snapped = gl_Position;
          snapped.xyz = gl_Position.xyz / gl_Position.w;
          snapped.x = floor(uSnapGrid.x * snapped.x + 0.5) / uSnapGrid.x;
          snapped.y = floor(uSnapGrid.y * snapped.y + 0.5) / uSnapGrid.y;
          snapped.xyz *= gl_Position.w;
          gl_Position = snapped;
        }`,
      );

    shader.fragmentShader =
      `uniform float uDitherStrength;
      float ps1Bayer2x2(float u, float v) {
        return 2.0 * u + 3.0 * v - 4.0 * u * v;
      }
      float ps1Bayer4x4(vec2 coord) {
        vec2 p = mod(floor(coord), 4.0);
        vec2 lo = mod(p, 2.0);
        vec2 hi = floor(p * 0.5);
        return (4.0 * ps1Bayer2x2(lo.x, lo.y) + ps1Bayer2x2(hi.x, hi.y)) * 0.0625 - 0.46875;
      }\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        if (uDitherStrength > 0.5) {
          float bayer = ps1Bayer4x4(gl_FragCoord.xy);
          const float levels = 22.0;
          gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + bayer + 0.5) / levels, 0.0, 1.0);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'ps1_retro_v3';
}

export interface Ps1MaterialOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture;
  roughness?: number;
  metalness?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  vertexColors?: boolean;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

export function createPs1Material(
  opts: Ps1MaterialOptions = {},
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : (opts.color ?? 0xffffff),
    map: opts.map ?? null,
    roughness: opts.roughness ?? 0.92,
    metalness: opts.metalness ?? 0.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1.0,
    vertexColors: opts.vertexColors ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    side: opts.side ?? THREE.FrontSide,
    flatShading: true,
  });
  patchPs1Shader(mat);
  return mat;
}

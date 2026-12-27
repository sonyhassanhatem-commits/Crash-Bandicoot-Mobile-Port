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
      float ps1Bayer4x4(vec2 coord) {
        vec2 p = mod(floor(coord), 4.0);
        float a = mod(p.y, 2.0) * 2.0 + mod(p.x, 2.0);
        float b = floor(p.y * 0.5) * 2.0 + floor(p.x * 0.5);
        float mA = (a < 0.5) ? 0.0 : ((a < 1.5) ? 2.0 : ((a < 2.5) ? 3.0 : 1.0));
        float mB = (b < 0.5) ? 0.0 : ((b < 1.5) ? 2.0 : ((b < 2.5) ? 3.0 : 1.0));
        return ((mA * 4.0 + mB) / 16.0) - 0.46875;
      }\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        if (uDitherStrength > 0.5) {
          float bayer = ps1Bayer4x4(gl_FragCoord.xy);
          float levels = 22.0;
          gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + bayer + 0.5) / levels, 0.0, 1.0);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'ps1_retro_v2';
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

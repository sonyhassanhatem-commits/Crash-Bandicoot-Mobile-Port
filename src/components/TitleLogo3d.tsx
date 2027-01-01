import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import { getActivePerfProfile } from '../game/mobileProfile';
import {
  buildCurvedPlaqueBoard,
  plaqueArchYAt,
  plaqueCurveZAt,
} from '../game/ps1Plaque3d';
import { patchPs1Shader } from '../game/ps1Shader';
import { buildCrashLetterShape } from '../game/ps1Text3d';

interface TitleLogo3dProps {
  className?: string;
}

export const TitleLogo3d: React.FC<TitleLogo3dProps> = ({
  className = 'relative w-[440px] sm:w-[560px] max-w-[92vw] h-[165px] sm:h-[212px] select-none',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [glUnavailable, setGlUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maybeRenderer = createSafeWebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    if (!maybeRenderer) {
      setGlUnavailable(true);
      return;
    }
    const renderer = maybeRenderer;
    setGlUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;

    const w = Math.max(container.clientWidth, 260);
    const h = Math.max(container.clientHeight, 100);
    const ps1W = 360;
    const ps1H = Math.max(120, Math.round(ps1W * (h / w)));
    renderer.setSize(ps1W, ps1H, false);
    renderer.domElement.className = 'w-full h-full block pointer-events-none';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 40);
    camera.position.set(0.14, -0.44, 5.45);
    camera.lookAt(0, 0.04, 0);

    const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.35);
    keyLight.position.set(0.4, 4.4, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb560, 1.3);
    rimLight.position.set(-3.8, -2.8, 3.6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xa4b8e8, 0x1e0602, 0.74);
    scene.add(hemiLight);

    const centerSpot = new THREE.SpotLight(0xffa43c, 4.8, 13, Math.PI * 0.34, 0.65, 1.4);
    centerSpot.position.set(0, 1.5, 5.2);
    scene.add(centerSpot);
    scene.add(centerSpot.target);

    const disposables: Array<{ dispose: () => void }> = [];
    const plaqueGroup = buildCurvedPlaqueBoard(disposables);
    scene.add(plaqueGroup);

    // Upper Row: True 3D Extruded Electric-Yellow "BANDICOOT"
    const goldFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffef00,
      emissive: 0xd9b800,
      emissiveIntensity: 0.66,
      roughness: 0.44,
      metalness: 0.05,
      flatShading: true,
      toneMapped: false,
    });
    const goldSideMat = new THREE.MeshStandardMaterial({
      color: 0x6c5202,
      emissive: 0x1c1400,
      emissiveIntensity: 0.34,
      roughness: 0.66,
      metalness: 0.18,
      flatShading: true,
    });
    const letterShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050100,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    patchPs1Shader(goldFrontMat);
    patchPs1Shader(goldSideMat);
    disposables.push(goldFrontMat, goldSideMat, letterShadowMat);

    const topSpecs = [
      { ch: 'B', x: -2.14, scale: 0.62, rotZ: 0.085 },
      { ch: 'A', x: -1.60, scale: 0.60, rotZ: 0.068 },
      { ch: 'N', x: -1.05, scale: 0.60, rotZ: 0.045 },
      { ch: 'D', x: -0.50, scale: 0.60, rotZ: 0.02 },
      { ch: 'I', x: -0.05, scale: 0.60, rotZ: 0.0 },
      { ch: 'C', x: 0.42, scale: 0.60, rotZ: -0.025 },
      { ch: 'O', x: 0.99, scale: 0.60, rotZ: -0.048 },
      { ch: 'O', x: 1.57, scale: 0.60, rotZ: -0.068 },
      { ch: 'T', x: 2.13, scale: 0.62, rotZ: -0.088 },
    ];

    for (const l of topSpecs) {
      const shape = buildCrashLetterShape(l.ch);
      if (!shape) continue;
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.44,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.038,
        bevelSegments: 1,
        curveSegments: 3,
      });
      extrudeGeo.translate(0, 0, -0.14);
      const shadowGeo = new THREE.ShapeGeometry(shape, 3);
      disposables.push(extrudeGeo, shadowGeo);

      const letterGroup = new THREE.Group();
      letterGroup.position.set(
        l.x,
        0.56 + plaqueArchYAt(l.x) * 0.92,
        0.34 + plaqueCurveZAt(l.x),
      );
      letterGroup.rotation.set(-0.14, -l.x * 0.075, l.rotZ);
      letterGroup.scale.set(l.scale, l.scale * 1.12, 1);

      const mesh = new THREE.Mesh(extrudeGeo, [goldFrontMat, goldSideMat]);
      const shadowMesh = new THREE.Mesh(shadowGeo, letterShadowMat);
      shadowMesh.position.set(0.03, -0.13, -0.15);
      shadowMesh.scale.set(1.06, 1.06, 1);
      letterGroup.add(mesh, shadowMesh);
      plaqueGroup.add(letterGroup);
    }

    // Lower Row: True 3D Extruded Ivory-Cream "ISLAND '96"
    const subFrontMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e8,
      emissive: 0xa69470,
      emissiveIntensity: 0.36,
      roughness: 0.42,
      metalness: 0.04,
      flatShading: true,
      toneMapped: false,
    });
    const subSideMat = new THREE.MeshStandardMaterial({
      color: 0x3b2006,
      emissive: 0x120801,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      metalness: 0.1,
      flatShading: true,
    });
    patchPs1Shader(subFrontMat);
    patchPs1Shader(subSideMat);
    disposables.push(subFrontMat, subSideMat);

    const subSpecs = [
      { ch: 'I', x: -1.46, scale: 0.39 },
      { ch: 'S', x: -1.14, scale: 0.39 },
      { ch: 'L', x: -0.78, scale: 0.39 },
      { ch: 'A', x: -0.40, scale: 0.39 },
      { ch: 'N', x: -0.02, scale: 0.39 },
      { ch: 'D', x: 0.36, scale: 0.39 },
      { ch: "'", x: 0.72, scale: 0.38 },
      { ch: '9', x: 1.00, scale: 0.40 },
      { ch: '6', x: 1.38, scale: 0.40 },
    ];

    for (const s of subSpecs) {
      const shape = buildCrashLetterShape(s.ch);
      if (!shape) continue;
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.042,
        bevelSize: 0.032,
        bevelSegments: 1,
        curveSegments: 3,
      });
      extrudeGeo.translate(0, 0, -0.11);
      const shadowGeo = new THREE.ShapeGeometry(shape, 3);
      disposables.push(extrudeGeo, shadowGeo);

      const subGroup = new THREE.Group();
      subGroup.position.set(
        s.x,
        -0.46 + plaqueArchYAt(s.x) * 0.85,
        0.31 + plaqueCurveZAt(s.x),
      );
      subGroup.rotation.set(-0.08, -s.x * 0.07, -s.x * 0.028);
      subGroup.scale.set(s.scale, s.scale * 1.12, 1);

      const mesh = new THREE.Mesh(extrudeGeo, [subFrontMat, subSideMat]);
      const shadowMesh = new THREE.Mesh(shadowGeo, letterShadowMat);
      shadowMesh.position.set(0.03, -0.12, -0.12);
      shadowMesh.scale.set(1.06, 1.06, 1);
      subGroup.add(mesh, shadowMesh);
      plaqueGroup.add(subGroup);
    }

    const handleResize = () => {
      if (!container) return;
      const cw = Math.max(container.clientWidth, 260);
      const ch = Math.max(container.clientHeight, 100);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(ps1W, Math.max(120, Math.round(ps1W * (ch / cw))), false);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const startMs = performance.now();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setGlUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    function applyPose(elapsedSec: number) {
      if (prefersReducedMotion) {
        plaqueGroup.rotation.set(-0.04, 0.08, 0);
        return;
      }
      plaqueGroup.rotation.x = -0.04 + Math.cos(elapsedSec * 1.45) * 0.035;
      plaqueGroup.rotation.y = 0.08 + Math.sin(elapsedSec * 1.25) * 0.085;
      plaqueGroup.rotation.z = Math.sin(elapsedSec * 1.05) * 0.015;
    }

    const frameIntervalMs = isSoftwareGl ? 45 : getActivePerfProfile('auto').uiLogoFrameIntervalMs;

    function tick() {
      if (disposed) return;
      if (document.hidden) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 160);
        return;
      }
      const elapsedSec = (performance.now() - startMs) / 1000;
      applyPose(elapsedSec);
      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (frameIntervalMs > 0) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, frameIntervalMs);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    applyPose(0);
    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      if (frameIntervalMs > 0) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, frameIntervalMs);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      role="img"
      aria-label="Bandicoot Island '96"
      data-testid="title-logo-3d"
      className={className}
    >
      <div
        ref={mountRef}
        aria-hidden="true"
        className={`w-full h-full ${glUnavailable ? 'hidden' : 'block'}`}
      />
      {glUnavailable && (
        <div className="ps1-plank-panel rounded-lg w-full h-full flex flex-col items-center justify-center px-4 text-center">
          <div className="font-display text-2xl sm:text-4xl text-[#ffef00] ps1-outline tracking-wide leading-none">
            BANDICOOT
          </div>
          <div className="mt-1 font-display text-sm sm:text-lg text-[#fff8e8] ps1-outline-sm tracking-widest">
            ISLAND &apos;96
          </div>
        </div>
      )}
      <span className="sr-only">BANDICOOT ISLAND &apos;96</span>
    </div>
  );
};

interface PlaqueBanner3dProps {
  title: string;
  subtitle?: string;
  testId?: string;
  className?: string;
}

export const PlaqueBanner3d: React.FC<PlaqueBanner3dProps> = ({
  title,
  subtitle = '',
  testId,
  className = 'relative w-[420px] sm:w-[520px] max-w-[92vw] h-[142px] sm:h-[178px] select-none',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [glUnavailable, setGlUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maybeRenderer = createSafeWebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    if (!maybeRenderer) {
      setGlUnavailable(true);
      return;
    }
    const renderer = maybeRenderer;
    setGlUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;

    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 96);
    const ps1W = 340;
    const ps1H = Math.max(115, Math.round(ps1W * (h / w)));
    renderer.setSize(ps1W, ps1H, false);
    renderer.domElement.className = 'w-full h-full block pointer-events-none';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 40);
    camera.position.set(0.1, -0.34, 5.45);
    camera.lookAt(0, 0.04, 0);

    const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.35);
    keyLight.position.set(0.4, 4.4, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb560, 1.3);
    rimLight.position.set(-3.8, -2.8, 3.6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xa4b8e8, 0x1e0602, 0.74);
    scene.add(hemiLight);

    const centerSpot = new THREE.SpotLight(0xffa43c, 4.8, 13, Math.PI * 0.34, 0.65, 1.4);
    centerSpot.position.set(0, 1.5, 5.2);
    scene.add(centerSpot);
    scene.add(centerSpot.target);

    const disposables: Array<{ dispose: () => void }> = [];
    const plaqueGroup = buildCurvedPlaqueBoard(disposables);
    scene.add(plaqueGroup);

    const goldFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffef00,
      emissive: 0xd9b800,
      emissiveIntensity: 0.66,
      roughness: 0.44,
      metalness: 0.05,
      flatShading: true,
      toneMapped: false,
    });
    const goldSideMat = new THREE.MeshStandardMaterial({
      color: 0x6c5202,
      emissive: 0x1c1400,
      emissiveIntensity: 0.34,
      roughness: 0.66,
      metalness: 0.18,
      flatShading: true,
    });
    const subFrontMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e8,
      emissive: 0xa69470,
      emissiveIntensity: 0.36,
      roughness: 0.42,
      metalness: 0.04,
      flatShading: true,
      toneMapped: false,
    });
    const subSideMat = new THREE.MeshStandardMaterial({
      color: 0x3b2006,
      emissive: 0x120801,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      metalness: 0.1,
      flatShading: true,
    });
    const letterShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050100,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    patchPs1Shader(goldFrontMat);
    patchPs1Shader(goldSideMat);
    patchPs1Shader(subFrontMat);
    patchPs1Shader(subSideMat);
    disposables.push(goldFrontMat, goldSideMat, subFrontMat, subSideMat, letterShadowMat);

    const layoutRow = (
      rawText: string,
      baseScale: number,
      maxSpan: number,
      baseY: number,
      baseZ: number,
      depth: number,
      bevelT: number,
      bevelS: number,
      frontM: THREE.Material,
      sideM: THREE.Material,
      archMult: number,
    ) => {
      const chars = rawText.toUpperCase().split('');
      const entries: Array<{ ch: string; widthWeight: number }> = chars.map((ch) => ({
        ch,
        widthWeight:
          ch === ' '
            ? 0.48
            : ch === "'" || ch === '.'
              ? 0.45
              : ch === 'I' || ch === '1'
                ? 0.62
                : ch === 'W' || ch === 'M'
                  ? 1.06
                  : 0.88,
      }));
      const rawUnits = entries.reduce((acc, e) => acc + e.widthWeight, 0);
      const scale = Math.min(baseScale, maxSpan / Math.max(1, rawUnits));
      const totalWidth = rawUnits * scale;
      let cursor = -totalWidth * 0.5;

      for (const e of entries) {
        const step = e.widthWeight * scale;
        const cx = cursor + step * 0.5;
        cursor += step;
        if (e.ch === ' ') continue;
        const shape = buildCrashLetterShape(e.ch);
        if (!shape) continue;
        const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: bevelT,
          bevelSize: bevelS,
          bevelSegments: 1,
          curveSegments: 3,
        });
        extrudeGeo.translate(0, 0, -depth * 0.34);
        const shadowGeo = new THREE.ShapeGeometry(shape, 3);
        disposables.push(extrudeGeo, shadowGeo);

        const g = new THREE.Group();
        g.position.set(
          cx,
          baseY + plaqueArchYAt(cx) * archMult,
          baseZ + plaqueCurveZAt(cx),
        );
        g.rotation.set(-0.11, -cx * 0.075, -cx * 0.036);
        g.scale.set(scale, scale * 1.12, 1);

        const mesh = new THREE.Mesh(extrudeGeo, [frontM, sideM]);
        const shadowMesh = new THREE.Mesh(shadowGeo, letterShadowMat);
        shadowMesh.position.set(0.03, -0.12, -depth * 0.36);
        shadowMesh.scale.set(1.06, 1.06, 1);
        g.add(mesh, shadowMesh);
        plaqueGroup.add(g);
      }
    };

    layoutRow(
      title,
      0.58,
      4.55,
      subtitle ? 0.52 : 0.08,
      0.34,
      0.42,
      0.048,
      0.036,
      goldFrontMat,
      goldSideMat,
      0.92,
    );
    if (subtitle) {
      layoutRow(
        subtitle,
        0.38,
        3.6,
        -0.48,
        0.31,
        0.32,
        0.04,
        0.03,
        subFrontMat,
        subSideMat,
        0.85,
      );
    }

    const handleResize = () => {
      if (!container) return;
      const cw = Math.max(container.clientWidth, 240);
      const ch = Math.max(container.clientHeight, 96);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(ps1W, Math.max(115, Math.round(ps1W * (ch / cw))), false);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const startMs = performance.now();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setGlUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    function applyPose(elapsedSec: number) {
      if (prefersReducedMotion) {
        plaqueGroup.rotation.set(-0.04, 0.06, 0);
        return;
      }
      plaqueGroup.rotation.x = -0.04 + Math.cos(elapsedSec * 1.45) * 0.032;
      plaqueGroup.rotation.y = 0.06 + Math.sin(elapsedSec * 1.25) * 0.075;
      plaqueGroup.rotation.z = Math.sin(elapsedSec * 1.05) * 0.014;
    }

    const perfProfile = getActivePerfProfile('auto');
    const frameIntervalMs = isSoftwareGl ? 45 : perfProfile.uiLogoFrameIntervalMs;

    function scheduleNext() {
      if (disposed || prefersReducedMotion || document.hidden) return;
      if (frameIntervalMs > 0) {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !document.hidden) rafId = window.requestAnimationFrame(tick);
        }, frameIntervalMs);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function tick() {
      if (disposed || document.hidden) return;
      const elapsedSec = (performance.now() - startMs) / 1000;
      applyPose(elapsedSec);
      renderer.render(scene, camera);
      scheduleNext();
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (timeoutId) {
          window.clearTimeout(timeoutId);
          timeoutId = 0;
        }
      } else if (!disposed && !prefersReducedMotion) {
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    applyPose(0);
    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [title, subtitle]);

  return (
    <div
      role="img"
      aria-label={subtitle ? `${title} ${subtitle}` : title}
      data-testid={testId}
      className={className}
    >
      <div
        ref={mountRef}
        aria-hidden="true"
        className={`w-full h-full ${glUnavailable ? 'hidden' : 'block'}`}
      />
      {glUnavailable && (
        <div className="ps1-plank-panel rounded-lg w-full h-full flex flex-col items-center justify-center px-4 text-center">
          <div className="font-display text-2xl sm:text-3xl text-[#ffef00] ps1-outline tracking-wide uppercase leading-none">
            {title}
          </div>
          {subtitle && (
            <div className="mt-1 font-display text-xs sm:text-sm text-[#fff8e8] ps1-outline-sm tracking-wider uppercase">
              {subtitle}
            </div>
          )}
        </div>
      )}
      <span className="sr-only">{title}</span>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import { getActivePerfProfile } from '../game/mobileProfile';
import { createPs1PointerMesh, createPs1WordGroup } from '../game/ps1Text3d';

export interface Ps1MenuItem {
  id: string;
  label3d: string;
  ariaLabel?: string;
  isStart?: boolean;
  action: () => void;
}

interface Ps1MenuList3dProps {
  items: readonly Ps1MenuItem[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  navAriaLabel: string;
  testId?: string;
  align?: 'left' | 'center';
  letterScale?: number;
  className?: string;
}

export const Ps1MenuList3d: React.FC<Ps1MenuList3dProps> = ({
  items,
  selectedIndex,
  onSelectIndex,
  navAriaLabel,
  testId,
  align = 'left',
  letterScale = 0.42,
  className = 'relative w-[400px] sm:w-[540px] max-w-[92vw] h-[220px] sm:h-[264px] pointer-events-auto',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedIndexRef = useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;
  const [glUnavailable, setGlUnavailable] = useState(false);

  const itemsKey = useMemo(
    () => items.map((item) => `${item.id}:${item.label3d}`).join('|'),
    [items],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container || items.length === 0) return;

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

    const ps1W = 360;
    const initW = Math.max(container.clientWidth, 240);
    const initH = Math.max(container.clientHeight, 110);
    renderer.setSize(ps1W, Math.max(110, Math.round(ps1W * (initH / initW))), false);
    renderer.domElement.className = 'w-full h-full block pointer-events-none';
    renderer.domElement.style.imageRendering = 'pixelated';
    renderer.domElement.style.filter = 'drop-shadow(3px 5px 0 rgba(8, 2, 0, 0.98))';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fovDeg = 32;
    const totalRows = items.length;
    const camZ =
      totalRows >= 7
        ? 9.65
        : totalRows >= 6
          ? 8.95
          : totalRows >= 5
            ? 8.35
            : totalRows >= 3
              ? 7.6
              : 6.4;
    const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
    const camera = new THREE.PerspectiveCamera(fovDeg, initW / initH, 0.1, 35);
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight(0xfff1c4, 2.45);
    keyLight.position.set(1.2, 4.2, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffa43c, 1.35);
    rimLight.position.set(-4.2, -2.5, 4.0);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xbcd0ff, 0x260c02, 0.78);
    scene.add(hemiLight);

    const menuGroup = new THREE.Group();
    scene.add(menuGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    const rowY = (r: number) => halfH * (1 - (2 * r + 1) / totalRows);
    const scalePerRow =
      totalRows >= 7
        ? Math.min(letterScale, 0.3)
        : totalRows >= 6
          ? Math.min(letterScale, 0.34)
          : totalRows >= 5
            ? Math.min(letterScale, 0.38)
            : totalRows <= 2
              ? Math.max(letterScale, 0.48)
              : letterScale;

    let maxSpanRight = 2.6;
    let maxSpanLeft = 3.2;

    const wordRows = items.map((item, idx) => {
      const built = createPs1WordGroup(item.label3d, {
        letterScale: scalePerRow,
        letterDepth: 0.34,
        bevelThickness: 0.052,
        bevelSize: 0.04,
        spacing: 0.89,
        spaceWidth: 0.48,
        faceColor: 0xffe414,
        sideColor: 0x4d2801,
        emissiveColor: 0x8f5600,
        emissiveIntensity: 0.28,
        align: align === 'center' ? 'center' : 'left',
      });
      const y = rowY(idx);
      const box = new THREE.Box3().setFromObject(built.group);
      const width = Math.max(1.2, box.max.x - box.min.x);
      const anchorX = align === 'center' ? 0.14 : totalRows >= 6 ? -2.8 : -2.55;
      const pointerX =
        align === 'center' ? anchorX - width * 0.5 - 0.52 : anchorX - 0.58;

      maxSpanRight = Math.max(
        maxSpanRight,
        align === 'center' ? anchorX + width * 0.52 + 0.35 : anchorX + width + 0.35,
      );
      maxSpanLeft = Math.max(maxSpanLeft, Math.abs(pointerX) + 0.45);

      built.group.position.set(anchorX, y, 0);
      menuGroup.add(built.group);

      disposables.push(built.frontMat, built.sideMat);
      built.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          disposables.push(obj.geometry);
        }
      });
      return { built, y, anchorX, pointerX };
    });

    const pointer = createPs1PointerMesh();
    pointer.mesh.scale.setScalar(totalRows >= 7 ? 0.5 : totalRows >= 5 ? 0.58 : 0.68);
    menuGroup.add(pointer.mesh);
    disposables.push(pointer.mesh.geometry, pointer.frontMat, pointer.sideMat);

    const requiredHalfW = Math.max(maxSpanLeft, maxSpanRight);

    const fitAspect = () => {
      if (!container) return;
      const cw = Math.max(container.clientWidth, 240);
      const ch = Math.max(container.clientHeight, 110);
      const aspect = cw / ch;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(ps1W, Math.max(110, Math.round(ps1W / aspect)), false);
      const visibleHalfW = halfH * aspect;
      const fitScale = Math.min(1, visibleHalfW / requiredHalfW);
      menuGroup.scale.setScalar(fitScale);
    };
    fitAspect();
    window.addEventListener('resize', fitAspect);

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

    function applyMenuPose(elapsedSec: number) {
      const activeIdx = Math.max(0, Math.min(wordRows.length - 1, selectedIndexRef.current));

      for (let i = 0; i < wordRows.length; i++) {
        const row = wordRows[i];
        const isActive = i === activeIdx;
        row.built.frontMat.color.setHex(isActive ? 0xfff326 : 0xd69a06);
        row.built.frontMat.emissive.setHex(isActive ? 0xd98e00 : 0x452200);
        row.built.frontMat.emissiveIntensity = isActive ? 0.56 : 0.16;
        row.built.sideMat.color.setHex(isActive ? 0x8a4d04 : 0x4a2702);

        const bob = isActive && !prefersReducedMotion ? Math.sin(elapsedSec * 5.2) * 0.032 : 0;
        const tiltX =
          isActive && !prefersReducedMotion
            ? -0.06 + Math.sin(elapsedSec * 3.4) * 0.04
            : -0.08;
        row.built.group.position.set(row.anchorX, row.y + bob, isActive ? 0.2 : 0.0);
        row.built.group.rotation.set(tiltX, align === 'center' ? 0 : -0.06, 0);
        row.built.group.scale.setScalar(isActive ? 1.055 : 0.96);
      }

      const activeRow = wordRows[activeIdx] ?? wordRows[0];
      const pointerBobX = prefersReducedMotion ? 0 : Math.sin(elapsedSec * 6.5) * 0.06;
      pointer.mesh.position.set(activeRow.pointerX + pointerBobX, activeRow.y, 0.24);
      pointer.mesh.rotation.set(
        prefersReducedMotion ? 0 : Math.sin(elapsedSec * 3.2) * 0.22,
        -0.15,
        0,
      );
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
      applyMenuPose(elapsedSec);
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

    applyMenuPose(0);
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
      window.removeEventListener('resize', fitAspect);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [itemsKey, align, letterScale]);

  return (
    <div className={className} data-testid={testId}>
      <div
        ref={mountRef}
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none ${glUnavailable ? 'hidden' : 'block'}`}
      />

      <nav
        aria-label={navAriaLabel}
        style={{ gridTemplateRows: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}
        className="relative z-10 grid w-full h-full"
      >
        {items.map((item, idx) => {
          const active = selectedIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              data-start={item.isStart ? 'true' : undefined}
              data-active={active ? 'true' : undefined}
              aria-current={active ? 'true' : undefined}
              aria-label={item.ariaLabel ?? item.label3d}
              onMouseEnter={() => onSelectIndex(idx)}
              onPointerDown={() => onSelectIndex(idx)}
              onFocus={() => onSelectIndex(idx)}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectIndex(idx);
                item.action();
              }}
              className={`w-full h-full flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3 ${
                align === 'center' ? 'justify-center text-center' : 'text-left'
              }`}
            >
              {glUnavailable ? (
                <span
                  className={`font-display text-lg sm:text-2xl tracking-wide ps1-outline ${
                    active ? 'text-[#fff326] scale-105' : 'text-[#e09d12]'
                  }`}
                >
                  {active ? `▶ ${item.label3d}` : item.label3d}
                </span>
              ) : (
                <span className="sr-only">{item.ariaLabel ?? item.label3d}</span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

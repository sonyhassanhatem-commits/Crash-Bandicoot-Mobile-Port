import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CrashBonePose, Vec3Tuple } from './crashRigMath';

export interface CrashGlbBoneEntry {
  bone: THREE.Object3D;
  restLocalQ: THREE.Quaternion;
  parentRestCharQ: THREE.Quaternion;
  invParentRestCharQ: THREE.Quaternion;
  curRx: number;
  curRy: number;
  curRz: number;
}

export interface CrashGlbRig {
  wrapper: THREE.Group;
  scene: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  skinnedMeshes: THREE.SkinnedMesh[];
  bones: Partial<Record<keyof CrashBonePose, CrashGlbBoneEntry>>;
  chestBounceBones: Array<{ bone: THREE.Object3D; restPos: THREE.Vector3 }>;
  pelvisBaseY: number;
  disposed: boolean;
}

// Pre-allocated scratch math objects (zero per-frame GC allocations!)
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _charDeltaQ = new THREE.Quaternion();
const _localDeltaQ = new THREE.Quaternion();
const _tmpQ = new THREE.Quaternion();

const BONE_NAME_MAP: Array<[keyof CrashBonePose, string]> = [
  ['hips', 'spine_01'],
  ['waist', 'spine.001_02'],
  ['midSpine', 'spine.002_03'],
  ['chest', 'spine.003_04'],
  ['neck', 'spine.004_05'],
  ['head', 'spine.005_06'],
  ['browL', 'spine.006_07'],
  ['browR', 'spine.007_08'],
  ['earL', 'spine.013_09'],
  ['earR', 'spine.014_010'],
  ['jaw', 'spine.008_00'],
  ['snout', 'spine.009_011'],
  ['noseTip', 'spine.012_014'],
  ['shoulderL', 'shoulder.L_015'],
  ['upperArmL', 'upper_arm.L_016'],
  ['forearmL', 'forearm.L_017'],
  ['handL', 'hand.L_018'],
  ['shoulderR', 'shoulder.R_019'],
  ['upperArmR', 'upper_arm.R_020'],
  ['forearmR', 'forearm.R_021'],
  ['handR', 'hand.R_022'],
  ['thighL', 'thigh.L_027'],
  ['shinL', 'shin.L_028'],
  ['footL', 'foot.L_029'],
  ['toeL', 'toe.L_030'],
  ['thighR', 'thigh.R_031'],
  ['shinR', 'shin.R_032'],
  ['footR', 'foot.R_033'],
  ['toeR', 'toe.R_034'],
];

const TARGET_CRASH_HEIGHT = 2.08;

export function loadCrashGlbRig(
  onReady: (rig: CrashGlbRig) => void,
  onError?: (err: unknown) => void,
): void {
  const loader = new GLTFLoader();
  const url = encodeURI('./crash_bandicoot_rig (1).glb');

  loader.load(
    url,
    (gltf) => {
      const wrapper = new THREE.Group();
      wrapper.name = 'crashGlbWrapper';
      const scene = gltf.scene;
      wrapper.add(scene);

      // Compute tight rest-pose bounding box to normalize scale & align feet flush to y=0
      wrapper.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      rawBox.getSize(size);
      rawBox.getCenter(center);

      const scaleFactor = size.y > 0.001 ? TARGET_CRASH_HEIGHT / size.y : 1;
      scene.scale.setScalar(scaleFactor);
      wrapper.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(scene);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);
      scene.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
      wrapper.updateMatrixWorld(true);

      const wrapperWorldQ = new THREE.Quaternion();
      wrapper.getWorldQuaternion(wrapperWorldQ);
      const invWrapperWorldQ = wrapperWorldQ.clone().invert();

      const skinnedMeshes: THREE.SkinnedMesh[] = [];
      const materials: THREE.MeshStandardMaterial[] = [];
      const matSeen = new Set<THREE.Material>();
      const normalizeBoneKey = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
      const nodeByName = new Map<string, THREE.Object3D>();
      const nodeByNorm = new Map<string, THREE.Object3D>();

      scene.traverse((obj) => {
        if (obj.name) {
          nodeByName.set(obj.name, obj);
          nodeByNorm.set(normalizeBoneKey(obj.name), obj);
        }
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = obj as THREE.SkinnedMesh;
          sm.castShadow = true;
          sm.receiveShadow = true;
          sm.frustumCulled = false;
          skinnedMeshes.push(sm);

          const mats = Array.isArray(sm.material) ? sm.material : [sm.material];
          const clonedMats = mats.map((m) => {
            const cm = m.clone();
            if (cm instanceof THREE.MeshStandardMaterial) {
              cm.roughness = Math.max(0.68, cm.roughness);
              cm.metalness = 0.0;
              cm.side = THREE.DoubleSide;
              if (cm.map) {
                cm.map.colorSpace = THREE.SRGBColorSpace;
                cm.map.magFilter = THREE.NearestFilter;
                cm.map.minFilter = THREE.LinearMipmapLinearFilter;
                cm.map.needsUpdate = true;
              }
              if (!matSeen.has(cm)) {
                matSeen.add(cm);
                materials.push(cm);
              }
            }
            return cm;
          });
          sm.material = Array.isArray(sm.material) ? clonedMats : clonedMats[0];
        } else if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });

      const bones: Partial<Record<keyof CrashBonePose, CrashGlbBoneEntry>> = {};
      for (const [key, nodeName] of BONE_NAME_MAP) {
        const bone = nodeByName.get(nodeName) ?? nodeByNorm.get(normalizeBoneKey(nodeName));
        if (!bone) {
          console.warn(`[crashGlb] Missing bone for "${key}": expected "${nodeName}"`);
          continue;
        }
        const parentWorldQ = new THREE.Quaternion();
        if (bone.parent) {
          bone.parent.getWorldQuaternion(parentWorldQ);
        }
        const parentRestCharQ = invWrapperWorldQ.clone().multiply(parentWorldQ);
        const invParentRestCharQ = parentRestCharQ.clone().invert();
        bones[key] = {
          bone,
          restLocalQ: bone.quaternion.clone(),
          parentRestCharQ,
          invParentRestCharQ,
          curRx: 0,
          curRy: 0,
          curRz: 0,
        };
      }

      const chestBounceBones: Array<{ bone: THREE.Object3D; restPos: THREE.Vector3 }> = [];
      for (const cname of ['breast.L_023', 'breast.R_024']) {
        const cb = nodeByName.get(cname) ?? nodeByNorm.get(normalizeBoneKey(cname));
        if (cb) {
          chestBounceBones.push({ bone: cb, restPos: cb.position.clone() });
        }
      }

      onReady({
        wrapper,
        scene,
        materials,
        skinnedMeshes,
        bones,
        chestBounceBones,
        pelvisBaseY: 0,
        disposed: false,
      });
    },
    undefined,
    (err) => {
      console.warn('Failed to load Crash GLB rig, keeping fallback model:', err);
      onError?.(err);
    },
  );
}

/**
 * Applies a CrashBonePose to the loaded GLB skeleton using damped character-space delta rotations
 * so mirrored left/right limbs, elbows, knees, ears, brows, jaw & snout deform naturally with zero flips.
 */
export function applyCrashGlbPose(
  rig: CrashGlbRig,
  pose: CrashBonePose,
  dt: number,
  dampSpeed = 20,
): void {
  if (rig.disposed) return;

  const smooth = dampSpeed > 0 && dt > 0 ? 1 - Math.exp(-dampSpeed * Math.min(dt, 0.1)) : 1;

  for (const [key] of BONE_NAME_MAP) {
    const entry = rig.bones[key];
    if (!entry) continue;
    const target = pose[key] as Vec3Tuple;
    entry.curRx += (target[0] - entry.curRx) * smooth;
    entry.curRy += (target[1] - entry.curRy) * smooth;
    entry.curRz += (target[2] - entry.curRz) * smooth;

    _euler.set(entry.curRx, entry.curRy, entry.curRz, 'YXZ');
    _charDeltaQ.setFromEuler(_euler);

    // D_parent = inv(parentRestCharQ) * charDeltaQ * parentRestCharQ
    _localDeltaQ
      .copy(entry.invParentRestCharQ)
      .multiply(_charDeltaQ)
      .multiply(entry.parentRestCharQ);

    _tmpQ.copy(_localDeltaQ).multiply(entry.restLocalQ);
    entry.bone.quaternion.copy(_tmpQ);
  }

  // Subtle breathing lift on chest pec bones (smoothly damped to prevent snapping)
  for (const cb of rig.chestBounceBones) {
    const targetY = cb.restPos.y + pose.chestBounce * 0.08;
    const targetZ = cb.restPos.z + pose.chestBounce * 0.12;
    cb.bone.position.set(
      cb.restPos.x,
      cb.bone.position.y + (targetY - cb.bone.position.y) * smooth,
      cb.bone.position.z + (targetZ - cb.bone.position.z) * smooth,
    );
  }

  const targetPelvisY = rig.pelvisBaseY + pose.pelvisOffsetY;
  rig.wrapper.position.y += (targetPelvisY - rig.wrapper.position.y) * smooth;
  const [sx, sy, sz] = pose.bodyScale;
  rig.wrapper.scale.set(
    rig.wrapper.scale.x + (sx - rig.wrapper.scale.x) * smooth,
    rig.wrapper.scale.y + (sy - rig.wrapper.scale.y) * smooth,
    rig.wrapper.scale.z + (sz - rig.wrapper.scale.z) * smooth,
  );
}

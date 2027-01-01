import type { StageDef, StageId } from './types';

export const STAGES: Record<StageId, StageDef> = {
  'ch1-level': {
    id: 'ch1-level',
    chapter: 1,
    title: 'Sunset Cove',
    subtitle: 'N. Sanity Reef, 2D Cliffside Run & Coastal Pitfalls',
    theme: 'beach',
    kind: 'platformer',
    nextStageId: 'ch1-boss',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: 56,
    goalZ: -256,
    cameraZones: [
      {
        id: 'c1-2d-cliff',
        xMin: 2,
        xMax: 52.2,
        zMin: -89,
        zMax: -81,
        mode: 'side2d',
        corridorZ: -85,
        corridorZHalfWidth: 0.72,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1: N. Sanity Beach cove with unmistakable floor pits (-Z)
      { id: 'c1-p1', x: 0, y: -1, z: -3, w: 7.4, h: 2, d: 14, tint: 'sand' },
      { id: 'c1-p1-sec', x: -6.8, y: 0.5, z: -7, w: 3.4, h: 1.8, d: 4.2, tint: 'grass' },
      { id: 'c1-p2', x: 0, y: -0.9, z: -17, w: 5.8, h: 2, d: 7.0, tint: 'sand' },
      { id: 'c1-p3', x: 0, y: -0.7, z: -29, w: 6.4, h: 2, d: 10.0, tint: 'sand' },
      {
        id: 'c1-m1',
        x: 0,
        y: -0.4,
        z: -41,
        w: 4.4,
        h: 1.2,
        d: 4.6,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.2,
        moveSpeed: 1.55,
        tint: 'wood',
      },
      { id: 'c1-p4', x: 0, y: -0.5, z: -53, w: 7.2, h: 2, d: 12.0, tint: 'sand' },
      { id: 'c1-p5', x: 0, y: -0.3, z: -67, w: 5.0, h: 1.6, d: 8.5, kind: 'crumbling', tint: 'stone' },
      { id: 'c1-p6', x: 0, y: -0.2, z: -76.5, w: 6.8, h: 2, d: 6.0, tint: 'sand' },
      // Turn right (+X) into 2D Cliffside Run (z = -85)
      { id: 'c1-turn1', x: 0, y: -0.1, z: -85, w: 8.6, h: 2, d: 7.4, tint: 'stone' },
      { id: 'c1-2d-1', x: 9.5, y: 0.2, z: -85, w: 6.8, h: 1.8, d: 3.8, tint: 'wood' },
      { id: 'c1-2d-2', x: 18.0, y: 0.8, z: -85, w: 5.0, h: 1.6, d: 3.6, tint: 'stone' },
      { id: 'c1-2d-3', x: 26.0, y: 1.4, z: -85, w: 4.8, h: 1.6, d: 3.6, kind: 'crumbling', tint: 'stone' },
      {
        id: 'c1-2d-mv',
        x: 34.5,
        y: 1.6,
        z: -85,
        w: 4.6,
        h: 1.2,
        d: 3.6,
        kind: 'moving',
        moveAxis: 'y',
        moveAmp: 1.35,
        moveSpeed: 1.65,
        tint: 'wood',
      },
      { id: 'c1-2d-4', x: 43.0, y: 1.8, z: -85, w: 5.4, h: 1.8, d: 3.8, tint: 'sand' },
      { id: 'c1-2d-5', x: 50.2, y: 1.9, z: -85, w: 4.6, h: 1.8, d: 3.8, tint: 'stone' },
      // Turn back -Z into Jungle Cliffs (x = 56)
      { id: 'c1-turn2', x: 56, y: 2.0, z: -88, w: 8.0, h: 2, d: 10.0, tint: 'stone' },
      { id: 'c1-p7', x: 56, y: 2.0, z: -105, w: 7.2, h: 2, d: 15.0, tint: 'sand' },
      { id: 'c1-p8', x: 56, y: 2.1, z: -120, w: 5.2, h: 1.6, d: 8.0, tint: 'stone' },
      { id: 'c1-p9', x: 56, y: 2.2, z: -135, w: 7.4, h: 2, d: 14.0, tint: 'sand' },
      { id: 'c1-sw-1', x: 50.4, y: 3.4, z: -149, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c1-sw-2', x: 50.4, y: 3.8, z: -155, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c1-p10-br', x: 56, y: 2.2, z: -151, w: 4.6, h: 1.2, d: 11.0, kind: 'bridge', tint: 'wood' },
      { id: 'c1-p11', x: 56, y: 2.3, z: -168, w: 7.4, h: 2, d: 16.0, tint: 'stone' },
      { id: 'c1-p11-sec', x: 63.0, y: 3.6, z: -169, w: 3.4, h: 1.4, d: 4.2, tint: 'grass' },
      {
        id: 'c1-m2',
        x: 56,
        y: 2.4,
        z: -183,
        w: 4.4,
        h: 1.2,
        d: 4.6,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.7,
        moveSpeed: 1.75,
        tint: 'wood',
      },
      { id: 'c1-p12', x: 56, y: 2.5, z: -198, w: 6.8, h: 2, d: 17.0, tint: 'sand' },
      { id: 'c1-p13', x: 56, y: 2.6, z: -214, w: 4.8, h: 1.4, d: 7.5, kind: 'crumbling', tint: 'stone' },
      {
        id: 'c1-m3',
        x: 56,
        y: 2.7,
        z: -225,
        w: 4.6,
        h: 1.2,
        d: 4.8,
        kind: 'moving',
        moveAxis: 'z',
        moveAmp: 2.2,
        moveSpeed: 1.6,
        tint: 'wood',
      },
      { id: 'c1-p14', x: 56, y: 2.8, z: -239, w: 7.0, h: 2, d: 14.0, tint: 'sand' },
      { id: 'c1-goal', x: 56, y: 3.0, z: -256, w: 8.8, h: 2, d: 12.0, tint: 'stone' },
    ],
    crates: [
      { id: 'c1-1', kind: 'wood', x: -1.4, y: 0, z: -3 },
      { id: 'c1-2', kind: 'wumpa', x: 0, y: 0, z: -3 },
      { id: 'c1-3', kind: 'wood', x: 1.4, y: 0, z: -3 },
      { id: 'c1-4', kind: 'wumpa', x: 0, y: 1.1, z: -3 },
      { id: 'c1-hid-1', kind: 'hidden', x: -6.8, y: 1.4, z: -7, hidden: true },
      { id: 'c1-5', kind: 'bounce', x: 0, y: 0.1, z: -17 },
      { id: 'c1-6', kind: 'wumpa', x: 0, y: 3.2, z: -17 },
      { id: 'c1-7', kind: 'tnt', x: 1.6, y: 0.3, z: -29 },
      { id: 'c1-cp1', kind: 'checkpoint', x: 0, y: 0.5, z: -50 },
      { id: 'c1-8', kind: 'life', x: 2.2, y: 0.5, z: -55 },
      // 2D Cliffside crates along z = -85
      { id: 'c1-2d-c1', kind: 'wumpa', x: 9.5, y: 1.1, z: -85 },
      { id: 'c1-2d-c2', kind: 'bounce', x: 18.0, y: 1.6, z: -85 },
      { id: 'c1-hid-2', kind: 'hidden', x: 18.0, y: 4.8, z: -85, hidden: true },
      { id: 'c1-2d-c3', kind: 'tnt', x: 43.0, y: 2.7, z: -85 },
      { id: 'c1-cp2', kind: 'checkpoint', x: 56, y: 3.0, z: -90 },
      { id: 'c1-9', kind: 'wood', x: 53.8, y: 3.0, z: -102 },
      { id: 'c1-n1', kind: 'nitro', x: 58.0, y: 3.0, z: -106 },
      { id: 'c1-sw', kind: 'switch', x: 53.6, y: 3.2, z: -140 },
      { id: 'c1-hid-3', kind: 'hidden', x: 50.4, y: 4.3, z: -155, hidden: true },
      { id: 'c1-cp3', kind: 'checkpoint', x: 56, y: 3.3, z: -163 },
      { id: 'c1-iron1', kind: 'iron', x: 53.8, y: 3.3, z: -169 },
      { id: 'c1-10', kind: 'wumpa', x: 53.8, y: 4.4, z: -169 },
      { id: 'c1-hid-4', kind: 'hidden', x: 63.0, y: 4.3, z: -169, hidden: true },
      { id: 'c1-11', kind: 'tnt', x: 56, y: 3.5, z: -196 },
      { id: 'c1-12', kind: 'mask', x: 54.0, y: 3.8, z: -238 },
      { id: 'c1-13', kind: 'life', x: 58.0, y: 3.8, z: -241 },
    ],
    enemies: [
      { id: 'c1-e1', kind: 'crab', x: 0, y: 0.3, z: -29, patrolAxis: 'x', patrolRange: 2.2, speed: 2.8 },
      { id: 'c1-e2', kind: 'turtle', x: 0, y: 0.5, z: -53, patrolAxis: 'x', patrolRange: 2.4, speed: 2.5 },
      { id: 'c1-e3', kind: 'crab', x: 50.2, y: 2.8, z: -85, patrolAxis: 'x', patrolRange: 1.6, speed: 2.7 },
      { id: 'c1-e4', kind: 'turtle', x: 56, y: 3.0, z: -106, patrolAxis: 'x', patrolRange: 2.4, speed: 2.8 },
      { id: 'c1-e5', kind: 'crab', x: 56, y: 3.2, z: -135, patrolAxis: 'x', patrolRange: 2.6, speed: 3.0 },
      { id: 'c1-e6', kind: 'turtle', x: 56, y: 3.5, z: -200, patrolAxis: 'x', patrolRange: 2.4, speed: 3.0 },
      { id: 'c1-e7', kind: 'crab', x: 56, y: 3.8, z: -237, patrolAxis: 'x', patrolRange: 2.5, speed: 3.2 },
    ],
    hazards: [
      { id: 'c1-h1', kind: 'boulder', x: 0, y: 0.5, z: -51, range: 2.6, speed: 2.4 },
      { id: 'c1-h2', kind: 'boulder', x: 56, y: 3.0, z: -104, range: 2.6, speed: 2.6 },
      { id: 'c1-h3', kind: 'boulder', x: 56, y: 3.3, z: -170, range: 2.7, speed: 2.8, phase: 0.9 },
      { id: 'c1-h4', kind: 'boulder', x: 56, y: 3.5, z: -199, range: 2.5, speed: 3.0, phase: 1.4 },
    ],
    fruits: [
      { id: 'c1-f1', x: 0, y: 0.1, z: -0.5 },
      { id: 'c1-f2', x: 0, y: 0.9, z: -41 },
      { id: 'c1-f3', x: 18, y: 1.8, z: -85 },
      { id: 'c1-f4', x: 56, y: 3.1, z: -151 },
      { id: 'c1-f5', x: 56, y: 3.6, z: -183 },
      { id: 'c1-f6', x: 56, y: 3.9, z: -225 },
    ],
    props: [
      { kind: 'rock', x: -8.8, y: -1.6, z: -2, scale: 1.3 },
      { kind: 'palm', x: -8.8, y: -0.6, z: -2, scale: 1.2 },
      { kind: 'rock', x: 8.8, y: -1.6, z: -6, scale: 1.3 },
      { kind: 'palm', x: 8.8, y: -0.6, z: -6, scale: 1.25 },
      { kind: 'arch', x: 0, y: 0.5, z: -49 },
      { kind: 'cliff', x: 24, y: -1, z: -96, scale: 1.5 },
      { kind: 'waterfall', x: 30, y: 0.4, z: -92.5 },
      { kind: 'rock', x: 46.5, y: 0.8, z: -102, scale: 1.25 },
      { kind: 'palm', x: 46.5, y: 1.7, z: -102, scale: 1.2 },
      { kind: 'arch', x: 56, y: 3.3, z: -161 },
      { kind: 'arch', x: 56, y: 4.0, z: -251 },
    ],
    bonusTokens: [
      { id: 'tok-c1-1', kind: 'tawna', x: -1.6, y: 1.0, z: -26 },
      { id: 'tok-c1-2', kind: 'tawna', x: 26.0, y: 3.0, z: -85 },
      { id: 'tok-c1-3', kind: 'tawna', x: 56.0, y: 4.1, z: -166 },
    ],
  },

  'ch1-boss': {
    id: 'ch1-boss',
    chapter: 1,
    title: 'Papu Papu',
    subtitle: 'Chapter 1 Boss · Tribal War-Chief Hut',
    theme: 'beach',
    kind: 'boss',
    nextStageId: 'ch2-level',
    spawn: { x: 0, y: 0, z: 3.8 },
    goalZ: 0,
    arenaRadius: 8.0,
    bossKind: 'pongo',
    bossName: 'Papu Papu',
    bossTaunt: 'Papu sweep tiny marsupial! Jump over double shockwaves & spinning staff!',
    bossMaxHp: 5,
    platforms: [
      { id: 'b1-floor', x: 0, y: -1, z: 0, w: 13.2, h: 2, d: 13.2, tint: 'wood' },
    ],
    crates: [
      { id: 'b1-mask', kind: 'wumpa', x: -4.8, y: 0, z: 3.4 },
      { id: 'b1-wumpa', kind: 'wumpa', x: 4.8, y: 0, z: 3.4 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'b1f1', x: -3.6, y: 0.2, z: 4.8 },
      { id: 'b1f2', x: 3.6, y: 0.2, z: 4.8 },
    ],
    props: [
      { kind: 'torch', x: -4.8, y: 0, z: -5.4 },
      { kind: 'torch', x: 4.8, y: 0, z: -5.4 },
    ],
  },

  'ch2-level': {
    id: 'ch2-level',
    chapter: 2,
    title: 'Up The Creek',
    subtitle: 'Stepped Waterfall River · Elevated Mossy Logs, Flytrap Bounces & Piranhas',
    theme: 'ruins',
    kind: 'platformer',
    nextStageId: 'ch2-boss',
    spawn: { x: 0, y: 1.72, z: 2 },
    goalX: 0,
    goalZ: -268,
    goalY: -1.3,
    cameraZones: [
      {
        id: 'c2-topdown',
        xMin: -60,
        xMax: 60,
        zMin: -270,
        zMax: 40,
        mode: 'topDown',
      },
    ],
    platforms: [
      // Upper River Terrace (water surface y = +1.05)
      { id: 'c2-start', x: 0, y: 1.25, z: -1.5, w: 5.0, h: 0.9, d: 10.0, tint: 'log' },
      { id: 'c2-lp1', x: -1.6, y: 1.3, z: -9.8, w: 3.4, h: 0.5, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-lp2', x: 1.4, y: 1.3, z: -15.2, w: 3.4, h: 0.5, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-lp3', x: -0.8, y: 1.3, z: -20.6, w: 3.4, h: 0.5, d: 3.4, tint: 'lilypad' },
      { id: 'c2-is1', x: 0.2, y: 1.25, z: -28.0, w: 4.8, h: 1.0, d: 5.6, tint: 'grass' },
      // Staggered River Stepping Stones (parkour hops replacing flat bridge 1)
      { id: 'c2-br1a', x: -1.6, y: 1.5, z: -34.4, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-br1b', x: 1.6, y: 1.85, z: -39.2, w: 3.4, h: 0.9, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-br1c', x: -1.0, y: 1.6, z: -44.0, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-is2', x: 0.0, y: 1.25, z: -50.0, w: 5.4, h: 1.0, d: 7.0, tint: 'grass' },
      // Elevated Arched Mossy Log Bridge over Waterfall 1 plunge drop (+1.05 -> -0.92)!
      { id: 'c2-wf1', x: 0.0, y: 1.88, z: -58.5, w: 3.8, h: 1.05, d: 9.2, kind: 'bridge', tint: 'log' },
      // Mid-Creek River Basin (water surface y = -0.92)
      {
        id: 'c2-m1',
        x: 0.5,
        y: -0.45,
        z: -66.0,
        w: 3.4,
        h: 0.5,
        d: 3.4,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.2,
        moveSpeed: 1.55,
        tint: 'lilypad',
      },
      { id: 'c2-lp5', x: 2.2, y: -0.45, z: -72.0, w: 3.4, h: 0.5, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-is3', x: 0.0, y: -0.5, z: -79.5, w: 5.2, h: 1.0, d: 7.0, tint: 'grass' },
      // Elevated Flytrap Bounce Terrace (jump onto open c2-e3 flytrap to bounce onto this upper overlook!)
      { id: 'c2-lp6', x: 0.0, y: 1.65, z: -89.2, w: 3.8, h: 0.65, d: 3.8, tint: 'cloverpad' },
      { id: 'c2-lp7', x: 0.2, y: 0.55, z: -95.0, w: 3.4, h: 0.55, d: 3.4, tint: 'lilypad' },
      { id: 'c2-lp8', x: 2.2, y: -0.35, z: -100.5, w: 3.4, h: 0.5, d: 3.4, tint: 'cloverpad' },
      // Stepped River Parkour Stones (replacing flat bridge 2)
      { id: 'c2-br2a', x: -1.6, y: -0.25, z: -105.0, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-br2b', x: 1.8, y: 0.1, z: -109.6, w: 3.4, h: 0.9, d: 3.4, tint: 'lilypad' },
      { id: 'c2-br2c', x: -1.2, y: -0.25, z: -114.2, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-is4', x: 0.0, y: -0.5, z: -120.5, w: 5.8, h: 1.0, d: 7.5, tint: 'grass' },
      { id: 'c2-sw1', x: -4.8, y: -0.45, z: -128.0, w: 3.0, h: 0.5, d: 3.0, kind: 'switchBridge', tint: 'cloverpad' },
      { id: 'c2-sw2', x: -4.8, y: -0.45, z: -134.0, w: 3.0, h: 0.5, d: 3.0, kind: 'switchBridge', tint: 'cloverpad' },
      { id: 'c2-lp9', x: 1.6, y: -0.45, z: -128.0, w: 3.4, h: 0.5, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-lp10', x: -1.2, y: -0.45, z: -134.5, w: 3.4, h: 0.5, d: 3.4, tint: 'lilypad' },
      {
        id: 'c2-m2',
        x: 0.0,
        y: -0.25,
        z: -143.5,
        w: 3.6,
        h: 0.5,
        d: 3.6,
        kind: 'moving',
        moveAxis: 'z',
        moveAmp: 1.8,
        moveSpeed: 1.5,
        tint: 'lilypad',
      },
      // Second Elevated Mossy Log Bridge over Waterfall 2 plunge drop (-0.92 -> -2.42)!
      { id: 'c2-is5', x: 0.0, y: 0.05, z: -152.0, w: 4.0, h: 1.05, d: 9.2, kind: 'bridge', tint: 'log' },
      // Lower River Basin (water surface y = -2.42)
      { id: 'c2-lp11', x: -2.4, y: -1.95, z: -160.0, w: 3.2, h: 0.5, d: 3.2, tint: 'cloverpad' },
      { id: 'c2-lp12', x: 2.2, y: -1.95, z: -165.5, w: 3.2, h: 0.5, d: 3.2, tint: 'lilypad' },
      { id: 'c2-is6', x: 0.0, y: -2.0, z: -173.5, w: 5.8, h: 1.0, d: 8.0, tint: 'grass' },
      // Staggered River Parkour Rocks (replacing flat bridge 3)
      { id: 'c2-br3a', x: -1.8, y: -1.85, z: -180.6, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-br3b', x: 1.8, y: -1.55, z: -185.4, w: 3.4, h: 0.9, d: 3.4, tint: 'cloverpad' },
      { id: 'c2-br3c', x: -0.6, y: -1.8, z: -190.2, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-lp13', x: -2.0, y: -1.95, z: -195.0, w: 3.2, h: 0.5, d: 3.2, tint: 'cloverpad' },
      {
        id: 'c2-m3',
        x: 0.0,
        y: -1.95,
        z: -202.5,
        w: 3.4,
        h: 0.5,
        d: 3.4,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.6,
        moveSpeed: 1.85,
        tint: 'lilypad',
      },
      { id: 'c2-lp14', x: 2.2, y: -1.95, z: -210.0, w: 3.2, h: 0.5, d: 3.2, tint: 'cloverpad' },
      { id: 'c2-is7', x: 0.0, y: -2.0, z: -218.5, w: 5.2, h: 1.0, d: 7.5, tint: 'grass' },
      { id: 'c2-lp15', x: -1.8, y: -1.95, z: -226.5, w: 3.2, h: 0.5, d: 3.2, tint: 'lilypad' },
      { id: 'c2-lp16', x: 1.8, y: -1.95, z: -233.0, w: 3.2, h: 0.5, d: 3.2, tint: 'cloverpad' },
      { id: 'c2-lp17', x: -1.2, y: -1.95, z: -239.5, w: 3.2, h: 0.5, d: 3.2, tint: 'lilypad' },
      // Staggered River Parkour Rocks (replacing flat bridge 4)
      { id: 'c2-br4a', x: 1.6, y: -1.85, z: -244.4, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-br4b', x: -1.8, y: -1.55, z: -249.0, w: 3.4, h: 0.9, d: 3.4, tint: 'lilypad' },
      { id: 'c2-br4c', x: 1.2, y: -1.85, z: -253.6, w: 3.4, h: 0.9, d: 3.4, tint: 'stone' },
      { id: 'c2-is8', x: 0.0, y: -2.0, z: -259.0, w: 5.4, h: 1.0, d: 6.5, tint: 'grass' },
      { id: 'c2-goal', x: 0.0, y: -1.9, z: -268.0, w: 7.2, h: 1.2, d: 9.0, tint: 'stone' },
    ],
    crates: [
      { id: 'c2-1', kind: 'wood', x: -1.4, y: 1.7, z: -2.2 },
      { id: 'c2-2', kind: 'wumpa', x: 1.4, y: 1.7, z: -2.2 },
      { id: 'c2-3', kind: 'wood', x: -1.1, y: 1.75, z: -27.5 },
      { id: 'c2-4', kind: 'tnt', x: 1.2, y: 1.75, z: -28.5 },
      { id: 'c2-cp1', kind: 'checkpoint', x: 0.0, y: 1.75, z: -49.5 },
      { id: 'c2-5', kind: 'bounce', x: -1.8, y: 1.75, z: -48.5 },
      { id: 'c2-hid1', kind: 'hidden', x: -1.8, y: 4.95, z: -48.5, hidden: true },
      { id: 'c2-6', kind: 'wumpa', x: -1.5, y: 0.0, z: -79.5 },
      { id: 'c2-7', kind: 'wood', x: 1.5, y: 0.0, z: -79.5 },
      { id: 'c2-n1', kind: 'nitro', x: -1.2, y: 0.2, z: -114.2 },
      { id: 'c2-cp2', kind: 'checkpoint', x: 0.0, y: 0.0, z: -119.5 },
      { id: 'c2-sw', kind: 'switch', x: -2.0, y: 0.0, z: -121.5 },
      { id: 'c2-hid2', kind: 'hidden', x: -4.8, y: -0.2, z: -128.0, hidden: true },
      { id: 'c2-hid3', kind: 'hidden', x: -4.8, y: -0.2, z: -134.0, hidden: true },
      { id: 'c2-life1', kind: 'life', x: 0.0, y: 0.62, z: -152.0 },
      { id: 'c2-cp3', kind: 'checkpoint', x: 0.0, y: -1.5, z: -172.5 },
      { id: 'c2-iron1', kind: 'iron', x: 1.9, y: -1.5, z: -173.5 },
      { id: 'c2-mask', kind: 'mask', x: 1.9, y: -0.4, z: -173.5 },
      { id: 'c2-tnt2', kind: 'tnt', x: -1.8, y: -1.5, z: -174.0 },
      { id: 'c2-8', kind: 'wumpa', x: -1.4, y: -1.5, z: -218.5 },
      { id: 'c2-9', kind: 'wood', x: 1.4, y: -1.5, z: -218.5 },
      { id: 'c2-n2', kind: 'nitro', x: 1.2, y: -1.4, z: -253.6 },
      { id: 'c2-life2', kind: 'life', x: -1.6, y: -1.5, z: -259.0 },
      { id: 'c2-10', kind: 'wumpa', x: 1.6, y: -1.5, z: -259.0 },
    ],
    enemies: [
      { id: 'c2-e1', kind: 'venusFlytrap', x: 1.8, y: 1.05, z: -21.0, patrolAxis: 'x', patrolRange: 0, speed: 1.45, phase: 0.2 },
      { id: 'c2-e2', kind: 'piranha', x: 0.0, y: 1.0, z: -36.8, patrolAxis: 'x', patrolRange: 0, speed: 1.55, phase: 0.4 },
      // Bounce pad Venus Flytrap leading up onto c2-lp6 elevated clover overlook!
      { id: 'c2-e3', kind: 'venusFlytrap', x: 0.0, y: -0.82, z: -84.2, patrolAxis: 'x', patrolRange: 0, speed: 1.35, phase: 0.1 },
      { id: 'c2-e4', kind: 'venusFlytrap', x: 0.8, y: -0.85, z: -98.0, patrolAxis: 'x', patrolRange: 0, speed: 1.65, phase: 2.2 },
      { id: 'c2-e5', kind: 'piranha', x: 0.0, y: -0.9, z: -107.3, patrolAxis: 'x', patrolRange: 0, speed: 1.65, phase: 1.3 },
      // Bounce pad Venus Flytrap leading across Waterfall 2 approach!
      { id: 'c2-e6', kind: 'venusFlytrap', x: 0.0, y: -0.85, z: -138.8, patrolAxis: 'x', patrolRange: 0, speed: 1.45, phase: 0.7 },
      { id: 'c2-e7', kind: 'piranha', x: -0.4, y: -2.35, z: -183.0, patrolAxis: 'x', patrolRange: 0, speed: 1.75, phase: 0.0 },
      { id: 'c2-e8', kind: 'piranha', x: 0.4, y: -2.35, z: -187.8, patrolAxis: 'x', patrolRange: 0, speed: 1.75, phase: 2.1 },
      { id: 'c2-e9', kind: 'venusFlytrap', x: 0.0, y: -1.75, z: -218.5, patrolAxis: 'x', patrolRange: 0, speed: 1.75, phase: 1.5 },
      { id: 'c2-e10', kind: 'piranha', x: 0.0, y: -2.35, z: -246.7, patrolAxis: 'x', patrolRange: 0, speed: 1.85, phase: 0.9 },
    ],
    hazards: [],
    fruits: [
      { id: 'c2-f1', x: -1.6, y: 1.9, z: -9.8 },
      { id: 'c2-f2', x: 1.4, y: 1.9, z: -15.2 },
      { id: 'c2-f3', x: -0.8, y: 1.9, z: -20.6 },
      { id: 'c2-f4', x: 1.6, y: 2.95, z: -39.2 },
      { id: 'c2-f5', x: 0.0, y: 2.95, z: -58.5 },
      { id: 'c2-f6', x: 0.5, y: 0.15, z: -66.0 },
      { id: 'c2-f7', x: 2.2, y: 0.15, z: -72.0 },
      { id: 'c2-f8', x: 0.2, y: 1.15, z: -95.0 },
      { id: 'c2-f9', x: 1.8, y: 1.2, z: -109.6 },
      { id: 'c2-f10', x: 1.6, y: 0.15, z: -128.0 },
      { id: 'c2-f11', x: -1.2, y: 0.15, z: -134.5 },
      { id: 'c2-f12', x: -2.4, y: -1.35, z: -160.0 },
      { id: 'c2-f13', x: 2.2, y: -1.35, z: -165.5 },
      { id: 'c2-f14', x: 1.8, y: -0.45, z: -185.4 },
      { id: 'c2-f15', x: -2.0, y: -1.35, z: -195.0 },
      { id: 'c2-f16', x: 2.2, y: -1.35, z: -210.0 },
      { id: 'c2-f17', x: -1.8, y: -1.35, z: -226.5 },
      { id: 'c2-f18', x: 1.8, y: -1.35, z: -233.0 },
      { id: 'c2-f19', x: -1.2, y: -1.35, z: -239.5 },
      { id: 'c2-f20', x: -1.8, y: -0.45, z: -249.0 },
    ],
    props: [
      { kind: 'palm', x: -13.2, y: 2.1, z: -8, scale: 1.25 },
      { kind: 'mushroom', x: -11.4, y: 1.85, z: -13, scale: 1.35 },
      { kind: 'palm', x: 13.0, y: 2.1, z: -16, scale: 1.3 },
      { kind: 'totem', x: 12.0, y: 1.95, z: -24 },
      { kind: 'arch', x: 0, y: 1.85, z: -34 },
      { kind: 'mushroom', x: -11.6, y: 1.85, z: -46, scale: 1.25 },
      { kind: 'palm', x: 13.0, y: 2.1, z: -55, scale: 1.2 },
      // Iconic Waterfall 1 right-bank Totem & left-bank ferns framing the mossy log!
      { kind: 'totem', x: 11.2, y: 1.4, z: -61 },
      { kind: 'totem', x: 12.2, y: 0.45, z: -70 },
      { kind: 'rock', x: -12.6, y: 0.1, z: -74, scale: 1.3 },
      { kind: 'palm', x: -13.0, y: 0.75, z: -74, scale: 1.15 },
      { kind: 'mushroom', x: -11.5, y: 0.35, z: -88, scale: 1.3 },
      { kind: 'totem', x: 12.4, y: 0.45, z: -108 },
      { kind: 'arch', x: 0, y: 0.1, z: -104 },
      { kind: 'palm', x: -13.2, y: 0.65, z: -132, scale: 1.3 },
      { kind: 'mushroom', x: -11.6, y: 0.35, z: -140, scale: 1.35 },
      { kind: 'palm', x: 13.0, y: 0.45, z: -156, scale: 1.25 },
      { kind: 'totem', x: 11.4, y: -0.25, z: -155 },
      { kind: 'totem', x: 12.2, y: -1.0, z: -168 },
      { kind: 'arch', x: 0, y: -1.4, z: -180 },
      { kind: 'mushroom', x: -11.5, y: -1.15, z: -196, scale: 1.25 },
      { kind: 'rock', x: 12.6, y: -1.4, z: -206, scale: 1.3 },
      { kind: 'totem', x: 12.2, y: -1.05, z: -222 },
      { kind: 'palm', x: -13.2, y: -0.85, z: -234, scale: 1.3 },
      { kind: 'mushroom', x: -11.6, y: -1.15, z: -242, scale: 1.3 },
      { kind: 'arch', x: 0, y: -1.4, z: -263 },
    ],
    bonusTokens: [
      { id: 'tok-c2-1', kind: 'tawna', x: 0.2, y: 2.35, z: -28.0 },
      { id: 'tok-c2-2', kind: 'tawna', x: 0.0, y: 2.55, z: -89.2 },
      { id: 'tok-c2-3', kind: 'tawna', x: 0.0, y: -0.9, z: -173.5 },
    ],
  },

  'ch2-boss': {
    id: 'ch2-boss',
    chapter: 2,
    title: 'Ripper Roo',
    subtitle: 'Chapter 2 Boss · 3x3 Waterfall Stone Pool',
    theme: 'ruins',
    kind: 'boss',
    nextStageId: 'ch3-level',
    spawn: { x: 0, y: 0, z: 5.6 },
    goalZ: 0,
    arenaRadius: 11.8,
    bossKind: 'madcap',
    bossName: 'Ripper Roo',
    bossTaunt: 'Hehehe! Hop on a TNT crate beside Ripper Roo to blast him!',
    bossMaxHp: 4,
    platforms: [
      // 3x3 Stone Pads spaced at -5.6, 0, +5.6 with 3.35x3.35 size => 2.25-unit water gaps (>= 2.2) with generous landing area!
      { id: 'b2-00', x: -5.6, y: -0.8, z: -5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-10', x: 0.0, y: -0.8, z: -5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-20', x: 5.6, y: -0.8, z: -5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-01', x: -5.6, y: -0.8, z: 0.0, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-11', x: 0.0, y: -0.8, z: 0.0, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-21', x: 5.6, y: -0.8, z: 0.0, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-02', x: -5.6, y: -0.8, z: 5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-12', x: 0.0, y: -0.8, z: 5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
      { id: 'b2-22', x: 5.6, y: -0.8, z: 5.6, w: 3.35, h: 1.6, d: 3.35, tint: 'stone' },
    ],
    crates: [
      { id: 'b2-mask', kind: 'wumpa', x: -5.6, y: 0, z: 5.6 },
      { id: 'b2-life', kind: 'life', x: 5.6, y: 0, z: 5.6 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'b2f1', x: -5.6, y: 0.2, z: 0 },
      { id: 'b2f2', x: 5.6, y: 0.2, z: 0 },
    ],
    props: [],
  },

  'ch3-level': {
    id: 'ch3-level',
    chapter: 3,
    title: 'Sunset Vista',
    subtitle: 'Ancient Aztec Temple Ascent · 2D Ruins Parkour & Fiery Sunset Vista',
    theme: 'volcano',
    kind: 'platformer',
    nextStageId: 'ch3-boss',
    spawn: { x: 0, y: 0, z: 0 },
    goalX: 412,
    goalZ: 0,
    goalY: 38.5,
    cameraZones: [
      {
        id: 'sv-2d-corridor',
        xMin: -25,
        xMax: 440,
        zMin: -10,
        zMax: 10,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.25,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1: Mossy Sandstone Courtyard Ruins (x = 0..42, y = 0..4.0)
      { id: 'sv-start', x: 2.0, y: -1.0, z: 0, w: 9.0, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-s1-1', x: 9.5, y: 0.0, z: 0, w: 3.8, h: 2.0, d: 3.6, tint: 'stone' },
      { id: 'sv-s1-2', x: 15.0, y: 1.0, z: 0, w: 4.0, h: 2.0, d: 3.6, tint: 'stone' },
      { id: 'sv-s1-3', x: 21.0, y: 2.0, z: 0, w: 4.2, h: 2.0, d: 3.6, tint: 'stone' },
      { id: 'sv-s1-terrace', x: 29.0, y: 2.2, z: 0, w: 8.2, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-s1-plat2', x: 38.5, y: 3.0, z: 0, w: 6.8, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 2: Synced Extending Aztec Slabs Set #1 (alternating 0, PI, 0, PI — identical speed 1.25)
      { id: 'sv-slab1-1', x: 46.0, y: 3.8, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 0.0, tint: 'stone' },
      { id: 'sv-slab1-2', x: 51.0, y: 4.4, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: Math.PI, tint: 'stone' },
      { id: 'sv-slab1-3', x: 56.0, y: 5.0, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 0.0, tint: 'stone' },
      { id: 'sv-slab1-4', x: 61.0, y: 5.6, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: Math.PI, tint: 'stone' },
      { id: 'sv-s2-rest', x: 68.0, y: 6.0, z: 0, w: 7.2, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 3: Floating Octagonal Brazier Bowls #1 & Horizontal Slider (x = 74..134)
      { id: 'sv-bowl-1', x: 76.2, y: 7.0, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-bowl-2', x: 82.8, y: 7.9, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-fire-rest1', x: 90.5, y: 7.0, z: 0, w: 6.0, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-bowl-3', x: 98.2, y: 8.1, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-bowl-4', x: 105.4, y: 8.9, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-s3-land', x: 114.5, y: 8.0, z: 0, w: 7.8, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-s3-h1', x: 123.5, y: 8.6, z: 0, w: 4.2, h: 1.2, d: 3.4, kind: 'moving', moveAxis: 'x', moveAmp: 2.1, moveSpeed: 1.55, tint: 'stone' },
      { id: 'sv-s3-step', x: 131.5, y: 9.2, z: 0, w: 5.6, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 4: Octagonal Floating Pillars & Double Elevator Climb -> Checkpoint 1 (x = 138..195)
      { id: 'sv-oct-1', x: 138.5, y: 10.0, z: 0, w: 4.0, h: 2.0, d: 4.0, tint: 'stone' },
      { id: 'sv-oct-2', x: 145.0, y: 10.9, z: 0, w: 4.0, h: 2.0, d: 4.0, tint: 'stone' },
      { id: 'sv-oct-3', x: 151.5, y: 11.8, z: 0, w: 4.0, h: 2.0, d: 4.0, tint: 'stone' },
      { id: 'sv-oct-4', x: 158.0, y: 12.6, z: 0, w: 4.2, h: 2.0, d: 4.2, tint: 'stone' },
      { id: 'sv-lift-1', x: 165.0, y: 14.4, z: 0, w: 4.0, h: 1.0, d: 3.4, kind: 'moving', moveAxis: 'y', moveAmp: 2.0, moveSpeed: 1.2, tint: 'stone' },
      { id: 'sv-s4-mid', x: 173.0, y: 15.6, z: 0, w: 7.4, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-lift-2', x: 181.0, y: 17.4, z: 0, w: 4.0, h: 1.0, d: 3.4, kind: 'moving', moveAxis: 'y', moveAmp: 2.2, moveSpeed: 1.22, movePhase: 1.6, tint: 'stone' },
      { id: 'sv-cp1-plat', x: 190.5, y: 18.8, z: 0, w: 8.2, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 5: Crumbling Valley Stepping Stones & Twin Fire Bridge -> Checkpoint 2 (x = 199..260)
      { id: 'sv-cr-1', x: 199.5, y: 19.2, z: 0, w: 3.2, h: 1.2, d: 3.2, kind: 'crumbling', tint: 'stone' },
      { id: 'sv-cr-2', x: 204.5, y: 19.8, z: 0, w: 3.2, h: 1.2, d: 3.2, kind: 'crumbling', tint: 'stone' },
      { id: 'sv-cr-3', x: 209.5, y: 20.4, z: 0, w: 3.2, h: 1.2, d: 3.2, kind: 'crumbling', tint: 'stone' },
      { id: 'sv-s5-pil', x: 216.0, y: 20.8, z: 0, w: 6.2, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-bowl-5', x: 224.0, y: 21.8, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-bowl-6', x: 231.0, y: 22.3, z: 0, w: 4.1, h: 0.75, d: 4.1, tint: 'stone' },
      { id: 'sv-oct-5', x: 238.0, y: 22.0, z: 0, w: 4.0, h: 2.0, d: 4.0, tint: 'stone' },
      { id: 'sv-s5-h2', x: 245.5, y: 22.6, z: 0, w: 4.2, h: 1.2, d: 3.4, kind: 'moving', moveAxis: 'x', moveAmp: 2.2, moveSpeed: 1.6, tint: 'stone' },
      { id: 'sv-cp2-plat', x: 255.0, y: 23.4, z: 0, w: 8.4, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 6: Synced Extending Slabs Set #2 (smooth wave 0, 0.75, 1.5, 2.25 — identical speed 1.25) & High Battlements -> Checkpoint 3
      { id: 'sv-slab2-1', x: 265.0, y: 24.0, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 0.0, tint: 'stone' },
      { id: 'sv-slab2-2', x: 270.0, y: 24.6, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 0.75, tint: 'stone' },
      { id: 'sv-slab2-3', x: 275.0, y: 25.2, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 1.5, tint: 'stone' },
      { id: 'sv-slab2-4', x: 280.0, y: 25.8, z: -1.1, w: 3.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'z', moveAmp: 1.1, moveSpeed: 1.25, movePhase: 2.25, tint: 'stone' },
      { id: 'sv-s6-t1', x: 288.0, y: 26.2, z: 0, w: 7.4, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-s6-high', x: 296.0, y: 28.6, z: 0, w: 5.6, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-cr-4', x: 303.0, y: 29.2, z: 0, w: 3.2, h: 1.2, d: 3.2, kind: 'crumbling', tint: 'stone' },
      { id: 'sv-cr-5', x: 308.0, y: 29.8, z: 0, w: 3.2, h: 1.2, d: 3.2, kind: 'crumbling', tint: 'stone' },
      { id: 'sv-oct-6', x: 314.0, y: 30.4, z: 0, w: 4.2, h: 2.0, d: 4.2, tint: 'stone' },
      { id: 'sv-lift-3', x: 321.5, y: 31.8, z: 0, w: 4.0, h: 1.0, d: 3.4, kind: 'moving', moveAxis: 'y', moveAmp: 2.0, moveSpeed: 1.25, tint: 'stone' },
      { id: 'sv-cp3-plat', x: 330.5, y: 33.0, z: 0, w: 8.4, h: 2.0, d: 3.8, tint: 'stone' },

      // Section 7: Summit Fire Dash, Octagonal Crown Pillars & Goal Temple (x = 338..418)
      { id: 'sv-s7-step1', x: 340.0, y: 33.8, z: 0, w: 5.4, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-bowl-7', x: 347.0, y: 34.9, z: 0, w: 3.6, h: 0.75, d: 3.6, tint: 'stone' },
      { id: 'sv-bowl-8', x: 352.5, y: 35.4, z: 0, w: 3.6, h: 0.75, d: 3.6, tint: 'stone' },
      { id: 'sv-bowl-9', x: 358.0, y: 35.8, z: 0, w: 3.6, h: 0.75, d: 3.6, tint: 'stone' },
      { id: 'sv-oct-7', x: 364.0, y: 35.4, z: 0, w: 4.2, h: 2.0, d: 4.2, tint: 'stone' },
      { id: 'sv-oct-8', x: 371.0, y: 36.2, z: 0, w: 4.2, h: 2.0, d: 4.2, tint: 'stone' },
      { id: 'sv-s7-h3', x: 379.0, y: 37.0, z: 0, w: 4.4, h: 1.2, d: 3.4, kind: 'moving', moveAxis: 'x', moveAmp: 2.2, moveSpeed: 1.6, tint: 'stone' },
      { id: 'sv-s7-bridge', x: 389.0, y: 37.6, z: 0, w: 8.0, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-s7-stair', x: 399.0, y: 38.2, z: 0, w: 6.8, h: 2.0, d: 3.8, tint: 'stone' },
      { id: 'sv-goal-plat', x: 412.0, y: 38.5, z: 0, w: 11.0, h: 2.0, d: 6.0, tint: 'stone' },
    ],
    crates: [
      // Section 1
      { id: 'c3-w1', kind: 'wood', x: 9.5, y: 1.1, z: 0 },
      { id: 'c3-q1', kind: 'wumpa', x: 15.0, y: 2.1, z: 0 },
      { id: 'c3-b1', kind: 'bounce', x: 21.0, y: 3.1, z: 0 },
      { id: 'c3-w2', kind: 'wood', x: 27.5, y: 3.3, z: 0 },
      { id: 'c3-w3', kind: 'wumpa', x: 30.8, y: 3.3, z: 0 },

      // Section 2 & 3
      { id: 'c3-b2', kind: 'bounce', x: 68.0, y: 7.1, z: 0 },
      { id: 'c3-life1', kind: 'life', x: 68.0, y: 10.5, z: 0 },
      { id: 'c3-w4', kind: 'wood', x: 90.5, y: 8.1, z: 0 },
      { id: 'c3-aku1', kind: 'mask', x: 114.5, y: 9.1, z: 0 },
      { id: 'c3-tnt1', kind: 'tnt', x: 131.5, y: 10.3, z: 0 },

      // Section 4 (Checkpoint 1)
      { id: 'c3-q2', kind: 'wumpa', x: 171.5, y: 16.7, z: 0 },
      { id: 'c3-w5', kind: 'wood', x: 174.5, y: 16.7, z: 0 },
      { id: 'c3-cp1', kind: 'checkpoint', x: 190.5, y: 19.9, z: 0 },

      // Section 5 (Checkpoint 2)
      { id: 'c3-nitro1', kind: 'nitro', x: 216.0, y: 21.9, z: 0 },
      { id: 'c3-life2', kind: 'life', x: 238.0, y: 23.1, z: 0 },
      { id: 'c3-cp2', kind: 'checkpoint', x: 255.0, y: 24.5, z: 0 },

      // Section 6 (Checkpoint 3)
      { id: 'c3-b3', kind: 'bounce', x: 289.2, y: 27.3, z: 0 },
      { id: 'c3-w6', kind: 'wood', x: 296.0, y: 29.7, z: 0 },
      { id: 'c3-q3', kind: 'wumpa', x: 314.0, y: 31.5, z: 0 },
      { id: 'c3-cp3', kind: 'checkpoint', x: 330.5, y: 34.1, z: 0 },

      // Section 7
      { id: 'c3-tnt2', kind: 'tnt', x: 340.0, y: 34.9, z: 0 },
      { id: 'c3-w7', kind: 'wood', x: 389.0, y: 38.7, z: 0 },
      { id: 'c3-w8', kind: 'wood', x: 399.0, y: 39.3, z: 0 },
    ],
    enemies: [
      { id: 'c3-e1', kind: 'lizard', x: 29.0, y: 3.2, z: 0, patrolAxis: 'x', patrolRange: 2.6, speed: 2.3 },
      { id: 'c3-e2', kind: 'lizard', x: 114.5, y: 9.0, z: 0, patrolAxis: 'x', patrolRange: 2.5, speed: 2.4 },
      { id: 'c3-e3', kind: 'magmaBat', x: 148.0, y: 14.0, z: 0, patrolAxis: 'x', patrolRange: 2.2, speed: 2.7 },
      { id: 'c3-e4', kind: 'lizard', x: 173.0, y: 16.6, z: 0, patrolAxis: 'x', patrolRange: 2.4, speed: 2.4 },
      { id: 'c3-e5', kind: 'magmaBat', x: 215.5, y: 23.2, z: 0, patrolAxis: 'x', patrolRange: 2.2, speed: 2.8 },
      { id: 'c3-e6', kind: 'lizard', x: 288.0, y: 27.2, z: 0, patrolAxis: 'x', patrolRange: 2.2, speed: 2.5 },
      { id: 'c3-e7', kind: 'magmaBat', x: 305.5, y: 31.8, z: 0, patrolAxis: 'x', patrolRange: 2.2, speed: 2.9 },
      { id: 'c3-e8', kind: 'lizard', x: 389.0, y: 38.6, z: 0, patrolAxis: 'x', patrolRange: 2.6, speed: 2.6 },
    ],
    hazards: [
      // Section 3: Compact narrow 2D pixel flame burners directly centered on floating octagonal brazier dishes
      { id: 'sv-fire-1', kind: 'fireHazard', x: 76.2, y: 7.38, z: 0, length: 1.25, speed: 1.05, phase: 0.0 },
      { id: 'sv-fire-2', kind: 'fireHazard', x: 82.8, y: 8.28, z: 0, length: 1.25, speed: 1.05, phase: Math.PI },
      { id: 'sv-fire-3', kind: 'fireHazard', x: 98.2, y: 8.48, z: 0, length: 1.25, speed: 1.08, phase: 0.5 },
      { id: 'sv-fire-4', kind: 'fireHazard', x: 105.4, y: 9.28, z: 0, length: 1.25, speed: 1.08, phase: 0.5 + Math.PI },
      // Section 5: Paired floating brazier bowls
      { id: 'sv-fire-5', kind: 'fireHazard', x: 224.0, y: 22.18, z: 0, length: 1.25, speed: 1.12, phase: 0.3 },
      { id: 'sv-fire-6', kind: 'fireHazard', x: 231.0, y: 22.68, z: 0, length: 1.25, speed: 1.12, phase: 0.3 + Math.PI },
      // Section 7: Summit brazier trio (middle dish sv-bowl-8 intentionally unlit as a safe breather)
      { id: 'sv-fire-7', kind: 'fireHazard', x: 347.0, y: 35.28, z: 0, length: 1.25, speed: 1.14, phase: 0.0 },
      { id: 'sv-fire-8', kind: 'fireHazard', x: 358.0, y: 36.18, z: 0, length: 1.25, speed: 1.14, phase: Math.PI },
    ],
    fruits: [
      { id: 'c3-f1', x: 9.5, y: 1.2, z: 0 },
      { id: 'c3-f2', x: 15.0, y: 2.2, z: 0 },
      { id: 'c3-f3', x: 21.0, y: 3.2, z: 0 },
      { id: 'c3-f4', x: 38.5, y: 4.2, z: 0 },
      { id: 'c3-f5', x: 46.0, y: 5.0, z: 0 },
      { id: 'c3-f6', x: 51.0, y: 5.6, z: 0 },
      { id: 'c3-f7', x: 56.0, y: 6.2, z: 0 },
      { id: 'c3-f8', x: 61.0, y: 6.8, z: 0 },
      { id: 'c3-f9', x: 76.2, y: 10.65, z: 0 },
      { id: 'c3-f10', x: 90.5, y: 8.6, z: 0 },
      { id: 'c3-f11', x: 105.4, y: 12.45, z: 0 },
      { id: 'c3-f12', x: 138.5, y: 11.4, z: 0 },
      { id: 'c3-f13', x: 145.0, y: 12.3, z: 0 },
      { id: 'c3-f14', x: 151.5, y: 13.2, z: 0 },
      { id: 'c3-f15', x: 199.5, y: 20.6, z: 0 },
      { id: 'c3-f16', x: 204.5, y: 21.2, z: 0 },
      { id: 'c3-f17', x: 209.5, y: 21.8, z: 0 },
      { id: 'c3-f18', x: 265.0, y: 25.4, z: 0 },
      { id: 'c3-f19', x: 270.0, y: 26.0, z: 0 },
      { id: 'c3-f20', x: 275.0, y: 26.6, z: 0 },
      { id: 'c3-f21', x: 364.0, y: 36.8, z: 0 },
      { id: 'c3-f22', x: 371.0, y: 37.6, z: 0 },
      { id: 'c3-f23', x: 399.0, y: 39.8, z: 0 },
    ],
    props: [],
    bonusTokens: [],
  },

  'ch3-boss': {
    id: 'ch3-boss',
    chapter: 3,
    title: 'Koala Kong',
    subtitle: 'Chapter 3 Boss · Volcano Mine Cart Cavern',
    theme: 'volcano',
    kind: 'boss',
    nextStageId: 'ch4-level',
    spawn: { x: 0, y: 0, z: 3.8 },
    goalZ: 0,
    arenaRadius: 7.8,
    bossKind: 'kong',
    bossName: 'Koala Kong',
    bossTaunt: 'Dodge double rocks & random TNT — spin the HEAVY boulder back!',
    bossMaxHp: 5,
    platforms: [
      { id: 'bk-front', x: 0, y: -1, z: 3.8, w: 15, h: 2, d: 4.4, tint: 'stone' },
      { id: 'bk-kong', x: 0, y: -0.7, z: -3.6, w: 15, h: 2, d: 4.0, tint: 'stone' },
    ],
    crates: [
      { id: 'bk-mask', kind: 'wumpa', x: -5.6, y: 0, z: 4.6 },
      { id: 'bk-life', kind: 'life', x: 5.6, y: 0, z: 4.6 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bkf1', x: -3.0, y: 0.2, z: 4.6 },
      { id: 'bkf2', x: 3.0, y: 0.2, z: 4.6 },
    ],
    props: [],
  },

  'ch4-level': {
    id: 'ch4-level',
    chapter: 4,
    title: 'Heavy Machinery',
    subtitle: '2D Steel Grates, Sawmines & Steam Boiler Pits',
    theme: 'machinery',
    kind: 'platformer',
    nextStageId: 'ch4-boss',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: 66,
    goalZ: -260,
    cameraZones: [
      {
        id: 'c4-2d-grates',
        xMin: 2,
        xMax: 62.2,
        zMin: -90,
        zMax: -82,
        mode: 'side2d',
        corridorZ: -86,
        corridorZHalfWidth: 0.72,
        dir2d: 1,
      },
    ],
    platforms: [
      { id: 'c4-p1', x: 0, y: -1, z: -3, w: 7.2, h: 2, d: 14, tint: 'steel' },
      { id: 'c4-p1-sec', x: -6.4, y: 0.6, z: -8, w: 3.4, h: 1.2, d: 4.2, tint: 'gold' },
      {
        id: 'c4-m1',
        x: 0,
        y: -0.4,
        z: -16,
        w: 4.6,
        h: 1.0,
        d: 5.0,
        kind: 'moving',
        moveAxis: 'y',
        moveAmp: 1.3,
        moveSpeed: 1.75,
        tint: 'steel',
      },
      { id: 'c4-p2', x: 0, y: -0.2, z: -28, w: 6.4, h: 1.8, d: 10.5, tint: 'steel' },
      { id: 'c4-p3', x: 0, y: 0.0, z: -42, w: 4.8, h: 1.4, d: 8.5, kind: 'crumbling', tint: 'steel' },
      { id: 'c4-p4', x: 0, y: 0.1, z: -56, w: 6.8, h: 2, d: 12.5, tint: 'steel' },
      {
        id: 'c4-m1b',
        x: 0,
        y: 0.2,
        z: -71.0,
        w: 4.4,
        h: 1.0,
        d: 7.0,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.2,
        moveSpeed: 1.85,
        tint: 'gold',
      },
      { id: 'c4-turn1', x: 0, y: 0.3, z: -86, w: 8.2, h: 2, d: 12.5, tint: 'steel' },
      // 2D Steel Grates along z = -86
      { id: 'c4-2d-1', x: 10.5, y: 0.6, z: -86, w: 9.2, h: 1.2, d: 3.8, tint: 'steel' },
      { id: 'c4-2d-2', x: 20.5, y: 1.2, z: -86, w: 5.8, h: 1.2, d: 3.6, tint: 'steel' },
      { id: 'c4-2d-3', x: 29.0, y: 1.8, z: -86, w: 5.4, h: 1.2, d: 3.6, kind: 'crumbling', tint: 'steel' },
      {
        id: 'c4-2d-mv',
        x: 38.0,
        y: 2.1,
        z: -86,
        w: 4.8,
        h: 1.0,
        d: 3.6,
        kind: 'moving',
        moveAxis: 'y',
        moveAmp: 1.4,
        moveSpeed: 1.9,
        tint: 'gold',
      },
      { id: 'c4-2d-4', x: 47.0, y: 2.4, z: -86, w: 8.0, h: 1.4, d: 3.8, tint: 'steel' },
      { id: 'c4-2d-5', x: 57.5, y: 2.6, z: -86, w: 7.4, h: 1.6, d: 3.8, tint: 'steel' },
      // Reactor wing (-Z at x = 66)
      { id: 'c4-turn2', x: 66, y: 2.6, z: -90, w: 8.2, h: 2, d: 12.0, tint: 'steel' },
      { id: 'c4-p5', x: 66, y: 2.6, z: -108, w: 7.2, h: 2, d: 15.0, tint: 'steel' },
      { id: 'c4-p6', x: 66, y: 2.7, z: -124, w: 5.0, h: 1.4, d: 8.0, kind: 'crumbling', tint: 'steel' },
      { id: 'c4-p7', x: 66, y: 2.8, z: -139, w: 7.2, h: 2, d: 14.0, tint: 'steel' },
      { id: 'c4-sw-1', x: 60.4, y: 4.0, z: -153, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c4-sw-2', x: 60.4, y: 4.4, z: -159, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c4-p8-br', x: 66, y: 2.8, z: -155, w: 4.6, h: 1.2, d: 11.0, kind: 'bridge', tint: 'steel' },
      { id: 'c4-p9', x: 66, y: 2.9, z: -173, w: 7.4, h: 2, d: 16.0, tint: 'steel' },
      { id: 'c4-p9-sec', x: 72.8, y: 4.2, z: -174, w: 3.4, h: 1.2, d: 4.2, tint: 'gold' },
      {
        id: 'c4-m2',
        x: 66,
        y: 3.0,
        z: -189,
        w: 4.6,
        h: 1.0,
        d: 5.0,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.5,
        moveSpeed: 2.0,
        tint: 'steel',
      },
      { id: 'c4-p10', x: 66, y: 3.1, z: -205, w: 7.2, h: 2, d: 16.0, tint: 'steel' },
      { id: 'c4-p11', x: 66, y: 3.2, z: -222, w: 4.8, h: 1.2, d: 8.5, kind: 'crumbling', tint: 'steel' },
      { id: 'c4-p12', x: 66, y: 3.3, z: -239, w: 7.0, h: 2, d: 17.5, tint: 'steel' },
      { id: 'c4-goal', x: 66, y: 3.5, z: -260, w: 8.8, h: 2, d: 14.0, tint: 'steel' },
    ],
    crates: [
      { id: 'c4-1', kind: 'wood', x: -1.3, y: 0, z: -3 },
      { id: 'c4-2', kind: 'wumpa', x: 0, y: 0, z: -3 },
      { id: 'c4-3', kind: 'wumpa', x: 1.3, y: 0, z: -3 },
      { id: 'c4-hid-1', kind: 'hidden', x: -6.4, y: 1.2, z: -8, hidden: true },
      { id: 'c4-cp1', kind: 'checkpoint', x: 0, y: 1.1, z: -55 },
      { id: 'c4-2d-c1', kind: 'wumpa', x: 9.5, y: 1.2, z: -86 },
      { id: 'c4-2d-c2', kind: 'tnt', x: 12.0, y: 1.2, z: -86 },
      { id: 'c4-2d-c3', kind: 'bounce', x: 20.5, y: 1.8, z: -86 },
      { id: 'c4-hid-2', kind: 'hidden', x: 20.5, y: 5.2, z: -86, hidden: true },
      { id: 'c4-2d-c4', kind: 'mask', x: 47.0, y: 3.1, z: -86 },
      { id: 'c4-2d-c5', kind: 'life', x: 57.5, y: 3.4, z: -86 },
      { id: 'c4-cp2', kind: 'checkpoint', x: 66, y: 3.6, z: -92 },
      { id: 'c4-n1', kind: 'nitro', x: 63.6, y: 3.6, z: -107 },
      { id: 'c4-sw', kind: 'switch', x: 63.6, y: 3.8, z: -144 },
      { id: 'c4-hid-3', kind: 'hidden', x: 60.4, y: 4.9, z: -159, hidden: true },
      { id: 'c4-cp3', kind: 'checkpoint', x: 66, y: 3.9, z: -167 },
      { id: 'c4-iron1', kind: 'iron', x: 63.8, y: 3.9, z: -173 },
      { id: 'c4-4', kind: 'wumpa', x: 63.8, y: 5.0, z: -173 },
      { id: 'c4-hid-4', kind: 'hidden', x: 72.8, y: 4.8, z: -174, hidden: true },
      { id: 'c4-5', kind: 'tnt', x: 66, y: 4.1, z: -203 },
      { id: 'c4-6', kind: 'wood', x: 64.2, y: 4.3, z: -239 },
      { id: 'c4-7', kind: 'life', x: 67.8, y: 4.3, z: -242 },
    ],
    enemies: [
      { id: 'c4-e1', kind: 'sawmine', x: 0, y: 0.7, z: -28, patrolAxis: 'x', patrolRange: 2.3, speed: 3.4 },
      { id: 'c4-e2', kind: 'drone', x: 0, y: 1.1, z: -56, patrolAxis: 'x', patrolRange: 2.4, speed: 3.6 },
      { id: 'c4-e3', kind: 'sawmine', x: 14.0, y: 1.4, z: -86, patrolAxis: 'x', patrolRange: 2.6, speed: 3.2 },
      { id: 'c4-e4', kind: 'sawmine', x: 47.0, y: 3.5, z: -86, patrolAxis: 'x', patrolRange: 2.4, speed: 3.4, phase: 1.0 },
      { id: 'c4-e5', kind: 'drone', x: 66, y: 3.6, z: -108, patrolAxis: 'x', patrolRange: 2.6, speed: 3.7 },
      { id: 'c4-e6', kind: 'sawmine', x: 66, y: 3.9, z: -173, patrolAxis: 'x', patrolRange: 2.7, speed: 3.8 },
      { id: 'c4-e7', kind: 'drone', x: 66, y: 4.1, z: -206, patrolAxis: 'x', patrolRange: 2.6, speed: 3.9 },
    ],
    hazards: [
      { id: 'c4-h1', kind: 'steamJet', x: 0, y: 0.7, z: -30, speed: 2.2, phase: 0.1 },
      { id: 'c4-h2', kind: 'steamJet', x: 55.0, y: 3.4, z: -86, speed: 2.3, phase: 0.4 },
      { id: 'c4-h3', kind: 'crusher', x: 66, y: 3.6, z: -110, speed: 2.5, phase: 0.5 },
      { id: 'c4-h4', kind: 'steamJet', x: 66, y: 3.9, z: -171, speed: 2.5, phase: 0.9 },
      { id: 'c4-h5', kind: 'crusher', x: 66, y: 4.3, z: -239, speed: 2.6, phase: 1.2 },
    ],
    fruits: [
      { id: 'c4-f1', x: 0, y: 0.1, z: -0.5 },
      { id: 'c4-f2', x: 0, y: 0.8, z: -42 },
      { id: 'c4-f3', x: 29.0, y: 2.6, z: -86 },
      { id: 'c4-f4', x: 66, y: 3.6, z: -155 },
      { id: 'c4-f5', x: 66, y: 3.8, z: -189 },
      { id: 'c4-f6', x: 66, y: 4.1, z: -222 },
    ],
    props: [
      { kind: 'machineryWall', x: -7.5, y: 0, z: -12 },
      { kind: 'acidPipe', x: -6.2, y: 0.2, z: -10, rotY: Math.PI / 2 },
      { kind: 'machineryWall', x: 16, y: 1.5, z: -92.5, rotY: Math.PI / 2 },
      { kind: 'acidPipe', x: 15, y: 1.6, z: -91.0 },
      { kind: 'machineryWall', x: 42, y: 2.5, z: -92.5, rotY: Math.PI / 2 },
      { kind: 'acidPipe', x: 44, y: 3.2, z: -91.0 },
      { kind: 'console', x: 62.8, y: 3.9, z: -170 },
      { kind: 'console', x: 69.2, y: 3.9, z: -170, rotY: Math.PI },
      { kind: 'arch', x: 66, y: 4.5, z: -254 },
    ],
    bonusTokens: [
      { id: 'tok-c4-1', kind: 'brio', x: 0.0, y: 1.4, z: -28 },
      { id: 'tok-c4-2', kind: 'brio', x: 29.0, y: 3.1, z: -86 },
      { id: 'tok-c4-3', kind: 'brio', x: 66.0, y: 4.6, z: -173 },
    ],
  },

  'ch4-boss': {
    id: 'ch4-boss',
    chapter: 4,
    title: 'Dr. N. Brio',
    subtitle: 'Chapter 4 Boss · Chemical Alchemy Chamber',
    theme: 'machinery',
    kind: 'boss',
    nextStageId: 'toxic-level',
    spawn: { x: 0, y: 0, z: 4.5 },
    goalZ: 0,
    arenaRadius: 5.8,
    bossKind: 'brio',
    bossName: 'Dr. N. Brio',
    bossTaunt: 'Stomp or spin GREEN SLIMES! Climb fallen blocks to stomp HULK BRIO!',
    bossMaxHp: 6,
    platforms: [
      { id: 'bb-floor', x: 0, y: -1, z: 0, w: 12.8, h: 2, d: 15.0, tint: 'stone' },
    ],
    crates: [
      { id: 'bb-mask', kind: 'wumpa', x: -4.2, y: 0, z: 4.2 },
      { id: 'bb-life', kind: 'life', x: 4.2, y: 0, z: 4.2 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bbf1', x: -2.8, y: 0.2, z: 4.8 },
      { id: 'bbf2', x: 2.8, y: 0.2, z: 4.8 },
    ],
    props: [],
  },

  'toxic-level': {
    id: 'toxic-level',
    chapter: 5,
    title: 'Toxic Waste',
    subtitle: 'Enclosed Acid Sewers, Animated Barrel Throwers & Toxic Rats',
    theme: 'toxic',
    kind: 'platformer',
    nextStageId: 'toxic-boss',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: 56,
    goalZ: -264,
    cameraZones: [
      {
        id: 'tx-2d-grates',
        xMin: 2,
        xMax: 52.2,
        zMin: -96,
        zMax: -88,
        mode: 'side2d',
        corridorZ: -92,
        corridorZHalfWidth: 0.72,
        dir2d: 1,
      },
    ],
    platforms: [
      // Enclosed Underground Sewer Walkway (-Z) cut by bubbling green acid floor pits!
      { id: 'tx-p1', x: 0, y: -1, z: -3, w: 6.2, h: 2, d: 14, tint: 'steel' },
      { id: 'tx-p1-sec', x: -6.4, y: 0.6, z: -7, w: 3.4, h: 1.2, d: 4.2, tint: 'gold' },
      { id: 'tx-p2', x: 0, y: -0.8, z: -17, w: 4.8, h: 1.4, d: 7.0, tint: 'stone' },
      { id: 'tx-p3', x: 0, y: -0.7, z: -33.5, w: 5.8, h: 2, d: 19.0, tint: 'steel' },
      { id: 'tx-p4', x: 0, y: -0.5, z: -50.5, w: 4.8, h: 1.4, d: 7.5, kind: 'crumbling', tint: 'stone' },
      { id: 'tx-p5', x: 0, y: -0.3, z: -63, w: 6.2, h: 1.8, d: 12.0, tint: 'steel' },
      {
        id: 'tx-m1',
        x: 0,
        y: -0.1,
        z: -77.8,
        w: 4.4,
        h: 1.0,
        d: 6.4,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.1,
        moveSpeed: 1.8,
        tint: 'gold',
      },
      { id: 'tx-turn1', x: 0, y: 0.0, z: -92, w: 8.2, h: 2, d: 11.0, tint: 'steel' },
      // 2D Vat Catwalk along +X at z = -92
      { id: 'tx-2d-1', x: 10.5, y: 0.3, z: -92, w: 9.0, h: 1.4, d: 3.8, tint: 'steel' },
      { id: 'tx-2d-2', x: 19.8, y: 0.9, z: -92, w: 5.6, h: 1.4, d: 3.6, tint: 'stone' },
      { id: 'tx-2d-3', x: 28.0, y: 1.5, z: -92, w: 5.4, h: 1.4, d: 3.6, kind: 'crumbling', tint: 'steel' },
      {
        id: 'tx-2d-mv',
        x: 37.0,
        y: 1.8,
        z: -92,
        w: 4.8,
        h: 1.0,
        d: 3.6,
        kind: 'moving',
        moveAxis: 'y',
        moveAmp: 1.35,
        moveSpeed: 1.85,
        tint: 'gold',
      },
      { id: 'tx-2d-4', x: 46.5, y: 2.0, z: -92, w: 8.8, h: 1.8, d: 3.8, tint: 'steel' },
      // Turn back -Z into Deep Acid Barrel Sewer Wing (x = 56)
      { id: 'tx-turn2', x: 56, y: 2.0, z: -96, w: 8.2, h: 2, d: 12.0, tint: 'steel' },
      { id: 'tx-p6', x: 56, y: 2.0, z: -116, w: 6.2, h: 2, d: 21.0, tint: 'steel' },
      { id: 'tx-p7', x: 56, y: 2.1, z: -134, w: 4.8, h: 1.4, d: 8.0, kind: 'crumbling', tint: 'stone' },
      { id: 'tx-p8', x: 56, y: 2.2, z: -148, w: 6.2, h: 2, d: 12.0, tint: 'steel' },
      { id: 'tx-sw-1', x: 50.2, y: 3.4, z: -162, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'tx-sw-2', x: 50.2, y: 3.8, z: -168, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'tx-p9-br', x: 56, y: 2.2, z: -164, w: 4.6, h: 1.2, d: 11.0, kind: 'bridge', tint: 'stone' },
      { id: 'tx-p10', x: 56, y: 2.3, z: -182, w: 6.4, h: 2, d: 17.0, tint: 'steel' },
      { id: 'tx-p10-sec', x: 62.6, y: 3.6, z: -183, w: 3.4, h: 1.2, d: 4.2, tint: 'gold' },
      {
        id: 'tx-m2',
        x: 56,
        y: 2.4,
        z: -198,
        w: 4.6,
        h: 1.0,
        d: 5.0,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.3,
        moveSpeed: 1.95,
        tint: 'steel',
      },
      { id: 'tx-p11', x: 56, y: 2.5, z: -214, w: 6.2, h: 2, d: 17.0, tint: 'steel' },
      { id: 'tx-p12', x: 56, y: 2.6, z: -229, w: 4.8, h: 1.4, d: 7.5, kind: 'crumbling', tint: 'stone' },
      { id: 'tx-p13', x: 56, y: 2.7, z: -245, w: 6.2, h: 2, d: 17.0, tint: 'steel' },
      { id: 'tx-goal', x: 56, y: 2.9, z: -264, w: 8.8, h: 2, d: 14.0, tint: 'stone' },
    ],
    crates: [
      { id: 'tx-1', kind: 'bounce', x: -2.1, y: 0, z: -5.5 },
      { id: 'tx-2', kind: 'wumpa', x: 2.1, y: 0, z: -5.5 },
      { id: 'tx-3', kind: 'bounce', x: 2.1, y: 0, z: -7.6 },
      { id: 'tx-hid-1', kind: 'hidden', x: -6.4, y: 1.2, z: -7, hidden: true },
      { id: 'tx-4', kind: 'tnt', x: 0, y: 0.3, z: -27 },
      { id: 'tx-cp1', kind: 'checkpoint', x: 0, y: 0.6, z: -61 },
      { id: 'tx-2d-c1', kind: 'wumpa', x: 9.5, y: 1.0, z: -92 },
      { id: 'tx-2d-c2', kind: 'bounce', x: 19.8, y: 1.6, z: -92 },
      { id: 'tx-hid-2', kind: 'hidden', x: 19.8, y: 4.9, z: -92, hidden: true },
      { id: 'tx-2d-c3', kind: 'life', x: 46.5, y: 2.9, z: -92 },
      { id: 'tx-cp2', kind: 'checkpoint', x: 56, y: 3.0, z: -98 },
      { id: 'tx-n1', kind: 'nitro', x: 53.8, y: 3.0, z: -110 },
      { id: 'tx-sw', kind: 'switch', x: 53.8, y: 3.2, z: -151 },
      { id: 'tx-hid-3', kind: 'hidden', x: 50.2, y: 4.3, z: -168, hidden: true },
      { id: 'tx-cp3', kind: 'checkpoint', x: 56, y: 3.3, z: -176 },
      { id: 'tx-iron1', kind: 'iron', x: 54.0, y: 3.3, z: -183 },
      { id: 'tx-5', kind: 'wumpa', x: 54.0, y: 4.4, z: -183 },
      { id: 'tx-hid-4', kind: 'hidden', x: 62.6, y: 4.2, z: -183, hidden: true },
      { id: 'tx-6', kind: 'tnt', x: 56, y: 3.5, z: -212 },
      { id: 'tx-7', kind: 'mask', x: 54.2, y: 3.7, z: -241 },
      { id: 'tx-8', kind: 'life', x: 57.8, y: 3.7, z: -244 },
    ],
    enemies: [
      // Spin-able Animated Lab Barrel Throwers linked to acid barrels + darting Toxic Sewer Rats!
      { id: 'tx-e0', kind: 'toxicRat', x: 0, y: -0.1, z: -17.0, patrolAxis: 'x', patrolRange: 1.5, speed: 3.2 },
      {
        id: 'tx-e1',
        kind: 'labThrower',
        x: 0,
        y: 0.3,
        z: -39.5,
        patrolRange: 0,
        speed: 0,
        facingYaw: 0,
        linkedHazardId: 'tx-h1',
      },
      { id: 'tx-e2', kind: 'toxicRat', x: 0, y: 0.6, z: -63, patrolAxis: 'x', patrolRange: 2.2, speed: 3.5 },
      { id: 'tx-e3', kind: 'toxicRat', x: 19.8, y: 1.6, z: -92, patrolAxis: 'x', patrolRange: 2.2, speed: 3.6 },
      {
        id: 'tx-e4',
        kind: 'labThrower',
        x: 56,
        y: 3.0,
        z: -125.0,
        patrolRange: 0,
        speed: 0,
        facingYaw: 0,
        linkedHazardId: 'tx-h4',
      },
      { id: 'tx-e5', kind: 'toxicRat', x: 56, y: 3.3, z: -182, patrolAxis: 'x', patrolRange: 2.3, speed: 3.8 },
      {
        id: 'tx-e6',
        kind: 'labThrower',
        x: 56,
        y: 3.7,
        z: -252.0,
        patrolRange: 0,
        speed: 0,
        facingYaw: 0,
        linkedHazardId: 'tx-h6',
      },
    ],
    hazards: [
      { id: 'tx-h1', kind: 'acidBarrel', x: 0, y: 0.3, z: -38.5, range: 14, speed: 6.4, axis: 'z', dir: 1 },
      { id: 'tx-h2', kind: 'slimejet', x: 0, y: 0.6, z: -63, speed: 2.3, phase: 0.3 },
      { id: 'tx-h3', kind: 'acidBarrel', x: 14.5, y: 1.0, z: -92, range: 8.4, speed: 5.6, axis: 'x', dir: -1 },
      { id: 'tx-h4', kind: 'acidBarrel', x: 56, y: 3.0, z: -124.0, range: 17, speed: 6.8, axis: 'z', dir: 1, phase: 2.2 },
      { id: 'tx-h5', kind: 'slimejet', x: 56, y: 3.3, z: -183, speed: 2.5, phase: 0.4 },
      { id: 'tx-h6', kind: 'acidBarrel', x: 56, y: 3.7, z: -251.0, range: 13, speed: 6.4, axis: 'z', dir: 1, phase: 1.0 },
    ],
    fruits: [
      { id: 'tx-f1', x: 0, y: 0.1, z: -0.5 },
      { id: 'tx-f2', x: 10.5, y: 1.2, z: -92 },
      { id: 'tx-f3', x: 28.0, y: 2.4, z: -92 },
      { id: 'tx-f4', x: 56, y: 3.0, z: -164 },
      { id: 'tx-f5', x: 56, y: 3.5, z: -198 },
      { id: 'tx-f6', x: 56, y: 3.8, z: -229 },
    ],
    props: [
      { kind: 'acidPipe', x: -5.8, y: 0.6, z: -61, rotY: Math.PI / 2 },
      { kind: 'acidPipe', x: 5.8, y: 0.6, z: -61, rotY: -Math.PI / 2 },
      { kind: 'acidPipe', x: 26, y: 2.2, z: -97.0 },
      { kind: 'arch', x: 56, y: 3.9, z: -258 },
    ],
    bonusTokens: [
      { id: 'tok-tx-1', kind: 'cortex', x: 0.0, y: 0.8, z: -30 },
      { id: 'tok-tx-2', kind: 'cortex', x: 28.0, y: 2.9, z: -92 },
      { id: 'tok-tx-3', kind: 'cortex', x: 56.0, y: 4.0, z: -182 },
    ],
  },

  'toxic-boss': {
    id: 'toxic-boss',
    chapter: 5,
    title: 'Pinstripe Potoroo',
    subtitle: 'Chapter 5 Boss · Toxic Reactor Penthouse',
    theme: 'toxic',
    kind: 'boss',
    nextStageId: 'ch5-level',
    spawn: { x: 0, y: 0, z: 3.8 },
    goalZ: 0,
    arenaRadius: 6.5,
    bossKind: 'pinstripe',
    bossName: 'Pinstripe Potoroo',
    bossTaunt: 'Take cover behind desk & armchairs from Pinstripe’s rapid Tommy gun barrage!',
    bossMaxHp: 6,
    platforms: [
      { id: 'bp-floor', x: 0, y: -1, z: 0, w: 13.6, h: 2, d: 11.8, tint: 'wood' },
    ],
    crates: [
      { id: 'bp-mask', kind: 'wumpa', x: -4.9, y: 0, z: 3.15 },
      { id: 'bp-life', kind: 'life', x: 4.9, y: 0, z: 3.15 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bpf1', x: -2.6, y: 0.2, z: 4.4 },
      { id: 'bpf2', x: 2.6, y: 0.2, z: 4.4 },
    ],
    props: [],
  },

  'ch5-level': {
    id: 'ch5-level',
    chapter: 6,
    title: 'Cortex Castle',
    subtitle: 'Castle Guards, Winged Gargoyles & Electric Shock Coils',
    theme: 'castle',
    kind: 'platformer',
    nextStageId: 'ch5-boss',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: -56,
    goalZ: -272,
    cameraZones: [
      {
        id: 'c5-2d-battlements',
        xMin: -52.2,
        xMax: -2,
        zMin: -94,
        zMax: -86,
        mode: 'side2d',
        corridorZ: -90,
        corridorZHalfWidth: 0.72,
        dir2d: -1,
      },
    ],
    platforms: [
      { id: 'c5-p1', x: 0, y: -1, z: -3, w: 7.4, h: 2, d: 14, tint: 'carpet' },
      { id: 'c5-p1-sec', x: 6.6, y: 0.8, z: -8, w: 3.4, h: 1.4, d: 4.2, tint: 'gold' },
      {
        id: 'c5-m1',
        x: 0,
        y: -0.4,
        z: -16,
        w: 4.6,
        h: 1.2,
        d: 5.0,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.3,
        moveSpeed: 2.0,
        tint: 'carpet',
      },
      { id: 'c5-p2', x: 0, y: -0.2, z: -29, w: 6.8, h: 1.8, d: 11.5, tint: 'carpet' },
      { id: 'c5-p3', x: 0, y: 0.0, z: -43.5, w: 4.8, h: 1.4, d: 8.5, kind: 'crumbling', tint: 'stone' },
      { id: 'c5-p4', x: 0, y: 0.2, z: -58, w: 7.2, h: 2, d: 13.0, tint: 'carpet' },
      {
        id: 'c5-m1b',
        x: 0,
        y: 0.3,
        z: -74.0,
        w: 4.6,
        h: 1.2,
        d: 7.0,
        kind: 'moving',
        moveAxis: 'z',
        moveAmp: 2.1,
        moveSpeed: 1.85,
        tint: 'gold',
      },
      { id: 'c5-turn1', x: 0, y: 0.4, z: -90, w: 8.2, h: 2, d: 13.0, tint: 'carpet' },
      // 2D Castle Battlement Walkways along -X at z = -90
      { id: 'c5-2d-1', x: -10.0, y: 0.8, z: -90, w: 8.4, h: 1.6, d: 3.8, tint: 'carpet' },
      { id: 'c5-2d-2', x: -19.0, y: 1.5, z: -90, w: 5.4, h: 1.4, d: 3.6, kind: 'crumbling', tint: 'stone' },
      {
        id: 'c5-2d-mv',
        x: -28.0,
        y: 2.0,
        z: -90,
        w: 4.8,
        h: 1.2,
        d: 3.6,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.2,
        moveSpeed: 2.05,
        tint: 'gold',
      },
      { id: 'c5-2d-3', x: -37.5, y: 2.4, z: -90, w: 6.4, h: 1.6, d: 3.6, tint: 'carpet' },
      { id: 'c5-2d-4', x: -48.0, y: 2.8, z: -90, w: 8.4, h: 2, d: 3.8, tint: 'carpet' },
      // Cortex Spire (-Z at x = -56)
      { id: 'c5-turn2', x: -56, y: 2.8, z: -94, w: 8.4, h: 2, d: 12.0, tint: 'carpet' },
      { id: 'c5-p5', x: -56, y: 2.8, z: -112, w: 7.4, h: 2, d: 15.0, tint: 'carpet' },
      { id: 'c5-p6', x: -56, y: 2.9, z: -128, w: 5.0, h: 1.4, d: 8.5, kind: 'crumbling', tint: 'stone' },
      { id: 'c5-p7', x: -56, y: 3.0, z: -144, w: 7.4, h: 2, d: 15.0, tint: 'carpet' },
      { id: 'c5-sw-1', x: -50.2, y: 4.2, z: -158, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c5-sw-2', x: -50.2, y: 4.6, z: -164, w: 3.4, h: 1.0, d: 4.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'c5-p8-br', x: -56, y: 3.0, z: -160, w: 4.6, h: 1.2, d: 11.0, kind: 'bridge', tint: 'carpet' },
      { id: 'c5-p9', x: -56, y: 3.1, z: -178, w: 7.6, h: 2, d: 16.0, tint: 'carpet' },
      { id: 'c5-p9-sec', x: -62.8, y: 4.4, z: -179, w: 3.4, h: 1.4, d: 4.2, tint: 'gold' },
      {
        id: 'c5-m2',
        x: -56,
        y: 3.2,
        z: -195,
        w: 4.6,
        h: 1.2,
        d: 6.4,
        kind: 'moving',
        moveAxis: 'x',
        moveAmp: 2.5,
        moveSpeed: 2.15,
        tint: 'carpet',
      },
      { id: 'c5-p10', x: -56, y: 3.3, z: -212, w: 7.4, h: 2, d: 17.0, tint: 'carpet' },
      { id: 'c5-p11', x: -56, y: 3.4, z: -229, w: 5.0, h: 1.4, d: 8.0, kind: 'crumbling', tint: 'stone' },
      { id: 'c5-p12', x: -56, y: 3.5, z: -245, w: 7.6, h: 2, d: 15.0, tint: 'carpet' },
      { id: 'c5-p13', x: -56, y: 3.6, z: -258.2, w: 6.0, h: 1.6, d: 5.6, tint: 'stone' },
      { id: 'c5-goal', x: -56, y: 3.7, z: -272, w: 9.2, h: 2, d: 16.0, tint: 'carpet' },
    ],
    crates: [
      { id: 'c5-1', kind: 'wood', x: -1.3, y: 0, z: -3 },
      { id: 'c5-2', kind: 'wumpa', x: 0, y: 0, z: -3 },
      { id: 'c5-3', kind: 'tnt', x: 1.3, y: 0, z: -3 },
      { id: 'c5-hid-1', kind: 'hidden', x: 6.6, y: 1.5, z: -8, hidden: true },
      { id: 'c5-cp1', kind: 'checkpoint', x: 0, y: 1.2, z: -57 },
      { id: 'c5-2d-c1', kind: 'wumpa', x: -10.0, y: 1.6, z: -90 },
      { id: 'c5-2d-c2', kind: 'bounce', x: -37.5, y: 3.2, z: -90 },
      { id: 'c5-hid-2', kind: 'hidden', x: -37.5, y: 6.6, z: -90, hidden: true },
      { id: 'c5-2d-c3', kind: 'mask', x: -47.0, y: 3.8, z: -90 },
      { id: 'c5-cp2', kind: 'checkpoint', x: -56, y: 3.8, z: -96 },
      { id: 'c5-n1', kind: 'nitro', x: -53.6, y: 3.8, z: -110 },
      { id: 'c5-sw', kind: 'switch', x: -53.6, y: 4.0, z: -149 },
      { id: 'c5-hid-3', kind: 'hidden', x: -50.2, y: 5.1, z: -164, hidden: true },
      { id: 'c5-cp3', kind: 'checkpoint', x: -56, y: 4.1, z: -172 },
      { id: 'c5-iron1', kind: 'iron', x: -58.2, y: 4.1, z: -179 },
      { id: 'c5-4', kind: 'wumpa', x: -58.2, y: 5.2, z: -179 },
      { id: 'c5-hid-4', kind: 'hidden', x: -62.8, y: 5.1, z: -179, hidden: true },
      { id: 'c5-5', kind: 'tnt', x: -56, y: 4.3, z: -210 },
      { id: 'c5-6', kind: 'wood', x: -54.2, y: 4.5, z: -246 },
      { id: 'c5-7', kind: 'life', x: -57.8, y: 4.5, z: -249 },
    ],
    enemies: [
      { id: 'c5-e1', kind: 'castleGuard', x: 0, y: 0.7, z: -29, patrolAxis: 'x', patrolRange: 2.4, speed: 3.6 },
      { id: 'c5-e2', kind: 'gargoyle', x: 0, y: 1.2, z: -58, patrolAxis: 'x', patrolRange: 2.5, speed: 3.8 },
      { id: 'c5-e3', kind: 'castleGuard', x: -10.0, y: 1.6, z: -90, patrolAxis: 'x', patrolRange: 2.5, speed: 3.5 },
      { id: 'c5-e4', kind: 'gargoyle', x: -48.0, y: 3.8, z: -90, patrolAxis: 'x', patrolRange: 2.5, speed: 3.7 },
      { id: 'c5-e5', kind: 'castleGuard', x: -56, y: 3.8, z: -112, patrolAxis: 'x', patrolRange: 2.6, speed: 3.9 },
      { id: 'c5-e6', kind: 'gargoyle', x: -56, y: 4.1, z: -178, patrolAxis: 'x', patrolRange: 2.7, speed: 4.0 },
      { id: 'c5-e7', kind: 'castleGuard', x: -56, y: 4.3, z: -213, patrolAxis: 'x', patrolRange: 2.6, speed: 4.1 },
    ],
    hazards: [
      { id: 'c5-h1', kind: 'shockCoil', x: 0, y: 0.7, z: -31, speed: 2.0, length: 5.2, phase: 0.2 },
      { id: 'c5-h2', kind: 'firebar', x: -56, y: 3.8, z: -114, speed: 2.2, length: 5.2 },
      { id: 'c5-h3', kind: 'shockCoil', x: -56, y: 4.1, z: -176, speed: 2.2, length: 5.4, phase: 0.8 },
      { id: 'c5-h4', kind: 'firebar', x: -56, y: 4.5, z: -247, speed: -2.5, length: 5.4 },
    ],
    fruits: [
      { id: 'c5-f1', x: 0, y: 0.1, z: -0.5 },
      { id: 'c5-f2', x: 0, y: 0.9, z: -43.5 },
      { id: 'c5-f3', x: -19.0, y: 2.4, z: -90 },
      { id: 'c5-f4', x: -56, y: 3.8, z: -160 },
      { id: 'c5-f5', x: -56, y: 4.1, z: -195 },
      { id: 'c5-f6', x: -56, y: 4.4, z: -229 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0.7, z: -32 },
      { kind: 'console', x: -3.2, y: 0, z: -4 },
      { kind: 'console', x: 3.2, y: 0, z: -4, rotY: Math.PI },
      { kind: 'machineryWall', x: -24, y: 2.0, z: -96.5, rotY: Math.PI / 2 },
      { kind: 'torch', x: -52.5, y: 3.8, z: -108 },
      { kind: 'torch', x: -59.5, y: 3.8, z: -108 },
      { kind: 'console', x: -59.2, y: 4.1, z: -175 },
      { kind: 'console', x: -52.8, y: 4.1, z: -175, rotY: Math.PI },
      { kind: 'arch', x: -56, y: 4.7, z: -266 },
    ],
    bonusTokens: [
      { id: 'tok-c5-1', kind: 'cortex', x: 0.0, y: 1.4, z: -29 },
      { id: 'tok-c5-2', kind: 'cortex', x: -28.0, y: 3.3, z: -90 },
      { id: 'tok-c5-3', kind: 'cortex', x: -56.0, y: 4.8, z: -178 },
    ],
  },

  'ch5-boss': {
    id: 'ch5-boss',
    chapter: 6,
    title: 'Dr. Neo Cortex',
    subtitle: 'FINAL BOSS · Burning Castle Airship Blimp',
    theme: 'castle',
    kind: 'boss',
    nextStageId: null,
    spawn: { x: 0, y: 0, z: 6.2 },
    goalZ: 0,
    arenaRadius: 10.6,
    bossKind: 'volt',
    bossName: 'Dr. Neo Cortex',
    bossTaunt: 'Witness Cortex Castle burn! Spin my GREEN plasma bolts back!',
    bossMaxHp: 6,
    platforms: [
      { id: 'b5-deck', x: 0, y: -1, z: 4.4, w: 20, h: 2, d: 9.6, tint: 'cushion' },
    ],
    crates: [
      { id: 'b5-mask', kind: 'mask', x: -8.0, y: 0, z: 4.6 },
      { id: 'b5-life', kind: 'life', x: 8.0, y: 0, z: 4.6 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'b5f1', x: -4.5, y: 0.2, z: 6.2 },
      { id: 'b5f2', x: 4.5, y: 0.2, z: 6.2 },
    ],
    props: [],
  },

  'stormy-ascent': {
    id: 'stormy-ascent',
    chapter: 6,
    secret: true,
    title: 'Stormy Ascent',
    subtitle: 'SECRET 2D LEVEL · Red Retracting Stairs, Steel Lifts, Condors & Spike Rollers',
    theme: 'castle',
    kind: 'platformer',
    nextStageId: null,
    spawn: { x: 0, y: 0, z: 0 },
    goalX: 405.2,
    goalZ: 0,
    goalY: 42.2,
    cameraZones: [
      {
        id: 'sa-2d-corridor',
        xMin: -25,
        xMax: 440,
        zMin: -10,
        zMax: 10,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.25,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1 (00:04-00:10): Start Alcove & 3 Wet Stone Steps
      { id: 'sa-start', x: 2.0, y: -1.0, z: 0, w: 9.0, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s1-step1', x: 8.6, y: 0.0, z: 0, w: 3.5, h: 2.0, d: 3.2, tint: 'stone' },
      { id: 'sa-s1-step2', x: 12.4, y: 1.0, z: 0, w: 3.5, h: 2.0, d: 3.2, tint: 'stone' },
      { id: 'sa-s1-step3', x: 16.2, y: 2.0, z: 0, w: 4.0, h: 2.0, d: 3.2, tint: 'stone' },

      // Section 2 (00:11-00:19): First Retracting Red Stair + Lab Assistant #1 + Steel Lift #1
      { id: 'sa-rst1-1', x: 20.6, y: 3.1, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.15, movePhase: 0.0, tint: 'redStair' },
      { id: 'sa-rst1-2', x: 23.4, y: 3.9, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.15, movePhase: 0.35, tint: 'redStair' },
      { id: 'sa-rst1-3', x: 26.2, y: 4.7, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.15, movePhase: 0.7, tint: 'redStair' },
      { id: 'sa-lab1-plat', x: 31.4, y: 4.4, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lift1', x: 37.6, y: 7.2, z: 0, w: 4.0, h: 0.9, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 2.0, moveSpeed: 1.15, movePhase: 0.0, tint: 'steel' },

      // Section 3 (00:19-00:34): Upper Red Stair #2 + ? Crate + 2 Sliding Spike Rollers + Steel Lift #2
      { id: 'sa-s3-land', x: 42.6, y: 9.0, z: 0, w: 4.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rst2-1', x: 47.0, y: 10.2, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.18, movePhase: 0.0, tint: 'redStair' },
      { id: 'sa-rst2-2', x: 49.8, y: 11.0, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.18, movePhase: 0.35, tint: 'redStair' },
      { id: 'sa-rst2-3', x: 52.6, y: 11.8, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.18, movePhase: 0.7, tint: 'redStair' },
      { id: 'sa-rst2-4', x: 55.4, y: 12.6, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.18, movePhase: 1.05, tint: 'redStair' },
      { id: 'sa-roller-plat1', x: 62.6, y: 12.3, z: 0, w: 10.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lift2', x: 70.6, y: 15.0, z: 0, w: 4.0, h: 0.9, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.85, moveSpeed: 1.18, movePhase: 1.0, tint: 'steel' },

      // Section 4 (00:35-00:51): Twin Spike Stair + Lab Assistant #2 + Steel Lift #3
      { id: 'sa-s4-p1', x: 76.6, y: 16.6, z: 0, w: 6.6, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rst3-1', x: 82.0, y: 17.8, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.2, movePhase: 0.2, tint: 'redStair' },
      { id: 'sa-rst3-2', x: 84.8, y: 18.6, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.2, movePhase: 0.55, tint: 'redStair' },
      { id: 'sa-rst3-3', x: 87.6, y: 19.4, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.2, movePhase: 0.9, tint: 'redStair' },
      { id: 'sa-lab2-plat', x: 93.4, y: 19.1, z: 0, w: 7.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lift3', x: 99.6, y: 21.8, z: 0, w: 4.0, h: 0.9, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.85, moveSpeed: 1.2, movePhase: 0.4, tint: 'steel' },

      // Section 5 (00:52-01:25): 3 Retracting Wood Blocks + Condor #1 + Checkpoint #1 + 5 Crumbling Steps + Condor #2
      { id: 'sa-s5-p0', x: 104.2, y: 23.4, z: 0, w: 4.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rw1', x: 108.8, y: 24.2, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.0, tint: 'wood' },
      { id: 'sa-rw2', x: 113.2, y: 24.6, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.9, tint: 'wood' },
      { id: 'sa-rw3', x: 117.6, y: 25.0, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 1.8, tint: 'wood' },
      { id: 'sa-cp1-plat', x: 123.6, y: 24.6, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-cr1', x: 129.0, y: 25.2, z: 0, w: 3.1, h: 1.2, d: 3.1, kind: 'crumbling', tint: 'wood' },
      { id: 'sa-cr2', x: 132.8, y: 25.6, z: 0, w: 3.1, h: 1.2, d: 3.1, kind: 'crumbling', tint: 'stone' },
      { id: 'sa-cr3', x: 136.6, y: 26.0, z: 0, w: 3.1, h: 1.2, d: 3.1, kind: 'crumbling', tint: 'stone' },
      { id: 'sa-cr4', x: 140.4, y: 26.4, z: 0, w: 3.1, h: 1.2, d: 3.1, kind: 'crumbling', tint: 'stone' },
      { id: 'sa-cr5', x: 144.2, y: 26.8, z: 0, w: 3.1, h: 1.2, d: 3.1, kind: 'crumbling', tint: 'stone' },
      { id: 'sa-s5-terrace', x: 149.4, y: 26.4, z: 0, w: 5.6, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s5-arch1', x: 155.2, y: 26.4, z: 0, w: 4.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s5-arch2', x: 161.2, y: 26.4, z: 0, w: 5.8, h: 2.0, d: 3.4, tint: 'stone' },

      // Section 6 (01:26-02:08): Alternating Plungers + Lab Assistant #3 + Aku Aku + 6 Retracting Wood Ledges + Condors #3 & #4 + Checkpoint #2
      { id: 'sa-s6-m1', x: 166.8, y: 27.1, z: 0, w: 3.3, h: 1.1, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 0.62, moveSpeed: 1.32, movePhase: 0.0, tint: 'wood' },
      { id: 'sa-s6-m2', x: 171.2, y: 27.5, z: 0, w: 3.3, h: 1.1, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 0.62, moveSpeed: 1.32, movePhase: Math.PI, tint: 'stone' },
      { id: 'sa-lab3-plat', x: 178.4, y: 26.8, z: 0, w: 8.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rw4', x: 185.4, y: 27.9, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.0, tint: 'wood' },
      { id: 'sa-rw5', x: 189.4, y: 28.2, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.9, tint: 'wood' },
      { id: 'sa-rw6', x: 193.4, y: 28.5, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 1.8, tint: 'wood' },
      { id: 'sa-rw7', x: 197.4, y: 28.8, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.4, tint: 'wood' },
      { id: 'sa-rw8', x: 201.4, y: 29.1, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 1.3, tint: 'wood' },
      { id: 'sa-rw9', x: 205.4, y: 29.4, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 2.2, tint: 'wood' },
      { id: 'sa-rst4-1', x: 209.6, y: 29.7, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.0, tint: 'redStair' },
      { id: 'sa-rst4-2', x: 212.4, y: 30.4, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.35, tint: 'redStair' },
      { id: 'sa-rst4-3', x: 215.2, y: 31.1, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.7, tint: 'redStair' },
      { id: 'sa-cp2-plat', x: 221.0, y: 30.8, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },

      // Section 7 (02:09-02:55): Axe #1 + Lab Assistant #4 + Steel Lift #4 + 5-Step Red Descent Stair + Extra Life + 4 Retracting Wood Ledges
      { id: 'sa-pend1', x: 229.0, y: 31.0, z: 0, w: 6.8, h: 1.8, d: 3.4, tint: 'stone' },
      { id: 'sa-lab4-plat', x: 237.6, y: 31.2, z: 0, w: 7.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lift4', x: 244.4, y: 34.2, z: 0, w: 4.0, h: 0.9, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.95, moveSpeed: 1.2, movePhase: 0.3, tint: 'steel' },
      { id: 'sa-rst5-1', x: 249.0, y: 36.1, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.0, tint: 'redStair' },
      { id: 'sa-rst5-2', x: 251.8, y: 35.3, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.3, tint: 'redStair' },
      { id: 'sa-rst5-3', x: 254.6, y: 34.5, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.6, tint: 'redStair' },
      { id: 'sa-rst5-4', x: 257.4, y: 33.7, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 0.9, tint: 'redStair' },
      { id: 'sa-rst5-5', x: 260.2, y: 32.9, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.22, movePhase: 1.2, tint: 'redStair' },
      { id: 'sa-life-plat', x: 265.2, y: 32.0, z: 0, w: 5.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rw10', x: 270.2, y: 33.1, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.0, tint: 'wood' },
      { id: 'sa-rw11', x: 274.2, y: 33.4, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.9, tint: 'wood' },
      { id: 'sa-rw12', x: 278.2, y: 33.7, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 1.8, tint: 'wood' },
      { id: 'sa-rw13', x: 282.2, y: 34.0, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.25, movePhase: 0.6, tint: 'wood' },
      { id: 'sa-s7-end', x: 287.6, y: 33.4, z: 0, w: 6.0, h: 2.0, d: 3.4, tint: 'stone' },

      // Section 8 (02:56-04:01): Triple Condors + Axe #2 + Lab Assistant #5 + Steel Lift #5 + Red Stair #6 + Checkpoint #3
      { id: 'sa-s8-i1', x: 293.8, y: 33.4, z: 0, w: 4.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s8-i2', x: 299.6, y: 33.4, z: 0, w: 4.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s8-i3', x: 305.4, y: 33.4, z: 0, w: 4.6, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-pend2', x: 312.6, y: 33.8, z: 0, w: 6.8, h: 1.8, d: 3.4, tint: 'stone' },
      { id: 'sa-lab5-plat', x: 320.2, y: 33.8, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lift5', x: 326.6, y: 36.6, z: 0, w: 4.0, h: 0.9, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.85, moveSpeed: 1.22, movePhase: 0.8, tint: 'steel' },
      { id: 'sa-s8-crate', x: 332.2, y: 38.0, z: 0, w: 5.4, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-rst6-1', x: 337.0, y: 39.1, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.28, movePhase: 0.0, tint: 'redStair' },
      { id: 'sa-rst6-2', x: 339.8, y: 39.5, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.28, movePhase: 0.35, tint: 'redStair' },
      { id: 'sa-rst6-3', x: 342.6, y: 39.9, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.28, movePhase: 0.7, tint: 'redStair' },
      { id: 'sa-rst6-4', x: 345.4, y: 40.3, z: -1.15, w: 3.2, h: 1.2, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.28, movePhase: 1.05, tint: 'redStair' },
      { id: 'sa-cp3-plat', x: 351.2, y: 39.8, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },

      // Section 9 (04:01-04:54): Ceiling Spikes + Axe #3 + Lab Assistant #6 + Twin Condors + Final 4-Crate Stack & Exit Warp
      { id: 'sa-s9-p1', x: 358.8, y: 39.8, z: 0, w: 6.8, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s9-rw1', x: 364.8, y: 40.4, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.3, movePhase: 0.0, tint: 'wood' },
      { id: 'sa-s9-rw2', x: 369.0, y: 40.4, z: -1.15, w: 3.2, h: 1.1, d: 3.1, kind: 'moving', moveAxis: 'z', moveAmp: 1.15, moveSpeed: 1.3, movePhase: 1.0, tint: 'wood' },
      { id: 'sa-pend3', x: 375.6, y: 40.0, z: 0, w: 7.2, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-lab6-plat', x: 383.0, y: 40.4, z: 0, w: 6.4, h: 2.0, d: 3.4, tint: 'stone' },
      { id: 'sa-s9-m1', x: 388.4, y: 41.1, z: 0, w: 3.3, h: 1.1, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 0.55, moveSpeed: 1.32, movePhase: 0.0, tint: 'stone' },
      { id: 'sa-s9-m2', x: 392.8, y: 41.4, z: 0, w: 3.3, h: 1.1, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 0.55, moveSpeed: 1.32, movePhase: Math.PI, tint: 'wood' },
      { id: 'sa-goal', x: 401.8, y: 41.2, z: 0, w: 12.0, h: 2.0, d: 3.8, tint: 'carpet' },
    ],
    crates: [
      { id: 'sa-c1', kind: 'wumpa', x: 3.4, y: 0.0, z: 0 },
      { id: 'sa-c2', kind: 'wood', x: 4.6, y: 0.0, z: 0 },
      { id: 'sa-start-mask', kind: 'mask', x: 5.8, y: 0.0, z: 0 },
      { id: 'sa-cp0', kind: 'checkpoint', x: 42.6, y: 10.0, z: 0 },
      { id: 'sa-c3', kind: 'wumpa', x: 58.6, y: 13.3, z: 0 },
      { id: 'sa-cp0b', kind: 'checkpoint', x: 104.2, y: 24.4, z: 0 },
      { id: 'sa-cp1', kind: 'checkpoint', x: 122.4, y: 25.6, z: 0 },
      { id: 'sa-life0', kind: 'life', x: 124.5, y: 25.6, z: 0 },
      { id: 'sa-c4', kind: 'wood', x: 147.6, y: 27.4, z: 0 },
      { id: 'sa-cp1a', kind: 'checkpoint', x: 149.3, y: 27.4, z: 0 },
      { id: 'sa-c5', kind: 'wumpa', x: 178.7, y: 27.8, z: 0 },
      { id: 'sa-mask', kind: 'mask', x: 180.0, y: 27.8, z: 0 },
      { id: 'sa-cp1b', kind: 'checkpoint', x: 181.6, y: 27.8, z: 0 },
      { id: 'sa-cp2', kind: 'checkpoint', x: 220.2, y: 31.8, z: 0 },
      { id: 'sa-cp2a', kind: 'checkpoint', x: 263.8, y: 33.0, z: 0 },
      { id: 'sa-life1', kind: 'life', x: 266.2, y: 33.0, z: 0 },
      { id: 'sa-cp2b', kind: 'checkpoint', x: 286.2, y: 34.4, z: 0 },
      { id: 'sa-c7', kind: 'wumpa', x: 288.6, y: 34.4, z: 0 },
      { id: 'sa-c6', kind: 'wood', x: 235.2, y: 32.2, z: 0 },
      { id: 'sa-c8', kind: 'wood', x: 305.4, y: 34.4, z: 0 },
      { id: 'sa-cp3a', kind: 'checkpoint', x: 331.0, y: 39.0, z: 0 },
      { id: 'sa-c9', kind: 'wumpa', x: 333.2, y: 39.0, z: 0 },
      { id: 'sa-cp3', kind: 'checkpoint', x: 350.0, y: 40.8, z: 0 },
      { id: 'sa-fc1', kind: 'wood', x: 398.0, y: 42.2, z: 0 },
      { id: 'sa-fc2', kind: 'wood', x: 399.5, y: 42.2, z: 0 },
      { id: 'sa-fc3', kind: 'wumpa', x: 399.5, y: 43.3, z: 0 },
      { id: 'sa-fc4', kind: 'life', x: 399.5, y: 44.4, z: 0 },
    ],
    enemies: [
      // 6 Dr. N. Brio White-Coat Lab Assistants (fairer throw cadence for glowing pink flasks)
      { id: 'sa-e1', kind: 'labThrower', x: 33.0, y: 5.4, z: 0, facingYaw: -Math.PI / 2, phase: 0.2, throwPeriod: 3.45, throwRange: 6.4 },
      { id: 'sa-e2', kind: 'labThrower', x: 95.0, y: 20.1, z: 0, facingYaw: -Math.PI / 2, phase: 0.9, throwPeriod: 3.45, throwRange: 6.2 },
      { id: 'sa-e5', kind: 'labThrower', x: 176.4, y: 27.8, z: 0, facingYaw: -Math.PI / 2, phase: 0.4, throwPeriod: 3.5, throwRange: 6.2 },
      { id: 'sa-e8', kind: 'labThrower', x: 239.2, y: 32.2, z: 0, facingYaw: -Math.PI / 2, phase: 1.1, throwPeriod: 3.45, throwRange: 6.2 },
      { id: 'sa-e12', kind: 'labThrower', x: 321.4, y: 34.8, z: 0, facingYaw: -Math.PI / 2, phase: 0.6, throwPeriod: 3.35, throwRange: 6.0 },
      { id: 'sa-e13', kind: 'labThrower', x: 384.2, y: 41.4, z: 0, facingYaw: -Math.PI / 2, phase: 1.3, throwPeriod: 3.35, throwRange: 6.0 },

      // 9 Swooping Condor Birds guarding retracting ledges & river/tower chasms
      { id: 'sa-e3', kind: 'condor', x: 113.2, y: 27.1, z: 0, patrolAxis: 'x', patrolRange: 3.6, speed: 1.52, phase: 0.0 },
      { id: 'sa-e4', kind: 'condor', x: 154.5, y: 29.0, z: 0, patrolAxis: 'x', patrolRange: 3.4, speed: 1.62, phase: 1.2 },
      { id: 'sa-e6', kind: 'condor', x: 191.5, y: 30.6, z: 0, patrolAxis: 'x', patrolRange: 3.5, speed: 1.58, phase: 0.5 },
      { id: 'sa-e7', kind: 'condor', x: 201.0, y: 31.4, z: 0, patrolAxis: 'x', patrolRange: 3.5, speed: 1.62, phase: 2.1 },
      { id: 'sa-e9', kind: 'condor', x: 294.2, y: 36.4, z: 0, patrolAxis: 'x', patrolRange: 3.2, speed: 1.62, phase: 0.0 },
      { id: 'sa-e10', kind: 'condor', x: 300.0, y: 36.4, z: 0, patrolAxis: 'x', patrolRange: 3.2, speed: 1.66, phase: 1.4 },
      { id: 'sa-e11', kind: 'condor', x: 305.8, y: 36.4, z: 0, patrolAxis: 'x', patrolRange: 3.2, speed: 1.62, phase: 2.7 },
      { id: 'sa-e14', kind: 'condor', x: 388.4, y: 43.6, z: 0, patrolAxis: 'x', patrolRange: 3.0, speed: 1.72, phase: 0.4 },
      { id: 'sa-e15', kind: 'condor', x: 392.8, y: 43.9, z: 0, patrolAxis: 'x', patrolRange: 3.0, speed: 1.75, phase: 2.2 },
    ],
    hazards: [
      // 3 Raised Swinging Chain Pendulum Axes (passable beneath high arcs -> comical sliced legs-walk death!)
      { id: 'sa-h1', kind: 'pendulumBlade', x: 229.0, y: 37.8, z: 0, length: 4.1, speed: 1.42, phase: 0.0 },
      { id: 'sa-h2', kind: 'pendulumBlade', x: 312.6, y: 40.6, z: 0, length: 4.1, speed: 1.48, phase: 1.8 },
      { id: 'sa-h3', kind: 'pendulumBlade', x: 375.6, y: 46.9, z: 0, length: 4.1, speed: 1.54, phase: 1.1 },

      // Recessed Sliding & Wall-Emerging Iron Spike Rollers
      { id: 'sa-sr1', kind: 'spikeRoller', x: 61.8, y: 13.9, z: 0, range: 1.25, speed: 1.38, phase: 0.0, axis: 'x' },
      { id: 'sa-sr2', kind: 'spikeRoller', x: 65.6, y: 13.9, z: 0, range: 1.25, speed: 1.38, phase: 2.2, axis: 'x' },
      { id: 'sa-sr3', kind: 'spikeRoller', x: 76.6, y: 18.2, z: 0, range: 1.3, speed: 1.42, phase: 0.8, axis: 'x' },
      { id: 'sa-sr4', kind: 'spikeRoller', x: 84.8, y: 20.4, z: 0, range: 1.5, speed: 1.28, phase: 0.0, axis: 'z' },
      { id: 'sa-sr5', kind: 'spikeRoller', x: 91.4, y: 20.9, z: 0, range: 1.5, speed: 1.32, phase: 1.6, axis: 'z' },
      { id: 'sa-sr6', kind: 'spikeRoller', x: 111.0, y: 26.2, z: 0, range: 1.5, speed: 1.32, phase: 0.3, axis: 'z' },
      { id: 'sa-sr7', kind: 'spikeRoller', x: 115.4, y: 26.6, z: 0, range: 1.5, speed: 1.32, phase: 2.1, axis: 'z' },
      { id: 'sa-sr8', kind: 'spikeRoller', x: 155.2, y: 28.0, z: 0, range: 1.15, speed: 1.42, phase: 0.5, axis: 'x' },
      { id: 'sa-sr9', kind: 'spikeRoller', x: 161.2, y: 28.0, z: 0, range: 1.25, speed: 1.45, phase: 1.9, axis: 'x' },
      { id: 'sa-sr10', kind: 'spikeRoller', x: 169.0, y: 29.2, z: 0, range: 1.5, speed: 1.35, phase: 0.9, axis: 'z' },
      { id: 'sa-sr11', kind: 'spikeRoller', x: 189.4, y: 29.8, z: 0, range: 1.5, speed: 1.32, phase: 0.2, axis: 'z' },
      { id: 'sa-sr12', kind: 'spikeRoller', x: 201.4, y: 30.8, z: 0, range: 1.5, speed: 1.32, phase: 2.0, axis: 'z' },
      { id: 'sa-sr13', kind: 'spikeRoller', x: 227.0, y: 32.5, z: 0, range: 1.5, speed: 1.38, phase: 0.7, axis: 'z' },
      { id: 'sa-sr14', kind: 'spikeRoller', x: 236.8, y: 32.8, z: 0, range: 1.5, speed: 1.38, phase: 2.3, axis: 'z' },
      { id: 'sa-sr15', kind: 'spikeRoller', x: 274.2, y: 35.1, z: 0, range: 1.5, speed: 1.35, phase: 0.4, axis: 'z' },
      { id: 'sa-sr16', kind: 'spikeRoller', x: 278.2, y: 35.4, z: 0, range: 1.5, speed: 1.35, phase: 2.2, axis: 'z' },
      { id: 'sa-sr17', kind: 'spikeRoller', x: 293.8, y: 35.0, z: 0, range: 1.15, speed: 1.45, phase: 0.1, axis: 'x' },
      { id: 'sa-sr18', kind: 'spikeRoller', x: 299.6, y: 35.0, z: 0, range: 1.15, speed: 1.45, phase: 1.7, axis: 'x' },
      { id: 'sa-sr19', kind: 'spikeRoller', x: 358.8, y: 41.4, z: 0, range: 1.25, speed: 1.48, phase: 0.8, axis: 'x' },
      { id: 'sa-sr20', kind: 'spikeRoller', x: 390.6, y: 42.9, z: 0, range: 1.5, speed: 1.4, phase: 1.3, axis: 'z' },

      // Final Gauntlet Overhead Castle Ceiling Blades
      { id: 'sa-cs1', kind: 'ceilingSpike', x: 358.8, y: 44.75, z: 0, length: 4.4 },
      { id: 'sa-cs2', kind: 'ceilingSpike', x: 366.9, y: 45.05, z: 0, length: 4.8 },
    ],
    fruits: [
      { id: 'sa-f1', x: 8.6, y: 1.8, z: 0 },
      { id: 'sa-f2', x: 12.4, y: 2.8, z: 0 },
      { id: 'sa-f3', x: 16.2, y: 3.8, z: 0 },
      { id: 'sa-f4', x: 23.4, y: 5.5, z: 0 },
      { id: 'sa-f5', x: 37.6, y: 8.8, z: 0 },
      { id: 'sa-f6', x: 49.8, y: 12.6, z: 0 },
      { id: 'sa-f7', x: 63.6, y: 15.2, z: 0 },
      { id: 'sa-f8', x: 84.8, y: 20.4, z: 0 },
      { id: 'sa-f9', x: 108.8, y: 25.8, z: 0 },
      { id: 'sa-f10', x: 117.6, y: 26.6, z: 0 },
      { id: 'sa-f11', x: 132.8, y: 27.1, z: 0 },
      { id: 'sa-f12', x: 140.4, y: 27.9, z: 0 },
      { id: 'sa-f13', x: 166.8, y: 29.0, z: 0 },
      { id: 'sa-f14', x: 193.4, y: 30.2, z: 0 },
      { id: 'sa-f15', x: 212.4, y: 32.0, z: 0 },
      { id: 'sa-f16', x: 254.6, y: 36.1, z: 0 },
      { id: 'sa-f17', x: 274.2, y: 35.1, z: 0 },
      { id: 'sa-f18', x: 312.6, y: 35.6, z: 0 },
      { id: 'sa-f19', x: 342.6, y: 41.5, z: 0 },
      { id: 'sa-f20', x: 364.8, y: 42.0, z: 0 },
    ],
    props: [],
  },

  'bonus-tawna': {
    id: 'bonus-tawna',
    chapter: 2,
    title: "Tawna's Bonus Round",
    subtitle: 'Canopy Switch Vault · Materialize Wireframe Bridges & Smash Pyramids',
    theme: 'ruins',
    kind: 'platformer',
    bonus: true,
    bonusKind: 'tawna',
    nextStageId: null,
    spawn: { x: 0, y: 0.2, z: 0 },
    goalX: 70,
    goalZ: 0,
    goalY: 1.4,
    cameraZones: [
      {
        id: 'bt-2d',
        xMin: -8,
        xMax: 80,
        zMin: -6,
        zMax: 6,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.3,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1: Jungle canopy start + first '!' switch crate activating wireframe ghost bridge (image_29b24a33.png)
      { id: 'bt-p1', x: 1.5, y: -1.0, z: 0, w: 9.0, h: 2.0, d: 3.4, tint: 'grass' },
      { id: 'bt-sw1', x: 9.2, y: -0.6, z: 0, w: 4.4, h: 1.2, d: 3.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'bt-p2', x: 16.5, y: -0.2, z: 0, w: 7.4, h: 1.8, d: 3.4, tint: 'wood' },
      // Section 2: Stacked '?' & bounce crate pyramid (image_3affd8e4.png)
      { id: 'bt-sw2', x: 23.6, y: 0.1, z: 0, w: 4.2, h: 1.2, d: 3.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'bt-p3', x: 31.0, y: 0.2, z: 0, w: 8.2, h: 1.8, d: 3.4, tint: 'stone' },
      // Section 3: High canopy iron blocks + aerial arrow-bounce crate run
      { id: 'bt-p4', x: 39.8, y: 0.8, z: 0, w: 5.4, h: 1.6, d: 3.2, tint: 'wood' },
      { id: 'bt-p5', x: 47.4, y: 0.4, z: 0, w: 6.4, h: 1.8, d: 3.4, tint: 'stone' },
      // Section 4: Ghost bridge sprint & final jackpot pyramid -> Warp Pad
      { id: 'bt-sw3', x: 54.4, y: 0.4, z: 0, w: 4.8, h: 1.2, d: 3.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'bt-p6', x: 61.5, y: 0.4, z: 0, w: 6.4, h: 1.8, d: 3.4, tint: 'wood' },
      { id: 'bt-goal', x: 69.5, y: 0.4, z: 0, w: 7.4, h: 2.0, d: 3.6, tint: 'gold' },
    ],
    crates: [
      // Section 1: Starter pyramid + '!' switch activating all wireframe ghost bridges!
      { id: 'bt-c1', kind: 'wood', x: 2.4, y: 0.0, z: 0 },
      { id: 'bt-c2', kind: 'wumpa', x: 3.5, y: 0.0, z: 0 },
      { id: 'bt-c3', kind: 'switch', x: 4.6, y: 0.0, z: 0 },
      { id: 'bt-c4', kind: 'wumpa', x: 3.5, y: 1.1, z: 0 },
      { id: 'bt-c5', kind: 'wood', x: 9.2, y: 0.0, z: 0 },
      // Section 2: Canopy bounce + stacked pyramid
      { id: 'bt-c6', kind: 'wumpa', x: 14.8, y: 0.7, z: 0 },
      { id: 'bt-c7', kind: 'bounce', x: 16.5, y: 0.7, z: 0 },
      { id: 'bt-c8', kind: 'wumpa', x: 16.5, y: 3.9, z: 0 },
      { id: 'bt-c9', kind: 'hidden', x: 16.5, y: 5.0, z: 0, hidden: true },
      { id: 'bt-c10', kind: 'wood', x: 18.2, y: 0.7, z: 0 },
      { id: 'bt-c11', kind: 'wumpa', x: 28.8, y: 1.1, z: 0 },
      { id: 'bt-c12', kind: 'bounce', x: 29.9, y: 1.1, z: 0 },
      { id: 'bt-c13', kind: 'wumpa', x: 31.0, y: 1.1, z: 0 },
      { id: 'bt-c14', kind: 'wumpa', x: 29.9, y: 2.2, z: 0 },
      { id: 'bt-c15', kind: 'wumpa', x: 31.0, y: 2.2, z: 0 },
      { id: 'bt-c16', kind: 'life', x: 32.1, y: 1.1, z: 0 },
      // Section 3: Floating aerial stash over wooden ledge + TNT crate
      { id: 'bt-c17', kind: 'tnt', x: 39.8, y: 1.6, z: 0 },
      { id: 'bt-c18', kind: 'bounce', x: 45.9, y: 1.3, z: 0 },
      { id: 'bt-c19', kind: 'wumpa', x: 45.9, y: 4.5, z: 0 },
      { id: 'bt-c20', kind: 'wumpa', x: 47.6, y: 1.3, z: 0 },
      { id: 'bt-c21', kind: 'wumpa', x: 48.7, y: 1.3, z: 0 },
      // Section 4: Wireframe finale & jackpot extra life
      { id: 'bt-c22', kind: 'wumpa', x: 60.4, y: 1.3, z: 0 },
      { id: 'bt-c23', kind: 'bounce', x: 61.5, y: 1.3, z: 0 },
      { id: 'bt-c24', kind: 'life', x: 61.5, y: 4.5, z: 0 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bt-f1', x: 6.4, y: 1.2, z: 0 },
      { id: 'bt-f2', x: 12.2, y: 1.6, z: 0 },
      { id: 'bt-f3', x: 20.8, y: 1.9, z: 0 },
      { id: 'bt-f4', x: 26.2, y: 2.0, z: 0 },
      { id: 'bt-f5', x: 36.2, y: 2.5, z: 0 },
      { id: 'bt-f6', x: 43.2, y: 2.4, z: 0 },
      { id: 'bt-f7', x: 51.4, y: 2.1, z: 0 },
      { id: 'bt-f8', x: 57.6, y: 2.2, z: 0 },
    ],
    props: [],
  },

  'bonus-brio': {
    id: 'bonus-brio',
    chapter: 4,
    title: "N. Brio's Bonus Round",
    subtitle: 'Alchemical Lift Foundry · Moving Steel Platforms & TNT Chain Puzzles',
    theme: 'machinery',
    kind: 'platformer',
    bonus: true,
    bonusKind: 'brio',
    nextStageId: null,
    spawn: { x: 0, y: 0.2, z: 0 },
    goalX: 74,
    goalZ: 0,
    goalY: 1.8,
    cameraZones: [
      {
        id: 'bb2d',
        xMin: -8,
        xMax: 84,
        zMin: -6,
        zMax: 6,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.3,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1: Iron start + first TNT chain row
      { id: 'bbr-p1', x: 1.5, y: -1.0, z: 0, w: 8.8, h: 2.0, d: 3.4, tint: 'steel' },
      { id: 'bbr-m1', x: 9.8, y: 0.1, z: 0, w: 4.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.6, moveSpeed: 1.45, tint: 'gold' },
      // Section 2: Twin TNT chain terrace
      { id: 'bbr-p2', x: 17.6, y: 0.4, z: 0, w: 8.2, h: 1.8, d: 3.4, tint: 'steel' },
      // Section 3: Crumbling steel catwalk dash!
      { id: 'bbr-cr1', x: 25.0, y: 0.6, z: 0, w: 3.2, h: 1.1, d: 3.2, kind: 'crumbling', tint: 'gold' },
      { id: 'bbr-cr2', x: 30.2, y: 1.0, z: 0, w: 3.2, h: 1.1, d: 3.2, kind: 'crumbling', tint: 'gold' },
      { id: 'bbr-p3', x: 37.2, y: 0.8, z: 0, w: 7.8, h: 1.8, d: 3.4, tint: 'steel' },
      // Section 4: Horizontal alchemy conveyor slider + elevated vault
      { id: 'bbr-m2', x: 45.6, y: 1.2, z: 0, w: 4.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'x', moveAmp: 2.2, moveSpeed: 1.5, tint: 'gold' },
      { id: 'bbr-p4', x: 54.4, y: 1.0, z: 0, w: 7.4, h: 1.8, d: 3.4, tint: 'steel' },
      { id: 'bbr-cr3', x: 62.0, y: 1.0, z: 0, w: 3.4, h: 1.1, d: 3.2, kind: 'crumbling', tint: 'gold' },
      { id: 'bbr-goal', x: 71.4, y: 0.8, z: 0, w: 10.6, h: 2.0, d: 3.6, tint: 'steel' },
    ],
    crates: [
      // Section 1: Iron-framed TNT chain
      { id: 'bbr-c1', kind: 'iron', x: 2.6, y: 0.0, z: 0 },
      { id: 'bbr-c2', kind: 'wumpa', x: 2.6, y: 1.1, z: 0 },
      { id: 'bbr-c3', kind: 'tnt', x: 3.7, y: 0.0, z: 0 },
      { id: 'bbr-c4', kind: 'wood', x: 4.8, y: 0.0, z: 0 },
      // Section 2: Trigger TNT to safely clear wood/wumpa row
      { id: 'bbr-c5', kind: 'wumpa', x: 15.2, y: 1.3, z: 0 },
      { id: 'bbr-c6', kind: 'tnt', x: 16.3, y: 1.3, z: 0 },
      { id: 'bbr-c7', kind: 'wumpa', x: 17.4, y: 1.3, z: 0 },
      { id: 'bbr-c8', kind: 'wood', x: 18.5, y: 1.3, z: 0 },
      { id: 'bbr-c9', kind: 'bounce', x: 20.0, y: 1.3, z: 0 },
      { id: 'bbr-c10', kind: 'wumpa', x: 20.0, y: 4.5, z: 0 },
      // Section 3: Post-crumble alchemy stash
      { id: 'bbr-c11', kind: 'iron', x: 35.6, y: 1.7, z: 0 },
      { id: 'bbr-c12', kind: 'wumpa', x: 35.6, y: 2.8, z: 0 },
      { id: 'bbr-c13', kind: 'tnt', x: 36.8, y: 1.7, z: 0 },
      { id: 'bbr-c14', kind: 'wumpa', x: 37.9, y: 1.7, z: 0 },
      { id: 'bbr-c15', kind: 'hidden', x: 39.2, y: 4.2, z: 0, hidden: true },
      // Section 4: High-reward vault & extra life!
      { id: 'bbr-c16', kind: 'wumpa', x: 52.8, y: 1.9, z: 0 },
      { id: 'bbr-c17', kind: 'bounce', x: 54.0, y: 1.9, z: 0 },
      { id: 'bbr-c18', kind: 'life', x: 54.0, y: 5.1, z: 0 },
      { id: 'bbr-c19', kind: 'tnt', x: 55.6, y: 1.9, z: 0 },
      { id: 'bbr-c20', kind: 'wood', x: 56.7, y: 1.9, z: 0 },
      { id: 'bbr-c21', kind: 'wumpa', x: 68.4, y: 1.8, z: 0 },
      { id: 'bbr-c22', kind: 'wumpa', x: 69.5, y: 1.8, z: 0 },
      { id: 'bbr-c23', kind: 'wood', x: 68.4, y: 2.9, z: 0 },
      { id: 'bbr-c24', kind: 'life', x: 69.5, y: 2.9, z: 0 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bbr-f1', x: 6.4, y: 1.3, z: 0 },
      { id: 'bbr-f2', x: 13.0, y: 2.2, z: 0 },
      { id: 'bbr-f3', x: 25.0, y: 2.2, z: 0 },
      { id: 'bbr-f4', x: 30.2, y: 2.6, z: 0 },
      { id: 'bbr-f5', x: 42.6, y: 2.5, z: 0 },
      { id: 'bbr-f6', x: 50.2, y: 2.5, z: 0 },
      { id: 'bbr-f7', x: 61.6, y: 2.6, z: 0 },
      { id: 'bbr-f8', x: 65.8, y: 2.6, z: 0 },
    ],
    props: [],
  },

  'bonus-cortex': {
    id: 'bonus-cortex',
    chapter: 6,
    title: "Cortex's Bonus Round",
    subtitle: 'Citadel Sky Vault · Bounce Towers, Nitro Hazards & Royal Jackpot',
    theme: 'castle',
    kind: 'platformer',
    bonus: true,
    bonusKind: 'cortex',
    nextStageId: null,
    spawn: { x: 0, y: 0.2, z: 0 },
    goalX: 80,
    goalZ: 0,
    goalY: 2.0,
    cameraZones: [
      {
        id: 'bc2d',
        xMin: -8,
        xMax: 90,
        zMin: -6,
        zMax: 6,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.3,
        dir2d: 1,
      },
    ],
    platforms: [
      // Section 1: Deep purple royal vault carpet + bounce tower & iron blocks (image_226a3794.png)
      { id: 'bc-p1', x: 1.5, y: -1.0, z: 0, w: 9.2, h: 2.0, d: 3.4, tint: 'carpet' },
      { id: 'bc-p2', x: 10.6, y: -0.2, z: 0, w: 6.4, h: 1.6, d: 3.4, tint: 'gold' },
      // Section 2: Nitro/TNT precision gauntlet across floating vault stones
      { id: 'bc-p3', x: 18.8, y: 0.4, z: 0, w: 6.6, h: 1.8, d: 3.4, tint: 'stone' },
      { id: 'bc-p4', x: 27.6, y: 1.0, z: 0, w: 7.4, h: 1.8, d: 3.4, tint: 'carpet' },
      // Section 3: Switch bridge vault crossing + moving steel lift
      { id: 'bc-sw1', x: 35.6, y: 1.0, z: 0, w: 5.0, h: 1.2, d: 3.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'bc-p5', x: 43.2, y: 1.0, z: 0, w: 7.0, h: 1.8, d: 3.4, tint: 'stone' },
      { id: 'bc-m1', x: 51.6, y: 1.5, z: 0, w: 4.4, h: 1.2, d: 3.2, kind: 'moving', moveAxis: 'y', moveAmp: 1.8, moveSpeed: 1.55, tint: 'gold' },
      // Section 4: High-security sky grid & Cortex Royal Jackpot pyramid -> Warp Pad
      { id: 'bc-p6', x: 60.0, y: 1.4, z: 0, w: 8.2, h: 1.8, d: 3.4, tint: 'carpet' },
      { id: 'bc-sw2', x: 68.0, y: 1.2, z: 0, w: 4.6, h: 1.2, d: 3.2, kind: 'switchBridge', tint: 'gold' },
      { id: 'bc-goal', x: 78.2, y: 1.0, z: 0, w: 10.6, h: 2.0, d: 3.6, tint: 'carpet' },
    ],
    crates: [
      // Section 1: Vertical bounce stack + '!' vault switch
      { id: 'bc-c1', kind: 'wumpa', x: 2.4, y: 0.0, z: 0 },
      { id: 'bc-c2', kind: 'bounce', x: 3.6, y: 0.0, z: 0 },
      { id: 'bc-c3', kind: 'switch', x: 4.8, y: 0.0, z: 0 },
      { id: 'bc-c4', kind: 'life', x: 3.6, y: 3.2, z: 0 },
      // Section 2: Floating iron grid with TNT + hidden crate (image_226a3794.png vibe!)
      { id: 'bc-c5', kind: 'iron', x: 9.2, y: 0.6, z: 0 },
      { id: 'bc-c6', kind: 'tnt', x: 10.4, y: 0.6, z: 0 },
      { id: 'bc-c7', kind: 'wumpa', x: 11.6, y: 0.6, z: 0 },
      { id: 'bc-c8', kind: 'iron', x: 11.6, y: 3.0, z: 0 },
      { id: 'bc-c9', kind: 'hidden', x: 11.6, y: 4.1, z: 0, hidden: true },
      { id: 'bc-c10', kind: 'nitro', x: 17.2, y: 1.3, z: 0 },
      { id: 'bc-c11', kind: 'wumpa', x: 19.2, y: 1.3, z: 0 },
      { id: 'bc-c12', kind: 'wumpa', x: 20.3, y: 1.3, z: 0 },
      // Section 3: Bounce pyramid & Nitro dodger
      { id: 'bc-c13', kind: 'tnt', x: 25.8, y: 1.9, z: 0 },
      { id: 'bc-c14', kind: 'bounce', x: 27.6, y: 1.9, z: 0 },
      { id: 'bc-c15', kind: 'wumpa', x: 27.6, y: 5.1, z: 0 },
      { id: 'bc-c16', kind: 'wumpa', x: 29.2, y: 1.9, z: 0 },
      { id: 'bc-c17', kind: 'iron', x: 41.6, y: 1.9, z: 0 },
      { id: 'bc-c18', kind: 'wumpa', x: 42.8, y: 1.9, z: 0 },
      { id: 'bc-c19', kind: 'nitro', x: 44.6, y: 1.9, z: 0 },
      // Section 4: Royal Jackpot pyramid before Warp Pad!
      { id: 'bc-c20', kind: 'wumpa', x: 58.0, y: 2.3, z: 0 },
      { id: 'bc-c21', kind: 'bounce', x: 59.2, y: 2.3, z: 0 },
      { id: 'bc-c22', kind: 'wumpa', x: 60.4, y: 2.3, z: 0 },
      { id: 'bc-c23', kind: 'life', x: 59.2, y: 5.5, z: 0 },
      { id: 'bc-c24', kind: 'wumpa', x: 74.0, y: 2.0, z: 0 },
      { id: 'bc-c25', kind: 'wumpa', x: 75.1, y: 2.0, z: 0 },
      { id: 'bc-c26', kind: 'life', x: 74.55, y: 3.1, z: 0 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'bc-f1', x: 6.6, y: 1.4, z: 0 },
      { id: 'bc-f2', x: 14.4, y: 2.1, z: 0 },
      { id: 'bc-f3', x: 23.2, y: 2.5, z: 0 },
      { id: 'bc-f4', x: 32.8, y: 2.5, z: 0 },
      { id: 'bc-f5', x: 39.2, y: 2.6, z: 0 },
      { id: 'bc-f6', x: 48.0, y: 2.8, z: 0 },
      { id: 'bc-f7', x: 55.6, y: 3.1, z: 0 },
      { id: 'bc-f8', x: 65.2, y: 2.7, z: 0 },
    ],
    props: [],
  },

  'road-to-nowhere': {
    id: 'road-to-nowhere',
    chapter: 6,
    secret: true,
    title: 'Road to Nowhere',
    subtitle: 'SECRET BRIDGE LEVEL · Bright Mist Abyss, Rope-Walk Exploit, Staggered Planks & Boars',
    theme: 'ruins',
    kind: 'platformer',
    nextStageId: null,
    spawn: { x: 0, y: 0.2, z: 2.4 },
    goalX: 0,
    goalZ: -345,
    goalY: 1.0,
    platforms: [
      // Bridgehead Chalk/Stone Cliff Towers (synced to 5-span stepped ROAD_BRIDGE_SPANS)
      { id: 'rtn-start', x: 0, y: -1, z: 0, w: 7.0, h: 2, d: 10, tint: 'sand' },
      { id: 'rtn-tower1', x: 0, y: -1, z: -59, w: 6.4, h: 2, d: 10, tint: 'stone' },
      { id: 'rtn-tower2', x: 0, y: -0.4, z: -130, w: 6.4, h: 2, d: 12, tint: 'stone' },
      { id: 'rtn-tower3', x: 0, y: -1.4, z: -212, w: 6.8, h: 2, d: 12, tint: 'stone' },
      { id: 'rtn-tower4', x: 0, y: 0.0, z: -284, w: 6.4, h: 2, d: 12, tint: 'stone' },
      { id: 'rtn-goal', x: 0, y: 0.0, z: -343, w: 10.6, h: 2, d: 22, tint: 'sand' },

      // Tower 3 Right-Side Switch Bridge Sky Alcove (yTop = -0.4 matching Tower 3)
      { id: 'rtn-sw-b1', x: 6.6, y: -1.0, z: -212, w: 4.8, h: 1.2, d: 4.0, kind: 'switchBridge', tint: 'gold' },
      { id: 'rtn-sw-b2', x: 12.2, y: -1.0, z: -212, w: 5.4, h: 1.2, d: 4.8, kind: 'switchBridge', tint: 'stone' },

      // Span 1 (-5 .. -54, deckY = 0.0) — wide fog gaps, staggered half-planks & Turtle Bounce Chasm #1
      { id: 'rtn-s1-p1', x: 0, y: -0.225, z: -7.0, w: 3.8, h: 0.45, d: 2.5, tint: 'sand' },
      { id: 'rtn-s1-p2', x: 0, y: -0.225, z: -11.4, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s1-p3', x: 0, y: -0.225, z: -15.8, w: 3.8, h: 0.45, d: 2.6, tint: 'wood' },
      { id: 'rtn-s1-p4', x: 0, y: -0.225, z: -20.2, w: 3.8, h: 0.45, d: 2.6, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s1-p5', x: 0, y: -0.225, z: -24.8, w: 3.8, h: 0.45, d: 3.6, tint: 'wood' },
      { id: 'rtn-s1-p6', x: 0, y: -0.225, z: -29.8, w: 3.8, h: 0.45, d: 2.8, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s1-p7a', x: -0.95, y: -0.225, z: -34.2, w: 2.1, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s1-p7b', x: 0.95, y: -0.225, z: -38.4, w: 2.1, h: 0.45, d: 2.4, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s1-p8', x: 0, y: -0.225, z: -42.8, w: 3.8, h: 0.45, d: 2.6, tint: 'sand' },
      { id: 'rtn-s1-p9', x: 0, y: -0.225, z: -52.2, w: 3.8, h: 0.45, d: 2.4, tint: 'sand' },

      // Span 2 (-64 .. -124, deckY = +0.6) — double crumbling chain, ice-into-hollow, boar runway & split dual rail
      { id: 'rtn-s2-p1', x: 0, y: 0.375, z: -66.4, w: 3.8, h: 0.45, d: 2.5, tint: 'sand' },
      { id: 'rtn-s2-p2', x: 0, y: 0.375, z: -70.6, w: 3.8, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s2-p3', x: 0, y: 0.375, z: -74.8, w: 3.8, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s2-p4', x: 0, y: 0.375, z: -79.4, w: 3.8, h: 0.45, d: 2.8, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s2-p5', x: 0, y: 0.375, z: -84.0, w: 3.8, h: 0.45, d: 2.5, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s2-p6', x: 0, y: 0.375, z: -90.5, w: 3.6, h: 0.45, d: 6.8, tint: 'wood' },
      { id: 'rtn-s2-p7L', x: -1.15, y: 0.375, z: -96.8, w: 1.9, h: 0.45, d: 2.6, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s2-p7R', x: 1.15, y: 0.375, z: -96.8, w: 1.9, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s2-p8', x: 0, y: 0.375, z: -101.6, w: 3.8, h: 0.45, d: 2.6, tint: 'wood' },
      { id: 'rtn-s2-p9', x: 0, y: 0.375, z: -106.4, w: 3.8, h: 0.45, d: 2.6, tint: 'wood' },
      { id: 'rtn-s2-p10', x: 0, y: 0.375, z: -115.8, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s2-p11', x: 0, y: 0.375, z: -120.8, w: 3.8, h: 0.45, d: 2.5, tint: 'sand' },

      // Span 3 (-136 .. -206, deckY = -0.4) — drop-down gauntlet, staggered zig-zag, twin boars & twin turtle chasm
      { id: 'rtn-s3-p1', x: 0, y: -0.625, z: -138.6, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s3-p2', x: 0, y: -0.625, z: -143.0, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s3-p3', x: 0, y: -0.625, z: -147.6, w: 3.8, h: 0.45, d: 2.5, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s3-p4', x: -1.0, y: -0.625, z: -151.4, w: 2.0, h: 0.45, d: 2.6, tint: 'wood' },
      { id: 'rtn-s3-p5', x: 1.0, y: -0.625, z: -156.6, w: 2.0, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s3-p6', x: -0.9, y: -0.625, z: -161.2, w: 2.2, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s3-p7', x: 0, y: -0.625, z: -167.2, w: 3.8, h: 0.45, d: 5.6, tint: 'wood' },
      { id: 'rtn-s3-p8', x: 0, y: -0.625, z: -172.6, w: 3.8, h: 0.45, d: 2.4, tint: 'sand' },
      { id: 'rtn-s3-p9', x: 0, y: -0.625, z: -182.2, w: 3.2, h: 0.45, d: 2.4, tint: 'wood' },
      { id: 'rtn-s3-p10', x: 0, y: -0.625, z: -191.8, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s3-p11', x: 0, y: -0.625, z: -196.6, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s3-p12', x: 0, y: -0.625, z: -201.6, w: 3.8, h: 0.45, d: 2.6, tint: 'sand' },

      // Span 4 (-218 .. -278, deckY = +1.0) — high misty bridge climb, narrow alternating hazard planks & fast hog
      { id: 'rtn-s4-p1', x: 0, y: 0.775, z: -220.4, w: 3.8, h: 0.45, d: 2.5, tint: 'sand' },
      { id: 'rtn-s4-p2', x: 0, y: 0.775, z: -225.0, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s4-p3', x: 0, y: 0.775, z: -229.6, w: 3.8, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s4-p4', x: 0, y: 0.775, z: -234.2, w: 3.8, h: 0.45, d: 2.6, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s4-p5', x: 0, y: 0.775, z: -239.6, w: 3.6, h: 0.45, d: 5.6, tint: 'wood' },
      { id: 'rtn-s4-p6', x: 0.95, y: 0.775, z: -245.4, w: 2.0, h: 0.45, d: 2.4, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s4-p7', x: -0.95, y: 0.775, z: -250.0, w: 2.0, h: 0.45, d: 2.4, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s4-p8', x: 0.95, y: 0.775, z: -254.6, w: 2.0, h: 0.45, d: 2.4, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s4-p9', x: 0, y: 0.775, z: -258.6, w: 3.8, h: 0.45, d: 3.0, tint: 'wood' },
      { id: 'rtn-s4-p10', x: 0, y: 0.775, z: -264.2, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s4-p11', x: 0, y: 0.775, z: -269.4, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s4-p12', x: 0, y: 0.775, z: -274.4, w: 3.8, h: 0.45, d: 2.5, tint: 'sand' },

      // Span 5 Finale (-290 .. -332, deckY = +1.0) — final sprint through rotten, hollow, hog, ice & turtle launch
      { id: 'rtn-s5-p1', x: 0, y: 0.775, z: -292.4, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s5-p2', x: 0, y: 0.775, z: -297.0, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
      { id: 'rtn-s5-p3', x: 0, y: 0.775, z: -301.4, w: 3.8, h: 0.45, d: 2.5, kind: 'hollow', tint: 'brokenPlank' },
      { id: 'rtn-s5-p4', x: 0, y: 0.775, z: -306.4, w: 3.8, h: 0.45, d: 4.8, tint: 'wood' },
      { id: 'rtn-s5-p5', x: 0, y: 0.775, z: -312.6, w: 3.8, h: 0.45, d: 2.5, kind: 'crumbling', tint: 'darkWood' },
      { id: 'rtn-s5-p6', x: 0, y: 0.775, z: -317.4, w: 3.8, h: 0.45, d: 2.6, tint: 'sand' },
      { id: 'rtn-s5-p7', x: 0, y: 0.775, z: -327.0, w: 3.8, h: 0.45, d: 2.6, kind: 'ice', tint: 'icePlank' },
    ],
    crates: [
      // Start Pad matching Rtn1_7d88768f.webp (left wumpa crate + right paired wood crates under DANGER sign)
      { id: 'rtn-c1', kind: 'wumpa', x: -1.65, y: 0, z: -1.8 },
      { id: 'rtn-c2', kind: 'wood', x: 1.55, y: 0, z: 0.4 },
      { id: 'rtn-c3', kind: 'wood', x: 1.55, y: 0, z: -0.9 },

      // Span 1 (y = 0)
      { id: 'rtn-c4', kind: 'wumpa', x: 0.0, y: 0, z: -7.0 },
      { id: 'rtn-c5', kind: 'bounce', x: 1.15, y: 0, z: -15.8 },
      { id: 'rtn-c6', kind: 'wumpa', x: 1.15, y: 3.2, z: -15.8 },
      { id: 'rtn-c7', kind: 'tnt', x: -1.15, y: 0, z: -15.8 },
      { id: 'rtn-c8', kind: 'wood', x: -0.95, y: 0, z: -34.2 },
      { id: 'rtn-c9', kind: 'nitro', x: 1.15, y: 0, z: -52.2 },

      // Tower 1 (y = 0)
      { id: 'rtn-cp1', kind: 'checkpoint', x: 0.0, y: 0, z: -59.0 },
      { id: 'rtn-c10', kind: 'wumpa', x: -1.3, y: 0, z: -59.0 },
      { id: 'rtn-c11', kind: 'wood', x: 1.3, y: 0, z: -59.0 },
      { id: 'rtn-iron1', kind: 'iron', x: -1.3, y: 0, z: -57.4 },

      // Span 2 (y = +0.6)
      { id: 'rtn-c12', kind: 'wumpa', x: 0.0, y: 0.6, z: -66.4 },
      { id: 'rtn-c13', kind: 'tnt', x: 1.15, y: 0.6, z: -79.4 },
      { id: 'rtn-c14', kind: 'wumpa', x: -1.15, y: 0.6, z: -96.8 },
      { id: 'rtn-c15', kind: 'wood', x: 1.15, y: 0.6, z: -96.8 },
      { id: 'rtn-c16', kind: 'wumpa', x: 0.0, y: 0.6, z: -115.8 },

      // Tower 2 (y = +0.6)
      { id: 'rtn-cp2', kind: 'checkpoint', x: 0.0, y: 0.6, z: -130.0 },
      { id: 'rtn-mask', kind: 'mask', x: -1.4, y: 0.6, z: -130.5 },
      { id: 'rtn-c17', kind: 'life', x: 1.4, y: 0.6, z: -130.5 },
      { id: 'rtn-c18', kind: 'wumpa', x: 1.4, y: 1.7, z: -130.5 },

      // Span 3 (y = -0.4)
      { id: 'rtn-c19', kind: 'nitro', x: -1.3, y: -0.4, z: -143.0 },
      { id: 'rtn-c20', kind: 'wumpa', x: 1.15, y: -0.4, z: -143.0 },
      { id: 'rtn-c21', kind: 'wood', x: -1.0, y: -0.4, z: -151.4 },
      { id: 'rtn-c22', kind: 'tnt', x: 1.0, y: -0.4, z: -156.6 },
      { id: 'rtn-c23', kind: 'wumpa', x: 0.0, y: -0.4, z: -191.8 },
      { id: 'rtn-c24', kind: 'wood', x: 0.0, y: -0.4, z: -201.6 },

      // Tower 3 (y = -0.4) + Right Switch Bridge Alcove
      { id: 'rtn-cp3', kind: 'checkpoint', x: -1.4, y: -0.4, z: -211.5 },
      { id: 'rtn-sw', kind: 'switch', x: 1.6, y: -0.4, z: -211.5 },
      { id: 'rtn-c-climb', kind: 'bounce', x: 0.0, y: -0.4, z: -216.2 },
      { id: 'rtn-c25', kind: 'wumpa', x: 11.4, y: -0.4, z: -211.0 },
      { id: 'rtn-c26', kind: 'wumpa', x: 13.0, y: -0.4, z: -211.0 },
      { id: 'rtn-c27', kind: 'life', x: 12.2, y: -0.4, z: -213.0 },
      { id: 'rtn-c28', kind: 'hidden', x: 12.2, y: 0.7, z: -213.0, hidden: true },

      // Span 4 (y = +1.0)
      { id: 'rtn-c29', kind: 'wumpa', x: 0.0, y: 1.0, z: -220.4 },
      { id: 'rtn-c30', kind: 'tnt', x: -1.1, y: 1.0, z: -225.0 },
      { id: 'rtn-c31', kind: 'wood', x: 0.95, y: 1.0, z: -245.4 },
      { id: 'rtn-iron2', kind: 'iron', x: -0.95, y: 1.0, z: -250.0 },
      { id: 'rtn-c32', kind: 'wumpa', x: 0.0, y: 1.0, z: -269.6 },

      // Tower 4 (y = +1.0)
      { id: 'rtn-cp4', kind: 'checkpoint', x: 0.0, y: 1.0, z: -284.0 },
      { id: 'rtn-c33', kind: 'bounce', x: -1.4, y: 1.0, z: -283.5 },
      { id: 'rtn-c34', kind: 'wumpa', x: -1.4, y: 4.2, z: -283.5 },
      { id: 'rtn-c35', kind: 'hidden', x: -1.4, y: 5.3, z: -283.5, hidden: true },
      { id: 'rtn-c36', kind: 'wood', x: 1.4, y: 1.0, z: -283.5 },

      // Span 5 & Goal (y = +1.0)
      { id: 'rtn-c37', kind: 'nitro', x: -1.35, y: 1.0, z: -297.0 },
      { id: 'rtn-c38', kind: 'wumpa', x: 1.25, y: 1.0, z: -297.0 },
      { id: 'rtn-c39', kind: 'wumpa', x: 0.0, y: 1.0, z: -327.0 },
      { id: 'rtn-c40', kind: 'wood', x: -1.8, y: 1.0, z: -335.5 },
      { id: 'rtn-c41', kind: 'wumpa', x: 1.8, y: 1.0, z: -335.5 },
      { id: 'rtn-c42', kind: 'life', x: 0.0, y: 1.0, z: -335.5 },
    ],
    enemies: [
      { id: 'rtn-boar1', kind: 'boar', x: 0, y: 0, z: -24.8, patrolAxis: 'x', patrolRange: 1.4, speed: 4.2, phase: 0.2 },
      { id: 'rtn-turtle1', kind: 'turtle', x: 0, y: 0, z: -43.2, patrolAxis: 'z', patrolRange: 0.45, speed: 1.45, phase: 0.0 },
      { id: 'rtn-boar2', kind: 'boar', x: 0, y: 0.6, z: -90.5, patrolAxis: 'z', patrolRange: 2.5, speed: 4.9, phase: 0.5 },
      { id: 'rtn-boar3', kind: 'boar', x: 0, y: 0.6, z: -101.6, patrolAxis: 'x', patrolRange: 1.45, speed: 4.4, phase: 1.2 },
      { id: 'rtn-turtle2', kind: 'turtle', x: 0, y: 0.6, z: -106.8, patrolAxis: 'z', patrolRange: 0.45, speed: 1.55, phase: 0.8 },
      { id: 'rtn-boar4', kind: 'boar', x: 0, y: -0.4, z: -165.8, patrolAxis: 'x', patrolRange: 1.45, speed: 4.5, phase: 0.0 },
      { id: 'rtn-boar5', kind: 'boar', x: 0, y: -0.4, z: -168.6, patrolAxis: 'x', patrolRange: 1.45, speed: 4.5, phase: 3.1 },
      { id: 'rtn-turtle3', kind: 'turtle', x: 0, y: -0.4, z: -173.0, patrolAxis: 'z', patrolRange: 0.4, speed: 1.6, phase: 0.3 },
      { id: 'rtn-turtle4', kind: 'turtle', x: 0, y: -0.4, z: -182.4, patrolAxis: 'z', patrolRange: 0.4, speed: 1.6, phase: 1.9 },
      { id: 'rtn-boar6', kind: 'boar', x: 0, y: 1.0, z: -240.0, patrolAxis: 'z', patrolRange: 2.1, speed: 5.4, phase: 0.7 },
      { id: 'rtn-boar7', kind: 'boar', x: 0, y: 1.0, z: -259.6, patrolAxis: 'x', patrolRange: 1.45, speed: 4.7, phase: 1.7 },
      { id: 'rtn-boar8', kind: 'boar', x: 0, y: 1.0, z: -307.2, patrolAxis: 'x', patrolRange: 1.45, speed: 5.2, phase: 0.4 },
      { id: 'rtn-turtle5', kind: 'turtle', x: 0, y: 1.0, z: -317.8, patrolAxis: 'z', patrolRange: 0.45, speed: 1.65, phase: 1.4 },
    ],
    hazards: [],
    fruits: [
      { id: 'rtn-f1', x: 0, y: 0.4, z: -4.2 },
      { id: 'rtn-f2', x: 0, y: 1.2, z: -20.2 },
      { id: 'rtn-f3', x: 0, y: 1.6, z: -47.5 },
      { id: 'rtn-f4', x: 0, y: 1.8, z: -84.0 },
      { id: 'rtn-f5', x: 0, y: 2.2, z: -111.2 },
      { id: 'rtn-f6', x: 0, y: 0.8, z: -147.6 },
      { id: 'rtn-f7', x: 0, y: 1.6, z: -177.5 },
      { id: 'rtn-f8', x: 0, y: 1.6, z: -187.2 },
      { id: 'rtn-f9', x: 0, y: 2.2, z: -234.2 },
      { id: 'rtn-f10', x: 0, y: 2.2, z: -301.8 },
      { id: 'rtn-f11', x: 0, y: 2.8, z: -322.5 },
    ],
    props: [],
    bonusTokens: [
      { id: 'tok-rtn-1', kind: 'tawna', x: 0.0, y: 1.55, z: -29.8 },
      { id: 'tok-rtn-2', kind: 'tawna', x: 0.0, y: 2.15, z: -127.0 },
      { id: 'tok-rtn-3', kind: 'tawna', x: 0.0, y: 2.55, z: -225.0 },
    ],
  },

  'side-coconut-run': {
    id: 'side-coconut-run',
    chapter: 6,
    postgameSide: true,
    title: 'Frostbite Ridge',
    subtitle: 'SIDE COURSE 1 · Glacier Ice Sprints, Frost Penguins, Yeti Shockwaves & 2D Cutouts',
    theme: 'arctic',
    kind: 'platformer',
    nextStageId: 'side-slime-lab',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: 0,
    goalZ: -3,
    cameraZones: [],
    platforms: [
      { id: 'sc-p1', x: 0, y: -1.0, z: -3, w: 7.4, h: 2.0, d: 14.0, tint: 'snow' },
    ],
    crates: [
      { id: 'sc-1', kind: 'wumpa', x: -1.5, y: 0.0, z: -3.2 },
      { id: 'sc-2', kind: 'wood', x: 0.0, y: 0.0, z: -3.2 },
      { id: 'sc-3', kind: 'wumpa', x: 1.5, y: 0.0, z: -3.2 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'sc-f0', x: 0, y: 0.25, z: -0.5 },
    ],
    props: [
      { kind: 'crystal', x: -12.5, y: -0.4, z: -5, scale: 1.45 },
      { kind: 'crystal', x: 12.5, y: -0.4, z: -7, scale: 1.5 },
    ],
  },

  'side-slime-lab': {
    id: 'side-slime-lab',
    chapter: 6,
    postgameSide: true,
    title: 'Skyway Citadel',
    subtitle: 'SIDE COURSE 2 · Sunset Marble Zig-Zags, Cloud Knights, Wind Sprites & 2D Colonnade',
    theme: 'sky',
    kind: 'platformer',
    nextStageId: 'side-shadow-keep',
    spawn: { x: 0, y: 0, z: 2 },
    goalX: 0,
    goalZ: -3,
    cameraZones: [],
    platforms: [
      { id: 'sl-p1', x: 0, y: -1.0, z: -3, w: 7.0, h: 2.0, d: 14.0, tint: 'marble' },
    ],
    crates: [
      { id: 'sl-1', kind: 'bounce', x: -1.8, y: 0.0, z: -4.2 },
      { id: 'sl-2', kind: 'wumpa', x: -1.8, y: 3.2, z: -4.2 },
      { id: 'sl-3', kind: 'wumpa', x: 1.8, y: 0.0, z: -4.2 },
    ],
    enemies: [],
    hazards: [],
    fruits: [
      { id: 'sl-f0', x: 0, y: 0.25, z: -0.5 },
    ],
    props: [],
  },

  'side-shadow-keep': {
    id: 'side-shadow-keep',
    chapter: 6,
    postgameSide: true,
    title: 'Crystal Cavern',
    subtitle: 'SIDE COURSE 3 · Deep 2D Geode Ascent, Geode Beetles & Crystal Golems',
    theme: 'crystal',
    kind: 'platformer',
    nextStageId: null,
    spawn: { x: 0, y: 0, z: 0 },
    goalX: 392,
    goalZ: 0,
    goalY: 36.0,
    cameraZones: [
      {
        id: 'sk-2d-corridor',
        xMin: -24,
        xMax: 425,
        zMin: -10,
        zMax: 10,
        mode: 'side2d',
        corridorZ: 0,
        corridorZHalfWidth: 0.28,
        dir2d: 1,
      },
    ],
    platforms: [
      { id: 'sk-p1', x: 2.0, y: -1.0, z: 0, w: 9.2, h: 2.0, d: 3.4, tint: 'crystalSlab' },
    ],
    crates: [
      { id: 'sk-c1', kind: 'wumpa', x: 2.8, y: 0.0, z: 0 },
      { id: 'sk-c2', kind: 'wood', x: 4.0, y: 0.0, z: 0 },
    ],
    enemies: [],
    hazards: [],
    fruits: [],
    props: [
      { kind: 'crystal', x: -7.5, y: 0.0, z: -4.2, scale: 1.5 },
    ],
  },
};

// Widen static corridor pit gaps so jumps feel larger and genuinely challenging
// while keeping safe clearance around every grounded crate, enemy, hazard, fruit, token, and spawn.
function widenStaticCorridorPits(stage: StageDef): void {
  const EDGE_MARGIN = 1.15;
  const MIN_PLAT_LEN = 3.8;
  const items: Array<{ x: number; z: number }> = [
    { x: stage.spawn.x, z: stage.spawn.z },
    ...stage.crates.map((c) => ({ x: c.x, z: c.z })),
    ...stage.enemies.map((e) => ({ x: e.x, z: e.z })),
    ...stage.hazards.map((h) => ({ x: h.x, z: h.z })),
    ...stage.fruits.map((f) => ({ x: f.x, z: f.z })),
    ...(stage.bonusTokens ?? []).map((t) => ({ x: t.x, z: t.z })),
  ];

  const mainPlats = stage.platforms.filter(
    (p) =>
      p.kind !== 'moving' &&
      p.kind !== 'switchBridge' &&
      p.kind !== 'bridge' &&
      !p.id.endsWith('-sec'),
  );

  const maxTrimEdge = (p: StageDef['platforms'][number], axis: 'z' | 'x', dir: -1 | 1): number => {
    const isZ = axis === 'z';
    const curLen = isZ ? p.d : p.w;
    const minLen = isZ ? MIN_PLAT_LEN : 3.4;
    const byLen = Math.max(0, curLen - minLen);
    const minX = p.x - p.w * 0.5;
    const maxX = p.x + p.w * 0.5;
    const minZ = p.z - p.d * 0.5;
    const maxZ = p.z + p.d * 0.5;
    let byItems = curLen;
    const edgeVal = isZ ? (dir < 0 ? minZ : maxZ) : (dir < 0 ? minX : maxX);

    for (const it of items) {
      if (it.x < minX - 0.1 || it.x > maxX + 0.1 || it.z < minZ - 0.1 || it.z > maxZ + 0.1) continue;
      const dist = Math.abs((isZ ? it.z : it.x) - edgeVal) - EDGE_MARGIN;
      byItems = Math.min(byItems, Math.max(0, dist));
    }

    return Math.min(byLen, byItems);
  };

  const applyTrim = (p: StageDef['platforms'][number], axis: 'z' | 'x', dir: -1 | 1, amount: number): void => {
    if (amount <= 0.01) return;
    if (axis === 'z') {
      p.d = Number((p.d - amount).toFixed(2));
      p.z = Number((p.z - dir * amount * 0.5).toFixed(2));
    } else {
      p.w = Number((p.w - amount).toFixed(2));
      p.x = Number((p.x - dir * amount * 0.5).toFixed(2));
    }
  };

  for (let i = 0; i < mainPlats.length; i++) {
    const a = mainPlats[i];
    const b = mainPlats[i + 1];
    if (!b || a.id.endsWith('-goal') || b.id.endsWith('-goal')) continue;

    if (Math.abs(a.x - b.x) < 3.5 && b.z < a.z) {
      const hasMovingBetween = stage.platforms.some(
        (m) => m.kind === 'moving' && Math.abs(m.x - a.x) < 5 && m.z < a.z && m.z > b.z,
      );
      if (!hasMovingBetween) {
        const curGap = (a.z - a.d * 0.5) - (b.z + b.d * 0.5);
        const rise = (b.y + b.h * 0.5) - (a.y + a.h * 0.5);
        const targetGap = rise > 0.6 ? 5.0 : 5.8;
        if (curGap >= 1.5 && curGap < targetGap) {
          const need = targetGap - curGap;
          const capA = maxTrimEdge(a, 'z', -1);
          const capB = maxTrimEdge(b, 'z', 1);
          const trimA = Math.min(capA, Math.max(need * 0.5, need - capB));
          const trimB = Math.min(capB, need - trimA);
          applyTrim(a, 'z', -1, trimA);
          applyTrim(b, 'z', 1, trimB);
        }
      }
    }

    if (Math.abs(a.z - b.z) < 3.5 && b.x > a.x) {
      const hasMovingBetween = stage.platforms.some(
        (m) => m.kind === 'moving' && Math.abs(m.z - a.z) < 5 && m.x > a.x && m.x < b.x,
      );
      if (!hasMovingBetween) {
        const curGap = (b.x - b.w * 0.5) - (a.x + a.w * 0.5);
        const rise = (b.y + b.h * 0.5) - (a.y + a.h * 0.5);
        const targetGap = rise > 0.6 ? 3.8 : 4.4;
        if (curGap >= 1.5 && curGap < targetGap) {
          const need = targetGap - curGap;
          const capA = maxTrimEdge(a, 'x', 1);
          const capB = maxTrimEdge(b, 'x', -1);
          const trimA = Math.min(capA, Math.max(need * 0.5, need - capB));
          const trimB = Math.min(capB, need - trimA);
          applyTrim(a, 'x', 1, trimA);
          applyTrim(b, 'x', -1, trimB);
        }
      }
    }
  }
}

for (const id of ['ch1-level', 'ch4-level', 'toxic-level', 'ch5-level'] as const) {
  widenStaticCorridorPits(STAGES[id]);
}

// =========================================================================
// Modular Set-Piece Builder for Authentic Long, Varied, Challenging Levels
// =========================================================================
type SetPieceKind =
  | 'zigzag'
  | 'iceSprint'
  | 'crumbleChain'
  | 'switchVault'
  | 'verticalClimb'
  | 'pendulumHall'
  | 'shockArena'
  | 'geyserCauseway'
  | 'movingMatrix'
  | 'side2dRun'
  | 'bridgeGauntlet'
  | 'creekParkour';

interface BuilderThemeSpec {
  prefix: string;
  slabTint: StageDef['platforms'][number]['tint'];
  altTint: StageDef['platforms'][number]['tint'];
  bridgeTint: StageDef['platforms'][number]['tint'];
  cutoutColor: number;
  cutoutStyle: 'arch' | 'window' | 'round' | 'crystal';
  enemies: StageDef['enemies'][number]['kind'][];
  hazards: StageDef['hazards'][number]['kind'][];
  keepFlatY?: boolean;
  isIce?: boolean;
}

function appendUniqueSetPieces(
  stage: StageDef,
  spec: BuilderThemeSpec,
  pieces: SetPieceKind[],
): void {
  const startGoalPlat = stage.platforms.find((p) => {
    const gx = stage.goalX ?? 0;
    return Math.abs(gx - p.x) <= p.w / 2 + 0.5 && Math.abs(stage.goalZ - p.z) <= p.d / 2 + 0.5;
  });
  if (!startGoalPlat) return;
  if (startGoalPlat.id.endsWith('-goal')) {
    startGoalPlat.id = `${startGoalPlat.id}-mid`;
  }

  let cx = stage.goalX ?? 0;
  let cz = startGoalPlat.z - startGoalPlat.d * 0.5;
  let topY = startGoalPlat.y + startGoalPlat.h * 0.5;
  let idSeq = 0;
  const uid = (tag: string) => `${spec.prefix}-sp${++idSeq}-${tag}`;
  const pickEnemy = (idx: number) => spec.enemies[idx % spec.enemies.length];
  const pickHazard = (idx: number) => spec.hazards[idx % spec.hazards.length];

  const pushHazard = (
    kind: StageDef['hazards'][number]['kind'],
    hx: number,
    hy: number,
    hz: number,
    phase: number,
    difficulty: number,
  ) => {
    if (kind === 'pendulumBlade') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy + 7.4, z: hz, length: 4.0, speed: 1.45 + difficulty * 0.08, phase });
    } else if (kind === 'ceilingSpike') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy + 2.8, z: hz, length: 1.2, speed: 1.65 + difficulty * 0.08, phase });
    } else if (kind === 'boulder') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy, z: hz, range: 2.5, speed: 2.6 + difficulty * 0.16, phase });
    } else if (kind === 'shockCoil') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy, z: hz, length: 4.2, speed: 2.0 + difficulty * 0.12, phase });
    } else if (kind === 'spikeRoller') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy + 0.65, z: hz, range: 2.1, speed: 1.65 + difficulty * 0.1, axis: 'x', phase });
    } else if (kind === 'firebar') {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy + 0.65, z: hz, length: 2.6, speed: 1.7 + difficulty * 0.12, phase });
    } else {
      stage.hazards.push({ id: uid('hz'), kind, x: hx, y: hy, z: hz, speed: 2.2 + difficulty * 0.14, phase });
    }
  };

  for (let pi = 0; pi < pieces.length; pi++) {
    const piece = pieces[pi];
    const diff = pi * 0.55;

    // Checkpoint landing at the start of every distinct set-piece
    const cpD = 10.5;
    cz -= 4.2 + cpD * 0.5;
    const cpY = topY - 1.0;
    stage.platforms.push({ id: uid('cp-pad'), x: cx, y: cpY, z: cz, w: 6.8, h: 2.0, d: cpD, tint: spec.slabTint });
    stage.crates.push({ id: uid('cp'), kind: 'checkpoint', x: cx, y: topY, z: cz + 2.0 });
    cz -= cpD * 0.5;

    if (piece === 'zigzag') {
      // Narrow alternating lateral X-offset stepping islands — real diagonal jumps!
      for (let step = 0; step < 6; step++) {
        const dir = step % 2 === 0 ? -1 : 1;
        const stepX = cx + dir * (step === 5 ? 0 : 4.2);
        const d = 5.4;
        cz -= 3.8 + d * 0.5;
        const rise = spec.keepFlatY ? 0 : step % 2 === 0 ? 0.45 : -0.15;
        topY += rise;
        stage.platforms.push({
          id: uid('zz'),
          x: stepX,
          y: topY - 0.85,
          z: cz,
          w: 4.4,
          h: 1.7,
          d,
          kind: step % 3 === 1 ? 'crumbling' : spec.isIce ? 'ice' : 'solid',
          tint: step % 2 === 0 ? spec.altTint : spec.slabTint,
        });
        stage.fruits.push({ id: uid('zzf'), x: stepX, y: topY + 0.65, z: cz });
        if (step === 2 || step === 4) {
          stage.enemies.push({
            id: uid('zze'),
            kind: pickEnemy(pi + step),
            x: stepX,
            y: topY,
            z: cz,
            patrolAxis: 'x',
            patrolRange: 1.5,
            speed: 2.9 + diff * 0.25,
            phase: step * 0.8,
          });
        }
        cz -= d * 0.5;
      }
    } else if (piece === 'iceSprint') {
      // Long narrow slippery ice run with charging hazards and sliding enemies
      for (let s = 0; s < 4; s++) {
        const d = s % 2 === 0 ? 15.0 : 8.2;
        cz -= 4.4 + d * 0.5;
        stage.platforms.push({
          id: uid('ice'),
          x: cx,
          y: topY - 0.8,
          z: cz,
          w: s % 2 === 0 ? 5.2 : 4.0,
          h: 1.6,
          d,
          kind: s === 1 ? 'crumbling' : 'ice',
          tint: 'icePlank',
        });
        if (s % 2 === 0) {
          stage.enemies.push({
            id: uid('icee'),
            kind: pickEnemy(pi + s),
            x: cx,
            y: topY,
            z: cz - 1.5,
            patrolAxis: 'z',
            patrolRange: 3.6,
            speed: 3.2 + diff * 0.2,
            phase: s * 0.9,
          });
          pushHazard(pickHazard(pi + s), cx, topY, cz + 2.8, s * 0.7, diff);
        }
        stage.crates.push({ id: uid('icc'), kind: s === 2 ? 'tnt' : 'wumpa', x: cx + (s % 2 === 0 ? -1.4 : 1.4), y: topY, z: cz + 1.0 });
        cz -= d * 0.5;
      }
    } else if (piece === 'crumbleChain') {
      // Intense crumbling-ledge sprint with alternating moving savior pads
      for (let s = 0; s < 7; s++) {
        const isMov = s === 2 || s === 5;
        const d = isMov ? 5.2 : 6.2;
        cz -= 4.3 + d * 0.5;
        stage.platforms.push({
          id: uid('crc'),
          x: cx,
          y: topY - 0.7,
          z: cz,
          w: isMov ? 4.6 : 4.2,
          h: 1.4,
          d,
          kind: isMov ? 'moving' : 'crumbling',
          moveAxis: s === 2 ? 'x' : 'y',
          moveAmp: s === 2 ? 2.6 : 1.15,
          moveSpeed: 1.7 + diff * 0.08,
          movePhase: s * 0.9,
          tint: s % 2 === 0 ? spec.altTint : spec.bridgeTint,
        });
        if (!isMov && s % 2 === 1) {
          stage.crates.push({ id: uid('crn'), kind: s === 3 ? 'nitro' : 'bounce', x: cx + (s === 3 ? 1.3 : -1.2), y: topY, z: cz });
        }
        stage.fruits.push({ id: uid('crf'), x: cx, y: topY + 0.85, z: cz });
        cz -= d * 0.5;
      }
    } else if (piece === 'switchVault') {
      // Optional high-road switch bridge vault alongside a hazard-packed low road!
      const swD = 14.0;
      cz -= 4.2 + swD * 0.5;
      stage.platforms.push({ id: uid('sw-main'), x: cx, y: topY - 1.0, z: cz, w: 6.8, h: 2.0, d: swD, tint: spec.slabTint });
      stage.crates.push({ id: uid('sw'), kind: 'switch', x: cx - 2.1, y: topY, z: cz + 2.0 });
      stage.enemies.push({
        id: uid('swe'),
        kind: pickEnemy(pi),
        x: cx + 0.8,
        y: topY,
        z: cz - 1.5,
        patrolAxis: 'x',
        patrolRange: 2.0,
        speed: 3.1 + diff * 0.2,
      });
      cz -= swD * 0.5;

      // Side high-road unlocked by the switch crate (extra lives + hidden crate!)
      const vaultD = 26.0;
      const midZ = cz - 4.0 - vaultD * 0.5;
      stage.platforms.push(
        { id: uid('swb1'), x: cx - 5.2, y: topY + 1.0, z: midZ + 7.5, w: 3.4, h: 1.0, d: 5.5, kind: 'switchBridge', tint: 'gold' },
        { id: uid('swb2'), x: cx - 5.2, y: topY + 1.4, z: midZ, w: 3.4, h: 1.0, d: 5.5, kind: 'switchBridge', tint: 'gold' },
        { id: uid('swb3'), x: cx - 5.2, y: topY + 1.8, z: midZ - 7.5, w: 3.4, h: 1.0, d: 5.5, kind: 'switchBridge', tint: 'gold' },
      );
      stage.crates.push(
        { id: uid('swh'), kind: 'hidden', x: cx - 5.2, y: topY + 2.5, z: midZ - 7.5, hidden: true },
        { id: uid('swl'), kind: 'life', x: cx - 5.2, y: topY + 2.1, z: midZ },
      );

      // Tough low road running underneath with hazards
      for (let s = 0; s < 2; s++) {
        const ld = 11.5;
        cz -= 4.2 + ld * 0.5;
        stage.platforms.push({ id: uid('sw-low'), x: cx, y: topY - 0.65, z: cz, w: 4.6, h: 1.3, d: ld, kind: 'bridge', tint: spec.bridgeTint });
        pushHazard(pickHazard(pi + s), cx, topY, cz, s * 0.85, diff);
        cz -= ld * 0.5;
      }
    } else if (piece === 'verticalClimb') {
      // Stair-stepped vertical climb using moving Y elevators & bounce crates
      for (let s = 0; s < 5; s++) {
        const isLift = s === 1 || s === 3;
        const d = isLift ? 5.2 : 8.5;
        cz -= 4.0 + d * 0.5;
        topY += spec.keepFlatY ? 0 : 1.05;
        stage.platforms.push({
          id: uid('vc'),
          x: cx,
          y: topY - (isLift ? 0.55 : 0.9),
          z: cz,
          w: isLift ? 4.8 : 5.8,
          h: isLift ? 1.1 : 1.8,
          d,
          kind: isLift ? 'moving' : 'solid',
          moveAxis: 'y',
          moveAmp: 1.25,
          moveSpeed: 1.55 + s * 0.08,
          movePhase: s * 1.1,
          tint: isLift ? spec.bridgeTint : spec.altTint,
        });
        if (!isLift && s === 2) {
          stage.enemies.push({
            id: uid('vce'),
            kind: pickEnemy(pi + 1),
            x: cx,
            y: topY,
            z: cz,
            patrolAxis: 'x',
            patrolRange: 2.0,
            speed: 3.1,
          });
        }
        stage.fruits.push({ id: uid('vcf'), x: cx, y: topY + 0.95, z: cz });
        cz -= d * 0.5;
      }
    } else if (piece === 'pendulumHall') {
      // Dramatic gauntlet with repeating wall cutouts, twin swinging blades, and enemies
      for (let s = 0; s < 3; s++) {
        const d = 16.5;
        cz -= 4.4 + d * 0.5;
        stage.platforms.push({ id: uid('ph'), x: cx, y: topY - 1.0, z: cz, w: 6.2, h: 2.0, d, tint: spec.altTint });
        pushHazard('pendulumBlade', cx, topY, cz + 3.2, s * 0.65, diff);
        pushHazard(pickHazard(pi + s), cx, topY, cz - 3.2, s * 1.0 + 0.4, diff);
        stage.enemies.push({
          id: uid('phe'),
          kind: pickEnemy(pi + s),
          x: cx,
          y: topY,
          z: cz,
          patrolAxis: 'x',
          patrolRange: 2.1,
          speed: 3.0 + diff * 0.2,
          phase: s * 0.7,
        });
        cz -= d * 0.5;
      }
    } else if (piece === 'shockArena' || piece === 'geyserCauseway') {
      // Wide combat/timing terraces with shockwave/geyser/firebar hazards & TNT crate stacks
      for (let s = 0; s < 3; s++) {
        const d = 15.0;
        cz -= 4.2 + d * 0.5;
        stage.platforms.push({ id: uid('ga'), x: cx, y: topY - 1.0, z: cz, w: 6.8, h: 2.0, d, tint: s % 2 === 0 ? spec.slabTint : spec.altTint });
        pushHazard(piece === 'shockArena' ? 'shockCoil' : pickHazard(pi + s), cx, topY, cz + 2.8, s * 0.55, diff);
        pushHazard(piece === 'shockArena' ? 'spikeRoller' : 'steamJet', cx, topY, cz - 3.0, s * 0.9, diff);
        stage.enemies.push({
          id: uid('gae'),
          kind: pickEnemy(pi + s),
          x: cx,
          y: topY,
          z: cz,
          patrolAxis: 'x',
          patrolRange: 2.3,
          speed: 2.9 + diff * 0.2,
          phase: s * 1.1,
        });
        stage.crates.push(
          { id: uid('gat'), kind: s === 1 ? 'tnt' : 'wood', x: cx - 2.1, y: topY, z: cz - 4.5 },
          { id: uid('gaw'), kind: 'wumpa', x: cx + 2.1, y: topY, z: cz + 4.0 },
        );
        cz -= d * 0.5;
      }
    } else if (piece === 'movingMatrix') {
      // Alternating X/Z/Y moving shuttles across open void with zero rest between hops!
      for (let s = 0; s < 5; s++) {
        const d = 5.4;
        cz -= 4.0 + d * 0.5;
        const axis = s % 3 === 0 ? 'x' : s % 3 === 1 ? 'z' : 'y';
        stage.platforms.push({
          id: uid('mm'),
          x: cx,
          y: topY - 0.65,
          z: cz,
          w: 4.8,
          h: 1.3,
          d,
          kind: 'moving',
          moveAxis: axis,
          moveAmp: axis === 'x' ? 2.8 : axis === 'z' ? 1.8 : 1.1,
          moveSpeed: 1.65 + s * 0.08,
          movePhase: s * 0.9,
          tint: s % 2 === 0 ? spec.bridgeTint : spec.altTint,
        });
        stage.fruits.push({ id: uid('mmf'), x: cx, y: topY + 1.0, z: cz });
        cz -= d * 0.5;
      }
    } else if (piece === 'bridgeGauntlet') {
      // Narrow wooden/stone bridge chains with rolling/flying obstacles
      for (let s = 0; s < 4; s++) {
        const d = 13.0;
        cz -= 4.3 + d * 0.5;
        stage.platforms.push({
          id: uid('bg'),
          x: cx,
          y: topY - 0.65,
          z: cz,
          w: 4.2,
          h: 1.3,
          d,
          kind: 'bridge',
          tint: spec.bridgeTint,
        });
        stage.enemies.push({
          id: uid('bge'),
          kind: pickEnemy(pi + s),
          x: cx,
          y: topY,
          z: cz - 1.5,
          patrolAxis: 'x',
          patrolRange: 1.5,
          speed: 3.1 + diff * 0.2,
          phase: s * 0.7,
        });
        pushHazard(pickHazard(pi + s), cx, topY, cz + 2.8, s * 0.75, diff);
        cz -= d * 0.5;
      }
    } else if (piece === 'creekParkour') {
      // Rhythmic stepping-pad & moving-log creek parkour hops interspersed with one small crate breather!
      const xOffsets = [-2.8, 2.6, -2.0, 0.0, 2.8, -2.5, 1.8];
      const yBumps = [0.45, 0.85, 0.35, 0.0, 0.55, 0.95, 0.4];
      for (let s = 0; s < xOffsets.length; s++) {
        const isBreather = s === 3;
        const isMoving = s === 1 || s === 5;
        const isCrumble = s === 2 || s === 6;
        const w = isBreather ? 5.4 : 3.8;
        const d = isBreather ? 5.2 : 3.8;
        cz -= 3.8 + d * 0.5;
        const padTopY = topY + (spec.keepFlatY ? 0 : yBumps[s]) + (s % 2 === 0 ? 0.35 : 0.75);
        stage.platforms.push({
          id: uid('cpk'),
          x: cx + xOffsets[s],
          y: padTopY - 0.55,
          z: cz,
          w,
          h: 1.1,
          d,
          kind: isMoving ? 'moving' : isCrumble ? 'crumbling' : 'solid',
          moveAxis: s === 1 ? 'x' : 'z',
          moveAmp: s === 1 ? 1.9 : 1.4,
          moveSpeed: 1.65 + diff * 0.08,
          movePhase: s * 0.85,
          tint: isBreather ? spec.slabTint : s % 2 === 0 ? 'cloverpad' : 'lilypad',
        });
        if (isBreather) {
          stage.crates.push(
            { id: uid('cpkc1'), kind: 'wumpa', x: cx - 1.3, y: padTopY, z: cz },
            { id: uid('cpkc2'), kind: s === 3 && pi % 2 === 0 ? 'tnt' : 'wood', x: cx + 1.3, y: padTopY, z: cz },
          );
        } else {
          stage.fruits.push({ id: uid('cpkf'), x: cx + xOffsets[s], y: padTopY + 0.85, z: cz });
        }
        cz -= d * 0.5;
      }
    } else if (piece === 'side2dRun') {
      // REAL long 2D side-scrolling second act (~86 units!) framed by pierced wall cutouts
      const dir2d: 1 | -1 = cx >= 0 ? -1 : 1;
      const runLen = 84;
      const turn1D = 8.4;
      cz -= 4.2 + turn1D * 0.5;
      const corridorZ = cz;
      stage.platforms.push({ id: uid('2d-t1'), x: cx, y: topY - 1.0, z: corridorZ, w: 9.0, h: 2.0, d: turn1D, tint: spec.slabTint });

      const zoneXMin = dir2d > 0 ? cx + 2.0 : cx - runLen + 3.0;
      const zoneXMax = dir2d > 0 ? cx + runLen - 3.0 : cx - 2.0;
      stage.cameraZones = stage.cameraZones ?? [];
      stage.cameraZones.push({
        id: uid('2d-zone'),
        xMin: zoneXMin,
        xMax: zoneXMax,
        zMin: corridorZ - 4.5,
        zMax: corridorZ + 4.5,
        mode: 'side2d',
        corridorZ,
        corridorZHalfWidth: 0.72,
        dir2d,
      });

      let px = cx + dir2d * 4.5;
      const steps = 9;
      for (let s = 0; s < steps; s++) {
        const w = s % 3 === 0 ? 7.2 : s % 3 === 1 ? 5.2 : 4.8;
        px += dir2d * (3.6 + w * 0.5);
        const rise = spec.keepFlatY ? 0 : s % 2 === 0 ? 0.55 : 0.25;
        topY += rise;
        const isMov = s === 2 || s === 5 || s === 7;
        const isCr = s === 3 || s === 6;
        stage.platforms.push({
          id: uid('2d-p'),
          x: px,
          y: topY - 0.85,
          z: corridorZ,
          w,
          h: 1.7,
          d: 3.9,
          kind: isMov ? 'moving' : isCr ? 'crumbling' : spec.isIce ? 'ice' : 'solid',
          moveAxis: s === 5 ? 'x' : 'y',
          moveAmp: s === 5 ? 1.5 : 1.15,
          moveSpeed: 1.55 + (s % 3) * 0.15,
          movePhase: s * 0.8,
          tint: s % 2 === 0 ? spec.slabTint : spec.altTint,
        });
        if (!isMov && s % 2 === 0) {
          stage.enemies.push({
            id: uid('2d-e'),
            kind: pickEnemy(pi + s),
            x: px,
            y: topY,
            z: corridorZ,
            patrolAxis: 'x',
            patrolRange: 1.8,
            speed: 2.9 + diff * 0.15,
            phase: s * 0.6,
          });
        }
        if (s === 4 || s === 8) {
          pushHazard(pickHazard(pi + s), px, topY, corridorZ, s * 0.7, diff);
        }
        if (s === 1 || s === 4) {
          stage.crates.push({ id: uid('2d-b'), kind: 'bounce', x: px - dir2d * 1.1, y: topY, z: corridorZ });
          stage.crates.push({ id: uid('2d-h'), kind: 'hidden', x: px - dir2d * 1.1, y: topY + 3.2, z: corridorZ, hidden: true });
        }
        stage.fruits.push({ id: uid('2d-f'), x: px, y: topY + 0.9, z: corridorZ });
        px += dir2d * w * 0.5;
      }

      // Turn back to -Z
      cx = px + dir2d * 7.2;
      stage.platforms.push({ id: uid('2d-t2'), x: cx, y: topY - 1.0, z: corridorZ - 1.0, w: 9.0, h: 2.0, d: 10.4, tint: spec.slabTint });
      cz = corridorZ - 6.2;
    }
  }

  // Final Grand Goal Shrine Platform
  const endD = 16.0;
  cz -= 4.2 + endD * 0.5;
  stage.platforms.push({ id: uid('ext-goal'), x: cx, y: topY - 1.0, z: cz, w: 9.6, h: 2.0, d: endD, tint: spec.slabTint });
  stage.crates.push(
    { id: uid('end-w1'), kind: 'wood', x: cx - 2.2, y: topY, z: cz + 4.4 },
    { id: uid('end-l1'), kind: 'life', x: cx + 2.2, y: topY, z: cz + 4.4 },
    { id: uid('end-w2'), kind: 'wumpa', x: cx, y: topY, z: cz + 4.4 },
  );
  stage.goalX = cx;
  stage.goalZ = Number((cz - 1.6).toFixed(1));
  stage.goalY = topY;
}

// =========================================================================
// Build the 3 MASSIVE, Brand-New Post-Game Side Levels (Zero Repurposed Enemies!)
// =========================================================================
appendUniqueSetPieces(
  STAGES['side-coconut-run'],
  {
    prefix: 'sc',
    slabTint: 'snow',
    altTint: 'icePlank',
    bridgeTint: 'icePlank',
    cutoutColor: 0xb8ebff,
    cutoutStyle: 'arch',
    enemies: ['frostPenguin', 'yeti'],
    hazards: ['ceilingSpike', 'pendulumBlade', 'spikeRoller'],
    isIce: true,
  },
  ['iceSprint', 'switchVault', 'side2dRun', 'zigzag', 'pendulumHall', 'shockArena'],
);

appendUniqueSetPieces(
  STAGES['side-slime-lab'],
  {
    prefix: 'sl',
    slabTint: 'marble',
    altTint: 'gold',
    bridgeTint: 'marble',
    cutoutColor: 0xffe4bd,
    cutoutStyle: 'arch',
    enemies: ['cloudKnight', 'windSprite'],
    hazards: ['pendulumBlade', 'steamJet', 'shockCoil'],
  },
  ['zigzag', 'verticalClimb', 'side2dRun', 'movingMatrix', 'switchVault', 'pendulumHall'],
);

// Build Crystal Cavern: Pure 2D deep geode ascent (~392 units!) with ONLY geodeBeetle & crystalGolem
(() => {
  const sk = STAGES['side-shadow-keep'];
  let px = 6.6;
  let py = 0.0;
  let seq = 0;
  const uid = (t: string) => `sk-${++seq}-${t}`;

  const acts: Array<{ name: string; count: number; mode: 'stairs' | 'crumble' | 'lifts' | 'pendulum' | 'duel' }> = [
    { name: 'a1', count: 5, mode: 'stairs' },
    { name: 'a2', count: 5, mode: 'crumble' },
    { name: 'a3', count: 5, mode: 'lifts' },
    { name: 'a4', count: 5, mode: 'pendulum' },
    { name: 'a5', count: 5, mode: 'duel' },
  ];

  for (let ai = 0; ai < acts.length; ai++) {
    const act = acts[ai];
    // Act checkpoint slab
    const cpW = 8.4;
    px += 3.4 + cpW * 0.5;
    sk.platforms.push({ id: uid('cp-pad'), x: px, y: py - 1.0, z: 0, w: cpW, h: 2.0, d: 3.6, tint: 'crystalSlab' });
    sk.crates.push({ id: uid('cp'), kind: 'checkpoint', x: px - 1.4, y: py, z: 0 });
    px += cpW * 0.5;

    for (let s = 0; s < act.count; s++) {
      const rise = act.mode === 'lifts' ? 1.5 : act.mode === 'stairs' ? 0.95 : s % 2 === 0 ? 0.65 : 0.35;
      py += rise;

      if (act.mode === 'stairs') {
        const w = s % 2 === 0 ? 4.4 : 6.2;
        px += 3.2 + w * 0.5;
        sk.platforms.push({
          id: uid('st'),
          x: px,
          y: py - 0.65,
          z: s % 2 === 0 ? -1.15 : 0,
          w,
          h: 1.3,
          d: 3.2,
          kind: s % 2 === 0 ? 'moving' : 'solid',
          moveAxis: 'z',
          moveAmp: 1.15,
          moveSpeed: 1.2 + ai * 0.08,
          movePhase: s * 0.65,
          tint: 'crystalSlab',
        });
        if (s % 2 === 1) {
          sk.enemies.push({ id: uid('gb'), kind: 'geodeBeetle', x: px, y: py, z: 0, patrolAxis: 'x', patrolRange: 1.9, speed: 2.6 + ai * 0.15, phase: s * 0.8 });
        }
        sk.fruits.push({ id: uid('f'), x: px, y: py + 1.0, z: 0 });
        px += w * 0.5;
      } else if (act.mode === 'crumble') {
        const w = s === 2 ? 7.4 : 4.2;
        px += 3.5 + w * 0.5;
        sk.platforms.push({
          id: uid('cr'),
          x: px,
          y: py - 0.65,
          z: 0,
          w,
          h: 1.3,
          d: 3.2,
          kind: s === 2 ? 'solid' : 'crumbling',
          tint: 'crystalSlab',
        });
        if (s === 2) {
          sk.enemies.push({ id: uid('cg'), kind: 'crystalGolem', x: px + 0.5, y: py, z: 0, patrolAxis: 'x', patrolRange: 0, speed: 1.15 + ai * 0.1, phase: s * 0.5 });
          sk.crates.push({ id: uid('cb'), kind: 'bounce', x: px - 2.2, y: py, z: 0 }, { id: uid('ch'), kind: 'hidden', x: px - 2.2, y: py + 3.2, z: 0, hidden: true });
        }
        sk.fruits.push({ id: uid('f'), x: px, y: py + 0.9, z: 0 });
        px += w * 0.5;
      } else if (act.mode === 'lifts') {
        const w = 4.6;
        px += 3.3 + w * 0.5;
        sk.platforms.push({
          id: uid('lf'),
          x: px,
          y: py - 0.5,
          z: 0,
          w,
          h: 1.0,
          d: 3.2,
          kind: 'moving',
          moveAxis: 'y',
          moveAmp: 1.8,
          moveSpeed: 1.18 + (s % 2) * 0.12,
          movePhase: s * 1.1,
          tint: 'crystalSlab',
        });
        if (s === 1 || s === 3) {
          sk.hazards.push({ id: uid('sr'), kind: 'spikeRoller', x: px + 0.2, y: py + 1.5, z: 0, range: 1.6, speed: 1.38, axis: 'z', phase: s * 0.6 });
        }
        sk.fruits.push({ id: uid('f'), x: px, y: py + 1.2, z: 0 });
        px += w * 0.5;
      } else if (act.mode === 'pendulum') {
        const w = 8.0;
        px += 3.4 + w * 0.5;
        sk.platforms.push({ id: uid('pd'), x: px, y: py - 1.0, z: 0, w, h: 2.0, d: 3.4, tint: 'crystalSlab' });
        sk.hazards.push({ id: uid('pb'), kind: 'pendulumBlade', x: px, y: py + 7.6, z: 0, length: 4.1, speed: 1.48 + s * 0.06, phase: s * 0.8 });
        if (s % 2 === 1) {
          sk.enemies.push({ id: uid('gb'), kind: 'geodeBeetle', x: px, y: py, z: 0, patrolAxis: 'x', patrolRange: 2.2, speed: 2.9, phase: s * 0.5 });
        }
        px += w * 0.5;
      } else {
        const w = s % 2 === 0 ? 8.2 : 4.8;
        px += 3.5 + w * 0.5;
        sk.platforms.push({
          id: uid('dl'),
          x: px,
          y: py - 0.95,
          z: 0,
          w,
          h: 1.9,
          d: 3.4,
          kind: s % 2 === 1 ? 'crumbling' : 'solid',
          tint: 'crystalSlab',
        });
        if (s % 2 === 0) {
          sk.enemies.push({ id: uid('cg'), kind: 'crystalGolem', x: px + 0.6, y: py, z: 0, patrolAxis: 'x', patrolRange: 0, speed: 1.25 + s * 0.08, phase: s * 0.7 });
          sk.hazards.push({ id: uid('sc'), kind: 'shockCoil', x: px - 1.8, y: py, z: 0, length: 4.2, speed: 1.95, phase: s * 0.5 });
        }
        px += w * 0.5;
      }
    }
  }

  // Grand Goal Pedestal
  const goalW = 10.6;
  px += 3.4 + goalW * 0.5;
  sk.platforms.push({ id: 'sk-goal', x: px, y: py - 1.0, z: 0, w: goalW, h: 2.0, d: 4.0, tint: 'crystalSlab' });
  sk.crates.push(
    { id: 'sk-end-w', kind: 'wumpa', x: px - 2.6, y: py, z: 0 },
    { id: 'sk-end-l', kind: 'life', x: px - 1.4, y: py, z: 0 },
  );
  sk.props.push({ kind: 'crystal', x: px + 6.5, y: py, z: -4.2, scale: 1.8 });
  sk.goalX = px;
  sk.goalY = py;
})();

// =========================================================================
// 6 UNIQUE, Long, Challenging Main Level Extensions (NO Cookie-Cutter Loops!)
// Each stage gets its OWN bespoke order of set-pieces, hazards, enemies,
// zig-zags, switch vaults, vertical climbs, and a FULL 2D second act!
// =========================================================================
appendUniqueSetPieces(
  STAGES['ch1-level'],
  {
    prefix: 'c1',
    slabTint: 'sand',
    altTint: 'stone',
    bridgeTint: 'wood',
    cutoutColor: 0xc29864,
    cutoutStyle: 'arch',
    enemies: ['crab', 'boar', 'turtle', 'condor'],
    hazards: ['boulder', 'pendulumBlade', 'spikeRoller'],
  },
  ['zigzag', 'bridgeGauntlet', 'switchVault', 'side2dRun', 'crumbleChain', 'geyserCauseway', 'movingMatrix'],
);

// Sunset Cove second 2D run polish: remove the boar on the falling platform (c1-sp68-2d-p)
// and the spike roller on the next solid platform (c1-sp73-2d-p).
STAGES['ch1-level'].enemies = STAGES['ch1-level'].enemies.filter((e) => e.id !== 'c1-sp69-2d-e');
STAGES['ch1-level'].hazards = STAGES['ch1-level'].hazards.filter((h) => h.id !== 'c1-sp75-hz');

appendUniqueSetPieces(
  STAGES['ch2-level'],
  {
    prefix: 'c2',
    slabTint: 'grass',
    altTint: 'stone',
    bridgeTint: 'log',
    cutoutColor: 0x7d9472,
    cutoutStyle: 'window',
    enemies: ['lizard', 'turtle', 'idol', 'condor'],
    hazards: ['boulder', 'steamJet', 'pendulumBlade'],
    keepFlatY: true,
  },
  ['creekParkour', 'zigzag', 'movingMatrix', 'creekParkour', 'crumbleChain', 'switchVault'],
);

// Bespoke Up The Creek finale: diagonal drifting lilypads + giant ride-on obstacle barge!
(() => {
  const creek = STAGES['ch2-level'];
  const midGoalPlat = creek.platforms.find((p) => {
    const gx = creek.goalX ?? 0;
    return Math.abs(gx - p.x) <= p.w / 2 + 0.5 && Math.abs(creek.goalZ - p.z) <= p.d / 2 + 0.5;
  });
  if (!midGoalPlat) return;
  if (midGoalPlat.id.endsWith('-goal')) midGoalPlat.id = `${midGoalPlat.id}-mid`;
  const topY = midGoalPlat.y + midGoalPlat.h * 0.5;
  const cx = midGoalPlat.x;
  let cz = midGoalPlat.z - midGoalPlat.d * 0.5;

  // River launch dock leading onto Diagonal Leaf 1
  const dockD = 8.4;
  cz -= 3.8 + dockD * 0.5;
  creek.platforms.push({ id: 'c2-leaf-dock1', x: cx, y: topY - 1.0, z: cz, w: 9.2, h: 2.0, d: dockD, tint: 'grass' });
  creek.crates.push({ id: 'c2-leaf-cp1', kind: 'checkpoint', x: cx, y: topY, z: cz + 1.5 });
  cz -= dockD * 0.5;

  // Leaf 1: stands at left-center, glides diagonally forward-right (+X, -Z) for a longer river sweep (~6.5s)
  const leaf1StartX = cx - 4.2;
  const leaf1StartZ = cz - 5.2;
  const leaf1VecX = 8.4;
  const leaf1VecZ = -24.0;
  creek.platforms.push({
    id: 'c2-drift-leaf-1',
    x: leaf1StartX,
    y: topY - 0.18,
    z: leaf1StartZ,
    w: 5.0,
    h: 0.36,
    d: 5.0,
    kind: 'driftLeaf',
    triggerOnStand: true,
    rideVecX: leaf1VecX,
    rideVecZ: leaf1VecZ,
    rideSpeed: 3.9,
    tint: 'lilypad',
  });
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    creek.fruits.push({
      id: `c2-dl1-f${i}`,
      x: leaf1StartX + leaf1VecX * t,
      y: topY + 0.9,
      z: leaf1StartZ + leaf1VecZ * t,
    });
  }

  // Leaf 2: waits past Leaf 1 destination, glides diagonally forward-left (-X, -Z) back toward center
  const leaf2StartX = leaf1StartX + leaf1VecX;
  const leaf2StartZ = leaf1StartZ + leaf1VecZ - 6.8;
  const leaf2VecX = -8.4;
  const leaf2VecZ = -24.0;
  creek.platforms.push({
    id: 'c2-drift-leaf-2',
    x: leaf2StartX,
    y: topY - 0.18,
    z: leaf2StartZ,
    w: 5.0,
    h: 0.36,
    d: 5.0,
    kind: 'driftLeaf',
    triggerOnStand: true,
    rideVecX: leaf2VecX,
    rideVecZ: leaf2VecZ,
    rideSpeed: 3.9,
    tint: 'lilypad',
  });
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    creek.fruits.push({
      id: `c2-dl2-f${i}`,
      x: leaf2StartX + leaf2VecX * t,
      y: topY + 0.9,
      z: leaf2StartZ + leaf2VecZ * t,
    });
  }

  // Mid-river landing deck right at Leaf 2 destination -> aligns center onto Giant Ride Floor
  const landD = 9.4;
  const landZ = leaf2StartZ + leaf2VecZ - 5.0 - landD * 0.5;
  creek.platforms.push({ id: 'c2-leaf-dock2', x: cx, y: topY - 1.0, z: landZ, w: 11.4, h: 2.0, d: landD, tint: 'stone' });
  creek.crates.push({ id: 'c2-ride-cp', kind: 'checkpoint', x: cx, y: topY, z: landZ + 1.2 });

  // Giant Rideable Obstacle Floor: longer, faster gauntlet gliding straight -Z past escalating dodge / jump / spin shapes!
  const bargeD = 8.8;
  const bargeStartZ = landZ - landD * 0.5 - 3.6 - bargeD * 0.5;
  const rideDist = 176;
  creek.platforms.push({
    id: 'c2-ride-floor',
    x: cx,
    y: topY - 0.6,
    z: bargeStartZ,
    w: 10.6,
    h: 1.2,
    d: bargeD,
    kind: 'rideFloor',
    triggerOnStand: true,
    rideVecX: 0,
    rideVecZ: -rideDist,
    rideSpeed: 8.6,
    tint: 'stone',
    rideObstacles: [
      { id: 'c2-ro-1', shape: 'dodge', dist: 16, laneX: 2.2, w: 6.0, h: 3.4, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-2', shape: 'jump', dist: 27, laneX: 0, w: 10.4, h: 1.08, d: 0.9, color: 0xffc824 },
      { id: 'c2-ro-3', shape: 'spin', dist: 38, laneX: 0, w: 10.4, h: 2.8, d: 1.1, color: 0x35e6ff },
      { id: 'c2-ro-4', shape: 'dodge', dist: 49, laneX: -2.2, w: 6.0, h: 3.4, d: 1.4, color: 0xe8482e },
      // Pinch gate: two side walls forcing a tight center line!
      { id: 'c2-ro-5a', shape: 'dodge', dist: 60, laneX: -3.6, w: 3.4, h: 3.6, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-5b', shape: 'dodge', dist: 60, laneX: 3.6, w: 3.4, h: 3.6, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-6', shape: 'jump', dist: 71, laneX: 0, w: 10.4, h: 1.12, d: 0.95, color: 0xffc824 },
      { id: 'c2-ro-7', shape: 'spin', dist: 82, laneX: 0, w: 10.4, h: 2.8, d: 1.1, color: 0xff5ce6 },
      { id: 'c2-ro-8', shape: 'dodge', dist: 93, laneX: 0, w: 4.4, h: 3.6, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-9', shape: 'jump', dist: 104, laneX: 0, w: 10.4, h: 1.12, d: 0.95, color: 0xffc824 },
      { id: 'c2-ro-10', shape: 'dodge', dist: 114, laneX: 2.3, w: 6.0, h: 3.5, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-11', shape: 'spin', dist: 125, laneX: 0, w: 10.4, h: 2.8, d: 1.1, color: 0x35e6ff },
      // Asymmetric chicane pinch: left block + right block leaving tight left-center slot!
      { id: 'c2-ro-12a', shape: 'dodge', dist: 136, laneX: -3.5, w: 3.5, h: 3.6, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-12b', shape: 'dodge', dist: 136, laneX: 2.1, w: 3.6, h: 3.6, d: 1.4, color: 0xe8482e },
      { id: 'c2-ro-13', shape: 'jump', dist: 147, laneX: 0, w: 10.4, h: 1.15, d: 0.95, color: 0xffc824 },
      { id: 'c2-ro-14', shape: 'spin', dist: 157, laneX: 0, w: 10.4, h: 2.8, d: 1.1, color: 0xff5ce6 },
      { id: 'c2-ro-15', shape: 'dodge', dist: 167, laneX: -2.2, w: 6.2, h: 3.6, d: 1.4, color: 0xe8482e },
    ],
  });
  for (let i = 1; i <= 10; i++) {
    creek.fruits.push({
      id: `c2-rf-f${i}`,
      x: cx + (i % 3 === 0 ? 0 : i % 2 === 0 ? -2.3 : 2.3),
      y: topY + 0.95,
      z: bargeStartZ - 10 - i * 15.0,
    });
  }

  // Final Grand Goal Shrine Dock waiting at the end of the ride floor!
  const endD = 16.0;
  const endZ = bargeStartZ - rideDist - bargeD * 0.5 - 3.0 - endD * 0.5;
  creek.platforms.push({ id: 'c2-finale-goal', x: cx, y: topY - 1.0, z: endZ, w: 10.8, h: 2.0, d: endD, tint: 'grass' });
  creek.crates.push(
    { id: 'c2-fin-w1', kind: 'wood', x: cx - 2.4, y: topY, z: endZ + 4.2 },
    { id: 'c2-fin-l1', kind: 'life', x: cx + 2.4, y: topY, z: endZ + 4.2 },
    { id: 'c2-fin-w2', kind: 'wumpa', x: cx, y: topY, z: endZ + 4.2 },
  );
  creek.goalX = cx;
  creek.goalZ = Number((endZ - 1.6).toFixed(1));
  creek.goalY = topY;
})();


appendUniqueSetPieces(
  STAGES['ch4-level'],
  {
    prefix: 'c4',
    slabTint: 'steel',
    altTint: 'stone',
    bridgeTint: 'gold',
    cutoutColor: 0x7d858c,
    cutoutStyle: 'round',
    enemies: ['drone', 'sawmine', 'windSprite'],
    hazards: ['steamJet', 'shockCoil', 'ceilingSpike'],
  },
  ['movingMatrix', 'shockArena', 'switchVault', 'side2dRun', 'verticalClimb', 'bridgeGauntlet', 'pendulumHall'],
);

appendUniqueSetPieces(
  STAGES['toxic-level'],
  {
    prefix: 'tx',
    slabTint: 'steel',
    altTint: 'stone',
    bridgeTint: 'stone',
    cutoutColor: 0x4f7058,
    cutoutStyle: 'round',
    enemies: ['toxicRat', 'sawmine', 'drone'],
    hazards: ['slimejet', 'spikeRoller', 'firebar'],
  },
  ['crumbleChain', 'geyserCauseway', 'side2dRun', 'switchVault', 'shockArena', 'zigzag', 'movingMatrix'],
);

appendUniqueSetPieces(
  STAGES['ch5-level'],
  {
    prefix: 'c5',
    slabTint: 'carpet',
    altTint: 'stone',
    bridgeTint: 'gold',
    cutoutColor: 0x55477d,
    cutoutStyle: 'arch',
    enemies: ['castleGuard', 'gargoyle', 'cloudKnight', 'crystalGolem'],
    hazards: ['pendulumBlade', 'shockCoil', 'ceilingSpike'],
  },
  ['pendulumHall', 'switchVault', 'zigzag', 'verticalClimb', 'side2dRun', 'shockArena', 'crumbleChain'],
);

export const STAGE_LIST: StageDef[] = [
  STAGES['ch1-level'],
  STAGES['ch1-boss'],
  STAGES['ch2-level'],
  STAGES['ch2-boss'],
  STAGES['ch3-level'],
  STAGES['ch3-boss'],
  STAGES['ch4-level'],
  STAGES['ch4-boss'],
  STAGES['toxic-level'],
  STAGES['toxic-boss'],
  STAGES['ch5-level'],
  STAGES['ch5-boss'],
  STAGES['stormy-ascent'],
  STAGES['road-to-nowhere'],
  STAGES['side-coconut-run'],
  STAGES['side-slime-lab'],
  STAGES['side-shadow-keep'],
  STAGES['bonus-tawna'],
  STAGES['bonus-brio'],
  STAGES['bonus-cortex'],
];

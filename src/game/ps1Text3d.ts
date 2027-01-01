import * as THREE from 'three';
import { patchPs1Shader } from './ps1Shader';

export function makePolygonShape(pts: Array<[number, number]>): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  return s;
}

export function makePolygonPath(pts: Array<[number, number]>): THREE.Path {
  const p = new THREE.Path();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    p.lineTo(pts[i][0], pts[i][1]);
  }
  p.closePath();
  return p;
}

export function buildCrashLetterShape(char: string): THREE.Shape | null {
  switch (char.toUpperCase()) {
    case ' ':
      return null;

    case 'A': {
      const s = makePolygonShape([
        [-0.14, 0.53],
        [0.14, 0.53],
        [0.46, -0.47],
        [0.16, -0.47],
        [0.11, -0.23],
        [-0.11, -0.23],
        [-0.16, -0.47],
        [-0.46, -0.47],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.05, 0.24],
          [-0.1, -0.03],
          [0.1, -0.03],
          [0.05, 0.24],
        ]),
      );
      return s;
    }

    case 'B': {
      const s = makePolygonShape([
        [-0.38, 0.52],
        [0.14, 0.51],
        [0.37, 0.36],
        [0.39, 0.14],
        [0.24, 0.02],
        [0.42, -0.14],
        [0.38, -0.37],
        [0.12, -0.49],
        [-0.36, -0.48],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.13, 0.29],
          [-0.13, 0.08],
          [0.08, 0.09],
          [0.15, 0.19],
          [0.07, 0.29],
        ]),
      );
      s.holes.push(
        makePolygonPath([
          [-0.13, -0.09],
          [-0.13, -0.29],
          [0.1, -0.28],
          [0.18, -0.18],
          [0.09, -0.08],
        ]),
      );
      return s;
    }

    case 'C':
      return makePolygonShape([
        [0.36, 0.43],
        [0.04, 0.54],
        [-0.29, 0.42],
        [-0.44, 0.03],
        [-0.32, -0.38],
        [0.02, -0.51],
        [0.37, -0.4],
        [0.31, -0.13],
        [0.04, -0.24],
        [-0.13, -0.14],
        [-0.17, 0.04],
        [-0.1, 0.25],
        [0.08, 0.28],
        [0.3, 0.18],
      ]);

    case 'D': {
      const s = makePolygonShape([
        [-0.38, 0.52],
        [0.05, 0.5],
        [0.34, 0.36],
        [0.46, 0.14],
        [0.46, -0.14],
        [0.34, -0.36],
        [0.04, -0.48],
        [-0.36, -0.48],
        [-0.29, 0.0],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.11, 0.23],
          [-0.11, -0.23],
          [0.03, -0.22],
          [0.16, -0.11],
          [0.17, 0.08],
          [0.04, 0.22],
        ]),
      );
      return s;
    }

    case 'E':
      return makePolygonShape([
        [-0.36, 0.52],
        [0.36, 0.49],
        [0.33, 0.24],
        [-0.1, 0.25],
        [-0.1, 0.1],
        [0.24, 0.1],
        [0.24, -0.11],
        [-0.1, -0.11],
        [-0.1, -0.26],
        [0.35, -0.25],
        [0.38, -0.48],
        [-0.35, -0.49],
      ]);

    case 'F':
      return makePolygonShape([
        [-0.35, 0.52],
        [0.36, 0.5],
        [0.33, 0.24],
        [-0.08, 0.25],
        [-0.08, 0.09],
        [0.24, 0.09],
        [0.22, -0.14],
        [-0.08, -0.14],
        [-0.06, -0.48],
        [-0.34, -0.49],
      ]);

    case 'G':
      return makePolygonShape([
        [0.36, 0.45],
        [0.04, 0.55],
        [-0.3, 0.42],
        [-0.45, 0.03],
        [-0.34, -0.39],
        [-0.02, -0.51],
        [0.38, -0.4],
        [0.44, -0.02],
        [0.06, -0.02],
        [0.06, -0.18],
        [0.2, -0.18],
        [0.15, -0.27],
        [-0.01, -0.28],
        [-0.15, -0.17],
        [-0.17, 0.04],
        [-0.1, 0.25],
        [0.09, 0.28],
        [0.28, 0.2],
      ]);

    case 'H':
      return makePolygonShape([
        [-0.38, 0.52],
        [-0.12, 0.51],
        [-0.12, 0.13],
        [0.12, 0.13],
        [0.12, 0.52],
        [0.38, 0.51],
        [0.36, -0.49],
        [0.11, -0.48],
        [0.11, -0.11],
        [-0.11, -0.11],
        [-0.11, -0.49],
        [-0.37, -0.48],
      ]);

    case 'I':
      return makePolygonShape([
        [-0.18, 0.53],
        [0.18, 0.53],
        [0.12, 0.0],
        [0.18, -0.49],
        [-0.18, -0.49],
        [-0.12, 0.0],
      ]);

    case 'J':
      return makePolygonShape([
        [0.04, 0.53],
        [0.34, 0.53],
        [0.32, -0.28],
        [0.08, -0.5],
        [-0.24, -0.47],
        [-0.4, -0.24],
        [-0.18, -0.08],
        [-0.06, -0.23],
        [0.07, -0.21],
        [0.09, 0.22],
      ]);

    case 'K':
      return makePolygonShape([
        [-0.37, 0.52],
        [-0.11, 0.52],
        [-0.11, 0.1],
        [0.16, 0.52],
        [0.43, 0.49],
        [0.14, 0.02],
        [0.44, -0.48],
        [0.15, -0.49],
        [-0.11, -0.09],
        [-0.11, -0.48],
        [-0.37, -0.49],
      ]);

    case 'L':
      return makePolygonShape([
        [-0.36, 0.52],
        [-0.04, 0.47],
        [-0.08, -0.19],
        [0.34, -0.17],
        [0.38, -0.02],
        [0.42, -0.46],
        [-0.34, -0.48],
        [-0.27, 0.04],
      ]);

    case 'M':
      return makePolygonShape([
        [-0.44, 0.52],
        [-0.16, 0.52],
        [0.0, 0.1],
        [0.16, 0.52],
        [0.44, 0.52],
        [0.42, -0.49],
        [0.18, -0.49],
        [0.18, 0.08],
        [0.04, -0.28],
        [-0.04, -0.28],
        [-0.18, 0.08],
        [-0.18, -0.49],
        [-0.42, -0.49],
      ]);

    case 'N':
      return makePolygonShape([
        [-0.38, 0.52],
        [-0.1, 0.52],
        [0.14, -0.05],
        [0.14, 0.54],
        [0.4, 0.54],
        [0.38, -0.5],
        [0.1, -0.5],
        [-0.14, 0.06],
        [-0.14, -0.48],
        [-0.38, -0.48],
      ]);

    case 'O': {
      const outer: Array<[number, number]> = [];
      const hole: Array<[number, number]> = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rx = Math.sin(a) < 0 ? 0.4 : 0.43;
        outer.push([Math.cos(a) * rx, Math.sin(a) * 0.48]);
      }
      for (let i = 11; i >= 0; i--) {
        const a = (i / 12) * Math.PI * 2;
        hole.push([Math.cos(a) * 0.145 + 0.01, Math.sin(a) * 0.21 + 0.01]);
      }
      const s = makePolygonShape(outer);
      s.holes.push(makePolygonPath(hole));
      return s;
    }

    case 'P': {
      const s = makePolygonShape([
        [-0.37, 0.52],
        [0.16, 0.51],
        [0.39, 0.34],
        [0.41, 0.05],
        [0.2, -0.14],
        [-0.1, -0.14],
        [-0.1, -0.48],
        [-0.36, -0.49],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.11, 0.28],
          [-0.11, 0.08],
          [0.09, 0.08],
          [0.17, 0.18],
          [0.09, 0.28],
        ]),
      );
      return s;
    }

    case 'Q': {
      const outer: Array<[number, number]> = [];
      const hole: Array<[number, number]> = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        outer.push([Math.cos(a) * 0.42, Math.sin(a) * 0.48]);
      }
      outer.splice(13, 0, [0.46, -0.53]);
      for (let i = 11; i >= 0; i--) {
        const a = (i / 12) * Math.PI * 2;
        hole.push([Math.cos(a) * 0.14, Math.sin(a) * 0.2]);
      }
      const s = makePolygonShape(outer);
      s.holes.push(makePolygonPath(hole));
      return s;
    }

    case 'R': {
      const s = makePolygonShape([
        [-0.38, 0.52],
        [0.14, 0.51],
        [0.38, 0.34],
        [0.39, 0.06],
        [0.2, -0.08],
        [0.44, -0.48],
        [0.14, -0.49],
        [-0.06, -0.14],
        [-0.11, -0.14],
        [-0.11, -0.48],
        [-0.37, -0.49],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.12, 0.28],
          [-0.12, 0.08],
          [0.09, 0.08],
          [0.16, 0.18],
          [0.09, 0.28],
        ]),
      );
      return s;
    }

    case 'S':
      return makePolygonShape([
        [0.33, 0.42],
        [0.02, 0.54],
        [-0.31, 0.42],
        [-0.38, 0.14],
        [-0.16, -0.05],
        [0.14, -0.13],
        [0.14, -0.25],
        [-0.06, -0.29],
        [-0.31, -0.19],
        [-0.39, -0.42],
        [-0.04, -0.52],
        [0.31, -0.4],
        [0.41, -0.12],
        [0.19, 0.07],
        [-0.12, 0.15],
        [-0.11, 0.27],
        [0.08, 0.3],
        [0.28, 0.21],
      ]);

    case 'T':
      return makePolygonShape([
        [-0.44, 0.52],
        [0.44, 0.52],
        [0.41, 0.24],
        [0.14, 0.25],
        [0.13, -0.49],
        [-0.14, -0.49],
        [-0.13, 0.25],
        [-0.41, 0.24],
      ]);

    case 'U':
      return makePolygonShape([
        [-0.39, 0.52],
        [-0.12, 0.52],
        [-0.12, -0.18],
        [0.0, -0.26],
        [0.12, -0.18],
        [0.12, 0.52],
        [0.39, 0.52],
        [0.37, -0.31],
        [0.04, -0.51],
        [-0.37, -0.31],
      ]);

    case 'V':
      return makePolygonShape([
        [-0.44, 0.52],
        [-0.15, 0.52],
        [0.0, -0.11],
        [0.15, 0.52],
        [0.44, 0.52],
        [0.14, -0.49],
        [-0.14, -0.49],
      ]);

    case 'W':
      return makePolygonShape([
        [-0.46, 0.52],
        [-0.22, 0.52],
        [-0.12, -0.1],
        [-0.02, 0.32],
        [0.06, 0.32],
        [0.14, -0.1],
        [0.24, 0.52],
        [0.46, 0.52],
        [0.28, -0.49],
        [0.05, -0.49],
        [0.0, -0.14],
        [-0.05, -0.49],
        [-0.28, -0.49],
      ]);

    case 'X':
      return makePolygonShape([
        [-0.41, 0.52],
        [-0.14, 0.52],
        [0.0, 0.2],
        [0.14, 0.52],
        [0.41, 0.52],
        [0.18, 0.02],
        [0.43, -0.49],
        [0.15, -0.49],
        [0.0, -0.16],
        [-0.15, -0.49],
        [-0.43, -0.49],
        [-0.18, 0.02],
      ]);

    case 'Y':
      return makePolygonShape([
        [-0.42, 0.52],
        [-0.15, 0.52],
        [0.0, 0.14],
        [0.15, 0.52],
        [0.42, 0.52],
        [0.14, -0.08],
        [0.14, -0.49],
        [-0.14, -0.49],
        [-0.14, -0.08],
      ]);

    case 'Z':
      return makePolygonShape([
        [-0.38, 0.52],
        [0.4, 0.51],
        [0.37, 0.25],
        [-0.04, -0.23],
        [0.4, -0.24],
        [0.37, -0.49],
        [-0.41, -0.49],
        [-0.37, -0.23],
        [0.04, 0.25],
        [-0.37, 0.25],
      ]);

    case "'":
      return makePolygonShape([
        [-0.14, 0.54],
        [0.18, 0.54],
        [0.14, 0.24],
        [-0.08, 0.05],
        [-0.22, 0.16],
        [-0.06, 0.3],
      ]);

    case '0': {
      const s = makePolygonShape([
        [0.0, 0.54],
        [0.32, 0.42],
        [0.42, 0.0],
        [0.32, -0.42],
        [0.0, -0.52],
        [-0.32, -0.42],
        [-0.42, 0.0],
        [-0.32, 0.42],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.14, 0.24],
          [-0.14, -0.24],
          [0.14, -0.24],
          [0.14, 0.24],
        ]),
      );
      return s;
    }

    case '1':
      return makePolygonShape([
        [-0.24, 0.34],
        [0.06, 0.53],
        [0.24, 0.53],
        [0.2, -0.26],
        [0.36, -0.26],
        [0.36, -0.49],
        [-0.32, -0.49],
        [-0.32, -0.26],
        [-0.08, -0.26],
        [-0.08, 0.22],
        [-0.24, 0.16],
      ]);

    case '2':
      return makePolygonShape([
        [-0.36, 0.36],
        [-0.06, 0.54],
        [0.28, 0.44],
        [0.42, 0.18],
        [0.26, -0.06],
        [-0.06, -0.26],
        [0.4, -0.26],
        [0.38, -0.49],
        [-0.4, -0.49],
        [-0.4, -0.26],
        [-0.04, 0.02],
        [0.14, 0.18],
        [0.04, 0.29],
        [-0.22, 0.2],
      ]);

    case '3':
      return makePolygonShape([
        [-0.34, 0.38],
        [-0.02, 0.54],
        [0.32, 0.4],
        [0.38, 0.14],
        [0.18, 0.01],
        [0.42, -0.14],
        [0.34, -0.42],
        [0.0, -0.52],
        [-0.36, -0.38],
        [-0.28, -0.16],
        [-0.02, -0.26],
        [0.14, -0.18],
        [0.06, -0.07],
        [-0.14, -0.07],
        [-0.14, 0.11],
        [0.08, 0.11],
        [0.12, 0.22],
        [-0.04, 0.3],
        [-0.26, 0.2],
      ]);

    case '4': {
      const s = makePolygonShape([
        [-0.04, 0.53],
        [0.26, 0.53],
        [0.24, -0.04],
        [0.4, -0.04],
        [0.4, -0.26],
        [0.24, -0.26],
        [0.24, -0.49],
        [-0.02, -0.49],
        [-0.02, -0.26],
        [-0.42, -0.26],
        [-0.42, -0.02],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.01, 0.24],
          [-0.18, -0.04],
          [-0.01, -0.04],
        ]),
      );
      return s;
    }

    case '5':
      return makePolygonShape([
        [-0.34, 0.53],
        [0.36, 0.51],
        [0.33, 0.27],
        [-0.1, 0.28],
        [-0.1, 0.12],
        [0.2, 0.14],
        [0.42, -0.1],
        [0.34, -0.4],
        [0.0, -0.52],
        [-0.36, -0.38],
        [-0.28, -0.15],
        [-0.02, -0.26],
        [0.14, -0.16],
        [0.1, -0.05],
        [-0.34, -0.04],
      ]);

    case '6': {
      const s = makePolygonShape([
        [0.34, 0.44],
        [-0.08, 0.53],
        [-0.38, 0.32],
        [-0.43, -0.14],
        [-0.32, -0.41],
        [0.02, -0.52],
        [0.36, -0.4],
        [0.43, -0.12],
        [0.34, 0.12],
        [0.06, 0.18],
        [-0.12, 0.12],
        [-0.05, 0.28],
        [0.26, 0.26],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.08, -0.02],
          [-0.16, -0.18],
          [-0.06, -0.32],
          [0.09, -0.31],
          [0.17, -0.17],
          [0.08, -0.03],
        ]),
      );
      return s;
    }

    case '7':
      return makePolygonShape([
        [-0.38, 0.52],
        [0.4, 0.52],
        [0.38, 0.26],
        [0.08, -0.49],
        [-0.2, -0.49],
        [0.08, 0.24],
        [-0.36, 0.24],
      ]);

    case '8': {
      const s = makePolygonShape([
        [0.0, 0.54],
        [0.34, 0.4],
        [0.36, 0.12],
        [0.22, 0.01],
        [0.4, -0.14],
        [0.34, -0.4],
        [0.0, -0.52],
        [-0.34, -0.4],
        [-0.4, -0.14],
        [-0.22, 0.01],
        [-0.36, 0.12],
        [-0.34, 0.4],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.12, 0.3],
          [-0.12, 0.11],
          [0.12, 0.11],
          [0.12, 0.3],
        ]),
      );
      s.holes.push(
        makePolygonPath([
          [-0.14, -0.09],
          [-0.14, -0.3],
          [0.14, -0.3],
          [0.14, -0.09],
        ]),
      );
      return s;
    }

    case '9': {
      const s = makePolygonShape([
        [0.36, 0.36],
        [0.1, 0.54],
        [-0.22, 0.5],
        [-0.42, 0.22],
        [-0.38, -0.06],
        [-0.12, -0.17],
        [0.1, -0.14],
        [0.02, -0.28],
        [-0.28, -0.26],
        [-0.36, -0.46],
        [0.08, -0.52],
        [0.36, -0.3],
        [0.42, 0.08],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.08, 0.32],
          [-0.17, 0.18],
          [-0.09, 0.04],
          [0.08, 0.05],
          [0.15, 0.19],
          [0.07, 0.32],
        ]),
      );
      return s;
    }

    case '-':
      return makePolygonShape([
        [-0.28, 0.12],
        [0.28, 0.12],
        [0.28, -0.12],
        [-0.28, -0.12],
      ]);

    case '_':
      return makePolygonShape([
        [-0.38, -0.26],
        [0.38, -0.26],
        [0.38, -0.49],
        [-0.38, -0.49],
      ]);

    case '.':
      return makePolygonShape([
        [-0.14, -0.22],
        [0.14, -0.22],
        [0.14, -0.48],
        [-0.14, -0.48],
      ]);

    case '/':
      return makePolygonShape([
        [0.12, 0.52],
        [0.34, 0.52],
        [-0.12, -0.49],
        [-0.34, -0.49],
      ]);

    case '?':
      return makePolygonShape([
        [-0.28, 0.44],
        [0.06, 0.55],
        [0.36, 0.4],
        [0.42, 0.14],
        [0.24, -0.06],
        [0.08, -0.14],
        [0.08, -0.22],
        [-0.16, -0.22],
        [-0.16, -0.04],
        [0.02, 0.08],
        [0.16, 0.18],
        [0.12, 0.3],
        [-0.06, 0.32],
        [-0.2, 0.22],
        [-0.34, 0.3],
      ]);

    case ':':
      return makePolygonShape([
        [-0.15, 0.34],
        [0.15, 0.34],
        [0.15, 0.08],
        [-0.15, 0.08],
      ]);

    case '!':
      return makePolygonShape([
        [-0.15, 0.54],
        [0.18, 0.54],
        [0.11, -0.18],
        [-0.11, -0.18],
      ]);

    case '+':
      return makePolygonShape([
        [-0.14, 0.38],
        [0.14, 0.38],
        [0.14, 0.13],
        [0.38, 0.13],
        [0.38, -0.13],
        [0.14, -0.13],
        [0.14, -0.38],
        [-0.14, -0.38],
        [-0.14, -0.13],
        [-0.38, -0.13],
        [-0.38, 0.13],
        [-0.14, 0.13],
      ]);

    case '%': {
      const s = makePolygonShape([
        [0.14, 0.52],
        [0.38, 0.52],
        [-0.14, -0.5],
        [-0.38, -0.5],
      ]);
      return s;
    }

    case '·':
    case '•':
      return makePolygonShape([
        [-0.16, 0.16],
        [0.16, 0.16],
        [0.16, -0.16],
        [-0.16, -0.16],
      ]);

    case ',':
      return makePolygonShape([
        [-0.1, -0.18],
        [0.16, -0.18],
        [0.12, -0.42],
        [-0.08, -0.58],
        [-0.2, -0.44],
        [-0.06, -0.34],
      ]);

    case '(':
      return makePolygonShape([
        [0.16, 0.54],
        [0.3, 0.38],
        [0.06, 0.0],
        [0.3, -0.38],
        [0.16, -0.54],
        [-0.12, -0.32],
        [-0.22, 0.0],
        [-0.12, 0.32],
      ]);

    case ')':
      return makePolygonShape([
        [-0.16, 0.54],
        [0.12, 0.32],
        [0.22, 0.0],
        [0.12, -0.32],
        [-0.16, -0.54],
        [-0.3, -0.38],
        [-0.06, 0.0],
        [-0.3, 0.38],
      ]);

    case '=':
      return makePolygonShape([
        [-0.32, 0.26],
        [0.32, 0.26],
        [0.32, 0.06],
        [-0.32, 0.06],
      ]);

    case '&': {
      const s = makePolygonShape([
        [-0.12, 0.54],
        [0.24, 0.48],
        [0.3, 0.22],
        [0.14, 0.02],
        [0.42, -0.38],
        [0.2, -0.5],
        [-0.04, -0.44],
        [-0.36, -0.44],
        [-0.42, -0.14],
        [-0.22, 0.06],
        [-0.32, 0.32],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.08, 0.32],
          [0.08, 0.3],
          [0.08, 0.14],
          [-0.08, 0.16],
        ]),
      );
      s.holes.push(
        makePolygonPath([
          [-0.18, -0.16],
          [-0.06, -0.06],
          [0.1, -0.26],
          [-0.08, -0.32],
        ]),
      );
      return s;
    }

    default:
      return makePolygonShape([
        [-0.14, 0.35],
        [0.14, 0.35],
        [0.14, -0.35],
        [-0.14, -0.35],
      ]);
  }
}

export interface Ps1WordOptions {
  letterScale?: number;
  letterDepth?: number;
  bevelThickness?: number;
  bevelSize?: number;
  spacing?: number;
  spaceWidth?: number;
  faceColor?: number;
  sideColor?: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  align?: 'left' | 'center';
}

export function createPs1WordGroup(
  text: string,
  opts: Ps1WordOptions = {},
): {
  group: THREE.Group;
  width: number;
  frontMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
} {
  const scale = opts.letterScale ?? 0.62;
  const depth = opts.letterDepth ?? 0.34;
  const bevelT = opts.bevelThickness ?? 0.055;
  const bevelS = opts.bevelSize ?? 0.045;
  const spacing = opts.spacing ?? 0.88;
  const spaceWidth = opts.spaceWidth ?? 0.48;
  const align = opts.align ?? 'left';

  const frontMat = new THREE.MeshStandardMaterial({
    color: opts.faceColor ?? 0xffe414,
    emissive: opts.emissiveColor ?? 0x5c2f00,
    emissiveIntensity: opts.emissiveIntensity ?? 0.26,
    roughness: 0.42,
    metalness: 0.08,
    flatShading: true,
  });
  patchPs1Shader(frontMat);

  const sideMat = new THREE.MeshStandardMaterial({
    color: opts.sideColor ?? 0x704104,
    emissive: 0x261000,
    emissiveIntensity: 0.2,
    roughness: 0.68,
    metalness: 0.04,
    flatShading: true,
  });
  patchPs1Shader(sideMat);

  const group = new THREE.Group();
  let cursor = 0;
  const chars = text.toUpperCase().split('');
  const entries: Array<{ ch: string; x: number; idx: number }> = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') {
      cursor += spaceWidth * scale;
      continue;
    }
    const narrow =
      ch === "'" || ch === '.'
        ? 0.45
        : ch === 'I' || ch === '1'
          ? 0.65
          : ch === '-' || ch === '/'
            ? 0.72
            : ch === 'W' || ch === 'M'
              ? 1.12
              : 1.0;
    const step = spacing * scale * narrow;
    entries.push({ ch, x: cursor + step * 0.5, idx: i });
    cursor += step;
  }

  const totalWidth = Math.max(0.1, cursor);
  const shiftX = align === 'center' ? -totalWidth * 0.5 : 0;

  for (const item of entries) {
    const shape = buildCrashLetterShape(item.ch);
    if (!shape) continue;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevelT,
      bevelSize: bevelS,
      bevelSegments: 1,
      curveSegments: 1,
    });
    geo.translate(0, 0, -depth * 0.5);
    const mesh = new THREE.Mesh(geo, [frontMat, sideMat]);
    mesh.scale.set(scale, scale * 1.1, 1);
    mesh.position.set(
      item.x + shiftX,
      Math.sin(item.idx * 0.9) * 0.028 * scale,
      0,
    );
    mesh.rotation.z = (item.idx % 2 === 0 ? 1 : -1) * 0.048;
    group.add(mesh);

    if (item.ch === '?') {
      const dotShape = makePolygonShape([
        [-0.14, -0.31],
        [0.14, -0.31],
        [0.14, -0.52],
        [-0.14, -0.52],
      ]);
      const dotGeo = new THREE.ExtrudeGeometry(dotShape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevelT,
        bevelSize: bevelS,
        bevelSegments: 1,
        curveSegments: 1,
      });
      dotGeo.translate(0, 0, -depth * 0.5);
      const dotMesh = new THREE.Mesh(dotGeo, [frontMat, sideMat]);
      mesh.add(dotMesh);
    }
  }

  return { group, width: totalWidth, frontMat, sideMat };
}

export function createPs1PointerMesh(): {
  mesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
} {
  const shape = makePolygonShape([
    [-0.34, 0.38],
    [0.44, 0.0],
    [-0.34, -0.38],
  ]);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.14);

  const frontMat = new THREE.MeshStandardMaterial({
    color: 0x36ee3c,
    emissive: 0x0f5c13,
    emissiveIntensity: 0.32,
    roughness: 0.36,
    flatShading: true,
  });
  patchPs1Shader(frontMat);

  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x0b4c0f,
    roughness: 0.68,
    flatShading: true,
  });
  patchPs1Shader(sideMat);

  const mesh = new THREE.Mesh(geo, [frontMat, sideMat]);
  return { mesh, frontMat, sideMat };
}

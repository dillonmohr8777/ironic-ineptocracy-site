/*
 * Seven portrait studies. Local coordinates are in half-heads, +Z toward
 * the visitor. No bitmap, font, browser API, rig or external model.
 */
import {
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  FrontSide,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { abs, cos, exp, max, min, PI, pow, sin, sqrt } = Math;
const tau = 2 * PI;
const sq = (x) => x * x;
const hill = (x, y) => exp(-x * x - y * y);
const mix = (a, b, t) => a + (b - a) * t;
const unit = (t) => min(1, max(0, t));
const both = [-1, 1];
const points = (n, fn) => Array.from({ length: n + 1 }, (_, k) => fn(k / n));
const vec = (...args) => new Vector3(...args);
const patina = 0x594236,
  gold = 0xe5b46b,
  brass = 0xb98b50,
  black = 0x1e2021;
const trim = 0x65635e,
  oxblood = 0xab2e20,
  ink = 0x211918;

// Width, jaw, bridge, mouth, smile, brow, tilt, cast metal palette.
// The empty ceremonial mask represents the office. It has no sitter.
const sitters = [
  [0.97, 0.91, 1.21, 0.248, 0.002, 0.021, -0.044, 0xc08d62, 0x302523, 0x283136],
  [1.06, 1.09, 1.23, 0.276, 0.027, 0.011, 0.036, 0xbb8157, 0x2a211f, 0x382928],
  [0.97, 1.04, 0.88, 0.238, -0.012, -0.027, -0.025, 0xd1ac82, 0x473831, 0x2c3033],
  [1, 1.09, 0.94, 0.237, -0.01, -0.019, 0.027, 0xc39e73, 0x736956, 0x292c30],
  [1, 1.05, 1, 0.24, 0, 0, 0, 0x705338, 0x292222, 0x24262a],
  [0.95, 0.83, 0.89, 0.241, 0.009, 0.025, -0.061, 0xdcb089, 0x382425, 0x283535],
  [0.98, 0.93, 1.15, 0.251, 0.014, 0.018, 0.047, 0xb9825b, 0x271f1b, 0x353739],
];

// A section is [height, half breadth, front, back]. Hermite interpolation
// keeps the jaw continuous through grazing light and gives a rounded skull.
function section(rows, y) {
  if (y <= rows[0][0]) return rows[0].slice(1);
  if (y >= rows.at(-1)[0]) return rows.at(-1).slice(1);
  let i = 0;
  while (rows[i + 1][0] < y) i++;
  const a = rows[max(i - 1, 0)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[min(i + 2, rows.length - 1)];
  const h = c[0] - b[0],
    t = (y - b[0]) / h;
  return [1, 2, 3].map(
    (k) =>
      mix(b[k], c[k], t * t * (3 - 2 * t)) +
      t * (1 - t) * h * (((1 - t) * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - b[k])) / (d[0] - b[0])),
  );
}

function surface(cols, rows, fn) {
  const p = [],
    faces = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i;
      p.push(...fn(i / cols, j / rows));
      if (i < cols && j < rows) faces.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  // Coincident points at each pole share their adjacent ring's normal.
  const n = geometry.getAttribute('normal');
  for (let k = 0; k < n.count; k++) {
    if (n.getX(k) || n.getY(k) || n.getZ(k)) continue;
    const adj = k < cols + 1 ? k + cols + 1 : k - cols - 1;
    n.setXYZ(k, n.getX(adj), n.getY(adj), n.getZ(adj));
  }
  return geometry;
}

// Bake modeling transforms and alloy colours into a small number of indexed
// meshes. The same vertex data works in a worker and on the main thread.
export function bust(index = 0) {
  const i = Number.isInteger(index) && sitters[index] ? index : 0;
  const [breadth, jaw, nose, mouth, smile, brow, tilt, skin, hair, cloth] = sitters[i];
  const female = i === 5,
    mask = i === 4,
    older = i === 3;
  const root = new Group();
  root.name = 'Study ' + String(i + 1).padStart(2, '0');
  const batches = [[], [], []];
  let seed = i + 9753;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let posing = true;
  const pose = new Matrix4().makeRotationFromEuler(
    new Euler(
      [0.037, -0.027, 0.051, -0.052, 0, 0.045, -0.013][i],
      [0.06, -0.1, 0.093, -0.083, 0, 0.14, -0.11][i],
      tilt,
    ),
  );
  function add(geo, tone, finish = 0) {
    if (posing) geo.applyMatrix4(pose);
    geo.deleteAttribute('uv');
    const colors = new Float32Array(geo.attributes.position.count * 3);
    const c = new Color(tone),
      p = geo.attributes.position;
    for (let k = 0; k < colors.length; k += 3) {
      let burnish = 0.959 + 0.082 * random();
      // Patina collects in the eye sockets and under the jaw. This preserves
      // their depth even when real-time shadows are disabled on a small GPU.
      if (tone === skin) {
        const j = k / 3,
          x = abs(p.getX(j)),
          y = p.getY(j),
          z = p.getZ(j);
        if (!posing) burnish *= 0.44 + 0.4 * unit(-y - 0.49);
        if (posing && z > 0.39 && !mask) {
          burnish *=
            1 - 0.27 * hill((x - 0.297) / 0.185, (y - 0.032) / 0.098) - 0.22 * hill(x / 0.183, (y + 0.441) / 0.061);
          if (i === 2 || older) burnish *= 1 - 0.186 * unit((-y - 0.516 + 0.29 * x) * 6);
        }
      }
      colors[k] = c.r * burnish;
      colors[k + 1] = c.g * burnish;
      colors[k + 2] = c.b * burnish;
    }
    geo.setAttribute('color', new BufferAttribute(colors, 3));
    batches[finish].push(geo);
  }
  function solid(g, x, y, z, tone, rx = 0, ry = 0, rz = 0, finish = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    add(g, tone, finish);
  }
  function oval(x, y, z, a, b, c, tone, rz = 0, finish = 0, n = 12) {
    solid(new SphereGeometry(1, n, max(5, Math.round(n * 0.66))).scale(a, b, c), x, y, z, tone, 0, 0, rz, finish);
  }
  function line(path, size, tone, finish = 0, n = 16, taper = 0) {
    const curve = new CatmullRomCurve3(path.map((p) => vec(...p)));
    const g = new TubeGeometry(curve, n, size, 6, false);
    if (taper) {
      const p = g.attributes.position;
      for (let j = 0; j <= n; j++) {
        const c = curve.getPointAt(j / n);
        const f = 1 - taper * pow(abs((2 * j) / n - 1), 2);
        for (let k = 7 * j; k < 7 * j + 7; k++)
          p.setXYZ(k, mix(c.x, p.getX(k), f), mix(c.y, p.getY(k), f), mix(c.z, p.getZ(k), f));
      }
      g.computeVertexNormals();
    }
    add(g, tone, finish);
  }
  function panel(path, tone, finish = 2) {
    const g = new BufferGeometry();
    const corners = path.flat(),
      triangles = [];
    for (let k = 1; k < path.length - 1; k++) triangles.push(0, k, k + 1);
    g.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
    g.setIndex(triangles);
    g.computeVertexNormals();
    add(g, tone, finish);
  }
  const head = [
    [-1.012, 0, 0.37, 0.37],
    [-0.973, 0.213, 0.59, 0.13],
    [-0.87, 0.356 * jaw, 0.68, -0.14],
    [-0.69, 0.518 * jaw, 0.67, -0.44],
    [-0.48, 0.627 * jaw, 0.683, -0.647],
    [-0.23, 0.701, 0.685, -0.792],
    [0.04, 0.707, 0.701, -0.89],
    [0.28, 0.715, 0.727, -0.937],
    [0.55, 0.69, 0.665, -0.881],
    [0.79, 0.574, 0.521, -0.737],
    [0.978, 0.352, 0.282, -0.51],
    [1.049, 0, -0.105, -0.105],
  ];
  const width = (w) => breadth * w;
  const softness = [0.69, 0.63, 0.88, 0.91, 1, 0.49, 0.79][i];
  const mouthY = (x) =>
    -0.601 +
    smile * sq(x / mouth) -
    0.007 * exp(-sq(x / 0.058)) +
    0.005 * exp(-sq((abs(x) - 0.087) / 0.061)) +
    0.003 * sin(x * 14);
  const eyeY = (x) => 0.009 + 0.037 * (abs(x) - 0.28) + tilt * x * 0.3;
  const lips = (x, y) => {
    const offset = y - mouthY(x);
    const plump = 1 + (nose - 1) * 1.66 + (female ? 0.14 : 0);
    return (
      plump *
      (0.046 * hill(x / (mouth * 0.88), (offset - 0.03 + 0.009 * exp(-sq(x / 0.039))) / 0.029) +
        0.055 * hill(x / (mouth * 0.82), (offset + 0.035) / 0.041) -
        0.022 * hill(x / (mouth * 0.9), offset / 0.017))
    );
  };
  function relief(x, y) {
    const a = abs(x),
      yEye = eyeY(x);
    if (mask) return 0.045 * hill(a / 0.5, (y + 0.36) / 0.48);
    const nw = nose * 0.098,
      lipEdge = mouthY(x);
    const noseDip = i === 2 || older ? 0.015 : female ? -0.04 : -0.018;
    let r = 0;
    // Orbits, cheek planes, glabella, temples.
    r -= 0.103 * hill((a - 0.284) / 0.202, (y - yEye) / 0.146);
    r += 0.06 * softness * hill((a - 0.235) / 0.244, (y - 0.148 - brow * (0.25 - a) * 3) / 0.084);
    r -= 0.039 * hill((a - 0.585) / 0.145, (y - 0.086) / 0.211);
    r += 0.048 * hill((a - 0.401) / 0.174, (y + 0.182) / 0.131);
    r -= 0.046 * softness * hill((a - 0.449) / 0.154, (y + 0.43) / 0.176);
    // The bridge, tip and alae all belong to the same continuous skin.
    r += (0.149 + noseDip) * hill(x / (1.1 * nw), (y + 0.162) / 0.296);
    r += (0.155 + noseDip) * hill(x / (nw * 1.21), (y + 0.328) / 0.103);
    r += 0.087 * hill((a - 0.119 * nose) / (0.073 * nose), (y + 0.37) / 0.067);
    r += 0.069 * hill(x / 0.053, (y + 0.399) / 0.059);
    r -= 0.039 * hill((a - 0.09 * nose) / 0.045, (y + 0.416) / 0.022);
    // Muzzle, philtrum, nasolabial folds and chin.
    r += 0.03 * hill(x / 0.337, (y + 0.55) / 0.211);
    r -= 0.018 * hill(x / 0.026, (y + 0.492) / 0.052);
    r -= (older ? 0.034 : 0.013) * softness * hill((a - 0.2 * nose + 0.375 * (y + 0.415)) / 0.029, (y + 0.484) / 0.147);
    r += lips(x, y);
    r -= 0.019 * hill((a - mouth) / 0.03, (y - lipEdge) / 0.032);
    r -= 0.028 * hill(x / 0.152, (y + 0.706) / 0.035);
    r += 0.042 * hill(x / 0.203, (y + 0.829) / 0.115);
    if (older || i === 2) {
      r -= 0.012 * hill((a - 0.31) / 0.131, (y + 0.094 - 0.28 * sq(a - 0.27)) / 0.012);
      r -= 0.013 * hill((a - 0.06) / 0.019, (y - 0.235) / 0.078);
      if (older) for (const h of [0.327, 0.395, 0.46]) r -= 0.009 * hill(a / 0.385, (y - h - 0.19 * x * x) / 0.009);
    }
    return r;
  }
  function front(x, y) {
    const [w, f, b] = section(head, y),
      q = max(0, 1 - sq(x / max(width(w), 1e-6)));
    return (f + b) * 0.5 + (f - b) * 0.5 * pow(q, 0.394) + relief(x, y) * min(1, 4 * q);
  }
  function cranial(a, y) {
    const [w, f, b] = section(head, y),
      x = width(w) * sin(a);
    return [x, y, w === 0 ? f : cos(a) >= 0 ? front(x, y) : (f + b) * 0.5 + (f - b) * 0.5 * cos(a)];
  }
  // Allocate most of the mesh to the face, with a lighter return at the back.
  add(
    surface(mask ? 54 : 116, mask ? 42 : 105, (u, v) => {
      const a =
        u < 0.14
          ? mix(-PI, -1.37, u / 0.14)
          : u > 0.86
            ? mix(1.37, PI, (u - 0.86) / 0.14)
            : mix(-1.37, 1.37, (u - 0.14) / 0.72);
      const y =
        v < 0.13
          ? mix(-1.012, -0.73, v / 0.13)
          : v < 0.74
            ? mix(-0.73, 0.23, (v - 0.13) / 0.61)
            : mix(0.23, 1.049, (v - 0.74) / 0.26);
      return cranial(a, y);
    }),
    skin,
  );

  if (!mask) {
    for (const side of both) {
      // A sliver of vitreous enamel under an overhanging upper lid.
      const cx = 0.29 * side,
        aperture = older ? 0.79 : female ? 1.08 : 1;
      const eye = (t, v) => {
        const q = t * 2 - 1,
          x = cx + 0.149 * q;
        const y = eyeY(x) + (1 - q * q) * aperture * mix(-0.042, 0.064, v);
        return [x, y, front(x, y) + 0.01 + 0.064 * (1 - q * q) * (1 - 0.17 * sq(2 * v - 1))];
      };
      add(surface(24, 6, eye), 0xaf926e, 1);
      const gaze = cx + (i === 5 ? -0.022 : i === 0 ? 0.012 : 0);
      const [, , z] = eye(0.5 + (gaze - cx) / 0.298, 0.5),
        y = eyeY(gaze);
      oval(
        gaze,
        y + 0.009,
        z + 0.001,
        0.055,
        0.054 * aperture,
        0.012,
        i === 2 || female ? 0x285947 : 0x453127,
        0,
        1,
        18,
      );
      oval(gaze, y + 0.012, z + 0.012, 0.029, 0.031 * aperture, 0.009, 0x1a1816, 0, 1);
      oval(gaze - 0.011, y + 0.026, z + 0.021, 0.007, 0.006, 0.005, 0xf5ddac, 0, 1, 6);
      for (const e of [0, 1]) {
        const edge = points(10, (t) => eye(t, e));
        line(edge, e === 1 ? 0.02 : 0.014, skin, 0, 24, 0.82);
        if (e === 1) {
          line(
            edge.map(([x, y, z]) => [x, y - 0.014, z + 0.014]),
            female ? 0.011 : 0.007,
            ink,
            0,
            22,
            0.95,
          );
          line(
            points(8, (t) => {
              const [x, y] = eye(t, 1),
                h = y + 0.033 + 0.008 * sin(PI * t);
              return [x, h, front(x, h) + 0.002];
            }),
            0.006,
            patina,
            0,
            18,
            0.9,
          );
        }
      }
      const isRaised = (side === -1 && (i === 0 || female)) || (side === 1 && i === 1);
      const arch = points(12, (t) => {
        const x = side * (0.105 + 0.406 * t),
          y = 0.125 + brow + sin(t * PI * 0.99) * 0.049 - 0.026 * t * t + (isRaised ? 0.034 : 0);
        return [x, y, front(x, y) + 0.009];
      });
      line(arch, female ? 0.021 : 0.03, hair, 0, 22, 0.78);
      for (let k = 1; k < 12; k++) {
        const [x, y, z] = arch[k],
          h = 0.006 + 0.009 * sin((PI * k) / 12);
        line(
          [
            [x - side * 0.012, y - h, z],
            [x + side * 0.014, y + h, z + 0.015],
          ],
          0.004,
          ink,
          0,
          3,
          0.8,
        );
      }
      // Recessed nostril, auricle and antihelix.
      line(
        points(8, (t) => {
          const x = side * nose * (0.056 + 0.086 * t),
            y = -0.425 + 0.029 * sin(PI * t * 0.83);
          return [x, y, front(x, y) + 0.004];
        }),
        0.012,
        0x4d3022,
        0,
        12,
        0.8,
      );
      const earX = width(0.706) * side;
      oval(earX, -0.162, -0.065, 0.11, 0.226, 0.144, skin, -side * 0.19, 0, 16);
      oval(earX + side * 0.075, -0.14, 0.011, 0.043, 0.122, 0.064, patina, -side * 0.28);
      line(
        points(14, (t) => {
          const a = 4.94 * t - 1.33;
          return [earX + side * (0.046 + 0.062 * cos(a)), -0.155 + 0.188 * sin(a), 0.02 - 0.064 * sin(a)];
        }),
        0.024,
        skin,
        0,
        22,
        0.54,
      );
      line(
        [
          [earX, -0.286, 0.054],
          [earX + 0.066 * side, -0.153, 0.07],
          [earX + 0.032 * side, -0.08, 0.061],
        ],
        0.02,
        skin,
        0,
        12,
        0.69,
      );
      if (female || i === 6) {
        oval(earX, -0.36, 0.028, 0.041, 0.04, 0.04, gold, 0, 1);
        if (female) {
          line(
            points(21, (t) => [
              earX + side * 0.061 * sin(t * tau),
              -0.467 + 0.106 * cos(t * tau),
              0.04 + 0.052 * sin(t * tau),
            ]),
            0.011,
            brass,
            1,
            27,
          );
          oval(earX, -0.583, 0.036, 0.034, 0.055, 0.034, oxblood, 0, 1);
        }
      }
    }
    line(
      points(30, (t) => {
        const x = mouth * (2 * t - 1),
          y = mouthY(x);
        return [x, y, front(x, y) + 0.009];
      }),
      0.009,
      ink,
      0,
      42,
      0.55,
    );
    {
      add(
        surface(46, 7, (u, v) => {
          const q = u * 2 - 1,
            x = mouth * q;
          const y = mouthY(x) + (1 - q * q) * mix(-0.068, 0.062 - 0.019 * exp(-sq(x / 0.04)), v);
          return [x, y, front(x, y) + 0.003];
        }),
        female ? 0xa6533d : new Color(skin).lerp(new Color(0x7c422b), 0.28),
      );
    }
  } else {
    // A faceless office, sealed with three overlapping strips of black enamel.
    for (let k = 0; k < 3; k++) {
      const yc = 0.297 - 0.312 * k;
      const point = (u, v) => {
        const a = (2 * u - 1) * 1.51;
        return [0.749 * sin(a), yc + 0.116 * (2 * v - 1) + 0.03 * sin(a * 3), 0.795 * cos(a) - 0.04];
      };
      add(surface(42, 6, point), k === 1 ? 0x822619 : black, 1);
      for (const edge of [0, 1])
        line(
          points(26, (t) => point(t, edge)),
          0.01,
          brass,
          1,
          32,
        );
      for (const side of [0, 1]) {
        // Turn the plates inward where their hinges meet the head.
        add(
          surface(1, 3, (u, v) => {
            const [x, y, z] = point(side, v);
            return [x * (0.84 + 0.16 * u), y, z];
          }),
          brass,
          2,
        );
        oval(...point(side ? 0.892 : 0.108, 0.5), 0.027, 0.027, 0.027, gold, 0, 1);
      }
    }
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 0.058;
      line(
        points(4, (t) => [x, -0.805 + 0.208 * t, front(x, -0.805 + 0.208 * t) + 0.004]),
        0.008,
        brass,
        1,
        6,
      );
    }
  }

  // Hair grows from an explicit cap so the silhouettes hold up at the back.
  const baseLine = (a) => {
    const c = cos(a),
      s = sin(a),
      base = mix(-0.563, 0.628, unit(c * 0.69 + 0.459));
    return (
      base -
      0.114 * exp(-sq((abs(a) - 1.29) / 0.14)) +
      (older ? 0.17 * abs(s) : female ? 0.103 * s : i === 1 ? -0.092 : 0.043 * cos(a * 3))
    );
  };
  function cap(a, v) {
    const h = baseLine(a),
      y = mix(h, 1.049, sin(v * PI * 0.5));
    const [x, , z] = cranial(a, y);
    const volume = [0.038, 0.023, 0.067, 0.108, 0, 0.119, 0.07][i];
    const wave = i === 1 ? 0.011 * sin(53 * v + 1.46 * cos(a * 4) + 0.16 * sin(21 * a)) * sin(v * PI) : 0;
    const puff = 1 + volume * (0.4 + 0.6 * sin(v * PI)) + 0.017 * sin(a * 29 + v * 5) * sin(v * PI) + wave;
    return [
      x * puff,
      y + (0.024 + volume) * v + 0.021 * max(0, cos(a)) * (1 - v) + wave * v,
      (z + 0.121) * puff - 0.121 + 0.024 * cos(a) * (1 - v),
    ];
  }
  if (!mask) {
    add(
      surface(72, i === 1 ? 55 : 24, (u, v) => cap((u - 0.5) * tau, v)),
      hair,
    );
    // Return the edge of the cap to the scalp, even at grazing angles.
    add(
      surface(72, 1, (u, v) => {
        const a = (u - 0.5) * tau,
          [x, y, z] = cap(a, 0);
        return [x * (0.87 + 0.13 * v), y, (z + 0.11) * (0.87 + 0.13 * v) - 0.11];
      }),
      hair,
      2,
    );
    if (i === 0 || i === 6) {
      // A close fade under hand-placed coils. Dre's longer twists fall forward.
      const count = i === 0 ? 159 : 77;
      for (let k = 0; k < count; k++) {
        const a = ((k * 2.39996323) % tau) - PI + 0.052 * (random() - 0.5),
          v = unit(1 - sqrt((k + 0.45) / count) + 0.047 * (random() - 0.5));
        const [x, y, z] = cap(a, v),
          r = (i === 0 ? 0.092 : 0.14) * (0.78 + 0.38 * random());
        oval(x, y, z, r * 1.03, r * 0.96, r, hair, 0, 0, 7);
        if (i === 0) continue;
        const len = 0.23 + random() * 0.23;
        const sx = sin(a),
          cz = cos(a),
          twist = 0.037 * random();
        line(
          points(8, (t) => [
            x + sx * len * t * 0.57 + 0.04 * sin(t * 8 + a),
            y + len * (0.93 * sin(t * 2.7) - t * 0.5) + twist,
            z + cz * len * t * 0.63 + 0.031 * cos(t * 8 + a),
          ]),
          0.056 + 0.025 * random(),
          k % 3 === 0 ? 0x42302b : hair,
          0,
          11,
          0.54,
        );
      }
    } else if (i === 1) {
      // Shallow waves cut into the cap, finished with a neat hairline.
      line(
        points(36, (t) => cap((t - 0.5) * PI, 0)),
        0.013,
        hair,
        0,
        38,
        0.6,
      );
    } else if (female) {
      oval(0, 0.142, -0.931, 0.535, 0.569, 0.366, hair, 0.09, 0, 24);
      for (const side of both)
        for (let k = 0; k < 15; k++) {
          const slide = k / 14;
          const start = cap(0.21 + side * slide * 1.16, 0);
          const mid = cap(0.11 + side * mix(0.43, 1.47, slide), 0.545 - 0.373 * slide);
          const behind = cap(side * 1.96, 0.57 - 0.38 * slide);
          line(
            [
              start,
              mid,
              behind,
              [side * 0.442, 0.159 - 0.288 * slide, -0.937],
              [side * 0.236, 0.11 - 0.344 * slide, -1.206],
              [0, 0.095, -1.245],
            ],
            0.081,
            k % 4 === 0 ? 0x543a31 : hair,
            0,
            25,
            0.7,
          );
          line(
            points(22, (t) => {
              const a = t * PI,
                phase = k * 0.212;
              return [side * 0.507 * cos(a), 0.14 + 0.565 * sin(a) * cos(phase), -0.922 - 0.357 * sin(a) * sin(phase)];
            }),
            0.031,
            hair,
            0,
            18,
            0.5,
          );
        }
    } else {
      for (let k = 0; k < 36; k++) {
        const f = k / 35,
          a = mix(-1.42, 1.42, f),
          left = a < -0.58;
        const sweep = (left ? -0.38 : 0.44) * (older ? 0.77 : 1);
        const p0 = cap(a, 0),
          p1 = cap(a + sweep * 0.3, 0.23),
          p2 = cap(a + sweep, 0.53);
        const rear = cap((a < 0 ? -PI : PI) - a, 0.49);
        const end = cap((a < 0 ? -PI : PI) - a, 0.04);
        const start = [p0[0] * 0.93, p0[1] - 0.014, p0[2] * 0.934];
        line(
          [
            start,
            p0,
            p1,
            [p2[0], p2[1] + (left ? 0.036 : 0.094), p2[2]],
            [0.587 * sin(a), 1.105 - 0.386 * sq(sin(a)), -0.244],
            rear,
            end,
          ],
          0.052,
          k % 5 === 0 ? (older ? 0x9d8665 : 0x5f5041) : hair,
          0,
          27,
          0.87,
        );
      }
    }
  }

  if (i === 0) {
    // Solid, slightly bevelled spectacles with a narrow saddle bridge.
    for (const s of both) {
      const loop = points(36, (t) => {
        const a = t * tau,
          x = 0.31 + 0.242 * Math.sign(cos(a)) * pow(abs(cos(a)), 0.78);
        const y = 0.011 + 0.185 * Math.sign(sin(a)) * pow(abs(sin(a)), 0.76) + 0.038 * (x - 0.31);
        return [s * x, y, 0.835 - 0.32 * x * x];
      });
      line(loop, 0.023, black, 1, 48);
      line(
        [
          [s * 0.55, 0.061, 0.735],
          [s * 0.675, 0.078, 0.537],
          [s * 0.718, 0.062, 0.232],
          [s * 0.748, 0.056, -0.065],
          [s * 0.733, -0.062, -0.189],
        ],
        0.018,
        black,
        1,
      );
      oval(s * 0.55, 0.061, 0.749, 0.025, 0.018, 0.023, gold, 0, 1);
    }
    line(
      [
        [-0.087, 0.055, 0.834],
        [0, 0.083, 0.868],
        [0.087, 0.055, 0.834],
      ],
      0.021,
      black,
      1,
    );
  }
  if (i === 6) {
    // Curved headset band and knurled brass ear cups.
    for (const s of both) {
      const cap = new CylinderGeometry(0.227, 0.249, 0.213, 28).rotateZ(PI / 2);
      solid(cap, s * 0.843, -0.119, -0.061, black);
      for (const [r, x, tone] of [
        [0.197, 0.956, brass],
        [0.184, 0.977, cloth],
        [0.127, 0.995, black],
        [0.081, 1.004, brass],
      ]) {
        solid(new CylinderGeometry(r, r, 0.029, 22).rotateZ(PI / 2), s * x, -0.119, -0.061, tone, 0, 0, 0, 1);
      }
      for (let k = 0; k < 16; k++) {
        const a = (tau * k) / 16;
        oval(s * 0.997, -0.119 + 0.151 * cos(a), -0.061 + 0.151 * sin(a), 0.012, 0.011, 0.011, brass, 0, 1, 6);
      }
    }
    for (const dz of [-0.101, 0.101]) {
      line(
        points(40, (q) => [0.914 * cos(PI * q), -0.017 + 1.295 * sin(PI * q), dz - 0.031]),
        0.041,
        black,
        0,
        42,
      );
    }
  }

  posing = false;
  const bodySize = [0.928, 1.037, 1.008, 0.981, 1, 0.907, 0.948][i];
  const neckSize = [0.901, 1.14, 1, 1.043, 1.06, 0.823, 0.92][i];
  const neck = [
    [-1.684, 0.661, 0.569, -0.668],
    [-1.42, 0.551, 0.454, -0.587],
    [-1.13, 0.423, 0.324, -0.565],
    [-0.819, 0.394, 0.32, -0.643],
    [-0.43, 0.489, 0.26, -0.728],
  ];
  function lathe(shape, scale, tone) {
    add(
      surface(50, 27, (u, v) => {
        const y = mix(shape[0][0], shape.at(-1)[0], v),
          [w, f, b] = section(shape, y);
        return [w * scale * sin(u * tau), y, 0.5 * (f + b + (f - b) * cos(u * tau))];
      }),
      tone,
    );
  }
  lathe(neck, neckSize, skin);
  const body = [
    [-2.461, 1.228, 0.693, -0.773],
    [-2.32, 1.504, 0.737, -0.809],
    [-2.054, 1.692, 0.734, -0.846],
    [-1.796, 1.593, 0.685, -0.81],
    [-1.628, 1.308, 0.618, -0.771],
    [-1.412, 0.786, 0.492, -0.673],
    [-1.272, 0.51, 0.402, -0.628],
  ];
  lathe(body, bodySize, cloth);
  // Seal the neckline and sweep a wraparound stand collar onto the chest.
  const dress = ![1, 6].includes(i);
  const bandColor = dress ? 0xcfb893 : cloth;
  const rim = (a, v) => {
    const c = cos(a),
      s = sin(a),
      drop = (c + 1) * 0.5;
    const top = -1.086 - 0.201 * drop * drop;
    const y = mix(-1.405, top, v),
      r = mix(0.641, 0.465 * neckSize, v);
    return [s * r, y, -0.074 + c * mix(0.645, 0.546, v)];
  };
  add(
    surface(56, 4, (u, v) => rim(tau * u, v)),
    bandColor,
    2,
  );
  add(
    surface(56, 1, (u, v) => {
      const [x, y, z] = rim(tau * u, 1),
        r = mix(0.5, 1, v);
      return [x * r, y - 0.08 * (1 - v), z * r];
    }),
    bandColor,
    2,
  );
  if (i === 2) {
    const coat = (u, v) => {
      const a = mix(0.926, tau - 0.926, u),
        c = cos(a);
      return [sin(a) * mix(0.893, 0.753, v), mix(-1.581, -0.874, v) - 0.076 * c, -0.103 + c * mix(0.641, 0.734, v)];
    };
    add(surface(48, 6, coat), 0x424641, 2);
    line(
      points(36, (t) => coat(t, 1)),
      0.023,
      trim,
      0,
      38,
    );
    for (const side of [0, 1]) {
      const top = coat(side, 1),
        foot = coat(side, 0);
      const fold = [side ? -0.434 : 0.434, -1.593, 0.682];
      panel([top, foot, fold], 0x424641);
      line([top, fold], 0.014, trim, 0, 9, 0.29);
    }
  }
  if (i === 6) oval(0, -1.786, 0.602, 0.202, 0.191, 0.181, cloth);
  if (i === 6 || female)
    oval(0, -1.139, -0.649, 0.197, i === 6 ? 0.197 : 0.102, i === 6 ? 0.213 : 0.101, i === 6 ? cloth : oxblood);
  if (i === 1) oval(0, -1.547, 0.584, 0.134, 0.111, 0.102, black);
  const chest = (x, y, raise = 0.019) => {
    const [w, f, b] = section(body, y);
    return [x, y, (f + b + (f - b) * sqrt(max(0, 1 - sq(x / (w * bodySize))))) * 0.5 + raise];
  };
  function fabric(points, tone, raise = 0.03) {
    // Subdivide the two long edges so lapels hug the rounded chest.
    const [tl, tr, br, bl] = points;
    add(
      surface(7, 20, (u, v) => {
        const p = (k) => mix(mix(bl[k], br[k], u), mix(tl[k], tr[k], u), v);
        return chest(p(0), p(1), raise + 0.016 * sin(PI * u));
      }),
      tone,
      2,
    );
  }
  function piping(path, color, r = 0.011, h = 0.065) {
    line(
      path.map(([x, y]) => chest(x, y, h)),
      r,
      color,
      1,
      15,
      0.24,
    );
  }
  for (const side of both) {
    const s = side;
    // Shoulder seams, cut at a different angle for each coat.
    piping(
      [
        [s * 1.157, -1.685],
        [s * 1.243, -1.802],
        [s * 1.324, -2.031],
        [s * 1.302, -2.295],
      ],
      trim,
      0.009,
      0.025,
    );
    if (i === 6 || i === 1) {
      const hood = i === 6;
      const path = hood
        ? [
            [0, -1.81, 0.607],
            [s * 0.562, -1.546, 0.41],
            [s * 0.724, -1.204, -0.09],
            [s * 0.529, -1.108, -0.527],
            [0, -1.137, -0.657],
          ]
        : [
            [0, -1.571, 0.569],
            [s * 0.397, -1.398, 0.439],
            [s * 0.55, -1.243, -0.031],
            [s * 0.412, -1.217, -0.537],
            [0, -1.212, -0.652],
          ];
      line(path, hood ? 0.216 : 0.107, hood ? cloth : black, 0, 27, 0.12);
      if (hood) {
        line(
          [
            [s * 0.305, -1.656, 0.689],
            [s * 0.25, -1.914, 0.836],
            [s * 0.281, -2.305, 0.784],
          ],
          0.019,
          brass,
        );
        oval(s * 0.281, -2.301, 0.784, 0.028, 0.071, 0.03, gold, 0, 1);
      } else {
        for (const h of [0, 0.065])
          line(
            path.map(([x, y, z]) => [x * 1.08, y - h, z + 0.084]),
            0.015,
            h ? gold : oxblood,
            1,
            22,
          );
        fabric(
          [
            [s * 0.774, -1.437],
            [s * 0.868, -1.46],
            [s * 1.421, -2.058],
            [s * 1.328, -2.02],
          ],
          brass,
        );
        fabric(
          [
            [s * 0.922, -1.495],
            [s * 1.018, -1.54],
            [s * 1.565, -2.016],
            [s * 1.484, -2.013],
          ],
          oxblood,
        );
      }
    } else if (i === 0) {
      // Point collar over the ribbed V of a pullover.
      fabric(
        [
          [0, -1.318],
          [s * 0.428, -1.33],
          [s * 0.074, -1.893],
          [0, -1.919],
        ],
        0xcab697,
        0.057,
      );
      fabric(
        [
          [s * 0.054, -1.389],
          [s * 0.377, -1.22],
          [s * 0.462, -1.42],
          [s * 0.226, -1.647],
        ],
        0xead0a4,
        0.093,
      );
      line(
        [
          [0, -1.934, 0.77],
          [s * 0.316, -1.724, 0.726],
          [s * 0.568, -1.373, 0.394],
          [s * 0.561, -1.185, -0.182],
          [0, -1.154, -0.68],
        ],
        0.061,
        cloth,
        0,
        21,
      );
      piping(
        [
          [0, -2.033],
          [s * 0.329, -1.806],
          [s * 0.598, -1.526],
        ],
        brass,
        0.012,
        0.068,
      );
      for (let k = 0; k < 9; k++) {
        const x = 0.035 + 0.048 * k;
        piping(
          [
            [s * x, -2.104 + 0.824 * x],
            [s * x, -2.045 + 0.824 * x],
          ],
          trim,
          0.006,
          0.029,
        );
      }
    } else {
      const cut = female ? 0.688 : 0.792;
      fabric(
        [
          [0, -1.284],
          [s * 0.45, -1.407],
          [s * 0.028, -2.357],
          [0, -2.363],
        ],
        0xd2b791,
        0.055,
      );
      fabric(
        [
          [s * cut, -1.476],
          [s * 1.032, -1.592],
          [s * 0.074, -2.462],
          [s * 0.007, -2.416],
        ],
        i === 2 ? 0x444744 : cloth,
        0.089,
      );
      fabric(
        [
          [s * 0.51, -1.298],
          [s * 0.938, -1.601],
          [s * 0.657, -1.818],
          [s * 0.384, -1.657],
        ],
        i === 2 ? 0x484b46 : 0x42403a,
        0.096,
      );
      piping(
        [
          [s * 0.518, -1.312],
          [s * 0.382, -1.686],
          [s * 0.187, -2.099],
          [s * 0.03, -2.448],
        ],
        i === 4 ? brass : trim,
        0.011,
        0.121,
      );
      fabric(
        [
          [s * 0.042, -1.391],
          [s * 0.369, -1.229],
          [s * 0.446, -1.408],
          [s * 0.233, -1.661],
        ],
        0xead0a4,
        0.096,
      );
    }
  }
  if ([0, 2, 3, 4].includes(i)) {
    const silk = i === 2 ? black : i === 3 ? 0x4d3530 : oxblood;
    const tip = i === 0 ? -1.852 : -2.386;
    fabric(
      [
        [-0.068, -1.501],
        [0.068, -1.501],
        [0.123, tip],
        [-0.123, tip],
      ],
      silk,
      0.089,
    );
    fabric(
      [
        [-0.121, -1.378],
        [0.121, -1.378],
        [0.068, -1.61],
        [-0.068, -1.61],
      ],
      silk,
      0.126,
    );
    if (older) solid(new BoxGeometry(0.208, 0.032, 0.026), 0.018, -1.953, 0.836, brass, 0, 0, 0.011, 1);
    if (i === 4) {
      for (const s of both)
        for (let k = 0; k < 8; k++) {
          const x = s * (0.799 - 0.071 * k),
            y = -1.715 - 0.089 * k;
          oval(...chest(x, y, 0.164), 0.033, 0.09, 0.018, brass, -s * (0.66 + 0.137 * (k % 2)), 1, 8);
        }
    }
    if (i === 2 || older) {
      fabric(
        [
          [0.537, -2.073],
          [1.075, -1.997],
          [1.064, -2.07],
          [0.517, -2.155],
        ],
        0x3c4040,
        0.051,
      );
      piping(
        [
          [0.533, -2.076],
          [0.842, -2.033],
          [1.072, -2],
        ],
        trim,
        0.006,
        0.08,
      );
      if (older)
        panel([chest(0.628, -2.052, 0.083), chest(0.827, -1.949, 0.081), chest(1.048, -1.987, 0.082)], 0xe2cdad);
      for (const [r, tone, d] of [
        [0.091, brass, 0.136],
        [0.065, black, 0.15],
        [0.035, gold, 0.16],
      ]) {
        oval(...chest(0.638, -1.711, d), r, r, 0.024, tone, 0, 1);
      }
    }
  }
  if (female) {
    for (const s of both) {
      line(
        [
          [0, -1.437, 0.641],
          [s * 0.379, -1.323, 0.491],
          [s * 0.462, -1.148, -0.143],
          [s * 0.339, -1.116, -0.517],
          [0, -1.107, -0.61],
        ],
        0.104,
        oxblood,
        0,
        22,
      );
    }
    fabric(
      [
        [-0.231, -1.373],
        [-0.052, -1.454],
        [0.428, -2.185],
        [0.154, -2.101],
      ],
      oxblood,
      0.148,
    );
    fabric(
      [
        [-0.087, -1.459],
        [0.041, -1.448],
        [-0.442, -1.906],
        [-0.574, -1.835],
      ],
      0x7f2921,
      0.133,
    );
    oval(-0.109, -1.445, 0.693, 0.149, 0.125, 0.093, brass, 0.3, 1);
    oval(-0.109, -1.445, 0.747, 0.118, 0.094, 0.061, oxblood, 0.3, 1);
  }

  // Inlaid reveal and seven distinct index cuts in the oval base.
  for (const [y, a, b, h, tone] of [
    [-2.566, 1.359, 0.836, 0.123, black],
    [-2.496, 1.323, 0.813, 0.032, brass],
    [-2.46, 1.289, 0.795, 0.055, cloth],
  ]) {
    solid(new CylinderGeometry(a, a, h, 56).scale(1, 1, b / a), 0, y, 0, tone, 0, 0, 0, 1);
  }
  for (let k = 0; k <= i; k++) {
    solid(new BoxGeometry(0.023, 0.074, 0.024), 0.076 * (k - i / 2), -2.562, 0.836, gold, 0, 0, -0.23, 1);
  }
  for (const [finish, parts] of batches.entries()) {
    if (parts.length === 0) continue;
    const geometry = mergeGeometries(parts);
    const mesh = new Mesh(
      geometry,
      new MeshStandardMaterial({
        vertexColors: true,
        metalness: [0.29, 0.56, 0.19][finish],
        roughness: [0.59, 0.36, 0.72][finish],
        side: finish === 2 ? DoubleSide : FrontSide,
      }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const bounds = new Box3().setFromObject(root),
    center = bounds.getCenter(vec()),
    scale = 4 / bounds.getSize(vec()).y;
  for (const mesh of root.children) {
    mesh.geometry.translate(-center.x, -center.y, -center.z).scale(scale, scale, scale);
    mesh.geometry.computeBoundingSphere();
  }
  return root;
}

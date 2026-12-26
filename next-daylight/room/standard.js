// The Bleeding Standard. UVs, hanging pigment and the selvedge all follow the
// same moving mesh. Source artwork is computed here, including in a worker.
import * as THREE from 'three';

const { sin, cos, PI, min, max } = Math;
const TAU = 2 * PI;
const dye = [
  // material coordinate, pendant length, radius at hem
  [0.052, 0.26, 0.021],
  [0.138, 0.53, 0.052],
  [0.179, 0.18, 0.015],
  [0.263, 0.86, 0.081],
  [0.279, 0.32, 0.019],
  [0.351, 0.13, 0.015],
  [0.446, 0.48, 0.037],
  [0.564, 1.02, 0.102],
  [0.582, 0.47, 0.024],
  [0.607, 0.17, 0.012],
  [0.681, 0.25, 0.018],
  [0.765, 0.66, 0.059],
  [0.783, 0.17, 0.013],
  [0.893, 0.42, 0.046],
  [0.938, 0.15, 0.015],
];

function threadRandom() {
  let state = 1709;
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
}

// One mipmapped linen print. No procedural high frequencies in the fragment
// shader, so the warp and weft recede with distance instead of scintillating.
function linen() {
  const width = 1536,
    height = 832,
    canton = 614,
    band = height / 13;
  const bytes = new Uint8ClampedArray(width * height * 4);
  const rand = threadRandom();
  const warp = Float32Array.from({ length: width }, (_, i) => rand() * 9 + (i % 3 === 0 ? 5 : -3));
  const nap = new Float32Array(width);
  for (const [u, len, r] of dye) {
    const x = Math.round(u * width);
    for (let j = -30; j <= 30; j++) {
      const wick = Math.exp(-Math.abs(j) / (min(r, 0.052) * 196));
      nap[x + j] = min(len, 0.76) * band * 1.51 * wick * (0.72 + 0.44 * rand());
    }
  }
  const red = [186, 24, 30],
    blue = [19, 36, 63],
    flax = [248, 239, 215];
  for (let y = 0; y < height; y++) {
    const weft = rand() * 10 + (y % 3 === 0 ? 3 : -5),
      stripe = Math.floor(y / band);
    for (let x = 0; x < width; x++) {
      const thread =
        x < 26
          ? flax
          : x < canton && stripe < 7
            ? blue
            : stripe % 2 === 0 || y % band < (nap[x] * stripe) / 13
              ? red
              : flax;
      const hem = x === 25 || x === 28 || x === width - 23 || x === width - 15 || x === width - 7;
      const seam = y % band === 1 || y % band === band - 2;
      const grain = warp[x] + weft + (rand() - 0.5) * 21 + (((x + y) % 2) * 8 - 13);
      const tone =
        grain + (hem ? (y % 6 < 4 ? 54 : -45) : seam && x >= 26 && thread !== blue ? -22 : 0);
      const p = 4 * (y * width + x);
      bytes[p] = thread[0] + tone;
      bytes[p + 1] = thread[1] + tone;
      bytes[p + 2] = thread[2] + tone;
      bytes[p + 3] = 255;
    }
  }
  // Nine alternating rows, six or five embroidered stars. Use the radial
  // equation of one point, folded about each of the five symmetry axes.
  const radius = height * 0.0295,
    half = PI / 5,
    cut = radius * 0.398;
  for (let row = 0; row < 9; row++) {
    for (let j = 0; j < 6 - (row % 2); j++) {
      const cx = 26 + ((canton - 26) * (j + 0.5 + (row % 2) * 0.5)) / 6,
        cy = ((row + 1) * 7 * band) / 10;
      for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
        for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
          const a = Math.abs(((Math.atan2(x - cx, cy - y) + TAU + half) % (2 * half)) - half);
          const distance = (radius * cut * sin(half)) / (cut * sin(half - a) + radius * sin(a));
          const fill = min(1, max(0, distance + 0.5 - Math.hypot(x - cx, y - cy)));
          if (!fill) continue;
          const p = 4 * (y * width + x);
          for (let k = 0; k < 3; k++) bytes[p + k] += fill * (flax[k] - blue[k]);
        }
      }
    }
  }
  const texture = new THREE.DataTexture(new Uint8Array(bytes.buffer), width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Dynamic surfaces keep their topology and GPU allocations for their lifetime.
function surface(group, name, count, indices, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  geometry.setAttribute('position', position);
  geometry.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4.25);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return {
    geometry,
    material,
    position,
    refresh() {
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}

function ribbons(group, compact) {
  const nx = compact ? 48 : 128,
    ny = compact ? 4 : 52,
    n = nx + 1,
    stride = n * (ny + 1);
  const layers = compact ? 3 : 1,
    count = stride * layers;
  const indices = [],
    uv = new Float32Array(count * 2);
  for (let layer = 0; layer < layers; layer++) {
    for (let y = 0; y <= ny; y++)
      for (let x = 0; x <= nx; x++) {
        const i = layer * stride + y * n + x;
        uv[i * 2] = x / nx;
        uv[i * 2 + 1] = y / ny;
        if (x < nx && y < ny) indices.push(i, i + n, i + 1, i + 1, i + n, i + n + 1);
      }
  }
  const map = compact ? null : linen();
  const cloth = surface(
    group,
    'Linen',
    count,
    indices,
    new THREE.MeshStandardMaterial({
      color: compact ? 0xf03b28 : 0xffffff,
      map,
      emissive: compact ? 0x5c0901 : 0x060303,
      side: THREE.DoubleSide,
      roughness: compact ? 0.56 : 0.88,
      vertexColors: true,
    }),
  );
  cloth.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  cloth.geometry.setAttribute('color', colors);
  const p = cloth.position.array;
  const wave = new Float32Array(n);
  function flag(t, wind) {
    const gust = 0.91 + 0.12 * wind + 0.052 * sin(0.78 * t);
    for (let j = 0; j <= ny; j++) {
      const v = j / ny,
        row = j * n;
      let along = 0,
        lift = 0;
      const edge = sin(v * PI),
        corner = sin(v * 9 - 0.9 * t),
        billow = sin(v * 3.2 + 0.5 * t);
      // Integrate a travelling tangent angle along each horizontal yarn.
      // Tangents become steeper at crests, shortening their projected span.
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          free = u * u * u;
        const a = 12.1 * u + 1.69 * v + 0.54 * sin(3.75 * v + 5 * u) - 1.04 * t + 0.45;
        const b = 24.2 * u + 2.63 * v - 0.81 * t + 1.28 * sin(4.6 * u + 2 * v);
        const c = 37 * u - 5.8 * v + 1.65 * sin(8 * u + 6 * v) - 1.42 * t;
        const bend = min(1, 7 * u) * (0.59 + 0.41 * u) * gust;
        const angle = bend * (0.98 * cos(a) + 0.31 * cos(b) + 0.16 * cos(c) + 0.24 * free * corner);
        if (i) {
          along += cos(angle);
          lift += sin(angle);
        }
        const k = 3 * (row + i);
        p[k] = along;
        p[k + 2] = lift * (6.4 / nx) - v * 0.14 + 0.14 * free * corner;
        wave[i] = bend * (0.18 * sin(a) + 0.064 * sin(b) + 0.035 * sin(c));
      }
      const span = (5.57 + 0.045 * billow + 0.056 * corner + 0.04 * sin(0.75 * t)) / along;
      const origin = -2.97 - 0.028 * edge + 0.064 * v;
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          free = u * u * u,
          k = 3 * (row + i);
        const tooth = i === nx ? 0.013 * sin(53 * j) + 0.012 * sin(17 * j) : 0;
        p[k] = origin + p[k] * span + tooth;
        p[k + 1] =
          0.317 +
          (0.5 - v) * 3 -
          0.18 * sin(u * PI) +
          0.026 * u +
          wave[i] * (0.78 + 0.22 * v) +
          free * (0.07 * corner + 0.05 * billow + 0.09 * (v - 0.5));
        const shade = 0.85 + min(0.15, max(-0.25, 0.32 * p[k + 2] + 0.045));
        colors.setXYZ(row + i, shade, shade, shade);
      }
    }
  }

  // The three original chevrons become separate ribbons in the same wind.
  function mark(t, wind) {
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          a = TAU * (1.16 * u - 0.095) - 0.16 * sin(t * 1.18 + layer * 0.1);
        const ridge = sin(a),
          y = 0.25 + 1.18 * (1 - layer) + (0.33 + 0.06 * wind) * ridge;
        const z = 0.62 * cos(a) + 0.065 * layer,
          shade = 0.8 + 0.19 * cos(a - 0.7);
        for (let j = 0; j <= ny; j++) {
          const v = j / ny,
            k = layer * stride + j * n + i;
          cloth.position.setXYZ(k, 5.72 * (u - 0.5) + 0.074 * v, y + (0.5 - v) * 0.68, z - 0.095 * v);
          colors.setXYZ(k, shade, shade, shade);
        }
      }
    }
  }
  const hem = (layers - 1) * stride + ny * n;
  return {
    map,
    update(t, w) {
      if (compact) mark(t, w);
      else flag(t, w);
      colors.needsUpdate = true;
      cloth.refresh();
    },
    bottom(u, out) {
      const f = u * nx,
        i = Math.min(nx - 1, Math.floor(f)),
        alpha = f - i;
      const k = (hem + i) * 3;
      out.set(
        p[k] + alpha * (p[k + 3] - p[k]),
        p[k + 1] + alpha * (p[k + 4] - p[k + 1]),
        p[k + 2] + alpha * (p[k + 5] - p[k + 2]),
      );
    },
    right(v, out) {
      const f = v * ny,
        i = Math.min(ny - 1, Math.floor(f)),
        alpha = f - i;
      const k = (i * n + nx) * 3,
        step = 3 * n;
      out.set(
        p[k] + alpha * (p[k + step] - p[k]),
        p[k + 1] + alpha * (p[k + step + 1] - p[k + 1]),
        p[k + 2] + alpha * (p[k + step + 2] - p[k + 2]),
      );
    },
  };
}

// Frayed warp threads follow the loose edge, merging into one draw call.
function fringe(group, cloth) {
  const rand = threadRandom(),
    count = 186,
    indices = [],
    uv = [],
    fibers = [];
  const n = 4;
  for (let i = 0; i < count; i++) {
    const v = (i + rand()) / count;
    fibers.push({
      v,
      len: 0.019 + 0.139 * rand() ** 2,
      phase: TAU * rand(),
      radius: 0.0015 + 0.004 * rand(),
    });
    for (let j = 0; j <= n; j++) {
      const k = 2 * (i * (n + 1) + j);
      uv.push(0.976, v, 0.976, v);
      if (j < n) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const mesh = surface(
    group,
    'Loose yarn',
    uv.length / 2,
    indices,
    new THREE.MeshStandardMaterial({
      map: cloth.map,
      side: THREE.DoubleSide,
      roughness: 1,
    }),
  );
  mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const root = new THREE.Vector3();
  return function update(t, wind) {
    let k = 0;
    for (const { v, len, phase, radius } of fibers) {
      cloth.right(v, root);
      const stray = 0.46 * sin(phase + 1.84 * t),
        gust = sin(t + v * 16);
      for (let j = 0; j <= n; j++) {
        const d = j / n,
          w = radius * (1 - 0.92 * d);
        const x = root.x + d * len * (0.8 + wind * 0.16) - 0.009;
        const y = root.y + d * d * len * (stray + 0.24 * gust - 0.2);
        const z = root.z + d * len * gust;
        mesh.position.setXYZ(k++, x, y + w, z);
        mesh.position.setXYZ(k++, x, y - w, z);
      }
    }
    mesh.refresh();
  };
}

function pigment(group, cloth, compact) {
  const streams = (compact ? [[0.715, 0.69, 0.26]] : dye).map(([u, length, r], i) => ({
    u,
    length,
    r,
    period: 2.6 + ((i * 1.7) % 2.3),
    offset: (i * 0.73) % 3.5,
    shed: !compact && length > 0.36,
    launch: new THREE.Vector3(),
    cycle: -1,
  }));
  const sides = compact ? 14 : 10;
  const indices = [],
    circle = [];
  for (let i = 0; i < sides; i++) circle.push([cos((TAU * i) / sides), sin((TAU * i) / sides)]);
  // Tubes end in tiny closed tips. The extra rings isolate the bead from the
  // long taper so it can swell and pinch off without stretching the neck.
  const taper = [
    0, 0.03, 0.08, 0.14, 0.23, 0.34, 0.49, 0.63, 0.76, 0.84, 0.9, 0.925, 0.95, 0.97, 0.984, 0.996, 1,
  ];
  const bead = [0, 0.17, 0.4, 0.57, 0.72, 0.85, 0.96, 1];
  let ring = 0;
  function tube(steps) {
    for (let j = 0; j < steps - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = ring * sides + i,
          b = ring * sides + ((i + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
      ring++;
    }
    ring++;
  }
  for (const flow of streams) {
    tube(taper.length);
    if (flow.shed) tube(bead.length);
  }
  const mesh = surface(
    group,
    'Wet pigment',
    ring * sides,
    indices,
    new THREE.MeshStandardMaterial({
      color: compact ? 0xf52f20 : 0xc61218,
      emissive: compact ? 0x550400 : 0x430201,
      roughness: 0.24,
      metalness: 0.09,
      side: THREE.DoubleSide,
    }),
  );
  // A standing strip light reflected by the convex liquid. The reflection
  // slides with the view angle and broadens at the bead, without an HDRI.
  mesh.material.onBeforeCompile = (shader) => {
    const slot = '#include <emissivemap_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(
      slot,
      slot +
        `
      vec3 inkView = reflect(-normalize(vViewPosition),normal);
      float strip = 1.0-smoothstep(.025,.28,abs(inkView.x+.59));
      float rim = 1.0-smoothstep(.05,.44,abs(inkView.x-.85));
      totalEmissiveRadiance += smoothstep(.0,.31,inkView.z)
        * (strip*vec3(.83,.43,.29)+rim*vec3(.32,.036,.012));
    `,
    );
  };
  const root = new THREE.Vector3();
  let at = 0;
  function section(x, y, z, r) {
    for (const [c, s] of circle) mesh.position.setXYZ(at++, x + c * r, y, z + s * r);
  }
  return function update(t, wind) {
    at = 0;
    for (const flow of streams) {
      const { u, length, r, period, offset, shed, launch } = flow;
      cloth.bottom(u, root);
      const cycle = Math.floor((t + offset) / period),
        age = t + offset - period * cycle;
      const load = shed ? min(1, age / (period * 0.92)) : 0.85 + 0.13 * sin(t + offset);
      const fullLength = min(root.y + (compact ? 2.13 : 2.03), length * (1 + 0.025 * sin(t + u * 27)));
      const len = fullLength * (0.87 + 0.13 * load);
      const sway = (compact ? 0.03 : 0.005 + 0.009 * wind) * sin(17 * u + 2 * t);
      const drift = 0.023 * cos(t + 19 * u);
      const pearl = min(0.21 * len, r * (0.35 + 0.43 * load));
      for (const d of taper) {
        const h = (1 - d) * (len + r * 0.55);
        const wet = r * (0.18 + 0.82 * (1 - d) ** 3) * min(1, h / pearl);
        const bulb = 1 - ((h - pearl) / (h > pearl ? 2.15 * pearl : pearl)) ** 2;
        const rad = max(wet, pearl * Math.sqrt(max(0, bulb)));
        section(
          root.x + sway * d * d,
          root.y + r * 0.55 - (len + r * 0.55) * d,
          root.z + drift * d * d,
          rad,
        );
      }
      if (!shed) continue;
      // On separation the drop is in world space. It no longer follows even
      // a very strong gust acting on the cloth.
      if (flow.cycle !== cycle) {
        flow.cycle = cycle;
        launch.set(root.x + sway, root.y - fullLength, root.z + drift);
      }
      const distance = launch.y + 2.17;
      const fall = min(1, age * Math.sqrt(3.2 / distance));
      const height = launch.y - distance * fall * fall;
      const size = min((height + 2.19) / 1.55, r * 0.68 * (1 - max(0, (fall - 0.77) / 0.23)));
      for (const d of bead) {
        section(
          launch.x + 0.032 * fall * wind,
          height - (d - 0.5) * size * 3.1,
          launch.z,
          size * Math.sqrt(max(0, 1 - (2 * d - 1) ** 2)) * (0.64 + 0.61 * d),
        );
      }
    }
    mesh.refresh();
  };
}

export function standard(compact = false) {
  const group = new THREE.Group();
  group.name = compact ? 'Folded standard' : 'The Bleeding Standard';
  const cloth = ribbons(group, compact),
    fray = compact ? null : fringe(group, cloth),
    flow = pigment(group, cloth, compact);
  function update(time, wind = 0.45) {
    const w = Math.max(0, Math.min(1, wind));
    cloth.update(time, w);
    fray?.(time, w);
    flow(time, w);
  }
  update(0);
  return { group, update };
}

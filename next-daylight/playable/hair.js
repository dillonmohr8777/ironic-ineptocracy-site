// All lengths in metres. The undercut is fitted to the skull at the temples,
// occiput and nape. Hair, stitches and the removable cap share the head skin.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'
import { surfaces } from './surfaces.js'
import { ballCap } from './hair-cap.js'

const PI = Math.PI,
  TAU = PI * 2
const { sin, cos, pow, abs, max, min } = Math
const clamp = (x) => min(1, max(0, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const polar = (v, w) => Math.sign(v) * pow(abs(v), w)
function gradient(stops, u) {
  const i = stops.findIndex((row) => row[0] >= u)
  if (i <= 0) return stops[i < 0 ? stops.length - 1 : 0].slice(1)
  const a = stops[i - 1],
    b = stops[i]
  return a.slice(1).map((v, j) => mix(v, b[j + 1], (u - a[0]) / (b[0] - a[0])))
}
// y / half breadth / rear / front. The last arc flattens at its summit.
const skull = [
  [0.036, 0.055, -0.083, 0.045],
  [0.051, 0.064, -0.101, 0.063],
  [0.076, 0.074, -0.115, 0.079],
  [0.1, 0.08, -0.121, 0.088],
  [0.125, 0.083, -0.122, 0.087],
  [0.145, 0.083, -0.122, 0.086],
  [0.16, 0.0815, -0.12, 0.085],
  [0.18, 0.078, -0.113, 0.0815],
  [0.2, 0.071, -0.103, 0.071],
  [0.22, 0.059, -0.094, 0.054],
  [0.232, 0.044, -0.077, 0.033],
  [0.239, 0.029, -0.056, 0.016],
  [0.243, 0.015, -0.039, -0.003],
  [0.245, 0, -0.021, -0.021],
]
const hairline = [
  [0, 0.182],
  [0.24, 0.181],
  [0.45, 0.182],
  [0.63, 0.178],
  [0.74, 0.173],
  [0.8, 0.16],
  [0.92, 0.153],
  [1.07, 0.145],
  [1.17, 0.12],
  [1.24, 0.109],
  [1.35, 0.134],
  [1.51, 0.139],
  [1.7, 0.134],
  [1.84, 0.119],
  [1.95, 0.087],
  [2.08, 0.07],
  [2.28, 0.057],
  [2.76, 0.05],
  [PI, 0.049],
]
const lengths = {
  crop: [0.001, 0.008, 0.015],
  curl: [0.003, 0.009, 0.012],
  twists: [0.008, 0.016, 0.021],
  soft: [0.009, 0.018, 0.023],
  part: [0.008, 0.015, 0.021],
  chignon: [0.007, 0.014, 0.016],
  bun: [0.006, 0.016, 0.018],
  braid: [0.008, 0.011, 0.016],
  bob: [0.009, 0.014, 0.019],
  silver: [0.004, 0.01, 0.01],
  hollow: [0.002, 0.009, 0.007],
  high: [0.016, 0.021, 0.026],
  flick: [0.01, 0.02, 0.034],
  ponytail: [0.007, 0.012, 0.018],
  crew: [0.003, 0.01, 0.016],
}
const named = {
  darnell: 'curl',
  javon: 'crop',
  ruth: 'bun',
  sol: 'silver',
  ellis: 'part',
  mina: 'bob',
  kit: 'flick',
  porter: 'hollow',
  lena: 'braid',
}
const girls = ['chignon', 'ponytail', 'high', 'bob', 'twists', 'braid']
const boys = ['part', 'soft', 'crew', 'curl', 'flick', 'crop']
export function hair(cut, head, wear) {
  const { kind, student, woman, seed = 1 } = wear
  const style = named[kind] || (woman ? girls : boys)[Math.floor(seed / 2) % 6]
  const D = kind === 'darnell',
    J = kind === 'javon'
  // Javon's low fade is shaded on the scalp itself.
  if (J || wear.field && !D) return { setCap() {} }
  let state = (seed * 3907 + 101 + kind.length * 147) >>> 0
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const crown = cut.bone(head, 'Hair • ' + style, 0, 0.165, -0.019)
  const h = cut.points(crown)
  const base = new Color(
    {
      darnell: 0x211d1c,
      javon: 0x201d1e,
      sol: 0x91867a,
      porter: 0x514842,
      ruth: 0x342525,
      kit: 0x563523,
      lena: 0x40251e,
    }[kind] ??
      wear.hair ??
      0x31221f,
  )
  const pigment = (l = 1) => base.clone().multiplyScalar(l)
  const skin = new Color(wear.skin)

  const strand = (pts, color, sz = 0.001, sides = 4) => h.line(color, pts, sz, sides)
  const accent = pigment(1.78)
  const fade = style === 'crop' || style === 'curl' || style === 'hollow' || style === 'crew'
  const afro = style === 'curl' || style === 'twists' || style === 'high'
  const recede = style === 'silver' || style === 'hollow'
  const parted = style === 'part' || style === 'silver' || style === 'bob' || style === 'flick'
  const femalePin = style === 'bun' || style === 'chignon' || style === 'ponytail' || style === 'braid'
  const phase = rand() * TAU
  const partSign = wear.seed % 3 === 0 ? -1 : 1
  function anchor(a) {
    const x = Math.acos(clamp((cos(a) + 1) * 0.5) * 2 - 1)
    let [y] = gradient(hairline, x)
    if (D) y = mix(0.185, 0.151, smooth(0.56, 1.38, x)) - 0.082 * smooth(1.7, 2.84, x)
    if (fade) y += 0.008 * smooth(1.1, 2.8, x)
    if (recede)
      y +=
        (style === 'hollow' ? 0.035 : 0.013) * smooth(0.15, 0.78, x) * (1 - smooth(0.95, 1.47, x)) +
        0.008 * max(0, cos(a))
    if (femalePin) y -= 0.007 * max(0, cos(a))
    if (parted) y += 0.006 * sin(a * 2.3 + 0.3) * smooth(0.1, 1, cos(a))
    return y + 0.0012 * sin(17 * a + phase) + 0.0008 * cos(39 * a - 1)
  }
  // Latitude follows the natural hairline. Displacing a point on the fitted
  // scalp keeps individual curl tips and combed locks on the same volume.
  function at(a, t, extra = 0) {
    const sn = sin(a),
      cs = cos(a),
      line = anchor(a)
    const latitude = sin((t * PI) / 2),
      y = mix(line, 0.245, latitude)
    const [rx, back, front] = gradient(skull, y)
    const depth = (front - back) * 0.5
    const plane = (front + back) * 0.5
    const rim = smooth(0, D ? 0.21 : 0.125, t)
    const blade = smooth(0.128, 0.214, y)
    const [b, m, top] = lengths[style]
    const surface = mix(b, m, blade) + 0.0016 - (D ? 0.002 : 0)
    const w1 = sin(a * 12 + t * 11 + phase),
      w2 = sin(23 * a - t * 8),
      w3 = sin(36 * a + t * 22 + sin(a * 9))
    let wave = afro
      ? (D ? 0.0012 : 0.0026) * (w1 + 0.65 * w2 + 0.55 * w3)
      : 0.0018 * (w1 + 0.34 * w2)
    const part = parted ? Math.exp(-((sn - partSign * 0.39) ** 2) / 0.01) * max(0, cs) : 0
    if (parted) wave += 0.005 * max(0, cs) * (1 - sn * partSign) * 0.7 - 0.005 * part
    const tangent = pow(max(0, 1 - t * t), 0.52)
    const rise = extra + wave
    const width = (rim * surface + rise) * tangent - 0.003 * (1 - smooth(0.0, 0.074, t))
    const length = top + wave * tangent + extra
    const swept = parted ? -0.016 * partSign * blade * rim * latitude : 0
    return [
      polar(sn, 0.932) * (rx + width) + swept,
      y - 0.165 + length * latitude * rim,
      plane + 0.019 + polar(cs, 0.927) * (depth + width) + 0.0025 * cs * rim * tangent,
    ]
  }
  // The curl tile comes from the top of the same portrait as the face.
  // Fade the first rows into the rooted scalp and tuck the top under the cap.
  if (D) {
    const p = [], uv = [], idx = []
    const n = 108, m = 38
    for (let j = 0; j <= m; j++) {
      for (let k = 0; k <= n; k++) {
        const u = k / n, v = j / m
        const lift = (rand() - 0.5) * 0.0046 * smooth(0, 0.12, v) * (1 - v * v)
        // Share the displacement on both sides of the texture seam.
        const q = k === n ? p.slice(-3 * n, -3 * n + 3) : at(u * TAU, v, lift)
        p.push(...q)
        uv.push(u * 8, v * 6)
        const i = j * (n + 1) + k
        if (j && k) idx.push(i - n - 2, i - n - 1, i, i - n - 2, i, i - 1)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    const normal = g.attributes.normal
    for (let j = 0; j <= m; j++) {
      const i = j * (n + 1)
      normal.copyAt(i + n, normal, i)
    }
    const curls = new Mesh(
      g,
      new MeshStandardMaterial({
        map: surfaces.curls,
        bumpMap: surfaces.curls,
        bumpScale: 0.00017,
        roughness: 0.77,
      }),
    )
    curls.castShadow = curls.receiveShadow = true
    crown.add(curls)
    const hat = ballCap(cut, head)
    return {
      setCap(on = true) {
        hat.scale.setScalar(on ? 1 : 0.00001)
        curls.visible = !on && !wear.field
      },
    }
  }
  const rows = student ? (afro ? 19 : 12) : 24
  const meridians = student ? (afro ? 52 : 29) : 48
  let profile = []
  for (let i = 0; i <= rows; i++) {
    let edge = fade ? [0.51, 0.43, 0.34, 0.21, 0.1, 0.04][i] || 0 : 0
    if (style === 'hollow') edge += 0.08
    const tint = base.clone().lerp(skin, edge)
    profile.push([0, 1, 1, 0, 0, 1, tint])
  }
  const fit = (v, a, i, s, c) => {
    const t = i / rows
    const q = at(a, t)
    v.x = q[0]
    v.y = q[1]
    v.z = q[2]
    const ripple = sin(56 * t + 4 * sin(a * 2) + sin(a * 18 - t * 11))
    const f = ripple * 0.085 + (rand() - 0.5) * (afro ? 0.91 : 0.47)
    const directional = parted
      ? 0.21 * cos(29 * a + 12 * t * partSign)
      : femalePin
        ? 0.19 * cos(33 * a + 3 * t)
        : 0.04 * cos(10 * a)
    v.k = (0.82 + 0.22 * t + 0.05 * c) * max(0.36, 1 + directional + f)
    if (fade && i < 7 && c > 0.49) v.k *= 0.67
    if (afro) {
      const growth = smooth(0.14, 0.207, v.y + 0.165)
      const hue = rand(),
        u = rand(),
        w = rand()
      const px = s * (u - 0.5) * (1 - t) * 0.0065
      const pz = c * (w - 0.5) * (1 - t) * 0.0065
      v.x += growth * (px + 0.0018 * (w - 0.5))
      v.z += growth * (pz + 0.0016 * (u - 0.5))
      v.y += growth * (u + w - 1) * 0.0032
      v.k *= 0.87 + 0.68 * hue
    }
  }
  h.rings(base, profile, meridians, 1, fit)
  // Tapered growth at the temples and scalp breaks the uniformly round edge.
  if (!student) {
    for (let j = 0; j < 63; j++) {
      const a = rand() * TAU,
        t = 0.016 + rand() * 0.23
      const root = at(a, t, 0.0003),
        tip = at(a + 0.015, t + rand() * 0.05 + 0.025, 0.0003)
      strand(
        [
          [...root, 0.0006 + rand() * 0.0007],
          [...tip, 0.00018],
        ],
        pigment(0.45 + rand()),
        0.0006,
        3,
      )
    }
  }
  if (afro) {
    // A shallow, tightly curled field follows the cranium. Put individual
    // short wisps just above that surface, never beads on the silhouette.
    for (let i = 0; i < (student ? 24 : 200); i++) {
      const a = rand() * TAU,
        t = 0.087 + rand() * 0.77
      const pts = []
      for (let j = 0; j < 4; j++) {
        const u = a + j * 0.026,
          rr = Math.sin((PI * j) / 3)
        const q = at(u, t + 0.011 * Math.cos(j * 1.61), 0.0003 + rr * 0.0028)
        pts.push([...q, 0.00053 + 0.00088 * rr])
      }
      strand(pts, pigment(0.53 + rand() * 1.72), 0.001, 3)
    }
  } else if (fade) {
    for (let j = 0; j < (student ? 32 : 138); j++) {
      const a = rand() * TAU,
        t = 0.08 + rand() * 0.78
      const points = []
      for (let i = 0; i < 4; i++) {
        const q = at(a + 0.038 * i, t + 0.013 * i + 0.004 * sin(a * 3 + i), 0.00073)
        points.push([...q, [0.00029, 0.00125, 0.00092, 0.0001][i]])
      }
      strand(points, pigment(0.56 + rand() * 1.6), 0.00082, 3)
    }
  } else {
    // These locks run in the comb direction, lifted slightly at the part,
    // then lie close to the skull. Narrow highlights sit on the ridge.
    const n = student ? 25 : style === 'bob' || style === 'bun' ? 42 : 59
    for (let j = 0; j < n; j++) {
      const a = (TAU * (j + rand() * 0.2)) / n
      const fringe = pow(max(0, cos(a)), 2)
      const p = [],
        detail = []
      const steps = student ? 6 : 9
      for (let k = 0; k <= steps; k++) {
        const t = k / steps
        const bend = parted
          ? partSign * (0.38 + fringe * 0.5) * sin(t * 1.64)
          : 0.24 * snDir(a) * sin(PI * t)
        const thick =
          (student ? 0.0049 : 0.0044) * (0.9 + rand() * 0.23) * Math.max(0.05, pow(sin(PI * t), 0.74))
        const lift = (parted ? 0.008 * fringe : 0.003) * sin(PI * t)
        const q = at(a - bend, 0.033 + 0.886 * t, lift)
        p.push([...q, thick])
        if (!student && j % 2 === 0)
          detail.push([...at(a - bend, 0.033 + 0.886 * t, lift + thick * 0.9), thick * 0.19])
      }
      strand(p, pigment(0.72 + rand() * 0.69), 0.004, student ? 3 : 4)
      if (detail.length) strand(detail, accent, 0.0008, 3)
    }
  }
  if (style === 'bob' || style === 'twists') bob(h, style, base, student, rand, at)
  if (femalePin) pinned(h, style, base, student, rand, at)
  if (style === 'flick' || style === 'soft' || style === 'part')
    fringe(h, base, student, rand, at, partSign, style)
  return { setCap() {} }
}
const snDir = (a) => (sin(a) > 0 ? 1 : -1)

// Inward-curving bob or narrow twists. The layered back is a continuous
// surface so its silhouette stays solid when looking down toward the neck.
function bob(h, style, base, low, rand, at) {
  const twist = style === 'twists',
    n = low ? 14 : 30
  const shade = (k) => base.clone().multiplyScalar(k)
  const boundary = twist ? 0.94 : 1.02
  function point(a, t) {
    const [x, y, z] = at(a, 0.33)
    const side = sin(a),
      back = -cos(a),
      arc = sin(PI * t)
    const drop = twist ? 0.153 : 0.17
    const d = drop + 0.008 * sin(a * 9) + 0.011 * sin(4 * a + 0.35)
    const curl = twist ? 0.003 * sin(a * 25 + t * 16) : 0.002 * sin(4 * a + t * 3)
    return [
      mix(x, side * 0.087, t) + side * (0.013 * arc + curl) + 0.006 * sin(3 * a) * t,
      mix(y, -d, t),
      mix(z, -0.099 * back + 0.008, t) - back * 0.022 * arc + 0.018 * t * t,
    ]
  }
  // Paired ribbons catch light from both sides.
  let prior
  for (let k = 0; k <= n; k++) {
    const a = boundary + ((TAU - 2 * boundary) * k) / n
    const pts = [],
      shine = []
    const steps = low ? 5 : 8
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        wide = (twist ? 0.0063 : 0.0055) * (0.67 + 0.6 * sin(PI * t)) * (1 - 0.49 * t ** 6)
      let q = point(a, t)
      pts.push([...q, wide])
      if (!low && k % 2 === 0) shine.push([q[0] + sin(a) * wide, q[1], q[2] + cos(a) * wide, wide * 0.19])
      if (prior && j > 0)
        h.face(shade(0.57 + 0.18 * rand()), [
          prior[j - 1].slice(0, 3),
          prior[j].slice(0, 3),
          q,
          pts[j - 1].slice(0, 3),
        ])
    }
    h.line(shade(0.72 + rand() * 0.7), pts, 0.005, low ? 3 : 5)
    if (shine.length) h.line(shade(1.62), shine, 0.001, 3)
    prior = pts
  }
}
function pinned(h, style, base, low, rand, at) {
  const shade = (k) => base.clone().multiplyScalar(k)
  const bun = style === 'bun',
    chignon = style === 'chignon'
  const trim = bun ? '#ce9a53' : style === 'braid' ? '#d88046' : '#643539'
  const y = bun ? 0.049 : chignon ? -0.039 : 0.019,
    z = bun ? -0.105 : -0.109
  if (bun || chignon) {
    const r = bun ? 0.067 : 0.048
    h.oval(shade(0.74), 0, y, z, r, r * 0.89, r * 0.84, low ? 16 : 32, low ? 9 : 16)
    const n = low ? 12 : 26
    for (let i = 0; i < n; i++) {
      let a = (i / n) * TAU,
        pts = []
      for (let t = 0; t <= 8; t++) {
        const b = (0.1 + (0.83 * t) / 8) * PI,
          phi = a + 0.56 * b
        let radius = r * (0.995 + 0.026 * rand())
        pts.push([
          radius * sin(b) * cos(phi),
          y + radius * 0.89 * cos(b),
          z + radius * 0.84 * sin(b) * sin(phi),
          0.002 + 0.0045 * sin(b),
        ])
      }
      h.line(shade(0.7 + rand() * 0.88), pts, 0.005, low ? 3 : 5)
    }
    if (bun) {
      const band = []
      for (let i = 0; i <= 27; i++) band.push(at(1.28 + (i * (TAU - 2.56)) / 27, 0.536, 0.012))
      h.line(trim, band, 0.0029, 6)
      for (let i = 0; i < 4; i++)
        h.oval('#f5d996', -0.048 + i * 0.01, y + 0.025 + i * 0.003, z - 0.034, 0.005, 0.004, 0.004, 7, 5)
    }
  } else {
    const braid = style === 'braid'
    const n = low ? 4 : braid ? 6 : 18
    const steps = low ? 9 : braid ? 33 : 15
    const path = (t) => [0.025 * sin(4 * t) * t, y - 0.184 * t, z - 0.047 * sin(2.13 * t) - 0.002]
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        p = []
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          q = path(t),
          angle = a + (braid ? 20 * t : 1.33 * sin(6 * t))
        let width = (braid ? 0.016 : 0.026) * (0.4 + 0.6 * sin(PI * t)) * (1 - 0.53 * t)
        p.push([
          q[0] + cos(angle) * width,
          q[1],
          q[2] + sin(angle) * width,
          (braid ? 0.012 : 0.01) * (1 - 0.5 * t) * (0.9 + rand() * 0.23),
        ])
      }
      h.line(shade(0.74 + rand() * 0.74), p, 0.01, low ? 3 : 5)
    }
    h.oval(trim, 0, y, z, 0.024, 0.012, 0.025, 14, 7)
    if (braid) h.oval(trim, ...path(0.92), 0.014, 0.006, 0.014, 12, 5)
  }
}
function fringe(h, base, low, rand, at, dir, style) {
  const n = low ? 7 : 17
  const depth = style === 'flick' ? 0.033 : style === 'part' ? 0.01 : 0.021
  for (let i = 0; i < n; i++) {
    const a = dir * (0.55 - (i / n) * 1.09),
      p = []
    let height = depth * (0.62 + rand() * 0.55)
    for (let j = 0; j <= 6; j++) {
      let t = j / 6
      let q = at(a - dir * 0.68 * t, 0.075 + 0.61 * t, height * sin(PI * t))
      q[1] -= depth * (1 - t) ** 5 * (0.17 + 0.15 * sin(a * 7))
      if (j === 0) q[2] -= 0.004
      p.push([...q, 0.0003 + 0.0053 * sin(PI * t)])
    }
    h.line(base.clone().multiplyScalar(0.75 + 0.89 * rand()), p, 0.006, low ? 3 : 5)
  }
}

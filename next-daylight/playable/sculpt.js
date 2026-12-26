// The CC0 mesh keeps the eyelid, mouth interior and ear folds on the head joint.
import * as T from 'three'
import mesh from './geometry/head.bin'
import layout from './geometry/head.json' with { type: 'json' }
// Triangle indices, positions and sparse blend targets are packed sequentially.
// Each target is an array of vertex index, dx, dy, dz records.
let cursor = 0
function read16(words, Type = Int16Array) {
  const data = new Type(mesh.buffer, mesh.byteOffset + cursor, words)
  cursor += words * 2
  return data
}
const index = read16(layout.triangles * 3, Uint16Array)
const forms = layout.landmarks.map((points) => [read16(layout.count * 3), points])
const deltas = layout.targets.map((records) => {
  const data = read16(records * 4),
    m = new Float32Array(layout.count * 3)
  for (let i = 0; i < data.length; i += 4)
    for (let k = 0; k < 3; k++) m[data[i] * 3 + k] = data[i + k + 1] * 0.00001
  return new T.BufferAttribute(m, 3)
})
const { abs, exp, pow, sin, cos, PI, min, max, sqrt } = Math
const sat = (v) => max(0, min(v, 1))
const blend = (a, b, t) => a + (b - a) * t
const gauss = (p, r) => exp(-(p * p) / (r * r))
const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0 })
skinMat.name = 'Painted skin • diffuse warmth and satin highlights'
skinMat.onBeforeCompile = (sh) => {
  sh.vertexShader =
    'varying vec3 faceP;\n' +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n faceP=position;')
  sh.fragmentShader =
    'varying vec3 faceP;\n' +
    sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 q=fract(floor(faceP*1390.)*vec3(.1632,.1767,.2173));
 q+=dot(q,q.yzx+38.17);
 float grain=fract((q.x+q.y)*q.z)-.5;
 float lips=exp(-abs(faceP.y-.047)*122.)*max(0.,1.-abs(faceP.x)*22.);
 diffuseColor.rgb*=1.+grain*.048;
 diffuseColor.rgb*=vec3(1.04,.958,.927);
 diffuseColor.rgb*=1.-.25*exp(-abs(faceP.y-.069)*314.)*max(0.,1.-abs(faceP.x)*41.);

 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
 outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.299,.587,.114))),.068);
 vec3 view=normalize(vViewPosition);
 vec3 bounce=vec3(.32,.17,.097)*diffuseColor.rgb*(.74+.26*normal.y);
 float contour=pow(edge,3.);
 float wrap=max(0.,dot(normal,normalize(vec3(.73,.52,-.5))));
 outgoingLight+=bounce+vec3(.19,.095,.03)*contour*(.34+wrap*1.74);
 outgoingLight+=.023*pow(max(0.,dot(normal,normalize(view+vec3(-.7,.94,.5)))),25.);
 #include <opaque_fragment>`,
      )
}
// Curved, lightly smoked lenses with view-dependent highlights in close-ups.
const optical = new T.MeshPhysicalMaterial({
  color: 0x9bb5ca,
  metalness: 0.21,
  roughness: 0.074,
  clearcoat: 1,
  clearcoatRoughness: 0.09,
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  envMapIntensity: 2.08,
})
function spectacles(head, path, side, ex, ey) {
  const p = [side * (ex + 0.004), ey, 0.104],
    idx = []
  for (let i = 0; i < 40; i++) {
    const [x, y, z] = path[i]
    p.push(x, y, z)
    idx.push(0, 1 + i, 1 + ((i + 1) % 40))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  head.add(new T.Mesh(geo, optical))
}
const art = {
  // base, second form, weight, jaw, midface, lips, nose, brow depth, beard
  darnell: [0, 2, 0.26, 0.93, 0.965, 0.95, 0.96, 1.02, 0.025],
  javon: [0, 2, 0.075, 1.105, 1.01, 1.04, 1.04, 1.06, 0.46],
  ruth: [1, 7, 0.52, 1.035, 1.05, 1.03, 1, 0.98, 0],
  mina: [4, 3, 0.23, 0.92, 0.955, 0.95, 0.97, 1, 0],
  ellis: [2, 6, 0.42, 0.98, 0.972, 0.87, 1.07, 1.02, 0.16],
  sol: [6, 0, 0.33, 1.04, 1.02, 1, 1.05, 1.05, 0.69],
  lena: [3, 1, 0.51, 0.96, 0.98, 1.03, 1.01, 1, 0],
  kit: [5, 0, 0.47, 1.03, 1.0, 0.94, 0.99, 1.01, 0.08],
  porter: [6, 0, 0.53, 1.045, 1.02, 1.02, 1.09, 1.04, 0.75],
}
function studentForm({ seed: k, woman }) {
  const pairs = woman
    ? [
        [1, 4],
        [3, 1],
        [4, 3],
        [1, 3],
      ]
    : [
        [0, 2],
        [2, 5],
        [5, 0],
        [2, 0],
      ]
  return [
    ...pairs[(k * 19 + Math.floor(k / 3)) % 4],
    0.13 + (k % 7) * 0.065,
    0.9 + 0.042 * (k % 5),
    0.955 + 0.025 * (k % 4),
    0.95 + 0.04 * (k % 3),
    0.91 + 0.033 * (k % 6),
    0.97 + 0.03 * (k % 4),
    !woman && k % 3 === 0 ? 0.36 : 0,
  ]
}
function geometry(wear) {
  const [i, j, t, jaw, cheek, lip, nose, forehead, beard] = art[wear.kind] || studentForm(wear)
  const [a, A] = forms[i],
    [b, B] = forms[j],
    anchor = A.map((v, k) => v.map((n, u) => blend(n, B[k][u], t)))
  const [[ex, ey], [, my], [, upper], [, lower], [, ny]] = anchor
  const pos = new Float32Array(a.length),
    col = new Float32Array(a.length)
  const skin = new T.Color(wear.skin),
    hair = new T.Color(wear.hair)
  const tint = new T.Color(wear.woman ? '#9d4747' : i === 0 ? '#793d41' : '#a65e58')
  let c = new T.Color()
  const seed = wear.seed
  for (let u = 0; u < a.length; u += 3) {
    let x = blend(a[u], b[u], t) * 0.00001,
      y = blend(a[u + 1], b[u + 1], t) * 0.00001,
      z = blend(a[u + 2], b[u + 2], t) * 0.00001
    const f = sat((z - 0.027) * 29),
      xx = abs(x),
      chin = gauss(y - 0.025, 0.045),
      mid = gauss(y - 0.084, 0.041)
    let n = gauss(y - ny, 0.021) * gauss(x, 0.02) * f
    x *= 1 + (jaw - 1) * chin + (cheek - 1) * mid + (nose - 1) * n
    z += 0.024 * (nose - 1) * n + 0.018 * (forehead - 1) * gauss(y - 0.145, 0.018) * f
    // Very slight lived-in asymmetry across the cheek and one corner of the mouth.
    const mouth = gauss(y - my, 0.022) * f * gauss(x, 0.038)
    y += 0.0012 * sin(wear.seed * 3 + x * 53) * mouth
    z += 0.021 * (lip - 1) * mouth + 0.00092 * sin(43 * x + 2) * mid * f
    if (y < 0.026 && z < 0.035) {
      let bottom = sat((0.026 - y) * 22)
      z += 0.023 * bottom
      x *= 1 - bottom * 0.12
    }
    const crown = 0.026 * sat((y - 0.15) / 0.035)
    x *= 1 - crown
    z = (z + 0.019) * (1 - crown) - 0.019
    // Tuck the head mesh inside the animated neck, stopping below the jawline.
    let neck = sat((0.062 - y) / 0.063) * sat((0.067 - z) / 0.077)
    neck = neck * neck * (3 - 2 * neck)
    const edge = Math.hypot(x, z + 0.019),
      inset = sat(1 - 0.023 / max(0.0002, edge))
    x *= 1 - neck * inset
    z = blend(z, -0.019, neck * inset)
    if (y < 0.005 && z < 0.058) {
      const sink = sat((0.005 - y) / 0.028)
      x *= 1 - 0.65 * sink
      z = blend(z, -0.017, sink)
    }
    pos[u] = x
    pos[u + 1] = y
    pos[u + 2] = z
    const orbit = gauss(xx - ex, 0.025) * gauss(y - ey, 0.012) * f
    const cheekLight = gauss(xx - 0.042, 0.027) * gauss(y - 0.088, 0.021) * f
    const nostril = gauss(xx - 0.011, 0.006) * gauss(y - ny + 0.008, 0.004) * f
    const lowerFace = gauss(y - 0.016, 0.039) * sat((xx - 0.016) * 65) + 0.43 * chin
    const occlusion =
      (1 -
        0.24 * orbit -
        0.48 * nostril -
        0.14 * gauss(y - 0.022, 0.007) * f -
        0.17 * sat((y - 0.153) * 15)) *
      (0.9 + 0.115 * f + 0.058 * cheekLight)
    c.copy(skin).multiplyScalar(occlusion * (0.981 + 0.025 * sin(1193 * u + seed)))
    c.multiplyScalar(
      1 -
        0.19 * gauss(xx - ex, 0.022) * gauss(y - ey + 0.006, 0.003) * f -
        0.26 * gauss(y - ny + 0.004, 0.0032) * gauss(xx - 0.011, 0.005) * f,
    )
    c.r *= 1 + 0.084 * cheekLight + 0.07 * n
    c.b *= 1 + 0.07 * orbit
    if (beard)
      c.lerp(
        hair,
        sat((lowerFace * 0.63 + gauss(y - my - 0.013, 0.006) * gauss(x, 0.025)) * beard) *
          sat((z + 0.037) * 38),
      )
    const beardArea = beard * sat((0.077 - y) * 44) * f * sat((xx - 0.009) * 59)
    c.lerp(hair, beardArea * sat(sin(u * 15.345 + seed * 22) * 0.29 + 0.29))
    const lidMotion = abs(deltas[0].array[u + 1])
    if (lidMotion > 0.004 && z > 0.053 && abs(y - ey) < 0.02)
      c.lerp(hair, sat((lidMotion - 0.004) * 105) * (wear.woman ? 0.8 : 0.59))
    const horiz = xx / 0.031
    const lipHeight = (y > my ? max(0.005, upper - my) : max(0.006, my - lower)) * 1.03
    const value = horiz * horiz + ((y - my) / lipHeight) ** 2
    if (z > 0.065 && value < 1.42) {
      let v = sat((1.42 - value) * 2.1)
      if (abs(y - my) > 0.00007) pos[u + 1] -= Math.sign(y - my) * 0.00093 * v * gauss(y - my, 0.004)
      c.lerp(tint, 0.72 * v)
      c.multiplyScalar(1 + v * (y > my ? -0.28 : 0.06) - 0.51 * v * gauss(y - my, 0.0023))
    }
    if (y < 0.004) c.multiplyScalar(0.65 + 0.35 * sat(1 + y * 32))
    c.toArray(col, u)
  }
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.morphTargetsRelative = true
  g.morphAttributes.position = deltas
  g.computeVertexNormals()
  g.computeBoundingSphere()
  // Intersect the anterior surface so each brow conforms to its own skull.
  const front = (x, y) => {
    let best = -0.04
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k] * 3,
        b = index[k + 1] * 3,
        c = index[k + 2] * 3
      if (
        pos[a + 2] < 0.02 ||
        x < min(pos[a], pos[b], pos[c]) ||
        x > max(pos[a], pos[b], pos[c]) ||
        y < min(pos[a + 1], pos[b + 1], pos[c + 1]) ||
        y > max(pos[a + 1], pos[b + 1], pos[c + 1])
      )
        continue
      const ax = pos[a] - pos[c],
        bx = pos[b] - pos[c],
        ay = pos[a + 1] - pos[c + 1],
        by = pos[b + 1] - pos[c + 1]
      let den = ax * by - bx * ay
      if (abs(den) < 1e-10) continue
      let u = ((x - pos[c]) * by - (y - pos[c + 1]) * bx) / den,
        v = ((y - pos[c + 1]) * ax - (x - pos[c]) * ay) / den
      if (u >= -0.001 && v >= -0.001 && u + v < 1.001)
        best = max(best, u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2])
    }
    return max(best, 0.04)
  }
  return { g, anchor, front }
}
export function sculpt(cut, head, wear) {
  const { kind, student, woman, seed } = wear
  const { g, anchor, front } = geometry(wear)
  const mesh = new T.Mesh(g, skinMat)
  mesh.name = 'Anatomical face • ' + kind
  head.add(mesh)
  mesh.castShadow = mesh.receiveShadow = true
  const { bone, points } = cut,
    { line, oval, rings } = points(head)
  const [[ex, ey, ez], [, my, mz]] = anchor
  const specs =
    ['darnell', 'mina', 'ellis', 'sol', 'porter'].includes(kind) || (student && seed % 5 === 0)
  const hue = kind === 'sol' || kind === 'porter' ? '#625852' : wear.hair
  const iris =
    kind === 'ellis' || kind === 'mina' ? '#554a32' : kind === 'darnell' ? '#4a2d21' : '#3b251b'
  const lids = bone(head, 'Gaze', 0, ey, ez)
  const brows = bone(head, 'Brow', 0, ey, 0)
  const brow = points(brows),
    eye = points(lids)
  const radius = clampEyeRadius(front(ex, ey + 0.006) - ez)
  for (const side of [-1, 1]) {
    const x = side * ex
    eye.oval(
      '#d4c7b3',
      x,
      0,
      -0.0007,
      radius,
      radius * 0.983,
      radius,
      student ? 12 : 24,
      student ? 9 : 16,
    )
    const size = woman ? 0.0071 : 0.00668,
      depth = radius - 0.001
    const x0 = x - side * 0.00053
    eye.oval('#25191a', x0, -0.00035, depth - 0.00061, size + 0.0006, size + 0.0006, 0.00135, 18, 8)
    eye.oval(iris, x0, -0.00035, depth, size, size, 0.0012, 16, 8)
    eye.oval('#120e10', x0, -0.00035, depth + 0.0008, size * 0.62, size * 0.63, 0.001, 14, 7)
    eye.oval('#fff1cd', x0 - 0.002, 0.00268, depth + 0.00186, 0.00122, 0.00118, 0.00061, 8, 5)
    if (!student)
      eye.oval('#bfd9e7', x0 + 0.0028, -0.0018, depth + 0.00144, 0.0005, 0.00055, 0.00052, 6, 4)
    const arch = []
    for (let j = 0; j < 11; j++) {
      const u = j / 10,
        xx = side * (ex - 0.022 + 0.047 * u)
      const yy =
        ey +
        0.019 +
        (woman ? 0.005 : 0.001) * sin(PI * u) +
        0.004 * sin(PI * u * 0.98) -
        0.0037 * u * u +
        (kind === 'javon' ? 0.002 * (u - 0.5) : 0.0006 * side)
      const zz = front(xx, yy)
      const rad =
        (woman ? 0.0031 : kind === 'javon' ? 0.00372 : 0.0035) *
        (1 - 0.89 * u * u) *
        (0.65 + 0.46 * min(1, u * 4))
      arch.push([xx, yy - ey, zz + 0.00005, rad])
    }
    brow.line(hue, arch, 0.003, 7)
    if (!student)
      for (let j = 0; j < 9; j++) {
        const [x, y, z, r] = arch[j]
        brow.line(wear.hair, [
          [x, y - 0.75 * r, z + r * 0.67, 0.00056],
          [x + side * 0.002, y + 0.0009, z + r, 0.00071],
          [x + side * 0.0035, y + r * 1.12, z + 0.0004, 0.00015],
        ])
      }
    if (specs) {
      const rim = kind === 'sol' ? '#ac8050' : kind === 'mina' ? '#5e3327' : '#1c1b1c'
      let path = []
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * PI * 2,
          cs = cos(a),
          sn = sin(a),
          u = Math.sign(cs) * abs(cs) ** (kind === 'sol' ? 0.94 : 0.72)
        const xx = side * (ex + 0.004 + u * 0.028),
          yy = ey + 0.0002 + 0.019 * Math.sign(sn) * abs(sn) ** 0.78 + u * 0.001
        const zz = 0.1005 - 0.014 * u - 0.003 * u * u
        path.push([xx, yy, zz, 0.00116 + max(0, sn) * 0.00125])
      }
      line(rim, path, 0.0017, 8)
      if (!student) spectacles(head, path, side, ex, ey)

      line(
        rim,
        [
          [side * (ex + 0.031), ey + 0.006, 0.086],
          [side * 0.074, ey + 0.006, 0.071],
          [side * 0.082, ey + 0.004, 0.001],
          [side * 0.082, ey - 0.006, -0.018],
        ],
        0.00199,
        7,
      )
      if (!student) oval('#d2b27b', side * 0.066, ey + 0.006, 0.084, 0.0026, 0.001, 0.0016)
    }
  }
  if (specs)
    line(
      '#312b28',
      [
        [-0.009, ey + 0.003, 0.111],
        [0, ey + 0.006, 0.113],
        [0.009, ey + 0.003, 0.111],
      ],
      0.0018,
      7,
    )
  // Interior to catch the negative space of a spoken vowel.
  oval('#3f2022', 0, my - 0.002, mz - 0.017, 0.017, 0.008, 0.003, 14, 8)
  oval('#e1c6a2', 0, my + 0.0038, mz - 0.008, 0.014, 0.0047, 0.0027, 14, 8)
  if (['sol', 'porter'].includes(kind)) {
    for (const sign of [-1, 1]) {
      const pts = []
      for (let j = 0; j < 11; j++) {
        const u = j / 10,
          x = sign * (0.001 + u * 0.032),
          y = my + 0.013 - 0.012 * u * u
        pts.push([x, y, front(x, y) + 0.0006, (kind === 'ellis' ? 0.002 : 0.0048) * (1 - 0.65 * u * u)])
      }
      line(hue, pts, 0.003, 8)
    }
  }
  return (time, open, blink, voice, look, smile) => {
    const m = mesh.morphTargetInfluences
    m[0] = blink
    m[1] = 0.26 * open
    m[2] = (kind === 'javon' ? 0.18 : 0.03) + voice * 0.14 + 0.14 * smile
    m[3] = voice * (0.15 + 0.1 * sin(time * 3.4))
    lids.scale.y = 1 - blink * 0.78
    lids.position.y = ey - 0.00108 + 0.00033 * sin(time * 2.2)

    lids.position.x = 0.00055 * sin(time * 1.64) + look * 0.002
    lids.position.z = ez - blink * 0.005
    brows.position.y = ey + voice * (0.0014 + 0.0018 * sin(time * 3.4)) + 0.0004 * cos(time * 1.87)
  }
}
function clampEyeRadius(r) {
  return min(0.01785, max(0.01572, r - 0.00067))
}

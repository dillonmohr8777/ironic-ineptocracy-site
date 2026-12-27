// The CC0 mesh keeps the eyelid, mouth interior and ear folds on the head joint.
import * as T from 'three'
import { eyes } from './eyes.js'
import { surfaces } from './surfaces.js'
import { skinLight } from './skin-light.js'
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
const { abs, exp, sin, cos, PI, min, max } = Math
const sat = (v) => max(0, min(v, 1))
const blend = (a, b, t) => a + (b - a) * t
const gauss = (p, r) => exp(-(p * p) / (r * r))
const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 })
skinMat.name = 'Skin • shared albedo atlas'
skinMat.onBeforeCompile = (sh) => {
  sh.vertexShader = 'attribute vec2 coverage; varying vec2 weight; varying vec3 localP;\n' +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n weight=coverage; localP=position;')
  sh.fragmentShader = 'varying vec2 weight; varying vec3 localP;\n' + skinLight + sh.fragmentShader
    .replace('#include <color_fragment>', `
      // The neutral swatch (160 sRGB) corresponds to the hand and neck pigment.
      vec3 relief=mix(vec3(1.),diffuseColor.rgb*2.846,weight.x);
      diffuseColor.rgb=relief;
      #include <color_fragment>
      // Close-cropped hair follows the actual skull, including the nape.
      float detail=1.-smoothstep(.0005,.0019,length(fwidth(localP)));
      vec3 cell=fract(floor(localP*1436.)*vec3(.143,.217,.187));
      cell+=dot(cell,cell.zxy+9.36);
      float pore=fract(cell.y*(cell.z+cell.x))-.5;
      // Continue the colour off the frontal capture across the temples and ears.
      float ear=smoothstep(.06,.081,abs(localP.x))*(1.-smoothstep(.022,.062,localP.z));
      float sideTone=(1.-weight.x)*(.84+.12*smoothstep(.02,.13,localP.y))+weight.x;
      diffuseColor.rgb*=sideTone*(1.+detail*(.1+.12*(1.-weight.x))*pore);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.9,.82),ear);
      diffuseColor.rgb*=1.-.28*(1.-smoothstep(.009,.052,localP.y))*(1.-smoothstep(.01,.08,localP.z));
      if(weight.y>.5){
        float x=abs(localP.x), y=localP.y, z=localP.z;
        float browLine=(weight.y>1.5 ? .181 : .183)-.004*smoothstep(.02,.057,x);
        float side=.136+.004*smoothstep(-.021,.018,z)-.009*smoothstep(.022,.048,z);
        float edge=mix(side,browLine,smoothstep(.032,.061,z));
        edge=mix(.058,edge,smoothstep(-.085,-.033,z));
        vec3 q=fract(floor(localP*1780.)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        float grain=fract((q.x+q.y)*q.z)-.5;
        float width=mix(.036,.007,smoothstep(.02,.066,z));
        float fade=smoothstep(-.003,width,y-edge+.0024*grain*detail);
        vec3 crop=vec3(.012,.010,.011)*(1.+1.82*detail*grain);
        diffuseColor.rgb=mix(diffuseColor.rgb,crop,fade);
      }
    `)
    .replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor+=clamp((1.-relief.g)*.14,-.09,.12);
    `)
    .replace('#include <opaque_fragment>', `
      outgoingLight=easeSkin(outgoingLight,diffuseColor.rgb);
      outgoingLight+=diffuseColor.rgb*vec3(.063,.044,.035)*smoothstep(.02,.075,localP.z);
      float graze=1.-max(0.,dot(normal,normalize(vViewPosition)));
      outgoingLight+=outgoingLight*vec3(.16,.052,.026)*graze*graze;
      #include <opaque_fragment>
    `)
}
// Curved, lightly smoked lenses with view-dependent highlights in close-ups.
const optical = new T.MeshPhysicalMaterial({
  color: 0x9bb5ca,
  metalness: 0.21,
  roughness: 0.074,
  clearcoat: 1,
  clearcoatRoughness: 0.09,
  transparent: true,
  opacity: 0.052,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  envMapIntensity: 0.64,
})
function spectacles(head, path, side, ex, ey) {
  const p = [side * (ex + 0.004), ey - 0.005, 0.095],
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
  // base, second form, weight, jaw, midface, lips, nose, brow depth
  darnell: [0, 2, 0.36, 0.94, 0.959, 0.94, 1.06, 1.01],
  javon: [0, 2, 0.2, 1.115, 1.027, 0.965, 1.035, 0.99],
  ruth: [1, 7, 0.52, 1.035, 1.05, 1.03, 1, 0.98],
  mina: [4, 3, 0.23, 0.92, 0.955, 0.95, 0.97, 1],
  ellis: [2, 6, 0.42, 0.98, 0.972, 0.87, 1.07, 1.02],
  sol: [6, 0, 0.33, 1.04, 1.02, 1, 1.05, 1.05],
  lena: [3, 1, 0.51, 0.96, 0.98, 1.03, 1.01, 1],
  kit: [5, 0, 0.47, 1.03, 1.0, 0.94, 0.99, 1.01],
  porter: [6, 0, 0.53, 1.045, 1.02, 1.02, 1.09, 1.04],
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
  ]
}
function geometry(wear) {
  const [i, j, t, jaw, cheek, lip, nose, forehead] = art[wear.kind] || studentForm(wear)
  const [a, A] = forms[i],
    [b, B] = forms[j],
    anchor = A.map((v, k) => v.map((n, u) => blend(n, B[k][u], t)))
  const my = anchor[1][1],
    ny = anchor[4][1]
  const pos = new Float32Array(a.length),
    col = new Float32Array(a.length),
    uv = new Float32Array(layout.count * 2),
    coverage = new Float32Array(layout.count * 2),
    raise = new Float32Array(a.length)
  const skin = new T.Color(wear.skin)
  // Two half-size tiles above two rows of four. Students spawn with seeds 13 to 19.
  const slot = wear.student
    ? 3 + ((wear.seed + 1) % 7)
    : { darnell: 0, javon: 1, kit: 2 }[wear.kind] ?? (wear.woman ? 4 : 2)
  const size = slot < 2 ? 0.5 : 0.25
  const left = slot < 2 ? slot * size : ((slot - 2) % 4) * size
  const top = slot < 2 ? 0 : 0.5 + Math.floor((slot - 2) / 4) * size
  const rest = forms[0][0]
  for (let u = 0; u < a.length; u += 3) {
    let x = blend(a[u], b[u], t) * 0.00001,
      y = blend(a[u + 1], b[u + 1], t) * 0.00001,
      z = blend(a[u + 2], b[u + 2], t) * 0.00001
    const f = sat((z - 0.027) * 29),
      chin = gauss(y - 0.025, 0.045),
      mid = gauss(y - 0.084, 0.041)
    const n = gauss(y - ny, 0.021) * gauss(x, 0.02) * f
    x *= 1 + (jaw - 1) * chin + (cheek - 1) * mid + (nose - 1) * n
    z += 0.024 * (nose - 1) * n + 0.018 * (forehead - 1) * gauss(y - 0.145, 0.018) * f
    // Very slight lived-in asymmetry across the cheek and one corner of the mouth.
    const mouth = gauss(y - my, 0.022) * f * gauss(x, 0.038)
    if (wear.kind === 'darnell' || wear.kind === 'javon') {
      x *= 1 - 0.079 * mouth
      y += 0.115 * (y - my) * mouth
    }
    y += 0.0012 * sin(wear.seed * 3 + x * 53) * mouth
    z += 0.021 * (lip - 1) * mouth + 0.00092 * sin(43 * x + 2) * mid * f
    if (y < 0.026 && z < 0.035) {
      const bottom = sat((0.026 - y) * 22)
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
    x *= 1 - neck * inset * .82
    z = blend(z, -0.019, neck * inset * .90)
    if (y < 0.005 && z < 0.058) {
      const sink = sat((0.005 - y) / 0.028)
      x *= 1 - 0.65 * sink
      z = blend(z, -0.017, sink)
    }
    if (wear.kind === 'javon') {
      const crop = sat((y - 0.146) / 0.062)
      x *= 1 + 0.038 * crop
      y += 0.005 * crop
    }
    pos[u] = x
    pos[u + 1] = y
    pos[u + 2] = z
    // All eight forms share the same vertex order. Use the unposed first
    // form as the UV template so colour sticks to each lip and moving lid.
    const k = u / 3
    const px = rest[u] * 0.01,
      py = rest[u + 1] * 0.01,
      pz = rest[u + 2] * 0.01
    uv[k * 2] = left + size * max(0.02, min(0.98, px / 162 + 0.5))
    uv[k * 2 + 1] = 1 - top - size * max(0.02, min(0.98, (198 - py) / 210))
    coverage[2 * k] = sat((pz - 18) / 36)
    coverage[2 * k + 1] = wear.kind === 'javon' ? 1 : wear.kind === 'darnell' ? 2 : wear.field ? 1 : 0
    const brow = gauss(abs(px) - 32, 26) * gauss(py - 142, 10) * f
    raise[u + 1] = 0.0036 * brow
    let shade = (0.92 + 0.14 * f) * (1 - 0.09 * sat((0.019 - y) * 51))
    shade *= 1 + 0.22 * gauss(abs(px) - 32, 23) * gauss(py - 123, 16) * f
    if (abs(px) < 28 && abs(py - 50) < 15 && pz > 58) {
      const back = sat((93 - pz - px * px * 0.01) / 5)
      shade *= 1 - 0.91 * back
      coverage[2 * k] *= 1 - back
    }
    if (abs(px) < 23 && py > 73 && py < 81 && pz > 85)
      shade *= 1 - 0.61 * sat((95 - pz) / 6) * gauss(abs(px) - 11, 5)
    if (deltas[0].array[u + 1] < -0.008) shade *= 0.55
    col[u] = skin.r * shade
    col[u + 1] = skin.g * shade
    col[u + 2] = skin.b * shade
  }
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setAttribute('coverage', new T.BufferAttribute(coverage, 2))
  g.morphTargetsRelative = true
  g.morphAttributes.position = [...deltas, new T.BufferAttribute(raise, 3)]
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return { g, anchor }
}
export function sculpt(cut, head, wear) {
  const { kind, student, seed } = wear
  const { g, anchor } = geometry(wear)
  skinMat.map = surfaces.faces
  const mesh = new T.Mesh(g, skinMat)
  mesh.name = 'Anatomical face • ' + kind
  head.add(mesh)
  mesh.castShadow = mesh.receiveShadow = true
  const { line, oval } = cut.points(head)
  const [[ex, ey], [, my, mz]] = anchor
  const specs =
    ['darnell', 'mina', 'ellis', 'sol', 'porter'].includes(kind) || (student && seed % 5 === 0)
  const gaze = eyes(head, g, wear)
  for (const side of [-1, 1]) {
    if (specs) {
      const rim = kind === 'sol' ? '#ac8050' : kind === 'mina' ? '#5e3327' : '#1c1b1c'
      let path = []
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * PI * 2,
          cs = cos(a),
          sn = sin(a),
          u = Math.sign(cs) * abs(cs) ** (kind === 'sol' ? 0.94 : 0.72)
        const xx = side * (ex + 0.004 + u * 0.028),
          yy = ey - 0.005 + 0.0185 * Math.sign(sn) * abs(sn) ** 0.78 + u * 0.001
        const zz = 0.094 - 0.01 * u - 0.003 * u * u
        path.push([xx, yy, zz, 0.00072 + max(0, sn) * 0.00094])
      }
      line(rim, path, 0.0017, 8)
      if (!student) spectacles(head, path, side, ex, ey)

      line(
        rim,
        [
          [side * (ex + 0.031), ey + 0.002, 0.081],
          [side * 0.074, ey + 0.006, 0.071],
          [side * 0.082, ey + 0.004, 0.001],
          [side * 0.081, ey - 0.008, -0.024],
        ],
        0.00141,
        7,
      )
      if (!student) oval('#d2b27b', side * 0.066, ey + 0.002, 0.081, 0.0026, 0.001, 0.0016)
    }
  }
  if (specs)
    line(
      '#312b28',
      [
        [-0.009, ey + 0.003, 0.102],
        [0, ey + 0.006, 0.105],
        [0.009, ey + 0.003, 0.102],
      ],
      0.0018,
      7,
    )
  // Interior to catch the negative space of a spoken vowel.
  oval('#251116', 0, my - 0.004, mz - 0.021, 0.027, 0.013, 0.006, 22, 9)
  const teeth = cut.bone(head, 'Upper teeth', 0, my, mz - 0.006)
  cut.points(teeth).oval('#bda48c', 0, 0, 0, 0.016, 0.0036, 0.0023, 20, 8)
  return (time, open, blink, voice, look, smile) => {
    const m = mesh.morphTargetInfluences
    const rest = kind === 'javon' ? 0.035 : wear.woman ? 0.015 : 0.02
    m[0] = blend(rest, 1, blink)
    m[1] = 0.29 * open
    teeth.position.y = my + 0.0042 - 0.0048 * sat(open * 1.8)
    m[2] = (kind === 'javon' ? 0.125 : 0.03) + voice * 0.14 + 0.14 * smile
    m[3] = voice * (0.15 + 0.1 * sin(time * 3.4))
    m[4] = voice * (0.48 + 0.48 * sin(time * 3.4)) + 0.1 * cos(time * 1.87)
    gaze(time, m[0], look)
  }
}

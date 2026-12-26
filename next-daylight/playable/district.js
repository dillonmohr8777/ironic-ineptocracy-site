import * as T from 'three'
import { yardKit } from './yard-kit.js'
import { pigments, stream } from './yard-pigments.js'
import { elm } from './canopy.js'
import { daylight, surfaces, makeWater } from './surfaces.js'
import { actor } from './cast.js'
import { groundShade } from './scenery.js'
import { meridian } from './motor.js'

const pi = Math.PI,
  chalk = '#e5d4b6',
  iron = '#29353a',
  oak = '#754426',
  brass = '#c39151'
const V = (...a) => new T.Vector3(...a)
let materials
export function setDressing() {
  if (materials) return materials
  const p = (materials = pigments())
  for (const [id, c] of Object.entries({ amber: 0xffbb68, ice: 0xa5dcff, tail: 0xff2214 })) {
    p.mats[id] = new T.MeshBasicMaterial({
      color: new T.Color(c).multiplyScalar(2.9),
      vertexColors: true,
    })
  }
  for (const [i, name] of [
    'brick',
    'campus',
    'malaga',
    'works',
    'cargo',
    'hangar',
    'roots',
    'stone',
  ].entries()) {
    const tex = (i < 4 ? surfaces.brickwork : surfaces.weathered).clone()
    tex.repeat.set(0.494, 0.494)
    tex.offset.set((i % 2) * 0.5 + 0.003, (i % 4 < 2 ? 0.5 : 0) + 0.003)
    tex.needsUpdate = true
    p.mats[name] = new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: i < 6 ? 0.065 : 0.092,
      roughness: i < 4 ? 0.79 : i < 6 ? 0.53 : 0.91,
      metalness: i === 4 || i === 5 ? 0.27 : 0,
      vertexColors: true,
    })
  }
  return p
}
export function board(root, x, y, z, w, text, bg = '#113d3c', angle = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 208
  const c = canvas.getContext('2d')
  c.fillStyle = bg
  c.fillRect(0, 0, 1024, 208)
  c.lineWidth = 6
  c.strokeStyle = '#fff2d7'
  c.strokeRect(10, 10, 1004, 188)
  c.fillStyle = '#fff4de'
  c.font = 'bold 91px Arial'
  c.textAlign = 'center'
  c.fillText(text, 512, 136, 940)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, w * 0.203), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  mesh.rotation.y = angle
  mesh.userData.sign = true
  root.add(mesh)
}
export function lighting(scene, foreign, night, inside) {
  daylight(scene, inside ? 0.14 : night ? 0.23 : 0.41)
  scene.background = new T.Color(night ? '#48596a' : '#ffd7a5')
  const sun = new T.DirectionalLight(
    inside ? 0xffcf9e : night ? 0x9ac5ff : 0xffd5a4,
    inside ? 1 : night ? 1.23 : 4.35,
  )
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 0.2, far: 167 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.027
  sun.shadow.bias = -0.00019
  const ambient = new T.HemisphereLight(
    inside ? 0xffe5cc : 0xd8eaff,
    0x776965,
    inside ? 1.18 : night ? 0.85 : 1.32,
  )
  scene.add(sun, sun.target, ambient)
  const dome = new T.Group()
  if (!inside) {
    scene.fog = new T.FogExp2(night ? '#536371' : foreign ? '#b8a58f' : '#c3b9b1', night ? 0.016 : 0.011)
    const tex = night ? surfaces.downpour : foreign ? surfaces.coast : surfaces.inland
    const sphere = new T.Mesh(
      new T.SphereGeometry(240, 64, 32),
      new T.MeshBasicMaterial({
        map: tex,
        side: T.BackSide,
        fog: false,
        toneMapped: false,
        color: night ? 0x8299bd : 0xffffff,
      }),
    )
    sphere.rotation.y = -pi * 0.5
    dome.add(sphere)
    scene.add(dome)
  }
  const count = night ? 1400 : 520,
    pts = new Float32Array(count * 3),
    rand = stream(171)
  for (let i = 0; i < pts.length; i += 3) {
    let x = rand() * 54 - 27,
      y = rand() * 22 - 2,
      z = rand() * 54 - 27
    pts.set([x, y, z], i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pts, 3))
  const mist = new T.Points(
    geo,
    new T.PointsMaterial({
      size: night ? 0.028 : 0.025,
      opacity: inside ? 0.15 : night ? 0.4 : 0.33,
      transparent: true,
      depthWrite: false,
      color: 0xffe2af,
    }),
  )
  scene.add(mist)
  return (pos, t) => {
    dome.position.copy(pos)
    sun.target.position.copy(pos)
    sun.position.copy(pos).add(V(-32, night ? 26 : 19, -41))
    materials.wind.value = t
    mist.position.set(pos.x, 0, pos.z)
    for (let i = 1; i < pts.length; i += 3)
      pts[i] = ((((i * 13.137 + (night ? -8 : 1.2) * t) % 22) + 22) % 22) - 2
    geo.attributes.position.needsUpdate = true
  }
}
function facade(k, x, z, width, floors, color, coast, rand, angle = 0) {
  const { box, solid, panel } = k,
    h = floors * 3.25 + 0.54
  const variant = coast
    ? floors === 2
      ? 'hangar'
      : rand() > 0.32
        ? 'malaga'
        : 'works'
    : rand() > 0.55
      ? 'campus'
      : 'brick'
  if (floors >= 2) {
    const H = variant === 'hangar' ? 7.2 : variant === 'campus' ? 13.6 : 12.2 + (floors - 3) * 0.91
    const W = width * 0.5
    k.turn(x, z, angle, () => {
      const pigment = new T.Color('#fff3db').multiplyScalar(0.84 + rand() * 0.32)
      solid('bond', color, 0, H * 0.5, -4.32, width, H, 8.55, 3.1)
      k.face(variant, pigment, [
        [-W, 0, 0],
        [W, 0, 0],
        [W, H, 0],
        [-W, H, 0],
      ])
      for (const a of [-1, 1]) {
        k.turn(W * a, -4.31, (a * pi) / 2, () =>
          k.face(variant, pigment, [
            [-4.31, 0, 0],
            [4.31, 0, 0],
            [4.31, H, 0],
            [-4.31, H, 0],
          ]),
        )
        postPipe(a * W)
      }
      function postPipe(u) {
        k.post(u - 0.13, 0.5 * H, 0.06, 0.089, H, 0.089, iron)
        for (let y = 1; y < H; y += 2.7) box(u - 0.13, y, 0.06, 0.19, 0.048, 0.17, '#806855')
      }
      const edge = variant === 'campus' ? '#c7ab83' : variant === 'malaga' ? '#cdb891' : '#514946'
      box(0, H + 0.09, -4.18, width + 0.34, 0.27, 9.08, edge)
      box(0, H + 0.32, -4.23, width + 0.12, 0.23, 8.89, iron)
      for (let j = 0; j < 4; j++) {
        const offs = (rand() - 0.5) * width * 0.72
        box(offs, H + 0.99, -2 - rand() * 3, 1.25, 1.43, 1.48, j % 2 ? '#654a40' : '#626362')
      }
      if (variant !== 'hangar') {
        for (let q of [-1, 0, 1])
          for (let a = 0; a < 4; a++) {
            const y = H * [0.096, 0.33, 0.558, 0.785][a],
              u = q * width * 0.311
            if (a === 0 && q === 0) continue
            if (variant === 'malaga' && a) {
              const dx = width * 0.245
              box(u, y, 0.33, dx, 0.098, 0.71, edge)
              box(u, y + 0.88, 0.69, dx, 0.045, 0.048, iron)
              for (let l = 0; l < 14; l++)
                box(u + dx * (l / 13 - 0.5), y + 0.44, 0.685, 0.031, 0.88, 0.029, iron)
              if (rand() > 0.49) box(u, y + 2.2, 0.46, dx, 0.082, 0.94, '#9d6242', undefined, 0.27)
            } else if (variant !== 'works') box(u, y, 0.071, width * 0.217, 0.086, 0.165, edge)
            if (rand() < 0.13) box(u, y + 0.03, 0.064, 1.22, 0.048, 0.115, '#e0b483', 'amber')
          }
      }
      for (let j = 0; j < 3; j++) box(0, 0.09 + j * 0.115, 0.55 - j * 0.15, 2.45, 0.12, 0.29, edge)
    })
    return
  }
  k.turn(x, z, angle, () => {
    solid(coast ? 'tile' : 'bond', color, 0, h * 0.5, -5, width, h, 10, 2.85)
    for (let j = 0; j < floors; j++) {
      box(0, j * 3.25 + 0.24, 0.07, width + 0.2, 0.27, 0.36, '#b5a797')
      for (let i = -width * 0.5 + 1.6; i < width * 0.5 - 1; i += 3) {
        let base = j * 3.25 + 1.85
        box(i, base, 0.044, 1.67, 2.24, 0.14, iron)
        if (!j && Math.abs(i) < 1.8) {
          box(i, 1.38, 0.15, 1.5, 2.73, 0.1, oak)
          box(i, 1.85, 0.24, 1.13, 1.38, 0.09, iron)
          box(i + 0.52, 1.12, 0.29, 0.1, 0.36, 0.14, brass)
          box(i, 0.18, 0.43, 2.26, 0.35, 0.91, '#8a8379')
        } else {
          let lit = rand() < 0.28
          panel(i, base, 0.125, 1.56, 2.1, lit ? 'room' : 'sash', lit ? '#fff2ac' : '#d1d9ed')
          box(i, base - 1.12, 0.16, 1.91, 0.16, 0.44, chalk)
          box(i, base, 0.16, 0.062, 2.18, 0.046, iron)
          if (lit) box(i, base + 0.83, 0.155, 1.33, 0.048, 0.02, 'white', 'amber')
          if (coast && j) {
            box(i, base - 1.32, 0.51, 2.38, 0.16, 1.09, chalk)
            box(i, base - 0.4, 1, 2.29, 0.07, 0.05, iron)
            for (let o = -1; o < 1.11; o += 0.22) box(i + o, base - 0.88, 1, 0.035, 1, 0.035, iron)
          }
        }
      }
    }
    box(0, h, 0.1, width + 0.35, 0.39, 0.62, chalk)
    box(0, h + 0.28, 0.06, width + 0.18, 0.13, 0.39, iron)
    box(width / 2 - 0.4, h * 0.5, 0.18, 0.13, h, 0.15, '#5a574a')
    if (coast)
      box(0, 3, 0.71, width * 0.9, 0.17, 1.6, rand() > 0.5 ? '#27645e' : '#a34232', undefined, 0.2)
    else {
      box(0, h + 0.68, -3, width * 0.89, 1.36, 5, '#4f4541')
      box(width * 0.31, h + 1, -3, 0.86, 2.3, 1.4, '#8f4c37')
    }
  })
}
export function lamp(k, x, z) {
  k.post(x, 2.64, z, 0.11, 5.28, 0.11, iron)
  k.post(x, 0.35, z, 0.36, 0.7, 0.36, iron)
  k.box(x, 5.28, z, 0.59, 0.2, 0.6, iron)
  k.box(x, 5.04, z, 0.34, 0.39, 0.34, 'white', 'amber')
}
export function cityCar(color, truck = false) {
  const body = meridian(color, truck)
  const add = (c, x, y, z, w, h, d, intensity = 0) => {
    const o = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({
        color: c,
        metalness: 0.38,
        roughness: 0.29,
        emissive: c,
        emissiveIntensity: intensity,
      }),
    )
    o.position.set(x, y, z)
    body.add(o)
    return o
  }
  for (const side of [-1, 1]) {
    add(0xe3260e, 0.634 * side, 0.827, -2.336, 0.426, 0.063, 0.031, 3.3)
    add(0x121217, 0.67 * side, 0.43, -2.336, 0.142, 0.07, 0.1)
    add(color, 0.75 * side, 1.4, -0.49, 0.054, 0.053, 1.5)
  }
  add(0xede4d6, 0, 0.645, -2.317, 0.445, 0.135, 0.03)
  if (truck) {
    add(0x4b5145, 0, 1.53, -0.77, 1.86, 0.95, 2.45)
    for (let j = -1; j < 2; j++) add(0x272e29, 0, 1.82, -0.83 + j * 0.7, 1.9, 0.49, 0.06)
    add(0x8b7843, 0, 1.67, -2.011, 1.55, 0.074, 0.07)
    for (let s of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(0x303127, s * (0.41 + i * 0.22), 1.5, -2.019, 0.043, 1, 0.065)
      add(0x26291e, s * 0.953, 1.44, -0.786, 0.064, 0.079, 2.39)
      add(0x958263, s * 0.635, 1.995, -1.964, 0.103, 0.11, 0.102, 1)
    }
    const spare = new T.Mesh(
      new T.TorusGeometry(0.323, 0.105, 12, 32),
      new T.MeshStandardMaterial({ color: 0x191c1c }),
    )
    spare.position.set(0, 1.432, -2.11)
    body.add(spare)
  }
  return body
}
function furnishings(k, stage, wall) {
  const { box, post, panel, solid, pad } = k
  pad('pavers', chalk, 0, 0, 20, 20, 0, 3.3)
  const study = stage.type === 'study',
    bunk = stage.type === 'hangar'
  const paint = bunk ? '#738274' : study ? '#315353' : '#a68c69'
  for (let j = 0; j < 4; j++)
    k.turn(0, 0, (j * pi) / 2, () => {
      box(0, 1.9, -10, 20.2, 3.8, 0.2, paint)
      for (const y of [0.13, 1.05, 3.48, 3.66]) box(0, y, -9.849, 20, 0.14, 0.11, oak)
      for (let x = -9; x < 10; x += 1.4) box(x, 0.53, -9.82, 0.045, 1, 0.07, oak)
      for (const x of [-5, 4]) {
        box(x, 2.1, -9.83, 3.23, 2, 0.14, iron)
        panel(x, 2.1, -9.742, 3.1, 1.92, 'sash')
        for (let a = 0; a < 8; a++) box(x, 3 - a * 0.14, -9.7, 3.15, 0.078, 0.16, chalk, undefined, 0.4)
        box(x, 1.1, -9.67, 3.57, 0.17, 0.46, chalk)
        for (const d of [-1, 1])
          for (let i = 0; i < 5; i++)
            post(
              x + d * (1.58 + i * 0.109),
              1.76,
              -9.52 + Math.sin(i) * 0.045,
              0.16,
              2.9,
              0.16,
              bunk ? iron : '#622f2d',
            )
      }
      box(0, 1.55, -9.71, 2, 3.1, 0.17, oak)
      for (const y of [0.86, 2.25]) box(0, y, -9.58, 1.67, 1.2, 0.09, '#543f30')
      post(0.71, 1.28, -9.48, 0.09, 0.23, 0.09, brass)
    })
  box(0, 3.91, 0, 20, 0.23, 20, chalk)
  for (const a of [-1, 1]) {
    wall(a * 6, 0, 8, 0.24, 3.8, paint)
    wall(0, a * 4.6, 0.24, 3.26, 3.8, paint)
    for (const y of [0.2, 3.55]) box(a * 6, y, 0, 8, 0.2, 0.34, oak)
    for (let z of [-2.5, 2.5]) {
      let x = 8.8 * a
      wall(x, z, 1.29, 3.35, 2.62, oak)
      for (let r = 0; r < 5; r++) {
        box(x, r * 0.5 + 0.2, z, 1.42, 0.074, 3.45, '#483223')
        for (let i = -8; i <= 8; i++)
          box(
            x - a * 0.65,
            r * 0.5 + 0.41,
            z + i * 0.181,
            0.15,
            0.19 + (((i + 9) * 13 + r) % 7) * 0.029,
            0.16,
            [iron, '#966751', '#657477', brass, '#af9a70'][(i + 9 + r) % 5],
          )
      }
    }
    for (const b of [-1, 1]) {
      const x = a * 4.6,
        z = b * 5.7
      box(x, 0.021, z, 5.64, 0.026, 6.5, study ? '#813d30' : '#525d63')
      for (let q of [-1, 1]) box(x + q * 2.59, 0.041, z, 0.044, 0.012, 6.25, brass)
      const h = bunk ? 1.4 : 0.51
      wall(x, b * 8.2, 3.36, 1.34, h, study ? oak : '#664538')
      for (let j = -1; j <= 1; j++)
        box(x + j * 1.04, h + 0.1, b * 8.2, 1.017, 0.26, 1.28, bunk ? '#8e9779' : '#b4a28b')
      box(x, h + 0.46, b * 8.76, 3.32, 0.84, 0.22, study ? oak : iron)
      post(a * 2, 1.04, b * 2, 0.048, 2.08, 0.048, brass)
      k.put('tapered', a * 2, 2, b * 2, 0.85, 0.51, 0.85, 'white', 'amber')
    }
  }
  for (let i = 0; i < 5; i++) box(0, 0.066 + i * 0.096, 0, 1.58 - i * 0.075, 0.096, 1.58 - i * 0.075, oak)
}
function prop(k, g, rand) {
  const { box, post, panel } = k
  k.turn(g.x, g.y, 0, () => {
    if (g.prop === 'bench') {
      for (let i = -2; i <= 2; i++) box(0, 0.54, i * 0.155, 2.45, 0.083, 0.135, oak)
      for (let i of [-1, 1]) box(0.94 * i, 0.25, 0, 0.14, 0.5, 0.64, iron)
    } else if (g.prop === 'door') {
      for (let a of [-1, 1]) box(a * 1.09, 1.6, 0, 0.18, 3.2, 0.2, iron)
      box(0, 3.16, 0, 2.36, 0.14, 0.26, iron)
      box(0, 2.98, 0, 1.2, 0.077, 0.13, 'white', 'amber')
    } else if (g.prop === 'board') {
      for (let a of [-1, 1]) post(a * 1.1, 1.21, 0, 0.082, 2.42, 0.082, iron)
      box(0, 1.7, 0, 2.68, 1.63, 0.13, oak)
      for (let i = 0; i < 13; i++)
        box(
          (rand() - 0.5) * 2,
          1.7 + (rand() - 0.5) * 1.12,
          0.084 + i * 0.003,
          0.23 + rand() * 0.23,
          0.34,
          0.016,
          i % 3 ? chalk : '#c79559',
          undefined,
          0,
          0,
          rand() * 0.44 - 0.22,
        )
    } else {
      for (let a of [-1, 1]) for (let b of [-1, 1]) box(0.89 * a, 0.428, b * 0.4, 0.07, 0.86, 0.07, iron)
      box(0, 0.88, 0, 2, 0.11, 1.03, oak)
      if (g.prop === 'radio') {
        box(0, 1.15, 0, 0.85, 0.47, 0.54, iron)
        post(-0.27, 1.73, 0, 0.016, 0.78, 0.016, iron)
        box(0.09, 1.2, 0.28, 0.4, 0.12, 0.03, 'white', 'ice')
        for (let i = 0; i < 4; i++) box(-0.29 + i * 0.15, 1.039, 0.28, 0.08, 0.078, 0.024, '#939587')
      } else {
        for (let i = 0; i < 10; i++)
          box(
            -0.36,
            0.95 + i * 0.024,
            0,
            0.51,
            0.02,
            0.72,
            i % 3 ? chalk : '#da9e52',
            undefined,
            0,
            rand() * 0.22,
            0,
          )
        if (g.prop === 'desk') {
          box(0.4, 0.971, 0, 0.72, 0.048, 0.55, iron)
          box(0.4, 1.17, -0.24, 0.72, 0.44, 0.026, iron, undefined, -0.15)
          box(0.4, 1.17, -0.223, 0.647, 0.383, 0.016, '#42616d', undefined, -0.15)
        }
      }
    }
  })
}
export function district(stage, foreign, idx) {
  const scene = new T.Scene(),
    k = yardKit(scene, setDressing()),
    rand = stream(7283 + idx * 73),
    type = stage.type
  const inside = ['flat', 'study', 'hangar'].includes(type),
    forest = ['forest', 'ridge'].includes(type),
    port = type === 'port',
    night = forest || type === 'park' || type === 'motel' || type === 'ruins'
  const light = lighting(scene, foreign, night, inside),
    bounds = inside ? 9.22 : 28,
    blocks = [],
    cast = [],
    traffic = []
  const wall = (x, z, w, d, h, c, id) => {
    blocks.push([x - w / 2 - 0.32, z - d / 2 - 0.32, x + w / 2 + 0.32, z + d / 2 + 0.32])
    k.box(x, h * 0.5, z, w, h, d, c, id)
  }
  const { box, solid, post, pad } = k
  let water
  const pts = [...stage.goals, ...stage.extras]
  const clear = (x, z, r) =>
    pts.every((g) => Math.hypot(x - g.x, z - g.y) > r) && Math.abs(x) > 3.4 && Math.hypot(x, z - 23) > 4
  if (inside) {
    furnishings(k, stage, wall)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const l = new T.PointLight(a === b ? 0xffbc72 : 0xadd7ff, 19, 13, 1.55)
        l.position.set(4.3 * a, 2.89, 4.4 * b)
        scene.add(l)
      }
  } else {
    pad(forest ? 'grass' : 'pavers', forest ? '#6a8157' : chalk, 0, 0, port ? 64 : 168, 160, 0, 3.81)
    if (forest || type === 'ruins') {
      const size = forest ? 3.7 : 6.4
      for (let i = -11; i <= 11; i++)
        for (let j = -11; j <= 11; j++)
          k.turn(i * size, j * size, (((i * i + Math.abs(i + j)) % 4) * pi) / 2, () =>
            k.pad(
              forest ? 'roots' : 'stone',
              forest ? '#aeafa6' : '#e8dbb8',
              0,
              0,
              size + 0.008,
              size + 0.008,
              0.022,
              size + 0.008,
            ),
          )
    }
    if (port) {
      for (let j = -4; j <= 4; j++) {
        const z = j * 8
        k.post(30, 0.72, z, 0.32, 1.49, 0.32, iron)
        if (j !== 4) for (let y of [0.49, 1.06]) k.link([30, y, z], [30, y, z + 8], 0.057, iron)
        box(26, 0, z, 4, 0.07, 0.087, '#d2953d')
        if (j % 3 === 0) {
          for (let a of [-1, 1])
            for (let b of [-1, 1]) {
              const x = 29 + a * 1.9
              k.link([x, 0.04, z + b * 1.77], [29 + a * 1.46, 13, z + b], 0.24, '#963622', 'box')
              k.link([x, 0.04, z + b * 1.77], [29 - a * 1.46, 10, z + b], 0.119, '#973e23', 'box')
            }
          for (let y of [12, 14]) box(36, y, z, 29, 0.31, 0.44, '#bf5723')
          for (let l = 0; l < 16; l++)
            k.link([21.5 + l * 1.8, 12, z], [23.3 + l * 1.8, 14, z], 0.14, '#994027', 'box')
          k.post(46, 9, z, 0.084, 6, 0.084, iron)
          box(46, 5.79, z, 2, 0.35, 0.71, iron)
          box(29, 13.15, z, 3.61, 2.6, 2.32, '#a55438')
          box(29, 13.36, z + 1.18, 3.33, 1.05, 0.14, iron)
        }
      }
    }
    if (!forest) {
      if (!port && type !== 'ruins')
        for (let d of [0, pi / 2])
          k.turn(0, 0, d, () => {
            pad('road', '#605d56', 0, 0, 8.3, 112, 0.017, 6)
            for (let j = -9; j <= 9; j++) box(0, 0.023, j * 5, 0.107, 0.01, 2.05, '#e1b965')
            for (let a of [-1, 1]) {
              box(3.95 * a, 0.025, 0, 0.123, 0.01, 108, chalk)
              box(4.21 * a, 0.061, 0, 0.31, 0.1, 102, '#b39985')
            }
          })
      for (let j = 0; j < 4; j++) {
        if (port && j === 3) continue
        for (let i = -3; i <= 3; i++) {
          if (!i || (port && i > 1)) continue
          const a = (j * pi) / 2,
            x = -Math.sin(a) * 34 + Math.cos(a) * i * 12,
            z = -Math.cos(a) * 34 - Math.sin(a) * i * 12
          facade(
            k,
            x,
            z,
            11.93,
            type === 'base' ? 2 : type === 'motel' ? 2 : type === 'park' ? 3 : 3 + Math.floor(rand() * 4),
            foreign
              ? ['#c4ab80', '#e6d4be', '#cc9557'][Math.abs(i) % 3]
              : ['#9d6552', '#a5644e', '#bf957c'][Math.abs(i) % 3],
            foreign,
            rand,
            a,
          )
        }
      }
      for (let s of [-1, 1])
        for (let i = -3; i <= 3; i++) {
          if (i === 0) continue
          lamp(k, s * 4.76, i * 8.88)
          if (!foreign && Math.abs(i) > 1) elm(k, s * 9, i * 9.83, 6 + rand() * 4, 2.3, '#8d9b58', 1)
        }
      if (type === 'base' || port || type === 'ruins') {
        for (let i = 0; i < 17; i++) {
          const x = rand() * 45 - 22,
            z = rand() * 45 - 22
          if (!clear(x, z, 5) || Math.abs(z) < 3) continue
          const h = type === 'ruins' ? rand() * 1.6 + 0.42 : 2.48
          wall(x, z, 4, 2.17, h, i % 2 ? '#fff2dd' : '#98c6c1', 'cargo')
          for (let sign of [-1, 1]) {
            box(x, h * 0.5, z + sign * 1.096, 4.06, 0.056, 0.06, iron)
            box(x, h, z + sign * 1.096, 4.09, 0.092, 0.092, iron)
          }
          if (i % 4 === 0) box(x, h * 1.51, z, 4, h, 2.17, '#d8cfbc', 'hangar')
          for (let q of [-1.962, 1.962]) box(x + q, h / 2, z + 1.1, 0.085, h, 0.087, iron)
        }
        for (let s of [-1, 1]) {
          post(27 * s, 7, -27, 0.7, 14, 0.7, iron)
          box(27 * s, 14, -27, 9.62, 0.64, 0.76, '#cb8e48')
          box(27 * s, 13.5, -27, 2, 1.42, 1.42, iron)
          box(27 * s, 13.5, -26.26, 1.6, 0.61, 0.06, 'white', 'ice')
        }
        if (port) {
          water = new T.Mesh(new T.PlaneGeometry(120, 220), makeWater())
          water.position.set(92, -0.47, 0)
          water.rotation.x = -pi / 2
          scene.add(water)
          for (let i = -2; i <= 2; i++) {
            box(64, 0.3, i * 22, 8, 3, 18, iron)
            box(64, 1.31, i * 22, 8.12, 0.42, 18.18, '#973419')
            box(64, 3, i * 22, 6.2, 4, 5, chalk)
            post(64, 7, i * 22, 0.21, 10, 0.21, iron)
            for (let l = -2; l <= 2; l++) box(60.84, 4.18, i * 22 + l * 0.84, 0.22, 0.74, 0.61, iron)
            box(64, 5.1, i * 22, 7, 0.12, 5.7, iron)
            for (let b of [-1, 1])
              for (let a of [-1, 1])
                box(64 + a * 1.88, 2.96, i * 22 + 5.8 * b, 3.53, 2.43, 5.48, '#c6bb98', 'cargo')
          }
        }
      }
      if (['park', 'campus', 'square'].includes(type)) {
        for (let s of [-1, 1])
          for (let a of [-1, 1]) {
            pad('grass', '#828657', s * 17, a * 17, 21, 21, 0.036, 3.9)
            for (let q of [-1, 1]) {
              const x = s * (12 + rand() * 9),
                z = a * (15 + q * 7)
              if (clear(x, z, 2.7)) {
                elm(k, x, z, 7 + rand() * 3, 2.7, '#77884e', 1)
                blocks.push([x - 0.53, z - 0.53, x + 0.53, z + 0.53])
              }
            }
            for (let i = -2; i <= 2; i++) box(s * 17 + i, 0.051, a * 10, 1, 0.023, 1.9, '#ae9c81')
          }
      }
      if (!foreign) {
        for (let i = 0; i < 3; i++) {
          const obj = cityCar([0x4c6f7e, 0x6e4039, 0xd0cac1][i])
          scene.add(obj)
          traffic.push(obj)
        }
      }
      for (let i = 0; i < (foreign ? 3 : 7); i++) {
        const who = actor('student', 13 + i, foreign)
        scene.add(who.root)
        cast.push(who)
      }
      if (!port && type !== 'ruins') {
        for (const a of [0, pi * 0.5, pi, pi * 1.5])
          k.turn(0, 0, a, () => {
            for (let n = -4; n <= 4; n++) box(n * 0.825, 0.048, -6.68, 0.393, 0.019, 2.18, '#c3bca2')
            for (let n = -5; n <= 5; n++) {
              const h = 8 + rand() * 32
              solid('bond', '#5a574d', n * 10, h / 2, -64 - rand() * 24, 9.86, h, 12, 4)
              for (let y = 2; y < h; y += 3.1)
                for (let x = -3; x < 4; x += 1.6)
                  box(n * 10 + x, y, -57.91, 1.19, 1.52, 0.084, rand() > 0.82 ? '#d7b788' : '#484446')
            }
            for (const side of [-1, 1]) {
              post(side * 5.86, 2.74, -7.38, 0.132, 5.48, 0.132, iron)
              box(side * 5.86, 5, -7.38, 0.64, 1.68, 0.56, iron)
              for (let y = 0; y < 3; y++)
                box(
                  side * 5.86,
                  5.51 - y * 0.48,
                  -7.068,
                  0.34,
                  0.34,
                  0.065,
                  y == 0 ? '#eb3b24' : '#22282b',
                  y == 0 ? 'tail' : 'plaster',
                )
            }
          })
      }
      if (!foreign) {
        for (let a = 0; a < 8; a++) {
          const parked = cityCar([0x443129, 0x354857, 0x68524b, 0xbbac95][a % 4])
          parked.position.set(
            (a % 2 ? 1 : -1) * 3.22,
            0.07,
            (a % 2 ? 1 : -1) * (11.1 + Math.floor(a / 2) * 6.79),
          )
          parked.rotation.y = a % 2 ? pi : 0
          if (clear(parked.position.x * 1.2, parked.position.z, 3)) scene.add(parked)
        }
      }
      const name = {
        park: 'LANGLEY   COURT',
        campus: 'CAMBRIDGE',
        motel: 'MOTOR   LODGE',
        square: 'PLAZA',
        port: 'PUERTO   DE   MÁLAGA',
        ruins: 'EAST   HALL',
        base: 'FLIGHT   LINE',
      }[type]
      board(scene, 12, 3.94, -32.7, 10, name, night ? '#902e24' : '#213c40')
    } else {
      for (let i = 0; i < 2600; i++) {
        const x = rand() * 78 - 39,
          z = rand() * 78 - 39
        k.put('blob', x, 0.07, z, rand() * 0.38, 0.1 + rand() * 0.23, rand() * 0.42, '#776850', 'stone')
        if (i % 3 === 0) k.panel(x, 0.19, z, 0.83, 0.55, 'spray', '#849d5f', -0.41, rand() * pi)
      }
      for (let i = 0; i < 96; i++) {
        const x = (rand() - 0.5) * 97,
          z = (rand() - 0.5) * 97
        if (!clear(x, z, 2.2)) continue
        elm(k, x, z, 6 + rand() * 9, 2.1 + rand() * 2.1, '#607c49', i % 3 ? 2 : 1)
        blocks.push([x - 0.58, z - 0.58, x + 0.58, z + 0.58])
        for (let j = 0; j < 7; j++)
          k.put(
            'blob',
            x + rand() * 3 - 1.5,
            0.26,
            z + rand() * 3 - 1.5,
            1.38,
            0.71,
            1.18,
            j % 2 ? '#444638' : '#626455',
          )
      }
      for (let i = 0; i < 190; i++)
        k.put('blob', Math.cos(i) * 64, rand() * 5, Math.sin(i) * 64, 22, rand() * 23 + 6, 18, '#4c534d')
    }
    if (night) {
      for (let s of [-1, 1]) {
        let l = new T.PointLight(0xffad51, 112, 28, 1.55)
        l.position.set(s * 5, 4.7, s * 9)
        scene.add(l)
      }
    }
  }
  let friend
  for (const g of pts) {
    if (g.prop === 'person') {
      const companion = actor(foreign ? 'kit' : stage.lead === 'javon' ? 'darnell' : 'javon', 2, foreign)
      companion.root.position.set(g.x, 0.04, g.y)
      scene.add(companion.root)
      friend = companion
    } else if (g.prop === 'car') {
      const obj = cityCar(0x233748)
      obj.position.set(g.x, 0.03, g.y)
      obj.rotation.y = pi * 0.7
      scene.add(obj)
    } else prop(k, g, rand)
  }
  const player = actor(stage.lead, 2, foreign),
    shade = groundShade()
  scene.add(player.root, shade)
  const lampLight = new T.PointLight(0xffce8b, inside ? 6 : night ? 12 : 0, 7, 1.58)
  scene.add(lampLight)
  const ring = new T.Mesh(
    new T.RingGeometry(1, 1.08, 64),
    new T.MeshBasicMaterial({
      color: 0xffc575,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  ring.rotation.x = -pi / 2
  scene.add(ring)
  k.finish()
  const hazards = Array.from({ length: stage.danger > 1 && stage.danger !== 4 ? 3 : 0 }, () => {
    const m = ring.clone()
    m.material = ring.material.clone()
    m.material.color.set(0xff6445)
    scene.add(m)
    return m
  })
  return {
    scene,
    inside,
    bounds,
    blocks,
    player,
    hazards,
    update(s, t, dt, target) {
      const { x, z } = s,
        root = player.root
      root.position.set(x, 0.047, z)
      root.rotation.y = s.face
      shade.position.set(x, 0.077, z)
      player.pose({ t, dt, speed: s.pace, cap: !foreign, crouch: s.crouch, gesture: s.reach > 0 })
      lampLight.position.set(x + 0.26, 1.55, z + 0.6)
      light(root.position, t)
      ring.position.set(target.x, 0.098, target.y)
      ring.scale.setScalar(0.85 + 0.08 * Math.sin(t * 3))
      if (water) water.material.uniforms.time.value = t
      if (friend) {
        friend.root.lookAt(x, 0.04, z)
        friend.pose({ t, dt, talk: !!s.reading, cap: !foreign })
      }
      for (let i = 0; i < cast.length; i++) {
        const a = cast[i],
          f = i % 2 ? -1 : 1
        a.root.position.set((5.48 + 0.43 * (i % 3)) * f, 0.05, Math.sin(t * 0.057 + i * 2) * 26)
        a.root.rotation.y = Math.cos(t * 0.057 + i * 2) > 0 ? 0 : pi
        a.pose({ t, dt, speed: 1.15 })
      }
      traffic.forEach((car, i) => {
        car.position.set(i % 2 ? -2 : 2, 0.04, (((t * 6.75 + i * 32) % 98) - 49) * (i % 2 ? 1 : -1))
        car.rotation.y = i % 2 ? 0 : pi
      })
    },
  }
}
// Continuous world coordinates, with five streamed road sections around the vehicle.
export function highway(stage, foreign, index) {
  const scene = new T.Scene(),
    light = lighting(scene, foreign, index === 1, false),
    rand = stream(2701 + index)
  const road = (d, u = 0) => {
    const offset = 27 * Math.sin(d / 97 + index) + 11 * Math.cos(d / 56) + 17 * Math.sin(d / 182)
    const yaw = Math.atan(
      (-27 / 97) * Math.cos(d / 97 + index) +
        (11 / 56) * Math.sin(d / 56) -
        (17 / 182) * Math.cos(d / 182),
    )
    return { x: offset + u * Math.cos(yaw), z: -d - u * Math.sin(yaw), yaw }
  }
  const far = stage.length
  let water
  if (foreign) {
    water = new T.Mesh(new T.PlaneGeometry(240, far + 300), makeWater())
    water.rotation.x = -pi / 2
    water.position.set(121, -2, -far / 2)
    scene.add(water)
  }
  const slices = new Map()
  function chunk(n) {
    const root = new T.Group(),
      d = n * 120,
      ki = yardKit(root, setDressing()),
      r = stream(573 + 181 * n + index),
      { box, post } = ki
    scene.add(root)
    for (let i = d; i < d + 120; i += 3) {
      const pt = (a, u, y) => {
        let q = road(a, u)
        return [q.x, y, q.z]
      }
      function strip(a, b, y, id, c, du = 5) {
        ki.face(
          id,
          c,
          [pt(i, a, y), pt(i, b, y), pt(i + 3, b, y), pt(i + 3, a, y)],
          (b - a) / du,
          3 / du,
          a / du,
          i / du,
        )
      }
      strip(-7.4, 7.4, 0, 'road', '#676569', 6.7)
      strip(-0.07, 0.07, 0.023, 'plaster', '#ecbe64')
      for (let s of [-1, 1]) {
        strip(s === 1 ? 7.4 : -74, s === 1 ? (foreign ? 11 : 74) : -7.4, -0.085, 'grass', '#839058', 4.8)
        strip(s * 6.89 - 0.076, s * 6.89 + 0.076, 0.019, 'plaster', chalk)
        if (i % 9 === 0) strip(s * 3.56 - 0.07, s * 3.56 + 0.07, 0.019, 'plaster', chalk)
        if (i % 6 === 0) {
          const b = road(i, s * 7.68)
          post(b.x, 0.33, b.z, 0.101, 0.83, 0.101, iron)
          ki.link(pt(i, s * 7.68, 0.6), pt(i + 6, s * 7.68, 0.6), 0.173, iron, 'box')
          box(b.x, 0.75, b.z, 0.19, 0.1, 0.078, 'white', s === -1 ? 'ice' : 'amber')
        }
      }
    }
    for (let i = d; i < d + 120; i += 15) {
      for (let s of [-1, 1]) {
        let a = road(i, s * (14 + r() * 6))
        if (i % 45 === 0) {
          const l = road(i, s * 8.4)
          lamp(ki, l.x, l.z)
        }
        if (foreign && s > 0) continue
        let urban = Math.floor((i + index * 190) / 335) % 3 === 0
        if (urban)
          facade(
            ki,
            a.x,
            a.z,
            13,
            Math.floor(r() * 5) + 2,
            foreign ? '#d3ab89' : '#a66448',
            foreign,
            r,
            a.yaw - (s * pi) / 2,
          )
        else {
          elm(ki, a.x, a.z, 6 + r() * 7, 3.6, '#819958', 1)
          const b = road(i + 5, s * (28 + r() * 9))
          elm(ki, b.x, b.z, 8 + r() * 10, 4.5, '#576a4f', 2)
          ki.put('blob', b.x + s * 18, -3, b.z, 51, 12 + r() * 21, 56, foreign ? '#987e66' : '#4c6157')
        }
      }
    }
    if (n % 3 === 1 || n === 0) {
      const a = road(d + 65)
      ki.turn(a.x, a.z, a.yaw, () => {
        for (const s of [-1, 1]) post(s * 7.94, 3.37, 0, 0.23, 6.76, 0.23, iron)
        box(0, 6.95, 0, 16.34, 0.41, 0.39, iron)
      })
      const name = foreign
        ? index === 8
          ? 'SALIDA   COSTA'
          : 'MÁLAGA   PUERTO'
        : index === 8
          ? 'NORTH    BOSTON'
          : index === 3
            ? 'LANGLEY    193'
            : 'SOUTH    I-95'
      board(root, a.x, 6.45, a.z + 0.44, 8.1, name, foreign ? '#164f8e' : '#136154', a.yaw)
    }
    ki.finish()
    return root
  }
  const player = cityCar(foreign ? 0x4b5040 : 0x183049, foreign)
  scene.add(player)
  const tail = new T.PointLight(0xff3618, 3, 4)
  tail.position.set(0, 0.91, -2.6)
  player.add(tail)
  const spot = new T.SpotLight(0xffedce, 150, 34, 0.43, 0.7, 1.55)
  spot.position.set(0, 1.05, 2.05)
  spot.target.position.set(0, 0, 15)
  player.add(spot, spot.target)
  const cars = Array.from({ length: 11 }, (_, i) => {
    const car = cityCar([0x263842, 0x883829, 0xeee1cb, 0x414948, 0x546472][i % 5], foreign && i % 3 === 1)
    scene.add(car)
    return {
      car,
      lane: i % 3 === 0 ? -2.1 : i % 2 ? 1.72 : 5.32,
      at: 56 + i * 31,
      speed: i % 3 === 0 ? -12 : 6 + rand() * 4,
    }
  })
  return {
    scene,
    cars,
    player,
    road,
    update(s, t, dt) {
      const now = Math.floor(s.d / 120)
      for (let n = now - 1; n <= now + 2; n++) if (!slices.has(n)) slices.set(n, chunk(n))
      for (let [n, root] of slices)
        if (n < now - 1 || n > now + 2) {
          scene.remove(root)
          dispose(root)
          slices.delete(n)
        }
      const a = road(s.d, s.lane)
      player.position.set(a.x, 0.036, a.z)
      player.rotation.order = 'YXZ'
      player.rotation.y = a.yaw + pi - s.steer * 0.118
      player.rotation.z = 0.024 * s.steer
      player.rotation.x = s.brake ? 0.013 : 0
      player.userData.roll(s.d)
      tail.intensity = s.brake ? 12 : 2
      light(player.position, t)
      if (water) water.material.uniforms.time.value = t
      for (const [i, c] of cars.entries()) {
        c.at += c.speed * dt
        if (c.at < s.d - 16) c.at = s.d + 190 + i * 13
        const b = road(c.at, c.lane)
        c.car.visible = c.at > s.d - 15 && c.at < s.d + 192
        c.car.userData.roll(c.at)
        c.car.position.set(b.x, 0.033, b.z)
        c.car.rotation.y = b.yaw + (c.speed < 0 ? 0 : pi)
      }
    },
  }
}
export function dispose(root) {
  const shared = new Set(Object.values(materials.mats))
  root.traverse((o) => {
    o.geometry?.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.sign) o.material.map.dispose()
    if (o.isDirectionalLight) o.shadow.dispose()
    if (o.isSkinnedMesh) o.skeleton?.dispose()
    if (o.material && !shared.has(o.material)) {
      for (const m of [].concat(o.material)) m.dispose()
    }
  })
}

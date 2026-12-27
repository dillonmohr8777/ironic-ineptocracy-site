import * as T from 'three'
import { yardKit } from './yard-kit.js'
import { pigments, stream } from './yard-pigments.js'
import { elm } from './canopy.js'
import { daylight, surfaces, makeWater, makeSky, weather } from './surfaces.js'
import { actor } from './cast.js'
import { contacts } from './contact.js'
import { roleAt } from './roles.js'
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
  // Procedural hardwood planks for interior townhouse & study floors
  if (typeof document !== 'undefined') {
    const paintShared = (id, w, h, draw, opts = {}, repeat = [1, 1]) => {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = h
      draw(cv.getContext('2d'), w, h)
      const tex = new T.CanvasTexture(cv)
      tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.repeat.set(repeat[0], repeat[1])
      tex.anisotropy = 4
      p.mats[id] = opts.basic
        ? new T.MeshBasicMaterial({ map: tex, transparent: !!opts.transparent, depthWrite: opts.depthWrite ?? true, blending: opts.blending ?? T.NormalBlending, opacity: opts.opacity ?? 1, side: opts.side ?? T.FrontSide })
        : new T.MeshStandardMaterial({ map: tex, roughness: opts.roughness ?? 0.56, metalness: opts.metalness ?? 0.04, vertexColors: !!opts.vertexColors })
      return tex
    }
    paintShared(
      'hardwood',
      512,
      512,
      (c, w, h) => {
        const rr = stream(4242)
        c.fillStyle = '#3a2416'
        c.fillRect(0, 0, w, h)
        const rows = 8, ph = h / rows
        for (let r = 0; r < rows; r++) {
          const offset = (r % 3) * 168
          for (let k = -1; k < 3; k++) {
            const x = k * 256 + offset, y = r * ph
            const tone = 72 + rr() * 34
            c.fillStyle = `rgb(${Math.round(tone * 1.18)}, ${Math.round(tone * 0.72)}, ${Math.round(tone * 0.42)})`
            c.fillRect(x + 2, y + 1, 252, ph - 2)
            for (let s = 0; s < 14; s++) {
              c.fillStyle = rr() > 0.5 ? 'rgba(28,14,6,0.14)' : 'rgba(180,128,74,0.08)'
              c.fillRect(x + 2, y + rr() * ph, 252, 1 + rr() * 2)
            }
            c.fillStyle = 'rgba(20,10,5,0.45)'
            c.fillRect(x, y, 2, ph)
            c.fillRect(x, y, 256, 1.5)
          }
        }
      },
      { roughness: 0.48, vertexColors: true },
      [1, 1],
    )
    // Venetian blind shadow/light slats cast on floor
    paintShared(
      'blindGlow',
      256,
      256,
      (c, w, h) => {
        c.clearRect(0, 0, w, h)
        for (let i = 0; i < 9; i++) {
          const y = 18 + i * 24
          const g = c.createLinearGradient(0, y, 0, y + 12)
          g.addColorStop(0, 'rgba(255,222,166,0)')
          g.addColorStop(0.45, 'rgba(255,222,166,0.38)')
          g.addColorStop(1, 'rgba(255,222,166,0)')
          c.fillStyle = g
          c.fillRect(14, y, w - 28, 12)
        }
        const mask = c.createRadialGradient(w / 2, h * 0.3, 18, w / 2, h * 0.48, w * 0.5)
        mask.addColorStop(0, 'rgba(255,255,255,1)')
        mask.addColorStop(1, 'rgba(255,255,255,0)')
        c.globalCompositeOperation = 'destination-in'
        c.fillStyle = mask
        c.fillRect(0, 0, w, h)
      },
      { basic: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.52 },
    )
    // Soft radial road/ground light pool decal (reused by streetlamps & pier bollards)
    paintShared(
      'lampPool',
      128,
      128,
      (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.48)
        g.addColorStop(0, 'rgba(255,204,126,0.52)')
        g.addColorStop(0.38, 'rgba(255,178,88,0.2)')
        g.addColorStop(1, 'rgba(255,155,62,0)')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      },
      { basic: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.65 },
    )
    // Soft radial dirt trail decal (no hard rectangular plates on forest floor)
    paintShared(
      'trailWisp',
      128,
      128,
      (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w * 0.48)
        g.addColorStop(0, 'rgba(66,50,36,0.68)')
        g.addColorStop(0.55, 'rgba(58,44,32,0.34)')
        g.addColorStop(1, 'rgba(52,38,28,0)')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      },
      { basic: true, transparent: true, depthWrite: false, opacity: 0.72 },
    )
    // Soft diagonal sun/moon volumetric shaft texture
    paintShared(
      'godRay',
      128,
      256,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, 'rgba(218,236,255,0.42)')
        g.addColorStop(0.45, 'rgba(214,230,248,0.22)')
        g.addColorStop(1, 'rgba(200,220,240,0)')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        const m = c.createLinearGradient(0, 0, w, 0)
        m.addColorStop(0, 'rgba(255,255,255,0)')
        m.addColorStop(0.42, 'rgba(255,255,255,1)')
        m.addColorStop(0.58, 'rgba(255,255,255,1)')
        m.addColorStop(1, 'rgba(255,255,255,0)')
        c.globalCompositeOperation = 'destination-in'
        c.fillStyle = m
        c.fillRect(0, 0, w, h)
      },
      { basic: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.78, side: T.DoubleSide },
    )
    // Soft horizontal sea-mist & forest ground-fog wisp
    paintShared(
      'fogWisp',
      192,
      192,
      (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.48)
        g.addColorStop(0, 'rgba(214,224,232,0.34)')
        g.addColorStop(0.55, 'rgba(196,210,222,0.14)')
        g.addColorStop(1, 'rgba(190,204,218,0)')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
      },
      { basic: true, transparent: true, depthWrite: false, opacity: 0.42, side: T.DoubleSide },
    )
    // Original corkboard with pinned cards & red connecting yarn (zero spoilers)
    paintShared(
      'cork',
      512,
      320,
      (c, w, h) => {
        const rr = stream(8811)
        c.fillStyle = '#6c492d'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 4200; i++) {
          c.fillStyle = rr() > 0.5 ? 'rgba(42,24,10,0.18)' : 'rgba(176,128,82,0.14)'
          c.fillRect(rr() * w, rr() * h, 2 + rr() * 3, 2)
        }
        const pins = [
          [78, 86, 86, 108, '#efe3c8'],
          [198, 72, 92, 114, '#e3cfa9'],
          [326, 94, 84, 102, '#efe3c8'],
          [428, 78, 72, 98, '#f0d8a8'],
          [136, 212, 96, 86, '#eadec4'],
          [272, 224, 102, 82, '#e8d2a2'],
          [406, 216, 86, 90, '#efe3c8'],
        ]
        for (const [x, y, pw, ph, col] of pins) {
          c.save()
          c.translate(x, y)
          c.rotate((rr() - 0.5) * 0.14)
          c.fillStyle = 'rgba(0,0,0,0.28)'
          c.fillRect(-pw / 2 + 4, -ph / 2 + 5, pw, ph)
          c.fillStyle = col
          c.fillRect(-pw / 2, -ph / 2, pw, ph)
          c.fillStyle = '#4c565d'
          c.fillRect(-pw / 2 + 8, -ph / 2 + 12, pw - 16, ph * 0.48)
          c.fillStyle = '#332f2c'
          for (let l = 0; l < 3; l++) c.fillRect(-pw / 2 + 10, ph * 0.12 + l * 9, (pw - 22) * (0.6 + rr() * 0.35), 3)
          c.restore()
        }
        c.strokeStyle = '#c42c1d'
        c.lineWidth = 2.6
        for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 5], [3, 6], [4, 5], [5, 6]]) {
          c.beginPath()
          c.moveTo(pins[a][0], pins[a][1] - pins[a][3] * 0.36)
          c.lineTo(pins[b][0], pins[b][1] - pins[b][3] * 0.36)
          c.stroke()
        }
        for (const [x, y, , ph] of pins) {
          c.fillStyle = '#e63322'
          c.beginPath()
          c.arc(x, y - ph * 0.36, 5.5, 0, Math.PI * 2)
          c.fill()
        }
      },
      { roughness: 0.92 },
    )
    // Red-cream striped cafe awning fabric
    paintShared(
      'awning',
      256,
      128,
      (c, w, h) => {
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i % 2 ? '#efe2c7' : '#8e2d24'
          c.fillRect(i * (w / 8), 0, w / 8, h)
        }
        c.fillStyle = 'rgba(0,0,0,0.12)'
        c.fillRect(0, h - 18, w, 18)
      },
      { roughness: 0.85 },
    )
    // Glowing original motel neon-style sign (zero trademark logos)
    paintShared(
      'vacancy',
      512,
      128,
      (c, w, h) => {
        c.fillStyle = '#182124'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#ff9d4a'
        c.lineWidth = 8
        c.strokeRect(10, 10, w - 20, h - 20)
        c.shadowColor = '#ff5a2a'
        c.shadowBlur = 18
        c.fillStyle = '#ffd2a0'
        c.font = 'bold 64px Arial'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('VACANCY', w / 2, h / 2 + 2)
      },
      { basic: true },
    )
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
  let skyMat = null
  if (!inside) {
    scene.fog = new T.FogExp2(night ? '#3d4c5c' : foreign ? '#c2b19a' : '#b7afa8', night ? 0.0155 : 0.0105)
    skyMat = makeSky(night ? 'night' : foreign ? 'coast' : 'inland')
    const sphere = new T.Mesh(new T.SphereGeometry(240, 48, 28), skyMat)
    dome.add(sphere)
    scene.add(dome)
  }
  const count = night ? 1500 : 480,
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
      size: night ? 0.032 : 0.025,
      opacity: inside ? 0.14 : night ? 0.44 : 0.28,
      transparent: true,
      depthWrite: false,
      color: night ? 0xcadbf2 : 0xffe2af,
    }),
  )
  scene.add(mist)
  return (pos, t) => {
    dome.position.copy(pos)
    sun.target.position.copy(pos)
    sun.position.copy(pos).add(V(foreign && !night ? 32 : -32, night ? 26 : 19, -41))
    materials.wind.value = t
    weather.time.value = t
    weather.night.value = night ? 1 : 0
    weather.foreign.value = foreign ? 1 : 0
    if (skyMat) skyMat.uniforms.time.value = t
    mist.position.set(pos.x, 0, pos.z)
    for (let i = 1; i < pts.length; i += 3)
      pts[i] = ((((i * 13.137 + (night ? -10.5 : 1.1) * t) % 22) + 22) % 22) - 2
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
export function lamp(k, x, z, pool = true) {
  k.post(x, 2.64, z, 0.11, 5.28, 0.11, iron)
  k.post(x, 0.35, z, 0.36, 0.7, 0.36, iron)
  k.box(x, 5.28, z, 0.59, 0.2, 0.6, iron)
  k.box(x, 5.04, z, 0.34, 0.39, 0.34, 'white', 'amber')
  if (pool && materials?.mats?.lampPool) k.panel(x, 0.068, z, 8.6, 8.6, 'lampPool', 0xffffff, -pi / 2)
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
  }
  const plate = new T.Mesh(
    new T.BoxGeometry(0.445, 0.135, 0.03),
    new T.MeshBasicMaterial({ color: 0xe6e1d5 }),
  )
  plate.position.set(0, 0.645, -2.317)
  body.add(plate)
  if (truck) {
    // True Z-aligned rounded canvas tarp arch: rotateX first, then rotateZ, then scale arch height.
    const tarpGeo = new T.CylinderGeometry(0.94, 0.94, 2.48, 16, 1, false, 0, pi)
    tarpGeo.rotateX(pi / 2)
    tarpGeo.rotateZ(pi / 2)
    tarpGeo.scale(1, 0.46, 1)
    const tarp = new T.Mesh(tarpGeo, new T.MeshStandardMaterial({ color: 0x454d3f, roughness: 0.92 }))
    tarp.position.set(0, 1.9, -0.78)
    tarp.castShadow = true
    body.add(tarp)
    add(0x4b5145, 0, 1.48, -0.77, 1.88, 0.88, 2.48)
    for (let j = -1; j < 2; j++) add(0x2a2f26, 0, 1.92, -0.8 + j * 0.74, 1.92, 0.045, 0.055)
    add(0x8b7843, 0, 1.67, -2.015, 1.56, 0.07, 0.065)
    for (let s of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(0x303127, s * (0.41 + i * 0.22), 1.48, -2.022, 0.04, 0.95, 0.06)
      add(0x26291e, s * 0.956, 1.44, -0.786, 0.06, 0.075, 2.42)
      add(0xdc3a22, s * 0.72, 0.86, -2.29, 0.22, 0.08, 0.04, 2.8)
      add(0x958263, s * 0.635, 1.92, -1.97, 0.095, 0.09, 0.09, 0.8)
    }
    const spare = new T.Mesh(
      new T.TorusGeometry(0.323, 0.105, 12, 32),
      new T.MeshStandardMaterial({ color: 0x191c1c, roughness: 0.92 }),
    )
    spare.position.set(0, 1.41, -2.14)
    body.add(spare)
    add(0x363b33, 0, 1.41, -2.14, 0.34, 0.34, 0.06)
  }
  return body
}
function furnishings(k, stage, wall) {
  const { box, post, panel, pad } = k
  const study = stage.type === 'study',
    bunk = stage.type === 'hangar'
  // Warm dark hardwood planks in townhouse & study; concrete pavers in deployment hangar
  pad(bunk ? 'pavers' : 'hardwood', bunk ? '#a5aca0' : '#d8b794', 0, 0, 20, 20, 0, bunk ? 3.3 : 3.2)
  const paint = bunk ? '#677568' : study ? '#2a4748' : '#8f7758'
  for (let j = 0; j < 4; j++)
    k.turn(0, 0, (j * pi) / 2, () => {
      box(0, 1.9, -10, 20.2, 3.8, 0.2, paint)
      for (const y of [0.13, 1.05, 3.48, 3.68]) box(0, y, -9.849, 20, 0.14, 0.11, oak)
      for (let x = -9; x < 10; x += 1.4) box(x, 0.53, -9.82, 0.045, 1, 0.07, oak)
      for (const x of [-5, 4]) {
        box(x, 2.1, -9.83, 3.23, 2, 0.14, iron)
        panel(x, 2.1, -9.742, 3.1, 1.92, 'sash')
        for (let a = 0; a < 8; a++) box(x, 3 - a * 0.14, -9.7, 3.15, 0.078, 0.16, chalk, undefined, 0.4)
        box(x, 1.1, -9.67, 3.57, 0.17, 0.46, chalk)
        // Venetian blinds light slats cast onto floor & slanted window light shafts
        if (!bunk) {
          panel(x, 0.064, -7.8, 3.15, 3.5, 'blindGlow', 0xffffff, -pi / 2)
          panel(x, 1.38, -8.35, 3.0, 2.75, 'godRay', 0xffe0ad, -0.58)
        }
        for (const d of [-1, 1])
          for (let i = 0; i < 5; i++)
            post(
              x + d * (1.58 + i * 0.109),
              1.76,
              -9.52 + Math.sin(i) * 0.045,
              0.16,
              2.9,
              0.16,
              bunk ? iron : '#542624',
            )
      }
      // Framed doorway casing & brass handle
      box(0, 1.55, -9.71, 2, 3.1, 0.17, oak)
      for (const s of [-1, 1]) box(s * 1.07, 1.55, -9.67, 0.16, 3.25, 0.24, '#3e2719')
      box(0, 3.16, -9.67, 2.32, 0.18, 0.26, '#3e2719')
      for (const y of [0.86, 2.25]) box(0, y, -9.58, 1.67, 1.2, 0.09, '#4c382a')
      post(0.71, 1.28, -9.48, 0.09, 0.23, 0.09, brass)
      // Framed wall art print between windows
      if (!bunk && j % 2 === 0) {
        box(-0.6, 2.15, -9.81, 0.08, 0.08, 0.05, iron)
        box(-2.4, 2.1, -9.82, 1.15, 0.85, 0.06, '#3d281a')
        panel(-2.4, 2.1, -9.78, 0.98, 0.68, 'cork', 0xe8d9bf)
      }
    })
  // Ceiling timber beams & central hanging pendant fixture
  box(0, 3.91, 0, 20, 0.23, 20, '#d6cab6')
  for (const bx of [-6, -2, 2, 6]) box(bx, 3.74, 0, 0.24, 0.22, 20, '#4a3120')
  post(0, 3.45, 0, 0.04, 0.82, 0.04, iron)
  k.put('tapered', 0, 3.04, 0, 0.92, 0.34, 0.92, '#2d3b37')
  k.put('ball', 0, 2.94, 0, 0.22, 0.18, 0.22, 'white', 'amber')
  for (const a of [-1, 1]) {
    wall(a * 6.5, 0, 6.8, 0.24, 3.8, paint)
    wall(0, a * 5.2, 0.24, 2.5, 3.8, paint)
    // Doorway trim frames facing the open center corridor
    for (const y of [0.2, 3.55]) box(a * 6.5, y, 0, 6.8, 0.2, 0.34, oak)
    box(a * 3.1, 1.9, 0, 0.18, 3.8, 0.36, '#3d2618')
    box(0, 1.9, a * 3.95, 0.36, 3.8, 0.18, '#3d2618')
    for (let z of [-2.5, 2.5]) {
      let x = 8.8 * a
      wall(x, z, 1.29, 3.35, 2.62, oak)
      for (let r = 0; r < 5; r++) {
        box(x, r * 0.5 + 0.2, z, 1.42, 0.074, 3.45, '#422d1e')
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
      box(x, 0.021, z, 5.64, 0.026, 6.5, study ? '#723026' : '#435157')
      for (let q of [-1, 1]) box(x + q * 2.59, 0.041, z, 0.044, 0.012, 6.25, brass)
      const h = bunk ? 1.4 : 0.51
      wall(x, b * 8.2, 3.36, 1.34, h, study ? oak : '#593b2f')
      for (let j = -1; j <= 1; j++)
        box(x + j * 1.04, h + 0.1, b * 8.2, 1.017, 0.26, 1.28, bunk ? '#848e70' : '#a8967e')
      box(x, h + 0.46, b * 8.76, 3.32, 0.84, 0.22, study ? oak : iron)
      post(a * 2.15, 0.96, b * 2.15, 0.052, 1.92, 0.052, brass)
      k.put('tapered', a * 2.15, 1.88, b * 2.15, 0.72, 0.44, 0.72, '#ead6b2', 'amber')
      // Warm practical floor-lamp light pool beneath each corner lamp
      panel(a * 2.15, 0.058, b * 2.15, 4.4, 4.4, 'lampPool', 0xffffff, -pi / 2)
    }
  }
  // Low central walnut coffee table with open manila folder, scattered notes & ceramic mugs
  box(0, 0.28, 0, 1.85, 0.08, 1.08, '#4e2f1b')
  for (const lx of [-0.78, 0.78]) for (const lz of [-0.4, 0.4]) post(lx, 0.14, lz, 0.06, 0.28, 0.06, iron)
  box(-0.35, 0.345, -0.06, 0.52, 0.028, 0.36, '#d9ab6a', undefined, 0, 0.18, 0)
  box(-0.32, 0.365, -0.04, 0.46, 0.012, 0.32, chalk, undefined, 0, 0.28, 0)
  box(0.28, 0.34, 0.12, 0.32, 0.018, 0.4, '#efe4cc', undefined, 0, -0.22, 0)
  post(0.54, 0.385, -0.22, 0.095, 0.13, 0.095, '#d5cec2')
  post(0.36, 0.385, -0.26, 0.095, 0.13, 0.095, '#2b4342')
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
      box(0, 1.7, 0, 2.74, 1.69, 0.13, '#442b1a')
      if (materials?.mats?.cork) panel(0, 1.7, 0.072, 2.54, 1.5, 'cork', 0xffffff)
      for (let i = 0; i < 7; i++)
        box(
          (rand() - 0.5) * 1.8,
          1.7 + (rand() - 0.5) * 0.96,
          0.084 + i * 0.002,
          0.2 + rand() * 0.16,
          0.24,
          0.014,
          i % 3 ? chalk : '#c79559',
          undefined,
          0,
          0,
          rand() * 0.34 - 0.17,
        )
    } else {
      for (let a of [-1, 1]) for (let b of [-1, 1]) box(0.89 * a, 0.428, b * 0.4, 0.07, 0.86, 0.07, iron)
      box(0, 0.88, 0, 2.08, 0.11, 1.06, oak)
      if (g.prop === 'radio') {
        box(0, 1.15, 0, 0.85, 0.47, 0.54, iron)
        post(-0.27, 1.73, 0, 0.016, 0.78, 0.016, iron)
        box(0.09, 1.2, 0.28, 0.4, 0.12, 0.03, 'white', 'ice')
        for (let i = 0; i < 4; i++) box(-0.29 + i * 0.15, 1.039, 0.28, 0.08, 0.078, 0.024, '#939587')
      } else {
        // Layered manila evidence folders, contact sheets, coffee mug & brass banker's lamp
        for (let i = 0; i < 7; i++)
          box(
            -0.38 + (i % 2) * 0.08,
            0.948 + i * 0.019,
            (rand() - 0.5) * 0.08,
            0.48,
            0.016,
            0.66,
            i % 3 ? chalk : '#d49d56',
            undefined,
            0,
            (rand() - 0.5) * 0.38,
            0,
          )
        for (let i = 0; i < 3; i++)
          box(0.08 + i * 0.14, 0.945, 0.24 - i * 0.09, 0.22, 0.008, 0.16, '#efe6d1', undefined, 0, rand() * 0.5, 0)
        post(-0.78, 0.99, 0.22, 0.092, 0.12, 0.092, '#cfc6b8')
        post(-0.72, 1.22, -0.32, 0.045, 0.54, 0.045, brass)
        box(-0.72, 1.48, -0.22, 0.34, 0.12, 0.22, '#245842', 'amber')
        panel(-0.4, 0.942, 0, 2.5, 2.5, 'lampPool', 0xffffff, -pi / 2)
        if (g.prop === 'desk') {
          box(0.4, 0.971, 0, 0.72, 0.048, 0.55, iron)
          box(0.4, 1.17, -0.24, 0.72, 0.44, 0.026, iron, undefined, -0.15)
          box(0.4, 1.17, -0.223, 0.647, 0.383, 0.016, '#5f9eb0', 'ice', -0.15)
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
        const l = new T.PointLight(a === b ? 0xffae5a : 0x8fb8e6, a === b ? 24 : 9, 12.5, 1.65)
        l.position.set(4.1 * a, 2.35, 4.1 * b)
        scene.add(l)
      }
    const centerPool = new T.PointLight(0xffb96b, 14, 9, 1.6)
    centerPool.position.set(0, 2.75, 0)
    scene.add(centerPool)
  } else {
    pad(forest ? 'grass' : 'pavers', forest ? '#6a8157' : chalk, port ? -14 : 0, 0, port ? 92 : 168, 160, 0, 3.81)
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
        // Mooring bollard + coiled hemp rope + pier edge warm bollard light
        k.post(28.5, 0.34, z + 3.2, 0.44, 0.68, 0.44, '#1f262a')
        k.post(28.5, 0.68, z + 3.2, 0.58, 0.14, 0.58, '#2b3236')
        k.put('trim', 28.5, 0.16, z + 3.2, 0.72, 0.72, 0.9, '#9f8558', undefined, pi / 2)
        k.post(27.2, 0.55, z + 1.5, 0.16, 1.1, 0.16, iron)
        k.box(27.2, 1.05, z + 1.5, 0.22, 0.14, 0.22, 'white', 'amber')
        if (materials?.mats?.lampPool) k.panel(27.2, 0.068, z + 1.5, 4.8, 4.8, 'lampPool', 0xffffff, -pi / 2)
        if (j !== 4) for (let y of [0.49, 1.06]) k.link([30, y, z], [30, y, z + 8], 0.057, iron)
        box(26, 0, z, 4, 0.07, 0.087, '#d2953d')
        // Harbor shipping pallets + strapped crates + cable drum
        if (j % 2 === 0 && clear(22.5, z + 2, 4)) {
          box(22.5, 0.08, z + 2, 1.8, 0.14, 1.6, '#7a5a38')
          box(22.3, 0.52, z + 2.1, 1.15, 0.76, 1.05, '#9d7c52')
          box(22.8, 0.45, z + 1.5, 0.72, 0.62, 0.68, '#5f6b56')
          k.post(24.2, 0.52, z + 2.4, 1.05, 0.78, 1.05, '#685038')
        }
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
          water = new T.Mesh(new T.PlaneGeometry(140, 240), makeWater())
          water.position.set(98, -0.47, 0)
          water.rotation.x = -pi / 2
          scene.add(water)
          // Quay whitewater foam line + rolling low sea mist planes
          box(32.1, -0.34, 0, 1.15, 0.08, 160, '#dce6ec')
          if (materials?.mats?.fogWisp) {
            for (let m = 0; m < 12; m++) {
              k.panel(36 + rand() * 38, 0.8 + rand() * 2.4, (m - 5.5) * 10.5, 24 + rand() * 14, 7 + rand() * 5, 'fogWisp', 0xdae6ef, 0, (rand() - 0.5) * 0.4)
            }
          }
          // Waterfront cafe awnings & patio tables along the west side plaza
          if (materials?.mats?.awning) {
            for (const cz of [-16, -6, 6, 16]) {
              if (!clear(-24.5, cz, 2.2)) continue
              box(-26.8, 3.05, cz, 3.6, 0.14, 5.2, '#ffffff', 'awning', 0, 0, -0.26)
              for (const dz of [-1.4, 1.4]) {
                post(-24.8, 0.42, cz + dz, 0.09, 0.82, 0.09, iron)
                post(-24.8, 0.84, cz + dz, 1.05, 0.06, 1.05, '#dfd3bd')
                box(-23.85, 0.44, cz + dz, 0.42, 0.86, 0.42, iron)
              }
            }
          }
          // Distant warm headland lighthouse beacon tower
          post(108, 6.5, -62, 2.6, 13, 2.6, '#d9cfc0')
          box(108, 13.4, -62, 3.1, 1.4, 3.1, iron)
          k.put('ball', 108, 13.5, -62, 1.6, 1.6, 1.6, 'white', 'amber')
          // Foreground pallet + crate + mooring coil framing harbor plaza view
          box(14.2, 0.08, 5.2, 1.9, 0.14, 1.6, '#7a5a38')
          box(14.0, 0.54, 5.1, 1.05, 0.78, 0.96, '#9d7c52')
          box(14.6, 0.44, 5.5, 0.68, 0.58, 0.64, '#56644f')
          k.put('trim', 16.0, 0.12, 4.8, 0.78, 0.78, 0.92, '#a38756', undefined, pi / 2)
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
            pad('grass', '#7b8352', s * 17, a * 17, 21, 21, 0.036, 3.9)
            for (let q of [-1, 1]) {
              const x = s * (12 + rand() * 9),
                z = a * (15 + q * 7)
              if (clear(x, z, 2.7)) {
                elm(k, x, z, 7 + rand() * 3, 2.7, '#77884e', 1)
                blocks.push([x - 0.53, z - 0.53, x + 0.53, z + 0.53])
              }
            }
            // Wrought-iron low park edge fencing & slatted bench + trash bin + hydrant
            for (let f = -7; f <= 7; f += 3.5) {
              post(s * (17 + f * 0.8), 0.42, a * 6.9, 0.09, 0.84, 0.09, iron)
              if (f < 7) box(s * (17 + (f + 1.75) * 0.8), 0.72, a * 6.9, 2.8, 0.06, 0.06, iron)
            }
            if (clear(s * 12.2, a * 8.2, 2.2)) {
              for (let sl = -1; sl <= 1; sl++) box(s * 12.2, 0.46, a * 8.2 + sl * 0.14, 1.9, 0.06, 0.12, oak)
              box(s * 12.2, 0.78, a * 8.2 - a * 0.2, 1.9, 0.28, 0.06, oak)
              for (const lx of [-0.78, 0.78]) box(s * 12.2 + lx, 0.25, a * 8.2, 0.1, 0.5, 0.5, iron)
            }
            post(s * 7.8, 0.42, a * 7.4, 0.42, 0.84, 0.42, '#222b2e')
            if (s === 1 && a === 1) {
              post(4.95, 0.36, 7.8, 0.22, 0.72, 0.22, '#9e281d')
              post(4.95, 0.74, 7.8, 0.18, 0.14, 0.18, '#b53124')
            }
          }
      }
      if (type === 'motel') {
        // Original glowing amber-red Vacancy sign visible beside MOTOR LODGE
        if (materials?.mats?.vacancy) {
          post(17.5, 2.9, -26.5, 0.22, 5.8, 0.22, iron)
          box(17.5, 5.9, -26.5, 6.2, 1.65, 0.36, '#1b2226')
          k.panel(17.5, 5.9, -26.3, 5.9, 1.45, 'vacancy', 0xffffff)
          if (materials?.mats?.lampPool) k.panel(17.5, 0.068, -24.5, 9.5, 9.5, 'lampPool', 0xffffff, -pi / 2)
        }
        // Ice machine cabinet with cool glow
        box(12.2, 1.15, -28.2, 1.65, 2.2, 0.95, '#d5dee2')
        box(12.2, 1.88, -27.7, 1.35, 0.36, 0.08, 'white', 'ice')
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
      // Soft feathered dirt trail + dense understory ferns, mossy sunk rocks, fallen logs & volumetric shafts.
      for (let step = -26; step <= 26; step += 1.9) {
        const px = Math.sin(step * 0.14) * 3.8
        if (materials?.mats?.trailWisp) k.panel(px, 0.048, step, 5.2, 4.4, 'trailWisp', 0xffffff, -pi / 2, step * 0.2)
      }
      for (let i = 0; i < 1800; i++) {
        const x = rand() * 76 - 38,
          z = rand() * 76 - 38
        if (i % 4 === 0) {
          k.put('blob', x, 0.02, z, 0.24 + rand() * 0.28, 0.06 + rand() * 0.09, 0.26 + rand() * 0.28, '#535847', 'stone')
        }
        k.panel(x, 0.24 + rand() * 0.2, z, 1.05 + rand() * 0.65, 0.68 + rand() * 0.45, i % 2 ? 'spray' : 'shoot', i % 3 ? '#59743f' : '#3f5a30', -0.34 - rand() * 0.25, rand() * pi)
      }
      for (let i = 0; i < 142; i++) {
        const ringR = i > 105 ? 30 + rand() * 20 : rand() * 44
        const ang = rand() * pi * 2
        const x = i > 105 ? Math.cos(ang) * ringR : (rand() - 0.5) * 92
        const z = i > 105 ? Math.sin(ang) * ringR : (rand() - 0.5) * 92
        if (!clear(x, z, 2.35)) continue
        const h = i > 105 ? 11 + rand() * 10 : 6.5 + rand() * 10
        elm(k, x, z, h, 2.3 + rand() * 2.4, i % 3 ? '#4c693b' : '#617a45', i > 95 ? 2 : i % 3 ? 2 : 1)
        blocks.push([x - 0.58, z - 0.58, x + 0.58, z + 0.58])
        // Mossy sunk boulders nestled cleanly into roots (never floating gray polyhedra)
        for (let j = 0; j < 3; j++) {
          const bx = x + (rand() - 0.5) * 2.6, bz = z + (rand() - 0.5) * 2.6
          k.put('ball', bx, -0.02, bz, 0.85 + rand() * 0.85, 0.28 + rand() * 0.22, 0.72 + rand() * 0.75, j % 2 ? '#2f3728' : '#3a3c2d')
        }
        // Dense understory shrub ring hugging tree base
        for (let f = 0; f < 4; f++) {
          const fa = rand() * pi * 2
          k.panel(x + Math.cos(fa) * 1.15, 0.45, z + Math.sin(fa) * 1.15, 1.55, 1.05, 'spray', '#4d6639', -0.22, fa)
        }
      }
      // Mossy fallen logs across the forest clearing
      for (let i = 0; i < 12; i++) {
        const lx = (rand() - 0.5) * 44, lz = (rand() - 0.5) * 44
        if (!clear(lx, lz, 3.2)) continue
        k.put('post', lx, 0.24, lz, 0.44, 4.2 + rand() * 2.4, 0.44, '#5a4939', 'bark', pi / 2, rand() * pi)
      }
      // Atmospheric ground fog wisps + diagonal moonlight/canopy god-ray shafts
      if (materials?.mats?.fogWisp) {
        for (let i = 0; i < 22; i++) {
          const fx = (rand() - 0.5) * 52, fz = (rand() - 0.5) * 52
          k.panel(fx, 0.9 + rand() * 1.4, fz, 13 + rand() * 11, 4.2 + rand() * 2.8, 'fogWisp', 0xaec2cf, 0, rand() * pi)
        }
      }
      if (materials?.mats?.godRay) {
        // Guaranteed hero light shafts framing clearing ahead plus scattered canopy rays
        for (const [rx, rz, rw, rotZ] of [[-4.5, 4.5, 5.2, -0.36], [5.8, -1.5, 5.8, -0.34], [0.8, -8.5, 4.8, -0.38]]) {
          k.panel(rx, 7.6, rz, rw, 16.5, 'godRay', 0xc7dcfa, 0, 0.22, rotZ)
        }
        for (let i = 0; i < 8; i++) {
          const rx = (rand() - 0.5) * 38, rz = (rand() - 0.5) * 38 - 6
          k.panel(rx, 8.2, rz, 4.6 + rand() * 2.8, 17, 'godRay', 0xc2d8f2, 0, 0.35 + (rand() - 0.5) * 0.4, -0.34)
        }
      }
      // Distant wooded hill perimeter silhouette
      for (let i = 0; i < 120; i++)
        k.put('ball', Math.cos(i) * 66, 2 + rand() * 6, Math.sin(i) * 66, 24, rand() * 18 + 8, 20, '#36413c')
    }
    if (night) {
      for (let s of [-1, 1]) {
        let l = new T.PointLight(0xffad51, 112, 28, 1.55)
        l.position.set(s * 5, 4.7, s * 9)
        scene.add(l)
      }
    }
  }
  const speakers = new Map()
  for (const g of pts) {
    if (g.prop === 'person') {
      const [role, label] = roleAt(stage,g,foreign)
      const companion = actor(role, 32+speakers.size, foreign)
      companion.label=label
      companion.root.position.set(g.x, 0.04, g.y)
      scene.add(companion.root)
      speakers.set(g,companion)
    } else if (g.prop === 'car') {
      const obj = cityCar(0x233748)
      obj.position.set(g.x, 0.03, g.y)
      obj.rotation.y = pi * 0.7
      scene.add(obj)
    } else prop(k, g, rand)
  }
  const player = actor(stage.lead, 2, foreign)
  scene.add(player.root)
  const ground = contacts(scene,[player,...speakers.values(),...cast],foreign,night,inside)
  const lampLight = new T.PointLight(inside ? 0xffdfbe : night ? 0xffdfb2 : 0xffefe0, 0, 8, 1.75)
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
    hazards, speakers, night,
    lightSubject(subject,eye,portrait){
      // The camera-side fill is kept outside the actor even in a narrow hallway.
      const dx=eye.x-subject.x,dz=eye.z-subject.z,m=1/Math.max(.001,Math.hypot(dx,dz))
      lampLight.position.set(subject.x+(dx*1.93-dz*1.28)*m,2.62,subject.z+(dz*1.93+dx*1.28)*m)
      lampLight.intensity=portrait ? (inside ? 3.6 : night ? 6.8 : 5.8) : inside ? 1.25 : night ? 4.6 : 1.8
    },
    update(s, t, dt, target) {
      const { x, z } = s,
        root = player.root
      root.position.set(x, 0.034, z)
      root.rotation.y = s.face
      // Subtle head-turn look-at toward active objective or nearby companion
      const gx = target.x - x,
        gz = target.y - z
      const goalYaw = Math.PI - Math.atan2(gx, -gz)
      let look = Math.atan2(Math.sin(goalYaw - s.face), Math.cos(goalYaw - s.face))
      if (Math.abs(look) > 1.25) look = 0
      player.pose({ t, dt, speed: s.pace, cap: !foreign && !inside, crouch: s.crouch, gesture: s.reach > 0, look: s.reading ? .08 : look * .55 })
      light(root.position, t)
      ring.position.set(target.x, 0.098, target.y)
      ring.scale.setScalar(0.85 + 0.08 * Math.sin(t * 3))
      if (water) water.material.uniforms.time.value = t
      for(const [g,friend] of speakers) {
        const here=friend.root.position
        const dx=x-here.x,dz=z-here.z
        const bearing=Math.atan2(dx,dz)-friend.root.rotation.y
        const delta=Math.atan2(Math.sin(bearing),Math.cos(bearing))
        friend.root.rotation.y+=delta*(dt>0 ? 1-Math.exp(-dt*5.2) : 1)
        friend.pose({t,dt,talk:s.speaker===g,cap:!foreign,look:delta*.32+.035*Math.sin(t*.9),lookPitch:(friend.height-player.height)*.5})

      }
      for (let i = 0; i < cast.length; i++) {
        const a = cast[i],
          f = i % 2 ? -1 : 1
        a.root.position.set((5.48 + 0.43 * (i % 3)) * f, 0.05, Math.sin(t * 0.057 + i * 2) * 26)
        a.root.rotation.y = Math.cos(t * 0.057 + i * 2) > 0 ? 0 : pi
        a.pose({ t, dt, speed: Math.abs(Math.cos(t*.057+i*2)*1.482), cap: !foreign })
      }
      ground()
      traffic.forEach((car, i) => {
        const dir=i%2?1:-1, lane=-dir*2
        const gap=(z-car.position.z)*dir
        const blocked=gap>0 && gap<5.2 && Math.abs(x-lane)<1.72
        const at=car.userData.travel??(i*32-49)
        car.userData.travel=at>49 ? -49 : at+(blocked?0:dt*6.75)
        car.position.set(lane,.04,car.userData.travel*dir)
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
  const playerPools = player.userData.groundPools
  if (playerPools) scene.add(playerPools)
  const nightDrive = index === 1
  if (player.userData.setLights) player.userData.setLights(true, nightDrive ? 1.35 : 0.45, false)
  const tail = new T.PointLight(0xff3618, 2.2, 4.2)
  tail.position.set(0, 0.44, -3.15)
  player.add(tail)
  const spot = new T.SpotLight(0xffedce, nightDrive ? 240 : 120, 42, 0.46, 0.72, 1.4)
  spot.position.set(0, 1.05, 2.05)
  spot.target.position.set(0, 0, 19)
  player.add(spot, spot.target)
  const cars = Array.from({ length: 18 }, (_, i) => {
    const car = cityCar([0x263842, 0x883829, 0xeee1cb, 0x414948, 0x546472][i % 5], foreign && i % 4 === 1)
    if (car.userData.setLights) car.userData.setLights(nightDrive, i % 3 === 0 ? 1.15 : 0.65, false)
    scene.add(car)
    return {
      car,
      lane: i % 3 === 0 ? -2.1 : i % 2 ? 1.72 : 5.32,
      at: 34 + i * 24,
      speed: i % 3 === 0 ? -12 : 6 + rand() * 4.5,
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
      player.rotation.y = a.yaw + pi - s.steer * 0.132
      player.rotation.z = 0.042 * s.steer
      player.rotation.x = s.brake ? 0.028 : s.speed > 2 ? -0.011 : 0
      if (playerPools) {
        playerPools.position.set(a.x, 0.036, a.z)
        playerPools.rotation.set(0, player.rotation.y, 0)
      }
      player.userData.roll(s.d, s.steer)
      if (player.userData.setLights) player.userData.setLights(true, nightDrive ? 1.35 : 0.45, !!s.brake)
      tail.intensity = s.brake ? 11 : 2.2
      light(player.position, t)
      if (water) water.material.uniforms.time.value = t
      for (const [i, c] of cars.entries()) {
        c.at += c.speed * dt
        if (c.at < s.d - 18) c.at = s.d + 220 + i * 11
        const b = road(c.at, c.lane)
        c.car.visible = c.at > s.d - 16 && c.at < s.d + 225
        c.car.userData.roll(c.at, 0)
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

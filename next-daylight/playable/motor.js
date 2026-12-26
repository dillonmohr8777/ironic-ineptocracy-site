// The fastback faces local +Z.
// Combine fixed pieces by finish so detail costs vertices, not one draw per rivet.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  sides = [-1, 1]
const finish = (color, roughness = 0.49, metalness = 0.08, reflect = 1) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: reflect })
const chromed = finish(0xd9d7c8, 0.25, 0.82, 2.36)
const black = finish(0x14191d, 0.74, 0.1)
const trim = finish(0x283036, 0.29, 0.52, 2)
const tire = finish(0x161617, 0.91)
const white = new T.MeshBasicMaterial({ color: new T.Color(3.45, 2.56, 1.73) })

function parts(parent) {
  const byMaterial = new Map()
  function set(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed()
    geo.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z),
    )
    if (!byMaterial.has(mat)) byMaterial.set(mat, [])
    byMaterial.get(mat).push(geo)
  }
  const slab = (mat, x, y, z, w, h, d, r = 0, rx, ry, rz) =>
    set(
      r ? new RoundedBoxGeometry(w, h, d, r > 0.08 ? 3 : 1, r) : new T.BoxGeometry(w, h, d),
      mat,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    )
  const drum = (mat, x, y, z, r, h, axis = 0, n = 32) =>
    set(
      new T.CylinderGeometry(r, r, h, n),
      mat,
      x,
      y,
      z,
      axis === 2 ? pi / 2 : 0,
      0,
      axis === 1 ? pi / 2 : 0,
    )
  const ring = (mat, x, y, z, r, t, axis = 0) =>
    set(new T.TorusGeometry(r, t, 6, 36), mat, x, y, z, axis === 0 ? pi / 2 : 0, axis === 1 ? pi / 2 : 0)
  function flush() {
    for (const [mat, list] of byMaterial) {
      const geo = mergeGeometries(list)
      const mesh = new T.Mesh(geo, mat)
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
      parent.add(mesh)
    }
    byMaterial.clear()
  }
  return { set, slab, drum, ring, flush }
}
function decal(canvasWidth, canvasHeight, draw, emissive = 0) {
  if (typeof document === 'undefined') return black
  const cv = document.createElement('canvas')
  cv.width = canvasWidth
  cv.height = canvasHeight
  const c = cv.getContext('2d')
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  draw(c, canvasWidth, canvasHeight)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.41,
    alphaTest: 0.37,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: emissive,
  })
}
function ground(parent, w, d) {
  if (typeof document === 'undefined') return
  const mat = decal(192, 384, (c, w, h) => {
    c.filter = 'blur(11px)'
    c.fillStyle = '#07090d'
    c.fillRect(22, 24, w - 44, h - 48)
  })
  const a = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: mat.map, depthWrite: false, transparent: true, opacity: 0.83 }),
  )
  a.rotation.x = -pi / 2
  a.position.y = 0.047
  parent.add(a)
}
// Meridian fastback. Transverse profiles taper through the hood, fenders,
// passenger glass and rear haunches. Each rim rotates about its own axle.
export function meridian(color, utility) {
  const root = new T.Group(),
    body = finish(color, 0.18, 0.55, 2.05),
    { slab, flush, ring } = parts(root)
  const glassTint = finish(0x16242c, 0.12, 0.54, 3.2)
  function loft(profile, material) {
    const verts = [],
      idx = []
    profile.forEach(([z, w, b, h, r], j) => {
      const points = [
        [-w * 0.84, b],
        [-w, b + 0.085],
        [-w, h - 0.108],
        [-w * r, h - 0.021],
        [-w * r * 0.84, h],
        [0, h + 0.022],
        [w * r * 0.84, h],
        [w * r, h - 0.021],
        [w, h - 0.108],
        [w, b + 0.085],
        [w * 0.84, b],
      ]
      for (let [x, y] of points) verts.push(x, y, z)
      if (j)
        for (let i = 0; i < 11; i++) {
          let a = (j - 1) * 11 + i,
            b = (j - 1) * 11 + ((i + 1) % 11)
          idx.push(a, a + 11, b, b, a + 11, b + 11)
        }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    material.side = T.DoubleSide
    const m = new T.Mesh(g, material)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
  loft(
    [
      [-2.26, 0.831, 0.43, 0.823, 0.9],
      [-2.11, 0.925, 0.34, 0.943, 0.84],
      [-1.47, 0.967, 0.285, 1.007, 0.89],
      [-1, 0.956, 0.273, 0.979, 0.86],
      [0.6, 0.926, 0.25, 0.968, 0.85],
      [1.42, 0.962, 0.266, 0.938, 0.84],
      [2.04, 0.909, 0.33, 0.804, 0.92],
      [2.27, 0.78, 0.43, 0.71, 0.85],
    ],
    body,
  )
  loft(
    [
      [-1.71, 0.749, 0.91, 0.98, 0.91],
      [-0.829, 0.841, 0.89, 1.392, 0.8],
      [-0.41, 0.848, 0.912, 1.464, 0.82],
      [0.32, 0.843, 0.909, 1.45, 0.82],
      [1.23, 0.778, 0.885, 0.96, 0.9],
    ],
    glassTint,
  )
  slab(body, 0, 1.45, -0.119, 1.396, 0.061, 1.048, 0.03)
  slab(body, 0, 0.635, -2.24, 1.721, 0.479, 0.144, 0.067)
  slab(trim, 0, 0.419, -2.246, 1.675, 0.177, 0.17, 0.071)
  slab(black, 0, 0.824, -2.266, 1.597, 0.132, 0.119, 0.034)
  slab(body, 0, 0.941, -2.099, 1.769, 0.078, 0.21, 0.032)
  slab(trim, 0, 0.559, 2.26, 1.56, 0.292, 0.101, 0.05)
  ground(root, 2.81, 5.36)
  const hubs = []
  for (let s of sides) {
    slab(black, s * 0.838, 1.174, -0.216, 0.045, 0.519, 0.104, 0.017, 0, 0, s * 0.25)
    slab(chromed, s * 0.857, 0.984, -0.247, 0.023, 0.028, 2.53)
    slab(body, s * 0.956, 1.064, 0.804, 0.295, 0.112, 0.252, 0.047)
    slab(trim, s * 0.936, 0.316, 0, 0.06, 0.096, 1.96)
    slab(chromed, s * 0.86, 0.415, -2.29, 0.214, 0.083, 0.15, 0.039)
    slab(white, s * 0.578, 0.717, 2.209, 0.44, 0.088, 0.13, 0.035)
    for (let k = 0; k < 4; k++) slab(trim, s * 0.447, 0.471 + k * 0.052, 2.321, 0.52, 0.019, 0.035)
    for (let z of [-1.462, 1.417]) {
      ring(black, s * 0.935, 0.391, z, 0.385, 0.042, 1)
      const h = new T.Group(),
        p = parts(h)
      root.add(h)
      h.position.set(0.9 * s, 0.378, z)
      p.drum(tire, 0, 0, 0, 0.373, 0.225, 1)
      p.drum(trim, s * 0.113, 0, 0, 0.261, 0.021, 1)
      p.ring(chromed, s * 0.126, 0, 0, 0.236, 0.012, 1)
      p.drum(chromed, s * 0.137, 0, 0, 0.061, 0.028, 1)
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5
        p.slab(chromed, s * 0.126, 0.133 * Math.cos(a), 0.133 * Math.sin(a), 0.023, 0.203, 0.022, 0, a)
      }
      p.flush()
      hubs.push(h)
    }
  }
  flush()
  root.userData.roll = (d) => {
    for (let h of hubs) h.rotation.x = d / 0.37
  }
  return root
}

// A cut pattern has one smooth surface per swatch and per-vertex pigment.
// All pieces, including small embroidery, go into the same indexed skin.
import * as T from 'three'
import { cloth, fabricMaterial, occlusion } from './fabric.js'

const TAU = Math.PI * 2
const axial = (x, power) => Math.sign(x) * Math.abs(x) ** power
const V = (...p) => new T.Vector3(...p)

export function tailor(root, name, crowd = false) {
  const joints = [],
    offsets = [],
    id = new Map()
  let swatch = cloth.detail
  const surface = name => { swatch = cloth[name] }
  const position = [],
    fabric = [],
    color = [],
    skinIndex = [],
    skinWeight = [],
    index = []
  function bone(parent, label, x = 0, y = 0, z = 0) {
    const b = new T.Bone()
    b.name = label
    b.position.set(x, y, z)
    const offset = b.position.clone()
    if (parent) {
      parent.add(b)
      offset.add(offsets[id.get(parent)])
    }
    id.set(b, joints.length)
    joints.push(b)
    offsets.push(offset)
    return b
  }
  function points(b) {
    const joint = id.get(b),
      base = offsets[joint]
    function add(x, y, z, c, k = 1, blend, weight = 0, material = swatch) {
      const n = position.length / 3
      position.push(base.x + x, base.y + y, base.z + z)
      fabric.push(material, occlusion(base.x+x, base.y+y, base.z+z, material))
      color.push(c.r * k, c.g * k, c.b * k)
      skinIndex.push(joint, blend ? id.get(blend) : 0, 0, 0)
      skinWeight.push(1 - weight, weight, 0, 0)
      return n
    }
    // Profile rows: height, horizontal radius, depth, z, x, light, optional tint.
    function rings(paint, profile, sides = 12, power = 1, sculpt) {
      const first = position.length / 3
      const n = crowd ? Math.max(5, Math.round(sides * 0.64)) : sides
      for (let r = 0; r < profile.length; r++) {
        const [y, rx, rz = rx, z = 0, x = 0, k = 1, tint = paint, blend, weight = 0] = profile[r]
        const c = new T.Color(tint)
        for (let j = 0; j < n; j++) {
          const a = (TAU * j) / n,
            sx = Math.sin(a),
            cz = Math.cos(a)
          const v = { x: x + axial(sx, power) * rx, y, z: z + axial(cz, power) * rz, k }
          if (sculpt) sculpt(v, a, r, sx, cz)
          add(v.x, v.y, v.z, c, v.k * (1 + 0.025 * cz), blend, weight, v.skin ? cloth.skin : swatch)
          if (r === 0) continue
          const i = first + n * r + j,
            next = first + n * r + ((j + 1) % n)
          index.push(i - n, next - n, i, next - n, next, i)
        }
      }
    }
    function oval(paint, x, y, z, rx, ry, rz, n = 10, m = 6, angle = 0) {
      const rows = [],
        count = crowd ? Math.max(3, Math.round(m * 0.7)) : m
      for (let j = 0; j <= count; j++) {
        const a = Math.PI * (j / count - 0.5),
          r = Math.max(0.002, Math.cos(a))
        rows.push([y + ry * Math.sin(a), rx * r, rz * r, z, x, 0.88 + 0.12 * Math.sin(a)])
      }
      rings(
        paint,
        rows,
        n,
        1,
        angle
          ? (v) => {
              const u = v.x - x,
                h = v.y - y
              v.x = x + Math.cos(angle) * u - Math.sin(angle) * h
              v.y = y + Math.sin(angle) * u + Math.cos(angle) * h
            }
          : null,
      )
    }
    function face(paint, pts) {
      const c = new T.Color(paint),
        start = position.length / 3
      for (const p of pts) add(p[0], p[1], p[2], c, p[3])
      for (let i = 2; i < pts.length; i++) index.push(start, start + i - 1, start + i)
    }
    // Parallel transport keeps stripes and piping continuous across bends.
    function line(paint, path, width = 0.004, sides = 5) {
      const c = new T.Color(paint),
        first = position.length / 3
      let u
      for (let j = 0; j < path.length; j++) {
        const p = V(...path[j]),
          r = path[j][3] ?? width
        const d = V(...path[Math.min(path.length - 1, j + 1)])
          .sub(V(...path[Math.max(j - 1, 0)]))
          .normalize()
        if (!u || Math.abs(u.dot(d)) > 0.999) u = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)
        const w = d.clone().cross(u).normalize()
        u = w.clone().cross(d).normalize()
        for (let k = 0; k < sides; k++) {
          const a = (TAU * k) / sides
          const v = p
            .clone()
            .addScaledVector(u, r * Math.cos(a))
            .addScaledVector(w, r * Math.sin(a))
          const i = add(v.x, v.y, v.z, c, 1 + 0.12 * Math.sin(a))
          if (j === 0) continue
          const next = first + j * sides + ((k + 1) % sides)
          index.push(i - sides, next - sides, i, next - sides, next, i)
        }
      }
    }
    return { rings, oval, face, line }
  }
  function finish() {
    const geom = new T.BufferGeometry()
    geom.setIndex(index)
    geom.setAttribute('fabric', new T.Float32BufferAttribute(fabric, 2))
    for (const [key, a] of Object.entries({ position, color, skinWeight })) {
      geom.setAttribute(key, new T.Float32BufferAttribute(a, key === 'skinWeight' ? 4 : 3))
    }
    geom.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndex, 4))
    geom.computeVertexNormals()
    const skin = new T.SkinnedMesh(geom, fabricMaterial())
    skin.name = name
    skin.add(joints[0])
    skin.bind(new T.Skeleton(joints))
    skin.castShadow = skin.receiveShadow = true
    // Conservative bounds cover the running heel, reaching arms and crouch.
    skin.boundingSphere = new T.Sphere(V(0, 1, 0), 1.52)
    root.add(skin)
    return skin
  }
  return { bone, points, finish, surface }
}

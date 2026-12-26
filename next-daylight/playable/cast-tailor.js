// A cut pattern has one smooth surface per swatch and per-vertex pigment.
// All pieces, including small embroidery, go into the same indexed skin.
import * as T from 'three'
import { skinLight } from './skin-light.js'

const TAU = Math.PI * 2
const pigment = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
  metalness: 0.015,
  side: T.DoubleSide,
})
pigment.name = 'Cotton, wool, leather'
// The weave stays in garment coordinates through animation. Sub-pixel
// threads wash out in the distance to avoid flicker on small figures.
pigment.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 cutP;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cutP=position;')
  shader.fragmentShader =
    'varying vec3 cutP;\n' +
    skinLight +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  float fibreAttn = 1.0-smoothstep(.0004,.00175,length(fwidth(cutP)));
  if(cutP.y>1.49&&abs(cutP.x)<.1)fibreAttn=0.;
  float crossHatch = sin(cutP.y*1433.+cutP.z*138.)*sin((cutP.x+cutP.z)*1124.);
  vec3 r=fract(floor(cutP*411.)*vec3(.1152,.1947,.2071));r+=dot(r,r.yzx+23.6);
  float broken=fract((r.x+r.y)*r.z)-.5;
  diffuseColor.rgb*=1.+fibreAttn*(.07*crossHatch+.108*broken);
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
  float clothEdge=1.-max(0.,dot(normal,normalize(vViewPosition)));
  float flesh=isSkin(vColor.rgb);
  outgoingLight=mix(outgoingLight,easeSkin(outgoingLight,diffuseColor.rgb),flesh);
  outgoingLight+=vec3(.057,.061,.077)*pow(clothEdge,3.5)*(1.-.7*flesh);
  #include <opaque_fragment>`,
      )
}
const axial = (x, power) => Math.sign(x) * Math.abs(x) ** power
const V = (...p) => new T.Vector3(...p)

export function tailor(root, name, crowd = false) {
  const joints = [],
    offsets = [],
    id = new Map()
  const position = [],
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
    function add(x, y, z, c, k = 1, blend, weight = 0) {
      const n = position.length / 3
      position.push(base.x + x, base.y + y, base.z + z)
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
          add(v.x, v.y, v.z, c, v.k * (1 + 0.025 * cz), blend, weight)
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
    for (const [key, a] of Object.entries({ position, color, skinWeight })) {
      geom.setAttribute(key, new T.Float32BufferAttribute(a, key === 'skinWeight' ? 4 : 3))
    }
    geom.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndex, 4))
    geom.computeVertexNormals()
    const skin = new T.SkinnedMesh(geom, pigment)
    skin.name = name
    skin.add(joints[0])
    skin.bind(new T.Skeleton(joints))
    skin.castShadow = skin.receiveShadow = true
    // Conservative bounds cover the running heel, reaching arms and crouch.
    skin.boundingSphere = new T.Sphere(V(0, 1, 0), 1.52)
    root.add(skin)
    return skin
  }
  return { bone, points, finish }
}

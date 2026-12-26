// Repeated detail goes into GPU instance batches. Larger surfaces share
// indexed buffers with UVs at a constant architectural scale.
import * as T from 'three'
import { pigments, stream } from './yard-pigments.js'

const TAU = Math.PI * 2
const v = (x, y, z) => new T.Vector3(x, y, z)
const yAxis = v(0, 1, 0)
export function yardKit(root, reused) {
  const { mats, wind } = reused || pigments(),
    rand = stream(912314),
    boxes = []
  let objects = {},
    surfaces = {}
  const geo = {
    box: new T.BoxGeometry(),
    post: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    column: new T.CylinderGeometry(0.435, 0.5, 1, 16),
    tapered: new T.CylinderGeometry(0.215, 0.5, 1, 7),
    bough: new T.CylinderGeometry(0.31, 0.5, 1, 10, 1, true),
    ball: new T.SphereGeometry(0.5, 16, 10),
    blob: new T.IcosahedronGeometry(0.5, 0),
    plate: new T.PlaneGeometry(),
    ring: new T.TorusGeometry(0.5, 0.016, 7, 44),
    trim: new T.TorusGeometry(0.5, 0.036, 5, 32),
  }
  for (const primitive of Object.values(geo)) {
    const white = new Float32Array(primitive.attributes.position.count * 3).fill(1)
    primitive.setAttribute('color', new T.BufferAttribute(white, 3))
  }
  const matrix = new T.Matrix4(),
    rot = new T.Quaternion(),
    tint = new T.Color()
  let transform = new T.Matrix4()
  const turn = (x, z, angle, f) => {
    const last = transform
    transform = last.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z))
    f()
    transform = last
  }
  function put(shape, x, y, z, w, h, d, color, id = 'plaster', rx = 0, ry = 0, rz = 0) {
    const key = shape + '/' + id
    if (!objects[key]) objects[key] = { id, shape, matrices: [], colors: [] }
    const obj = objects[key]
    if (rx instanceof T.Quaternion) rot.copy(rx)
    else rot.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    matrix.compose(v(x, y, z), rot, v(w, h, d)).premultiply(transform)
    obj.matrices.push(matrix.clone())
    obj.colors.push(new T.Color(color))
  }
  const box = (x, y, z, w, h, d, color, id, rx, ry, rz) =>
    put('box', x, y, z, w, h, d, color, id, rx, ry, rz)
  const post = (x, y, z, w, h, d, color, id) => put('post', x, y, z, w, h, d, color, id)
  const panel = (x, y, z, w, h, id, color = 0xffffff, rx = 0, ry = 0, rz = 0) =>
    put('plate', x, y, z, w, h, 1, color, id, rx, ry, rz)
  const ao = (x, z, w, d, y = 0.032) => panel(x, y, z, w, d, 'shade', 0xffffff, -Math.PI / 2)
  function link(a, b, width, col, kind = 'bough', id = 'plaster') {
    const p = v(...a),
      q = v(...b),
      dir = q.clone().sub(p),
      at = p.add(q).multiplyScalar(0.5)
    const height = dir.length()
    if (height < 0.0001) return
    rot.setFromUnitVectors(yAxis, dir.normalize())
    put(kind, at.x, at.y, at.z, width, height, width, col, id, rot)
  }
  function block(x, z, w, d, h) {
    const center = v(x, 0, z).applyMatrix4(transform)
    const a = transform.elements
    boxes.push({
      x: center.x,
      z: center.z,
      w: w * Math.abs(a[0]) + d * Math.abs(a[8]),
      d: w * Math.abs(a[2]) + d * Math.abs(a[10]),
      h,
    })
  }
  function face(id, color, points, uw = 1, vh = 1, offsetU = 0, offsetV = 0) {
    if (!surfaces[id]) surfaces[id] = { pos: [], uv: [], col: [], idx: [] }
    const { pos, uv, col, idx } = surfaces[id],
      base = pos.length / 3
    tint.set(color)
    for (const pt of points) {
      const p = v(...pt).applyMatrix4(transform)
      pos.push(p.x, p.y, p.z)
      col.push(tint.r, tint.g, tint.b)
    }
    uv.push(offsetU, offsetV, offsetU + uw, offsetV, offsetU + uw, offsetV + vh)
    idx.push(base, base + 1, base + 2)
    if (points.length === 4) {
      uv.push(offsetU, offsetV + vh)
      idx.push(base, base + 2, base + 3)
    }
  }
  function pad(id, col, x, z, w, d, y, scale = 2) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z + d / 2,
      a = z - d / 2
    face(
      id,
      col,
      [
        [l, y, b],
        [r, y, b],
        [r, y, a],
        [l, y, a],
      ],
      w / scale,
      d / scale,
    )
  }
  function solid(id, col, x, y, z, w, h, d, scale = 2) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z + d / 2,
      a = z - d / 2,
      lo = y - h / 2,
      hi = y + h / 2
    const u = w / scale,
      v = h / scale,
      t = d / scale
    face(
      id,
      col,
      [
        [l, lo, b],
        [r, lo, b],
        [r, hi, b],
        [l, hi, b],
      ],
      u,
      v,
    )
    face(
      id,
      col,
      [
        [r, lo, b],
        [r, lo, a],
        [r, hi, a],
        [r, hi, b],
      ],
      t,
      v,
    )
    face(
      id,
      col,
      [
        [r, lo, a],
        [l, lo, a],
        [l, hi, a],
        [r, hi, a],
      ],
      u,
      v,
    )
    face(
      id,
      col,
      [
        [l, lo, a],
        [l, lo, b],
        [l, hi, b],
        [l, hi, a],
      ],
      t,
      v,
    )
    pad(id, col, x, z, w, d, hi, scale)
  }
  function finish() {
    for (const [id, { pos, uv, col, idx }] of Object.entries(surfaces)) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, mats[id])
      mesh.name = 'Yard • ' + id
      mesh.castShadow = id === 'bond' || id === 'slate' || id === 'plaster'
      mesh.receiveShadow = true
      root.add(mesh)
    }
    for (const [name, { shape, id, matrices, colors }] of Object.entries(objects)) {
      if (!mats[id]) throw new Error('Unknown yard finish ' + id)
      const mesh = new T.InstancedMesh(geo[shape], mats[id], matrices.length)
      mesh.name = 'Yard • ' + name
      for (let i = 0; i < matrices.length; i++) {
        mesh.setMatrixAt(i, matrices[i])
        mesh.setColorAt(i, colors[i])
      }
      mesh.receiveShadow = !mats[id].isMeshBasicMaterial
      mesh.castShadow =
        mesh.receiveShadow && (shape !== 'plate' || id === 'spray' || id === 'shoot' || id === 'pennant')
      if (id === 'shade') mesh.renderOrder = 1
      root.add(mesh)
    }
    objects = null
    surfaces = null
  }
  return {
    mats,
    wind,
    boxes,
    rand,
    turn,
    put,
    box,
    post,
    panel,
    ao,
    link,
    block,
    face,
    pad,
    solid,
    finish,
  }
}

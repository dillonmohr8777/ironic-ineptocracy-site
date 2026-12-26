import * as T from 'three'
import { stream } from './yard-pigments.js'
const tau = Math.PI * 2
// Persistent branch points and oriented sprays give parallax through the
// crown. Geometry is shared across trees and moves independently of the lens.
export function elm(k, x, z, h, r, tint, level = 0, base = 0) {
  const { link, ao, panel } = k
  const rand = stream(34751 + Math.floor(x * 433 + z * 119))
  const w = h * 0.041
  const bark = new T.Color('#cead8b').multiplyScalar(0.84 + rand() * 0.46)
  const y = h * 0.3 + base,
    lean = [(rand() - 0.5) * r * 0.19, (rand() - 0.5) * r * 0.23]
  const collar = [x + lean[0], y, z + lean[1]]
  const branch = (a, b, width) => link(a, b, width, bark, 'bough', 'bark')
  branch([x, base - 0.045, z], collar, w * 1.35)
  branch(collar, [x + lean[0] * 1.4, h * 0.87 + base, z + lean[1] * 1.4], w * 0.87)
  if (level < 2) {
    ao(x, z, r * 2.67, r * 2.1, base + 0.039)
    ao(x, z, w * 5.2, w * 4.7, base + 0.04)
    for (let i = 0; i < 8; i++) {
      const theta = (i * tau) / 8
      branch(
        [x + w * 1.6 * Math.cos(theta), base - 0.039, z + w * 1.6 * Math.sin(theta)],
        [x, base + w * 2, z],
        w * 0.49,
      )
    }
  }
  const count = [16, 12, 8][level]
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      a = 2.39996 * i + rand() * 0.45
    const R = r * (1 - 0.77 * t * t) * (0.72 + 0.4 * rand())
    const tip = [x + Math.cos(a) * R, (0.5 + t * 0.44 + rand() * 0.053) * h + base, z + Math.sin(a) * R]
    const stem = [x + lean[0] * (1 + 0.37 * t), y + h * 0.45 * t, z + lean[1] * (1 + 0.37 * t)]
    const mid = [
      0.5 * (stem[0] + tip[0]) + 0.28 * Math.sin(a),
      stem[1] + (tip[1] - stem[1]) * 0.55,
      0.5 * (stem[2] + tip[2]) - 0.27 * Math.cos(a),
    ]
    branch(stem, mid, w * (0.53 - 0.31 * t))
    branch(mid, tip, w * (0.29 - 0.166 * t))
    const shade = new T.Color(tint).multiplyScalar((0.78 + rand() * 0.75) * (1.09 + t * 0.8))
    for (let j = 0; j < (level === 2 ? 3 : 5); j++) {
      const b = j * 2.399 + a + rand() * 0.54
      const tip2 = [
        tip[0] + r * (0.22 + rand() * 0.26) * Math.cos(b),
        tip[1] + r * (rand() * 0.57 - 0.21),
        tip[2] + r * (0.22 + rand() * 0.26) * Math.sin(b),
      ]
      if (level < 2) branch(tip, tip2, 0.057 * (h / 10))
      const color = shade.clone().multiplyScalar(0.53 + rand() * 0.95)
      const width = r * (level === 2 ? 1.41 : 0.95) * (0.79 + 0.43 * rand())
      for (let f = 0; f < [6, 5, 3][level]; f++) {
        const rot = f * 2.09 + b
        const spread = width * (f === 0 ? 0 : 0.21)
        const spiral = f % 3 !== 1
        panel(
          tip2[0] + Math.cos(rot) * spread,
          tip2[1] + width * (rand() - 0.5) * 0.42,
          tip2[2] + Math.sin(rot) * spread,
          width * (spiral ? 1.05 : 0.349),
          width * (spiral ? 0.84 + rand() * 0.17 : 0.69),
          spiral ? 'spray' : 'shoot',
          color,
          0.3 + rand() * 1.48,
          rot,
          rand() * tau,
        )
      }
    }
  }
}
export function border(k, x, z, size) {
  const rand = stream(279 + Math.round((x + z) * 136))
  k.ao(x, z, size * 2, size * 1.8)
  for (let i = 0; i < 22; i++) {
    const t = i / 22,
      r = 0.34 * size * (1 - t),
      a = i * 2.3999
    const xx = x + r * Math.sin(a),
      zz = z + r * Math.cos(a)
    k.panel(
      xx,
      (0.2 + rand() * 0.29) * size,
      zz,
      0.79 * size,
      0.71 * size,
      i % 3 ? 'shoot' : 'spray',
      i % 2 ? '#73953c' : '#9ea348',
      rand() * 1.36,
      a,
      rand() * 0.76,
    )
    if (i % 4 === 0) {
      const top = (0.44 + 0.32 * rand()) * size
      k.link([xx, 0.12, zz], [xx, top, zz], 0.014, '#576622')
      for (let j = 0; j < 5; j++) {
        const f = (j * tau) / 5
        k.put(
          'ball',
          xx + 0.039 * Math.cos(f),
          top + rand() * 0.034,
          zz + 0.037 * Math.sin(f),
          0.068,
          0.039,
          0.064,
          i % 8 ? '#d9884d' : '#ffde97',
        )
      }
    }
  }
}

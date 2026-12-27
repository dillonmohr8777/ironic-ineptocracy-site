// The cutting tables are measured in millimetres from each bind-space joint.
// Single continuous cuffs and knees can therefore cross a joint without
// exposing a cap or a stack of overlapping cylinders when the pose bends.
import { Color } from 'three'
export const trim = {
  paper: 0xf6ecd3,
  canvas: 0xc0af8d,
  ink: 0x21212b,
  brass: 0xc5934e,
  leather: 0x854022,
  brassLight: 0xe8c17a,
  teak: 0x805439,
  umber: 0x48251b,
  pine: 0x173c3b,
  teal: 0x3d514b,
  crimson: 0x8d1530,
  garnet: 0x501a27,
  navy: 0x263340,
}
export const mul = (c, f) => new Color(c).multiplyScalar(f)
export const both = [-1, 1]
export const cap = (x) => Math.min(1, Math.max(0, x))
export const pow = (x, k) => Math.sign(x) * Math.abs(x) ** k
export const { sin, cos, PI, abs } = Math
const pt = (p) => [
  p[0] * 0.001,
  p[1] * 0.001,
  p[2] * 0.001,
  p[3] === undefined ? undefined : p[3] * 0.001,
]
export function yardage(cut, bone) {
  const a = cut.points(bone)
  return {
    ring(c, rows, n = 16, power = 1, sculpt = null) {
      a.rings(
        c,
        rows.map(([y, w, d = w, z = 0, x = 0, k = 1, tint = c, b, f]) => [
          y * 0.001,
          w * 0.001,
          d * 0.001,
          z * 0.001,
          x * 0.001,
          k,
          tint,
          b,
          f,
        ]),
        n,
        power,
        sculpt,
      )
    },
    tube(c, points, r = 3, n = 5) {
      a.line(c, points.map(pt), r * 0.001, n)
    },
    form(c, x, y, z, w, h, d, n = 10, m = 6, angle = 0) {
      a.oval(c, x * 0.001, y * 0.001, z * 0.001, w * 0.001, h * 0.001, d * 0.001, n, m, angle)
    },
    panel(c, points) {
      a.face(
        c,
        points.map((p) => [p[0] * 0.001, p[1] * 0.001, p[2] * 0.001, p[3]]),
      )
    },
  }
}
const studentCoat = [
  0x415874, 0x70424b, 0x4c6d54, 0x956f30, 0x523c50, 0x2c6171, 0x972c40, 0x4c4e6c, 0x426766, 0x2e4d45,
]
export function style(w) {
  const { kind, seed } = w
  const student = kind === 'student'
  const D = kind === 'darnell',
    J = kind === 'javon',
    mina = kind === 'mina',
    ruth = kind === 'ruth',
    kit = kind === 'kit',
    ellis = kind === 'ellis',
    lena = kind === 'lena',
    porter = kind === 'porter',
    sol = kind === 'sol'
  const woman = w.woman || lena
  const sport = kit || (student && seed % 6 === 3)
  const summer = student && [1, 3, 4].includes(seed % 6)
  const hoodie = (student && seed % 6 === 2) || kit
  const open = D || mina || porter || ellis || (student && seed % 6 === 5)
  const apron = sol || lena
  const short = summer || ruth || lena
  const rolled = D || sol || porter
  const dark = student ? studentCoat[seed % 10] : w.coat
  const coat = D
    ? 0x9e693b
    : J
      ? 0x782735
      : mina
        ? 0x26575a
        : sol
          ? 0xede1c7
          : lena
            ? 0xe5bfa0
            : kit
              ? 0x384458
              : porter
                ? 0x637150
                : ellis
                  ? 0x4e5762
                  : dark
  const shirt = D
    ? 0xe1d2ae
    : J
      ? 0xe2c9a7
      : mina
        ? 0xdbb289
        : porter
          ? 0x313f47
          : kit
            ? 0xe2d3bb
            : w.shirt
  const accent = D ? 0x915926 : kit ? 0xba2b31 : mina ? 0xd78b5c : J ? 0xe2d2a8 : w.shirt
  const pant = kit ? 0x1f2830 : porter ? 0x4e4236 : lena ? 0x523128 : w.pants
  const shoe = kit ? 0xc6ac93 : porter ? 0x75452a : lena ? 0x442527 : w.shoe
  // Shape ratios are local to the existing rig; global height and frame
  // scaling stay with the actor. Hips, waist, ribs, elbow and shoulder
  // are proportioned independently, including for secondary characters.
  const [pelvis, mid, ribs, arm, shoulder, thigh, bottom] = {
    darnell: [0.97, 0.94, 0.99, 0.89, 0.92, 0.96, 0.95],
    javon: [1.055, 0.97, 1.005, 1, 0.99, 1.09, 1.04],
    ruth: [1.11, 1.085, 0.98, 0.88, 0.84, 1.13, 1.12],
    mina: [1.095, 0.9, 0.925, 0.84, 0.81, 1.04, 0.85],
    sol: [1.12, 1.175, 1.03, 0.965, 0.94, 1.11, 1.16],
    ellis: [0.95, 0.94, 0.98, 0.88, 0.91, 0.94, 1.01],
    kit: [1.02, 0.99, 1, 0.94, 0.955, 1.05, 0.97],
    lena: [1.14, 1.04, 0.95, 0.83, 0.8, 1.08, 1.02],
    porter: [1.04, 1.105, 1, 0.93, 0.91, 1.04, 1.09],
  }[kind] || [
    woman ? 1.11 : 1 + sin(seed) * 0.041,
    0.97 + 0.16 * cos(seed * 3),
    0.96 + 0.04 * sin(seed),
    woman ? 0.8 : 0.93,
    woman ? 0.83 : 0.92 + 0.05 * cos(seed),
    1.025 + 0.088 * sin(seed * 4),
    0.95 + 0.14 * cos(seed * 3),
  ]
  const sleeve = J ? 0xc6b99f : coat
  const backpack = D || (student && seed % 3 === 0)
  const apronColor = lena ? 0x803c32 : 0x215348
  return {
    ...w,
    pelvis,
    mid,
    ribs,
    arm,
    shoulder,
    thigh,
    bottom,
    student,
    D,
    J,
    sport,
    summer,
    hoodie,
    short,
    rolled,
    open,
    mina,
    ruth,
    kit,
    ellis,
    porter,
    lena,
    sol,
    woman,
    apron,
    coat,
    shirt,
    accent,
    pant,
    shoe,
    sleeve,
    backpack,
    apronColor,
    ...(w.field
      ? {
          D: false, J: false, kit: false, apron: false, porter: false, ellis: false,
          sol: false, ruth: false, mina: false, lena: false, summer: false,
          mid: mid*1.075, arm: arm*1.02, bottom: bottom*1.12, thigh: thigh*1.08,
          coat: w.coat,
          shirt: w.shirt,
          sleeve: w.sleeve,
          accent: 0x464731,
          pant: w.pants,
          shoe: w.shoe,
          backpack: false,
          short: false,
          rolled: false,
          open: false,
          hoodie: false,
          sport: false,
        }
      : {}),
  }
}

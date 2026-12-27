// Coordinate convention is metres, +Z forward. Skeletal coat, hair and limbs plus
// a separate anatomical head surface with expression targets.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tailor } from './cast-tailor.js'
import { portrait } from './cast-portrait.js'
import { chest, limb } from './cast-costume.js'

const { sin, cos, PI, abs, min, max, sqrt, acos, atan2, exp } = Math
const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v))
const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const tint = (color, v) => new T.Color(color).multiplyScalar(v)
const cast = {
  // Height, frame, complexion, hair, coat, inner layer, trousers, sneakers.
  darnell: [1.85, 0.985, 0x975f45, 0x241c20, 0xc78334, 0xebd9b8, 0x203044, 0x623831],
  javon: [1.96, 1.16, 0x764331, 0x1c1719, 0x951f36, 0xefdec1, 0x283340, 0xf3e2c9],
  ruth: [1.68, 1.09, 0x7e4935, 0x392e2e, 0x263d50, 0xbccbd1, 0x252f3d, 0x35272a],
  mina: [1.72, 0.91, 0xb9774f, 0x2c2020, 0x286562, 0xf4dbaf, 0x733525, 0xe8d8bd],
  ellis: [1.8, 1.02, 0xd49c78, 0x654335, 0x82a1b3, 0xd2d7c8, 0x393e45, 0x4d352a],
  lena: [1.66, 0.925, 0x9b6142, 0x362322, 0x6b4242, 0xf7e0c9, 0x2e3742, 0x563433],
  kit: [1.83, 1.05, 0xac7054, 0x231b16, 0x183d42, 0xede4c8, 0x927657, 0xede6d9],
  porter: [1.765, 1.02, 0x916046, 0x5a534d, 0x385147, 0xc8bc99, 0x34323a, 0x352622],
  sol: [1.74, 1.12, 0x9e6147, 0xa49d93, 0xf0e6d3, 0xd3d0b9, 0x52413a, 0x3f302a],
}
const palette = [0x3a5d69, 0x995644, 0x607558, 0xb68154, 0x67445b, 0x557681, 0x8b3434, 0x445370]
function wardrobe(kind, seed) {
  const student = !cast[kind]
  const [height, width, skin, hair, coat, shirt, pants, shoe] = cast[kind] || [
    1.63 + 0.036 * (seed % 8),
    0.89 + 0.035 * (seed % 6),
    [0x83452f, 0xc08965, 0x5b392e, 0xe2ab88, 0xa06444, 0xd1976e, 0x89583e][seed % 7],
    [0x291c18, 0x56372b, 0x271e20, 0x966643, 0x30231c][seed % 5],
    palette[seed % 8],
    0xf1d7af,
    [0x262d3b, 0x41433e, 0x705641, 0x303f4c][seed % 4],
    seed % 3 ? 0xe7ddc9 : 0x302827,
  ]
  return {
    kind,
    seed,
    height,
    width,
    skin,
    hair,
    coat,
    shirt,
    pants,
    shoe,
    student,
    woman: kind === 'lena' || kind === 'mina' || kind === 'ruth' || (student && seed % 2 === 0),
    shadeSkin: tint(skin, 0.43),
    highlight: tint(skin, 1.22),
    iris: 0x402b22,
    sleeve: kind === 'javon' ? shirt : coat,
  }
}

export function actor(kind, seed = 1, field = false) {
  const wear = wardrobe(kind, Math.abs(Math.trunc(seed)) || 0)
  if (field)
    Object.assign(wear, {
      field: true,
      coat: 0x595940,
      shirt: 0x626850,
      pants: 0x555b44,
      shoe: 0x40321f,
      sleeve: 0x696b48,
    })
  const { student, width, height } = wear
  const root = new T.Group()
  root.name = kind
  const cut = tailor(root, kind + ' tailoring', student)
  const { bone } = cut
  const hip = bone(null, 'Pelvis', 0, 0.966, 0)
  const spine = bone(hip, 'Chest', 0, 0.09, 0)
  const head = bone(spine, 'Head', 0, 0.515, 0.009)
  chest(cut, spine, hip, wear)
  const face = portrait(cut, head, wear)
  const pair = [-1, 1].map((s) => {
    const side = s < 0 ? 'L' : 'R'
    const thigh = bone(hip, side + ' thigh', s * 0.091, 0, 0)
    const shin = bone(thigh, side + ' knee', 0, -0.448, 0)
    const foot = bone(shin, side + ' ankle', 0, -0.442, 0)
    const upper = bone(spine, side + ' shoulder', s * 0.195, 0.364, 0)
    const fore = bone(upper, side + ' elbow', 0, -0.312, 0)
    const wrist = bone(fore, side + ' hand', 0, -0.27, 0)
    const bones = { thigh, shin, foot, upper, fore, wrist, s }
    limb(cut, bones, s, wear)
    return bones
  })
  const skin = cut.finish()
  let packGroup = null
  if (field) {
    const piece = (parent, geometry, color, x, y, z, rx = 0, ry = 0, rz = 0, roughness = 0.84, metalness = 0.04) => {
      const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness, metalness }))
      mesh.position.set(x, y, z)
      mesh.rotation.set(rx, ry, rz)
      mesh.castShadow = true
      mesh.receiveShadow = true
      parent.add(mesh)
      return mesh
    }
    // Properly seated low-profile infantry helmet hugging skull (y=0.036..0.245, r=0.083x0.122).
    const helm = new T.Group()
    helm.position.set(0, 0.168, -0.017)
    helm.rotation.x = 0.04
    head.add(helm)
    const shell = new T.Mesh(
      new T.SphereGeometry(0.104, 24, 14, 0, Math.PI * 2, 0, 1.62).scale(1.02, 0.94, 1.24),
      new T.MeshStandardMaterial({ color: 0x4b5139, roughness: 0.78, metalness: 0.08 }),
    )
    shell.castShadow = true
    helm.add(shell)
    // Subtle rear nape flare and brow visor lip
    const brim = new T.Mesh(
      new T.CylinderGeometry(0.105, 0.114, 0.022, 24, 1, true).scale(1.03, 1, 1.25),
      new T.MeshStandardMaterial({ color: 0x3b402c, roughness: 0.82, side: T.DoubleSide }),
    )
    brim.position.set(0, -0.008, -0.004)
    helm.add(brim)
    // Canvas camouflage elastic band + subtle rear cat-eye tabs
    piece(helm, new T.TorusGeometry(0.103, 0.0085, 8, 28).scale(1.03, 1.24, 1), 0x2c3021, 0, 0.024, 0.001, Math.PI / 2, 0, 0, 0.92)
    piece(helm, new T.BoxGeometry(0.022, 0.014, 0.006), 0x9aa385, -0.024, 0.025, -0.132, 0, 0.14, 0, 0.45, 0.25)
    piece(helm, new T.BoxGeometry(0.022, 0.014, 0.006), 0x9aa385, 0.024, 0.025, -0.132, 0, -0.14, 0, 0.45, 0.25)
    // Webbing chinstrap framing jaw smoothly
    for (const s of [-1, 1]) {
      const strap = new T.CatmullRomCurve3([
        new T.Vector3(s * 0.098, -0.008, 0.006),
        new T.Vector3(s * 0.088, -0.072, 0.028),
        new T.Vector3(s * 0.042, -0.128, 0.064),
        new T.Vector3(0, -0.14, 0.072),
      ])
      piece(helm, new T.TubeGeometry(strap, 12, 0.0048, 6, false), 0x2f3122, 0, 0, 0)
    }
    // Contoured olive-drab tactical rucksack with bedroll, pouches, canteen & curved shoulder harness
    packGroup = new T.Group()
    packGroup.position.set(0, 0.185, -0.185)
    spine.add(packGroup)
    piece(packGroup, new RoundedBoxGeometry(0.285, 0.34, 0.145, 3, 0.036), 0x4f553b, 0, 0, 0, 0.04, 0, 0, 0.91)
    // Top overhanging storm flap
    piece(packGroup, new RoundedBoxGeometry(0.294, 0.115, 0.162, 3, 0.032), 0x444933, 0, 0.135, -0.014, 0.12, 0, 0, 0.9)
    // Rolled canvas bedroll strapped across top of rucksack
    piece(packGroup, new T.CylinderGeometry(0.056, 0.056, 0.295, 16), 0x625f45, 0, 0.224, -0.005, 0, 0, Math.PI / 2, 0.92)
    for (const s of [-1, 1]) {
      piece(packGroup, new T.TorusGeometry(0.059, 0.008, 6, 18), 0x2c2f20, s * 0.095, 0.224, -0.005, 0, Math.PI / 2, 0, 0.88)
      // Vertical compression webbing & brass buckles
      piece(packGroup, new T.BoxGeometry(0.024, 0.28, 0.018), 0x2f3322, s * 0.088, 0.02, -0.086)
      piece(packGroup, new T.BoxGeometry(0.034, 0.024, 0.026), 0x8e7d4f, s * 0.088, 0.078, -0.092, 0, 0, 0, 0.42, 0.55)
      // Rounded side utility pouches
      piece(packGroup, new RoundedBoxGeometry(0.072, 0.19, 0.102, 2, 0.02), 0x474c35, s * 0.164, -0.03, -0.004)
      piece(packGroup, new T.BoxGeometry(0.076, 0.028, 0.106), 0x333725, s * 0.164, 0.045, -0.004)
      // Curved padded shoulder harness wrapping snugly over shoulder to chest strap
      const harness = new T.CatmullRomCurve3([
        new T.Vector3(s * 0.102, 0.34, -0.155),
        new T.Vector3(s * 0.125, 0.415, -0.055),
        new T.Vector3(s * 0.129, 0.39, 0.075),
        new T.Vector3(s * 0.118, 0.24, 0.132),
        new T.Vector3(s * 0.122, 0.07, 0.12),
      ])
      piece(spine, new T.TubeGeometry(harness, 14, 0.019, 7, false), 0x393c2a, 0, 0, 0, 0, 0, 0, 0.9)
      // Front magazine/utility chest pouches hugging the ribcage contour
      piece(spine, new RoundedBoxGeometry(0.088, 0.106, 0.036, 2, 0.012), 0x565940, s * 0.088, 0.132, 0.122, -0.06, -s * 0.18, 0)
      piece(spine, new T.BoxGeometry(0.09, 0.02, 0.04), 0x333724, s * 0.088, 0.168, 0.123, -0.06, -s * 0.18, 0)
    }
    // Lower back pouch + field canteen on left hip
    piece(packGroup, new RoundedBoxGeometry(0.24, 0.11, 0.058, 2, 0.018), 0x424732, 0, -0.095, -0.088)
    piece(packGroup, new T.CylinderGeometry(0.036, 0.042, 0.12, 12), 0x5a6042, -0.168, -0.14, 0.045, 0, 0, 0.14, 0.65, 0.22)
    piece(spine, new T.BoxGeometry(0.205, 0.022, 0.018), 0x2e3122, 0, 0.275, 0.124)
  }
  const stanceBias =
    kind === 'darnell'
      ? 0.038
      : kind === 'javon'
        ? -0.023
        : kind === 'porter'
          ? 0.055
          : kind === 'sol'
            ? 0.036
            : kind === 'mina'
              ? 0.012
              : 0
  const relaxed = kind === 'javon' || kind === 'kit' ? 1.35 : wear.woman ? 0.79 : 1
  const hands =
    kind === 'ruth' || kind === 'ellis' ? 0.56 : kind === 'mina' ? 0.34 : kind === 'javon' ? 0.24 : 0.1
  const scale = height / 1.85
  skin.scale.setScalar(scale)
  spine.scale.set(width, 1, 0.6 + 0.4 * width)
  head.scale.set((0.98 + 0.12 * width) / width, 1.047, 1.06 / spine.scale.z)
  head.position.set(0, 0.485, kind === 'darnell' ? 0.023 : 0.017)
  let phase = (wear.seed * 0.381966) % 1,
    pace = 0,
    fly = 0,
    duck = 0,
    reach = 0,
    voice = 0,
    yaw = 0,
    tiltP = 0
  const offset = wear.seed * 2.39996 + (Object.keys(cast).indexOf(kind) + 1) * 1.773
  const milPosture = field ? 1 : 0
  function pose({
    t = 0,
    dt = 1 / 60,
    speed = 0,
    air = false,
    crouch = false,
    talk = false,
    gesture = false,
    look = 0,
    lookPitch = 0,
    cap = true,
  } = {}) {
    const elapsed = clamp(dt, 0, 0.1),
      turn = 1 - exp(-elapsed * 10),
      blend = 1 - exp(-elapsed * 15)
    const target = clamp(abs(speed) / scale, 0, 9)
    pace += (target - pace) * blend
    fly += ((air ? 1 : 0) - fly) * blend
    reach += ((gesture ? 1 : 0) - reach) * (1 - exp(-elapsed * 19))
    duck += ((crouch && !air ? 1 : 0) - duck) * turn
    voice += ((talk ? 1 : 0) - voice) * turn
    yaw += (clamp(look, -1.15, 1.15) - yaw) * turn
    tiltP += (clamp(lookPitch, -0.45, 0.45) - tiltP) * turn
    const time = t + offset,
      breath = sin(time * (milPosture ? 1.85 : 2.15)),
      speech = sin(time * 5.37),
      rest = sin(time * (milPosture ? 0.72 : 0.96))
    const moving = smooth(0, 0.74, pace),
      run = smooth(1.35, 3.4, pace),
      sprint = smooth(3, 7.6, pace)
    const cycleRate = min(
      2.26,
      pace / (1.33 - 0.31 * duck - 0.08 * milPosture),
      1.09 + 0.174 * min(3, pace) + 0.108 * max(0, pace - 3),
    )
    // Stance distance is exactly speed times planted time. The planted leg
    // moves backwards at the same speed the root moves forward.
    const stance = min(0.615 - 0.18 * run - 0.19 * sprint, (0.87 * cycleRate) / max(0.001, pace))
    const extent = (pace * stance) / (2 * max(0.001, cycleRate))
    phase = (phase + elapsed * cycleRate * (1 - 0.66 * fly)) % 1
    const theta = 2 * PI * (phase - stance * 0.5)
    const swing = sin(theta) * moving
    let y = 0.952 - 0.00144 * breath - 0.302 * duck - 0.035 * fly
    y -= moving * (1 - fly) * (0.036 + 0.009 * run - (0.027 + 0.019 * run) * cos(2 * theta))
    // Keep both legs in reach with a small bend even near heel strike.
    for (let i = 0; i < 2; i++) {
      const leg = pair[i]
      const u = (phase + i * 0.5) % 1
      const a = clamp((u - stance) / (1 - stance))
      const plant = u < stance
      const lift = sin(PI * a)
      let z = plant
        ? extent - (pace * u) / max(0.001, cycleRate)
        : extent * (-cos(PI * a) - (0.24 + 0.25 * run) * sin(2 * PI * a))
      let h = lift * (0.112 + 0.19 * run + 0.133 * sprint) * (1 + 0.38 * cos(PI * a)) * (1 - 0.36 * duck)
      let tilt = lift * (0.23 + 0.6 * run + 0.16 * sprint) * (1 + cos(PI * a)) * 0.71
      z = (z * moving + (i ? -0.036 : 0.036) * (1 - moving)) * (1 - fly) + (i ? -0.366 : 0.275) * fly
      h = h * moving * (1 - fly) + (i ? 0.285 : 0.204) * fly
      tilt = tilt * moving * (1 - fly) + (i ? 0.75 : 0.02) * fly
      leg.z = z
      leg.h = h
      leg.tilt = tilt
      leg.wave = sin(theta + i * PI)
      y = min(y, 0.077 + h + sqrt(max(0.1, 0.886 * 0.886 - z * z)))
    }
    hip.position.y = y + 0.002 * breath
    hip.position.x = 0.015 * rest * (1 - moving) + 0.017 * cos(theta) * moving
    hip.rotation.y = -0.1 * swing
    const lean =
      0.048 +
      0.072 * milPosture +
      stanceBias * (1 - moving) +
      0.042 * moving +
      0.155 * run +
      0.135 * sprint +
      0.34 * duck +
      0.116 * fly
    spine.rotation.set(
      lean + 0.011 * breath + 0.017 * voice * speech,
      (0.24 - 0.05 * milPosture) * swing + 0.18 * yaw + 0.022 * rest + 0.11 * sin(offset) * (1 - moving),
      (0.019 * rest + 0.025 * sin(offset)) * (1 - moving) + (0.032 - 0.008 * milPosture) * moving * cos(theta),
    )
    if (packGroup) {
      packGroup.rotation.z = -0.028 * swing * (0.4 + 0.6 * moving)
      packGroup.rotation.x = 0.03 * cos(2 * theta) * moving + 0.012 * breath
    }
    head.rotation.set(
      -lean * 0.8 +
        tiltP +
        0.018 * breath +
        0.028 * sin(time * 0.81) * (1 - moving) +
        voice * (0.034 * speech + 0.019 * sin(time * 7.04)) -
        0.1 * reach,
      0.86 * yaw - 0.6 * spine.rotation.y * (1 - abs(yaw)) + 0.048 * rest * (1 - moving),
      -0.71 * spine.rotation.z + voice * 0.027 * sin(time * 3.24),
    )
    for (const b of pair) {
      const { thigh, shin, foot, upper, fore, wrist, s, wave, z, h, tilt } = b
      const vertical = hip.position.y - 0.077 - h
      const depth = z + sin(hip.rotation.y) * thigh.position.x
      const dist = clamp(Math.hypot(vertical, depth), 0.135, 0.8899)
      const knee = acos(clamp((dist * dist - 0.448 ** 2 - 0.442 ** 2) / (2 * 0.448 * 0.442), -1, 1))
      thigh.rotation.x = atan2(-depth, vertical) - atan2(0.442 * sin(knee), 0.448 + 0.442 * cos(knee))
      thigh.rotation.z = s * (0.028 * relaxed + 0.048 * duck)
      shin.rotation.x = knee
      foot.rotation.x = tilt - knee - thigh.rotation.x
      foot.rotation.y = s * 0.081 - hip.rotation.y
      foot.rotation.z = -thigh.rotation.z
      const gestureWave = s === -1 ? max(0, sin(time * 2.13)) : max(0, cos(time * 2.81))
      const flourish = voice * (1 - moving) * gestureWave
      let arm =
        0.145 +
        0.022 * breath -
        0.33 * wave * moving -
        0.54 * wave * run +
        0.23 * run +
        0.14 * sprint -
        0.1 * duck
      let elbow = -0.338 - 0.2 * moving - 0.85 * run - 0.22 * sprint + 0.13 * run * wave
      const restPose = (1 - moving) * (1 - reach) * (1 - fly)
      const beat = smooth(0.17, 0.96, Math.sin(time * 0.63 + offset + s * 0.4))
      const freeSide = (s === -1 ? hands : hands * 0.4) + (s === -1 ? 0.17 : 0.088) * beat
      const drift = 0.06 * sin(time * 1.24 + s * 1.7) + 0.043 * rest
      arm += (s * 0.047 + 0.46 * freeSide + drift) * restPose
      elbow -= (freeSide + drift * 0.8) * restPose
      arm = arm * (1 - fly) + (s < 0 ? 0.67 : -0.59) * fly - 0.46 * flourish
      elbow = elbow * (1 - fly) - fly - 0.83 * flourish
      upper.rotation.x = arm * (1 - reach) - reach * (1.8 + lean)
      upper.rotation.z =
        s *
        (0.062 * relaxed +
          0.025 * breath +
          0.024 * rest +
          0.039 * moving +
          0.31 * fly +
          0.11 * flourish) *
        (1 - reach)
      upper.rotation.y =
        s *
        ((0.17 + 0.31 * freeSide * restPose + 0.11 * run + 0.29 * flourish) * (1 - reach) - 0.265 * reach)
      fore.rotation.x = elbow * (1 - reach) - 0.54 * reach
      fore.rotation.z = -s * (0.048 + 0.042 * run + 0.15 * flourish + 0.12 * reach)
      wrist.rotation.x = -0.06 + flourish * 0.18 + 0.24 * reach
      wrist.rotation.z = s * (0.074 + 0.2 * flourish - 0.28 * reach)
    }
    face(time, voice, yaw, cap)
  }
  pose()
  return { root, pose, height, head, hands: pair.map((b) => b.wrist) }
}

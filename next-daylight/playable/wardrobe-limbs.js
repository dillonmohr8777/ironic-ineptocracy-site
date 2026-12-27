import { yardage, style, mul, trim as t, cap, abs, cos, sin, both } from './wardrobe-pattern.js'

function hands(a, w, s, fore) {
  const { ring, form, tube } = a
  const { student, skin } = w,
    dark = mul(skin, 0.73),
    lit = mul(skin, 1.11)
  const nail = mul(skin, 1.38)
  const scale = w.woman ? 0.93 : 1
  const palm = [
    [-102, 7, 33, -1, -8 * s, 0.66],
    [-94, 17, 40, 0, -5 * s, 0.86],
    [-82, 21, 44, 1, -2 * s, 1],
    [-68, 20, 45, 0, 0, 1.06],
    [-51, 22, 44, 4, -1 * s, 1.03],
    [-39, 24, 42, 6, -2 * s, 1],
    [-20, 24, 36, 1, -1 * s, 0.97],
    [0, 25, 35, 0, 0, 0.93, skin, fore, 0.54],
    [21, 25, 36, 0, 0, 0.84, skin, fore, 0.9],
  ]
  ring(skin, palm, student ? 10 : 15, 0.9, (v, a, i, x, z) => {
    v.z *= scale
    v.x *= scale
    v.k *= 1 + 0.048 * sin(4 * a + i * 0.33)
  })
  // Fingers curl towards the centreline under gravity. The index and little
  // finger end earlier and each nail sits on the dorsal side of its last joint.
  for (let j = 0; j < 4; j++) {
    let d = [65, 85, 92, 82][j] * scale
    let z = (-30 + j * 20.2) * scale,
      r = (j === 0 ? 8.9 : 10) * scale,
      dx = 1 + j * 1.1
    const p = [
      [0, -77, z, r * 1.08],
      [-4 * s, -94, z, r],
      [-8 * s, -85 - 0.34 * d, z + (j - 1.6) * 0.8, r * 0.89],
      [-13 * s, -85 - 0.54 * d, z + (j - 1.6) * 1.5, r * 0.9],
      [-22 * s, -85 - 0.76 * d, z + (j - 1.6) * 1.9, r * 0.81],
      [-(32 - dx) * s, -85 - 0.87 * d, z + (j - 1.6) * 2.3, r * 0.78],
      [-(43 - dx) * s, -85 - 0.93 * d, z + (j - 1.6) * 2.6, r * 0.55],
      [-(46 - dx) * s, -85 - 0.93 * d, z + (j - 1.6) * 2.6, r * 0.06],
    ]
    tube(skin, student ? [p[0], p[2], p[4], p[6], p[7]] : p, 10, student ? 5 : 7)
    if (student) continue
    form(lit, 12 * s, -80, z, 6, 10, 7, 7, 4)
    form(nail, -(31 - dx) * s, -89 - 0.89 * d, z + (j - 1.6) * 2.1, 6, 2.25, 4.8, 7, 3, -s * 0.37)
    tube(
      lit,
      [
        [13 * s, -76, z],
        [17 * s, -62, z * 0.88],
        [19 * s, -39, z * 0.55],
        [18 * s, -17, z * 0.36],
      ],
      1.7,
      4,
    )
    tube(
      dark,
      [
        [4 * s, -85 - 0.3 * d, z - 5],
        [4 * s, -85 - 0.3 * d, z + 5],
      ],
      0.94,
      4,
    )
  }
  form(skin, -13 * s, -49, 31, 17, 31, 16, 10, 6, -s * 0.4)
  tube(
    skin,
    [
      [-9 * s, -32, 27, 14],
      [-17 * s, -54, 43, 15],
      [-22 * s, -68, 48, 13],
      [-25 * s, -83, 50, 11],
      [-27 * s, -97, 48, 9],
      [-27 * s, -103, 45, 3],
    ],
    11,
    student ? 6 : 9,
  )
  if (!student) form(nail, -25 * s, -90, 58, 5, 9, 2, 8, 4, -s * 0.18)
}

function shoes(a, w, s) {
  const { ring, tube, form, panel } = a
  const { D, J, shoe, student, kit, porter, ellis, ruth, sol, lena } = w
  const work = w.field || ellis || porter || ruth || sol || lena
  const high = w.field || D || J || kit || porter
  const oxford = work && !porter
  const sole = work ? 0x362f2d : J ? 0xeae0cf : 0xd9d2b9
  const rubber = mul(sole, 0.61),
    dark = mul(shoe, 0.52),
    stripe = J ? t.crimson : kit ? 0x485363 : D ? t.canvas : mul(shoe, 1.4)
  const base = [
    [-76, 19, 48, 65, 0, 0.74, rubber],
    [-75, 56, 139, 62, 0, 0.7, rubber],
    [-69, 59, 147, 63, 0, 0.9, rubber],
    [-64, 60, 147, 63, 0, 0.82, sole],
    [-53, 61, 147, 63, 0, 1, sole],
    [-49, 59, 145, 63, 0, 0.96, sole],
    [-45, 58, 144, 63, 0, 0.85, dark],
    [-39, 58, 145, 64, 0, 0.97, shoe],
    [-27, 57, 143, 64, 0, 0.98, shoe],
    [-17, 55, 138, 61, 0, 1.1],
    [-8, 52, 126, 52],
    [1, 49, 105, 35],
    [16, 48, 86, 19],
    [28, 49, 73, 7],
    [high ? 50 : 38, 52, 67, -3],
    [high ? 62 : 41, 51, 65, -4, 0, 0.91],
    [high ? 73 : 43, 48, 58, -5, 0, 0.82, dark],
    [high ? 74 : 44, 37, 42, -5],
  ]
  ring(
    shoe,
    student ? base.filter((_, i) => ![2, 4, 5, 7, 9, 11, 13, 15].includes(i)) : base,
    student ? 14 : 22,
    0.75,
    (v, a, i, x, z) => {
      const toe = cap((v.z - 0.105) * 10),
        arch = cap(1 - abs(v.z - 0.012) * 14)
      v.x += s * (0.008 * toe + 0.005 * arch)
      if (x * s < 0) v.x += s * 0.009 * arch
      v.y += toe * toe * 0.015 + arch * 0.004
      v.k *= 1 + 0.037 * sin(a * 10)
    },
  )
  if (student) return
  if (!oxford) {
    const basepath = [
      [s * 49, 31, -39],
      [s * 57, 4, 0],
      [s * 64, -27, 43],
      [s * 62, -15, 79],
      [s * 56, 1, 94],
    ]
    tube(dark, basepath, 7)
    tube(
      stripe,
      basepath.map(([x, y, z]) => [x + 2 * s, y + 1, z]),
      5,
    )
    tube(
      rubber,
      [
        [s * 56, -59, -41],
        [s * 60, -59, 14],
        [s * 61, -59, 93],
        [s * 59, -56, 142],
        [s * 42, -49, 190],
      ],
      2.2,
    )
    tube(
      dark,
      [
        [0, high ? 79 : 48, -68],
        [0, high ? 53 : 21, -75],
        [0, -35, -81],
      ],
      8,
    )
    tube(
      stripe,
      [
        [-32, 9, -63],
        [0, 5, -81],
        [32, 9, -63],
      ],
      5,
    )
    tube(
      sole,
      [
        [-45, -14, 153],
        [-26, -11, 174],
        [5, -1, 184],
        [30, -11, 173],
        [52, -15, 153],
      ],
      2.3,
    )
  }
  const lace = J ? 0xf6efde : work ? mul(shoe, 0.7) : t.canvas
  for (let j = 0; j < 5; j++) {
    const z = 54 + j * 17,
      y = 44 - j * 9
    const x = 26 + j * 0.9
    for (const d of both) {
      const path = [
        [d * x, y - 6, z],
        [d * x * 0.39, y + 4, z + 6],
        [-d * x * 0.35, y + 2, z + 10],
        [-d * x, y - 10, z + 16],
      ]
      tube(lace, path, 2.25, 5)
      form(oxford ? dark : t.umber, d * x, y - 7, z, 4.5, 3, 5, 6, 3)
    }
  }
}

function pants(cut, { thigh, shin, foot }, w, s) {
  const { pant, student, D, J, woman, kit } = w
  const { ring, tube, panel } = yardage(cut, thigh)
  const trim = mul(pant, 1.41),
    seam = mul(pant, 0.54),
    shade = mul(pant, 0.74)
  const hip = thigh.parent
  // One uninterrupted drape per trouser leg. Interpolated weights through
  // the kneecap replace two rigid pieces with a flexible fold.
  const shape = [
    [-854, 42, 48, -5, 0.69],
    [-848, 60, 60, -5, 0.94],
    [-828, 60, 61, -5, 0.99],
    [-819, 63, 64, -3, 0.91],
    [-805, 61, 60, -5, 1.04],
    [-799, 59, 58, -6, 0.91],
    [-791, 63, 62, -8, 1.13],
    [-777, 62, 63, -6, 1.01],
    [-765, 59, 58, -3, 0.83],
    [-747, 61, 60, -4, 1.09],
    [-721, 61, 61, -4, 0.98],
    [-693, 63, 65, -6, 0.96],
    [-631, 66, 69, -10, 1.01],
    [-585, 68, 73, -12, 1.05],
    [-540, 67, 74, -9, 0.97],
    [-519, 70, 72, -6, 0.87],
    [-501, 69, 73, -5, 1.04],
    [-484, 66, 70, -1, 0.95],
    [-471, 68, 71, 3, 1.01],
    [-448, 69, 71, 6, 1.1],
    [-427, 68, 72, 5, 1.04],
    [-411, 69, 70, 3, 0.94],
    [-398, 70, 73, 2, 1.02],
    [-387, 74, 75, 1, 0.86],
    [-372, 74, 78, 0, 1.05],
    [-352, 70, 76, -2, 1],
    [-310, 74, 79, -3, 0.97],
    [-270, 78, 84, -2, 0.98],
    [-222, 81, 89, -4, 1.04],
    [-176, 85, 94, -3, 1.07],
    [-123, 88, 103, -5, 1.03],
    [-103, 90, 106, -6, 0.97],
    [-92, 92, 106, -8, 0.92],
    [-77, 91, 106, -8, 1.06],
    [-55, 90, 110, -9, 1.01],
    [-25, 89, 107, -11, 0.91],
    [6, 84, 99, -11, 0.9],
    [34, 75, 86, -12, 0.91],
    [59, 65, 61, -11, 0.76],
    [73, 37, 47, -10, 0.72],
  ]
  const shorts = !w.field && student && [1, 3].includes(w.seed % 6)
  const reduced = student
    ? shape.filter((_, i) =>
        [0, 1, 3, 6, 8, 11, 13, 16, 18, 19, 21, 23, 25, 27, 29, 31, 34, 36, 38].includes(i),
      )
    : shape
  ring(
    pant,
    reduced.map(([y, r, d, z, k]) => {
      const c = shorts
        ? y < -750
          ? t.paper
          : y < -397
            ? w.skin
            : y <= -372
              ? shade
              : pant
        : D && y <= -819
          ? trim
          : y === -854
            ? shade
            : pant
      const h = cap((y + 105) / 159),
        f = cap((-y - 387) / 119)
      return [
        y,
        r,
        d,
        z,
        -s * cap((y + 146) / 196) * 13,
        k,
        c,
        y > -170 ? hip : shin,
        y > -170 ? h * 0.96 : f,
      ]
    }),
    student ? 13 : 19,
    0.91,
    (v, a, i, x, z) => {
      const y = v.y
      const crease = cap(1 - Math.abs(y + 0.418) * 12) + cap(1 - Math.abs(y + 0.769) * 14)
      const f = sin(7 * a + sin(11 * y) + s) * 0.53 + cos(11 * a + 17 * y) * 0.43
      const wrinkle = sin(6 * a + 83 * y + s) * crease
      v.k *= 1 + 0.14 * f + 0.13 * wrinkle
      v.x += x * (0.003 * f + 0.0036 * wrinkle)
      v.z += z * (0.003 * f + 0.004 * wrinkle)
      v.y += 0.011 * crease * sin(a * 2 + y * 19 + s) + 0.006 * cos(a * 3) * cap((y + 0.5) * 4)
      const thigh = cap((v.y + 0.65) / 0.45),
        ankle = cap((-v.y - 0.68) / 0.133)
      const width =
        shorts && y < -0.397
          ? 0.59 + cap((y + 0.78) * 5) * 0.24
          : w.thigh * thigh + w.bottom * (1 - thigh)
      v.x *= width * (1 - ankle) + ankle
      const seat = cap((v.y+.28)/.18)
      v.x *= 1 + .083 * seat
      v.z -= .011*seat
      if(w.field){
        const tuck = cap((-v.y-.69)*11)
        v.x *= 1-.13*tuck
        v.z *= 1-.10*tuck
      }
      v.z *= 1 + (width - 1) * 0.84
      v.x += s * (width - 1) * 0.042 * thigh
      if (woman && v.y < -0.35) {
        v.x *= 0.96
        v.z *= 0.96
      }
      if (shorts && v.y < -0.409) {
        v.skin = v.y > -.75
        v.x *= 0.72 + cap((v.y + 0.782) * 5) * 0.28
        v.z *= 0.7 + cap((v.y + 0.77) * 4) * 0.23
      }
      if (shorts && v.y > -0.396) {
        v.x *= 1.09
        v.z *= 1.08
      }
    },
  )
  const calf = yardage(cut, shin)
  calf.ring(
    kit || shorts ? t.paper : shade,
    [
      [-446, 41, 46],
      [-408, 44, 47],
      [-370, 45, 47],
    ],
    student ? 10 : 16,
  )
  if (shorts) {
    calf.ring(
      t.paper,
      [
        [-416, 43, 44],
        [-354, 43, 43],
        [-321, 41, 43],
        [-304, 44, 44],
      ],
      13,
    )
    for (const y of [-338, -316])
      calf.ring(
        w.coat,
        [
          [y, 45, 46],
          [y + 9, 45, 46],
        ],
        13,
      )
    ring(
      shade,
      [
        [-411, 67, 75],
        [-403, 84, 88],
        [-385, 86, 90],
        [-380, 80, 86],
      ],
      15,
    )
    tube(
      trim,
      [
        [s * 93, -111, 0],
        [s * 90, -264, 0],
        [s * 84, -375, 0],
      ],
      5,
      4,
    )
  }
  if (student) return
  const denim = D ? mul(pant, 1.71) : trim
  const outer = [
    [s * 86, -89, -5],
    [s * 89, -138, -5],
    [s * 86, -185, -5],
    [s * 82, -239, -3],
    [s * 77, -304, -3],
    [s * 72, -351, -2],
    [s * 73, -394, -1],
  ]
  tube(seam, outer, 2.5)
  tube(
    denim,
    outer.map(([x, y, z]) => [x + s, y, z + 3]),
    1.3,
    4,
  )
  calf.tube(
    seam,
    [
      [s * 68, -43, 0],
      [s * 69, -87, -4],
      [s * 70, -134, -7],
      [s * 67, -188, -9],
      [s * 63, -260, -8],
      [s * 62, -306, -5],
      [s * 62, -378, -6],
    ],
    2.3,
  )
  calf.ring(
    D ? mul(pant, 1.84) : shade,
    [
      [-405, 60, 60, -4],
      [-400, 63, 64, -4],
      [-377, 64, 65, -4],
      [-373, 61, 62, -4],
    ],
    17,
    0.94,
  )
  calf.ring(
    denim,
    [
      [-394, 64, 65, -4],
      [-392, 64, 65, -4],
    ],
    17,
    0.94,
  )
  if (kit) {
    tube(t.canvas, outer, 5)
    calf.tube(
      t.canvas,
      [
        [s * 67, -25, 0],
        [s * 72, -148, -9],
        [s * 63, -260, -5],
        [s * 62, -371, -4],
      ],
      4,
    )
  }
  if (!w.apron) {
    tube(
      seam,
      [
        [s * 24, -43, 99],
        [s * 39, -61, 90],
        [s * 71, -109, 54],
        [s * 84, -140, 29],
      ],
      3.7,
    )
    tube(
      denim,
      [
        [s * 27, -44, 100],
        [s * 43, -62, 90],
        [s * 73, -109, 54],
      ],
      1.4,
    )
    const pocket = [
      [-s * 48, -64, -105],
      [s * 45, -71, -102],
      [s * 42, -159, -94],
      [s * 6, -168, -105],
      [-s * 44, -148, -96],
    ]
    panel(mul(pant, 0.91), pocket)
    tube(denim, pocket, 1.8, 4)
  }
}

function sleeves(cut, { upper, fore, wrist }, w, s) {
  const { skin, sleeve, student, J, D, rolled, short, woman } = w
  const a = yardage(cut, upper),
    b = yardage(cut, fore),
    spine = upper.parent
  const pipe = mul(sleeve, 0.68),
    light = mul(sleeve, 1.22)
  const clothBottom = short ? -174 : rolled ? -389 : -578
  // Define garment and forearm on one longitudinal curve. The sleeve head
  // blends into the chest above the axilla, the elbow blends across both
  // bones, and the wrist meets the moving hand under the cuff.
  const outline = [
    [-594, 24, 34, -1, 0.75],
    [-575, 26, 35, 0, 0.93],
    [-546, 29, 38, 0, 0.99],
    [-518, 30, 38, 0, 0.96],
    [-491, 33, 42, 1, 1.05],
    [-470, 37, 45, 2, 1.03],
    [-447, 40, 48, 3, 1.01],
    [-427, 43, 51, 3, 1],
    [-401, 46, 54, 2, 1.03],
    [-388, 47, 54, 2, 0.94],
    [-377, 48, 54, 0, 0.83],
    [-360, 49, 54, 0, 0.93],
    [-341, 48, 52, 0, 1],
    [-326, 46, 52, -1, 0.93],
    [-309, 47, 52, -3, 0.95],
    [-294, 48, 53, -3, 1.06],
    [-276, 50, 55, -2, 0.96],
    [-258, 50, 56, -1, 1.04],
    [-237, 52, 57, 0, 1.04],
    [-218, 53, 57, 2, 1],
    [-200, 53, 57, 3, 0.96],
    [-185, 54, 58, 3, 0.97],
    [-173, 55, 60, 3, 1],
    [-154, 56, 61, 3, 1.02],
    [-135, 57, 62, 4, 1],
    [-111, 59, 65, 4, 1.04],
    [-83, 63, 71, 5, 0.97],
    [-54, 65, 78, 5, 1.01],
    [-23, 66, 81, 4, 1.03],
    [1, 65, 81, 3, 1.04],
    [19, 61, 75, 0, 1.04],
    [34, 54, 66, -3, 1.06],
    [45, 44, 55, -4, 1.08],
    [52, 32, 39, -5, 1.05],
    [57, 11, 17, -5, 0.99],
    [59, 0.45, 0.47, -5, 1.02],
  ]
  if (J) {
    // Knit the double stripe into the sleeve at traced edges. Earlier
    // floating tubes could reveal the background when viewed edge-on.
    const n = outline.findIndex((row) => row[0] === -154)
    outline.splice(
      n,
      2,
      [-159, 55, 60, 3, 0.99],
      [-158, 55, 60, 3, 0.96],
      [-147, 56, 61, 3, 0.98],
      [-146, 56, 61, 3, 1.01],
      [-132, 57, 61, 4, 0.99],
      [-131, 57, 61, 4, 0.96],
      [-120, 58, 63, 4, 0.98],
      [-119, 58, 63, 4, 0.98],
    )
  }
  const profile = student
    ? outline.filter((_, i) =>
        [0, 1, 4, 7, 9, 11, 13, 14, 15, 18, 20, 21, 22, 24, 26, 28, 30, 32, 34, 35].includes(i),
      )
    : outline
  a.ring(
    sleeve,
    profile.map(([y, r, d, z, k]) => {
      const stripe = J && ((y >= -158 && y <= -147) || (y >= -131 && y <= -120))
      const dressed = y >= clothBottom,
        extra = y > 58 ? 0 : dressed ? (y > -118 ? 8 : y < -520 ? 12 : 15) : 0
      const h = cap((y + 46) / 96),
        l = cap((-y - 262) / 100)
      const shoulder = cap((y + 154) / 155)
      const width = 1 + (w.arm - 1) * cap((y + 557) / 368)
      const capDrop = cap((y + 72) / 115)
      const shorten = shoulder * (1 - w.shoulder) * 171
      const dx = shorten + capDrop * 23
      let radius = r + extra
      if (y > -85) radius = Math.min(radius, 69)
      const cuff = w.J && y < -517 ? 1 - cap((-y - 517) / 29) * 0.14 : 1
      const ty = y - capDrop * ((J ? 13 : 15) + (1 - w.shoulder) * 17)
      return [
        ty,
        radius * width * cuff,
        (d + extra) * (1 + (width - 1) * 0.72) * cuff,
        z,
        -s * dx,
        k,
        stripe ? t.crimson : dressed ? sleeve : skin,
        y > -138 ? spine : fore,
        y > -138 ? h * 0.84 : l,
      ]
    }),
    student ? 13 : 18,
    0.96,
    (v, a, i, x, z) => {
      const fabric = v.y >= clothBottom * 0.001
      v.skin = v.y < clothBottom * .001
      const fold = cap(1 - abs(v.y + 0.304) * 9) + cap(1 - abs(v.y + 0.491) * 11)
      const f = sin(8 * a + 3 * sin(21 * v.y - 3 * a)) * 0.52 + sin(4 * a + 47 * v.y) * 0.59
      if (fabric) {
        const d = (0.0029 * f + fold * 0.0037 * cos(6 * a + 77 * v.y)) * cap(profile[i][1] / 34)
        v.k *= 1 + 0.1 * f + 0.075 * fold * cos(6 * a + 77 * v.y)
        v.x += x * d
        v.z += z * d
        v.y += fold * 0.005 * sin(3 * a + 41 * v.y)
      }
      if (v.y > -0.084) {
        const top = cap((v.y + 0.084) * 9) * cap(profile[i][1] / 46)
        v.y += 0.003 * cos(a) * top - 0.015 * x * s * top
        v.k *= 1 - 0.05 * cap(-s * x)
      }
    },
  )
  if (short) {
    const shortBand = woman ? 0.887 : 1
    a.ring(
      pipe,
      [
        [-186, 61 * shortBand, 66 * shortBand, 3],
        [-180, 73 * shortBand, 78 * shortBand, 3],
        [-172, 73 * shortBand, 78 * shortBand, 3],
        [-162, 71 * shortBand, 77 * shortBand, 3],
      ],
      student ? 12 : 18,
    )
    if (student && w.seed % 2 === 1) {
      b.ring(
        t.paper,
        [
          [-259, 36, 42],
          [-235, 36, 42],
          [-225, 36, 42],
        ],
        12,
      )
      b.ring(
        w.coat,
        [
          [-254, 38, 43],
          [-244, 38, 43],
        ],
        12,
      )
    }
    if (w.ruth) {
      a.ring(
        t.brass,
        [
          [-179, 66, 71, 3],
          [-175, 66, 71, 3],
        ],
        18,
      )
      a.form(t.brass, s * 50, -93, 3, 5, 29, 30, 10, 6)
      a.form(t.navy, s * 54, -93, 3, 4, 24, 25, 10, 6)
      a.form(t.paper, s * 57, -93, 3, 3, 14, 14, 8, 5)
    }
  } else if (rolled) {
    b.ring(
      sleeve,
      [
        [-100, 49, 56, 3, 0, 0.74, pipe],
        [-97, 58, 65, 3, 0, 0.82],
        [-90, 63, 68, 3],
        [-72, 66, 71, 2, 0, 1.14],
        [-66, 64, 70, 2, 0, 0.8],
        [-59, 68, 72, 1],
        [-39, 68, 71, -1],
        [-36, 64, 71, -1, 0, 0.86],
        [-32, 68, 73, -1],
        [-16, 67, 72, -3],
        [-10, 55, 64, -3, 0, 0.93],
      ],
      20,
      0.93,
      (v, a, i, x, z) => {
        v.y += 0.005 * sin(a * 2 + s + i * 0.22) + x * 0.003 * s
        v.k *= 1 + 0.13 * sin(7 * a + i * 0.36)
      },
    )
    b.ring(
      light,
      [
        [-90, 64, 69, 3],
        [-87, 65, 71, 3],
      ],
      20,
    )
    if (s === -1) {
      b.ring(
        t.umber,
        [
          [-253, 32, 40],
          [-249, 34, 42],
          [-227, 35, 42],
          [-224, 34, 41],
        ],
        16,
      )
      b.form(t.brass, -32, -238, 3, 7, 19, 19, 12, 7)
      b.form(t.ink, -38, -238, 3, 4, 15, 15, 12, 7)
      b.tube(
        t.paper,
        [
          [-42, -243, 10],
          [-42, -238, 2],
          [-42, -229, 3],
        ],
        1.3,
      )
    }
  } else {
    b.ring(
      J ? t.crimson : pipe,
      [
        [-274, 35, 41],
        [-270, 43, 48],
        [-254, 45, 50],
        [-235, 46, 52],
        [-228, 48, 53],
        [-217, 45, 51],
      ],
      student ? 12 : 18,
    )
    if (J) {
      for (let y of [-265, -245])
        b.ring(
          t.paper,
          [
            [y, 47, 53],
            [y + 6, 47, 53],
          ],
          18,
        )
    }
  }
  if (!student && s === 1 && w.mina) {
    b.ring(
      t.brassLight,
      [
        [-276, 42, 48],
        [-269, 45, 51],
      ],
      16,
    )
  }
}
export function limb(cut, bones, s, wear) {
  const w = style(wear)
  cut.surface(w.field ? 'field' : 'denim')
  pants(cut, bones, w, s)
  cut.surface('hide')
  shoes(yardage(cut, bones.foot), w, s)
  cut.surface(w.field ? 'field' : 'canvas')
  sleeves(cut, bones, w, s)
  cut.surface('skin')
  hands(yardage(cut, bones.wrist), w, s, bones.fore)
}

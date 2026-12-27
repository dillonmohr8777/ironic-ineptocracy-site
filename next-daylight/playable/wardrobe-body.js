import { trim as t, yardage, style, mul, cap, sin, cos, abs, pow, both, PI } from './wardrobe-pattern.js'
import { backpack } from './wardrobe-bag.js'
const golden = 0xd0ab66
const tau = PI * 2

export function chest(cut, spine, hip, wear) {
  const w = style(wear)
  const {
    D,
    J,
    mina,
    ellis,
    ruth,
    porter,
    sol,
    kit,
    lena,
    coat,
    pant,
    shirt,
    skin,
    woman,
    open,
    student,
  } = w
  const body = yardage(cut, spine)
  const { ring, form, panel, tube } = body
  const hips = yardage(cut, hip)
  const hem = mul(coat, 0.61),
    sun = mul(coat, 1.26),
    stitch = mul(coat, 1.52),
    dark = mul(pant, 0.64)
  const wide = w.pelvis
  const length = w.field ? -118 : D || mina || porter ? -111 : ellis ? -112 : w.hoodie ? -88 : w.short ? -38 : -92
  cut.surface(w.field ? 'field' : 'denim')
  hips.ring(
    pant,
    [
      [-88, 26, 26, -6, 0, 0.48],
      [-77, 102, 77, -13, 0, 0.7],
      [-54, 147, 99, -16, 0, 0.89],
      [-12, 160, 113, -14],
      [25, 159, 111, -12],
      [65, 150, 101, -8],
      [94, 138, 91, -4],
      [98, 79, 45, 0],
    ],
    student ? 16 : 24,
    0.86,
    (v, a, i, x, z) => {
      v.x *= wide
      v.z -= 0.005 * sin(a * 3) * sin(i * 0.56)
      v.k *= 1 - 0.2 * Math.pow(abs(z), 18) * (i < 4 ? 0.84 : 0.3)
    },
  )
  cut.surface(w.field ? 'field' : 'canvas')
  const soften = 1,
    waist = 1
  // Profiles run from the shirt-tail to each trapezius. The last field
  // controls where the wool or cotton plackets frame the inner shirt.
  let rows = [
    [length, 175, 127, -8, 0.84, 51],
    [length + 6, 176, 129, -8, 0.96, 51],
    [length + 11, 176, 129, -8, 0.91, 50],
    [length + 18, 174, 127, -8, 1.05, 50],
    [-8, 173, 126, -7, 0.99, 47],
    [4, 172, 121, -7, 0.92, 46],
    [15, 176, 125, -7, 1.04, 45],
    [26, 170, 117, -6, 0.88, 43],
    [39, 172, 121, -6, 1.08, 42],
    [67, 166 * waist, 119, -6, 0.98, 41],
    [110, 157 * waist, 113, -4, 0.99, 39],
    [138, 158 * waist, 115, -5, 1.02, 38],
    [180, 163 * waist, 120, -4, 1.01, 37],
    [221, 172 * soften, 124, 0, 0.98, 37],
    [253, 176 * soften, 125, 3, 1.02, 38],
    [282, 181 * soften, 129, 6, 1.02, 41],
    [311, 186 * soften, 128, 6, 1, 45],
    [342, 192 * soften, 120, 4, 1.04, 50],
    [365, 201 * soften, 113, 1, 0.99, 56],
    [386, 206 * soften, 104, -2, 1.01, 61],
    [402, 198 * soften, 96, -6, 1.03, 62],
    [415, 178 * soften, 89, -8, 1.05, 60],
    [426, 154 * soften, 84, -9, 1.01, 57],
    [437, 118, 79, -9, 0.94, 55],
    [446, 91, 73, -10, 0.83, 50],
    [455, 69, 64, -8, 0.74, 44],
    [460, 53, 53, -9, 0.71, 38],
  ]
  // The sleeve seam descends from the collarbone towards the arm.
  // More width at the hem clears the different pelvis sizes in motion.
  rows = rows.map(([y, r, d, z, k, gap]) => {
    const lower = cap((67 - y) / 88)
    const torso = cap((y - 113) / 167)
    const top = cap((y - 343) / 106)
    const blend = (1 - torso) * w.mid + torso * w.ribs
    let x = (1 - lower) * blend + lower * w.pelvis
    if (y > 365) x = x * (1 - top) + top * 0.97
    let depth = 1 + (x - 1) * 0.46
    if (!w.backpack && y < 148) depth += 0.045 * lower
    if (w.sol) z += cap((289 - y) / 200) * 9
    return [y, r * x + lower * 5, d * depth, z, k, gap]
  })
  if (student)
    rows = rows.filter((r, i) => [0, 2, 4, 7, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26].includes(i))
  const folds = (v, a, i, s, c) => {
    const y = v.y
    const belly = cap((0.218 - y) * 5) * cap((y + 0.042) * 20)
    const f = sin(12 * a + 4 * sin(y * 15 + a * 2.8)) * 0.7 + sin(17 * a - 16 * y) * 0.31
    const tension = Math.pow(abs(s), 3) * sin(87 * y + 8 * c)
    v.k *= 1 + 0.1 * f + 0.095 * tension + 0.07 * sin(a * 9 + 34 * y) * belly
    v.x += s * (0.0027 * f + 0.0031 * tension + 0.0031 * belly * sin(6 * a + 42 * y))
    v.z += c * (0.0032 * f + 0.0023 * tension + 0.003 * belly * cos(9 * a + 64 * y))
    if (y < 0.11) v.y += 0.005 * sin(a * 3 - 0.53) + 0.0031 * cos(7 * a + 16 * y)
    if (y > 0.34) v.y -= cap((y - 0.34) * 13) * (J ? 0.024 : 0.013) * s * s
  }
  // A continuous dyed underlayer is the actual front panel. Full-depth
  // jacket panels either side share the same shape, so no flat labels float
  // above the shirt. The placket follows precisely the edge of each panel.
  if (open) {
    ring(
      shirt,
      rows.map(([y, rx, rz, z, k]) => [y, rx * 0.87, rz - 7, z, 0, k * 0.98]),
      student ? 18 : 26,
      0.91,
      (v, a, i, s, c) => {
        v.k *= 1 + 0.053 * sin(a * 9 + v.y * 11)
        if (v.y < 0.04) v.y += 0.006 * sin(5 * a)
        const inset = cap((v.y - 0.342) / 0.076)
        v.x *= 1 - inset * 0.24
        v.y -= inset * 0.019 * (1 - Math.max(c, 0))
        v.z += 0.011 * inset * Math.max(0, -c)
      },
    )
  }
  const sides = student ? 22 : 40
  const plackets = [[], []]
  ring(
    coat,
    rows.map(([y, rx, rz, z, k]) => [y, rx, rz, z, 0, k]),
    sides,
    0.87,
    (v, a, i, s, c) => {
      if (open) {
        // Collapse one longitudinal panel behind the collar opening.
        const n = student ? Math.max(5, Math.round(sides * 0.64)) : sides
        const j = Math.round((n * a) / tau)
        const [y, rx, rz, z, k, gap] = rows[i]
        const edge = Math.asin((gap / rx) ** (1 / 0.87))
        let b = edge + (j / (n - 1)) * (tau - 2 * edge)
        s = sin(b)
        c = cos(b)
        v.x = pow(s, 0.87) * rx * 0.001
        v.z = (z + pow(c, 0.87) * rz) * 0.001
        if (j === 0 || j === n - 1) {
          // Back-join is tucked behind the undershirt.
          v.z -= 0.018
          v.k *= 0.68
        }
        if (j === 1 || j === n - 2) {
          const sign = j === 1 ? 1 : -1
          v.x = sign * (gap + 3) * 0.001
          v.z = (z + Math.sqrt(1 - (gap / rx) ** 2) * rz + 4) * 0.001
          v.k *= 1.06
          plackets[j === 1 ? 0 : 1].push([v.x * 1000, v.y * 1000, v.z * 1000])
        }
        if (j >= 2 && j < n - 2) folds(v, b, i, s, c)
      } else folds(v, a, i, s, c)
      if (woman && c > 0.38 && v.y > 0.18 && v.y < 0.4)
        v.z += 0.009 * Math.sin((PI * (v.y - 0.18)) / 0.22) * c
    },
  )
  if (open) {
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1
      const line = plackets[i]
      tube(hem, line, student ? 4 : 5, 5)
      if (student) continue
      tube(
        sun,
        line.map(([x, y, z]) => [x + s * 4, y, z + 3]),
        3.3,
        5,
      )
      tube(
        stitch,
        line.filter((_, i) => i % 2 === 0).map(([x, y, z]) => [x + s * 9, y, z]),
        1.3,
        4,
      )
      if (i === 1)
        for (let j of [3, 8, 11, 14, 17]) {
          const [x, y, z] = line[j]
          form(t.umber, x - 5, y, z + 4, 5.2, 5.6, 2.4, 7, 4)
          form(golden, x - 5, y, z + 6, 4, 4.2, 2, 6, 3)
        }
    }
  }
  // Subtle sternomastoid, underjaw shadow and recessed round collar.
  cut.surface('skin')
  const neck = wear.kind === 'javon' ? 1.24 : woman ? 1.02 : 1.15
  ring(
    skin,
    [
      [391, 76, 68, -3, 0, 0.74],
      [430, 72, 65, -6, 0, 0.93],
      [453, 58, 58, -9, 0, 0.97],
      [479, 52, 54, -12, 0, 0.97],
      [493, 46, 48, -13, 0, 0.93],
      [505, 41, 42, -14, 0, 0.84],
      [529, 41, 41, -14, 0, 0.73],
      [556, 40, 40, -14, 0, 0.71],
      [572, 39, 39, -14, 0, 0.72],
    ],
    student ? 15 : 24,
    0.96,
    (v, a, i, s, c) => {
      v.x *= neck
      v.z *= 1.035
      const cord = Math.pow(Math.max(0, cos((Math.abs(a - PI) - 2.73 + i * 0.103) * 3.6)), 8)
      v.k *= (1 + 0.11 * cord * c) * (0.87 - 0.35 * cap((v.y - 0.437) / 0.067))
      v.z += 0.0026 * cord * c
    },
  )
  cut.surface(w.field ? 'field' : 'canvas')
  if (w.field) {
    ring(mul(coat,.81), [[401,99,89,-7],[427,92,86,-8],[469,78,72,-9],[477,73,69,-9],[472,61,56,-9,0,.5]], 26,.91,
      (v,a,i,s,c)=>{ v.y-=.056*Math.pow(Math.max(0,c),6); v.k*=1+.1*cos(9*a) })
    return
  }
  const collar = J ? coat : open ? shirt : mul(coat, 0.75)
  const collarRows = J
    ? [
        [408, 92, 85, -4],
        [433, 91, 83, -7],
        [436, 90, 82, -7],
        [437, 90, 82, -7, 0, 1, t.paper],
        [442, 88, 80, -7, 0, 1, t.paper],
        [443, 88, 80, -7],
        [450, 83, 77, -7],
        [451, 83, 77, -7, 0, 1, t.paper],
        [456, 80, 75, -7, 0, 1, t.paper],
        [457, 80, 75, -7],
        [464, 74, 69, -8],
        [468, 65, 64, -8],
        [462, 60, 59, -8, 0, 0.61],
      ]
    : [
        [409, 92, 84, -4],
        [432, 88, 80, -7],
        [448, 80, 74, -8],
        [460, 72, 67, -8],
        [464, 65, 64, -8],
        [462, 60, 59, -8, 0, 0.61],
      ]
  ring(collar, collarRows, student ? 16 : 28, 0.91, (v, a, i, s, c) => {
    v.y -= (J ? 0.002 : 0.009) * Math.max(c, 0)
    v.k *= 1 + 0.06 * cos(15 * a)
  })
  if (open || ruth || w.apron) {
    for (let s of both) {
      const dark = mul(coat, 0.72)
      const front = ellis ? 285 : 350
      const tips = [
        [s * 39, 409, 101],
        [s * 63, 453, 62],
        [s * 103, 433, 61],
        [s * 128, 399, 78],
        [s * 86, front, ellis ? 133 : 123],
      ]
      panel(
        dark,
        tips.map(([x, y, z]) => [x, y - 4, z + 2]),
      )
      panel(
        sun,
        tips.map(([x, y, z], j) => [x, y, z + 4, j === 0 ? 0.85 : 1]),
      )
      tube(mul(coat, 0.83), [tips[1], tips[2], tips[3], tips[4], tips[0]], 2.6, 4)
      if (!student)
        tube(
          stitch,
          [
            [s * 117, 401, 86],
            [s * 86, front + 7, ellis ? 137 : 126],
            [s * 44, 408, 106],
          ],
          1.25,
          4,
        )
    }
  }
  if (w.hoodie) {
    ring(
      coat,
      [
        [339, 37, 34, -101, 0, 0.66],
        [352, 84, 62, -109],
        [387, 117, 82, -102],
        [428, 120, 72, -98],
        [449, 111, 63, -96],
        [459, 96, 54, -98],
        [454, 69, 43, -99, 0, 0.73],
        [380, 38, 16, -114, 0, 0.61],
      ],
      student ? 16 : 26,
      0.85,
    )
    for (let s of both) {
      tube(
        t.canvas,
        [
          [s * 41, 428, 88],
          [s * 38, 386, 116],
          [s * 36, 331, 140],
          [s * 33, 278 + s * 12, 143],
        ],
        3,
      )
      tube(
        t.ink,
        [
          [s * 33, 278 + s * 12, 143],
          [s * 32, 269 + s * 12, 143],
        ],
        4,
      )
    }
    panel(hem, [
      [-108, 9, 136],
      [-65, 99, 130],
      [67, 99, 130],
      [110, 9, 136],
    ])
    for (const s of both)
      tube(
        sun,
        [
          [s * 65, 95, 132],
          [s * 111, 8, 138],
        ],
        4,
      )
  }
  if (J || w.hoodie) {
    const edge = J ? t.paper : w.accent
    const rx = student && woman ? 204 : 197,
      rz = student && woman ? 152 : 146
    ring(
      hem,
      [
        [-3, 164, 118, hem],
        [3, rx - 1, rz - 1, hem],
        [11, rx, rz, hem],
        [12, rx, rz, edge],
        [19, rx, rz, edge],
        [20, rx, rz, hem],
        [27, rx, rz, hem],
        [28, rx, rz, edge],
        [35, rx, rz, edge],
        [36, rx, rz, hem],
        [43, rx - 2, rz - 2, hem],
        [46, 166, 116, hem],
      ].map(([dy, x, z, c]) => [length + dy, x, z, -8, 0, 0.98, c]),
      24,
      0.9,
    )
  }
  if (J) {
    const center = rows.map(([y, rx, rz, z]) => [0, y, z + rz + (y < -10 ? 15 : 5)])
    tube(hem, center, 8)
    tube(
      sun,
      center.map(([x, y, z]) => [5, y, z + 4]),
      3,
    )
    for (const i of [2, 7, 10, 13, 15, 18, 21]) {
      const [, y, z] = center[i]
      form(t.brass, y * 0.005, y, z + 9, 6, 6, 3, 9, 4)
      form(t.paper, 0, y, z + 11, 4, 4, 2, 8, 4)
    }
    const chestLetter = [
      [-132, 315, 106],
      [-115, 258, 111],
      [-97, 297, 126],
      [-80, 258, 131],
      [-63, 315, 136],
    ]
    const backLetter = [
      [-106, 307, -116],
      [-67, 154, -118],
      [0, 249, -132],
      [67, 154, -118],
      [106, 307, -116],
    ]
    for (const [l, r] of [
      [chestLetter, 7],
      [backLetter, 14],
    ]) {
      const s = l[0][2] > 0 ? 1 : -1
      tube(t.garnet, l, r + 4, 8)
      tube(
        t.paper,
        l.map(([x, y, z]) => [x, y, z + s * 4]),
        r + 1.2,
        8,
      )
      tube(
        w.coat,
        l.map(([x, y, z]) => [x, y, z + s * (r + 4)]),
        r * 0.34,
        6,
      )
    }
    for (const s of both) {
      tube(
        hem,
        [
          [s * 78, 18, 119],
          [s * 115, 72, 93],
          [s * 137, 103, 67],
        ],
        10,
        6,
      )
      tube(
        t.canvas,
        [
          [s * 78, 18, 125],
          [s * 115, 72, 99],
          [s * 137, 103, 74],
        ],
        6,
        6,
      )
    }
  }
  if (D || porter) {
    const tab = [
      [63, 276, 142],
      [137, 270, 108],
      [134, 239, 108],
      [97, 223, 125],
      [65, 238, 143],
    ]
    panel(
      hem,
      tab.map(([x, y, z]) => [x, y - 3, z]),
    )
    panel(
      sun,
      tab.map(([x, y, z]) => [x, y, z + 1]),
    )
    tube(stitch, tab, 1.3, 4)
    form(t.umber, 96, 244, 132, 4, 4, 3, 7, 3)

    if (porter) {
      tube(
        t.ink,
        [
          [72, 303, 139],
          [72, 269, 138],
        ],
        4,
      )
      tube(
        t.paper,
        [
          [83, 287, 135],
          [83, 269, 135],
        ],
        3,
      )
      panel(t.canvas, [
        [-68, 311, 140],
        [-133, 307, 113],
        [-133, 282, 115],
        [-68, 285, 143],
      ])
      for (let i = 0; i < 2; i++)
        tube(
          hem,
          [
            [-73, 306 - i * 9, 142],
            [-119, 303 - i * 9, 122],
          ],
          1.3,
          4,
        )
    }
  }
  if (ellis || ruth) {
    const color = ellis ? 0x5c2731 : t.navy
    panel(color, [
      [-11, 429, 102],
      [11, 429, 102],
      [17, 383, 123],
      [-17, 383, 123],
    ])
    panel(color, [
      [-8, 390, 126],
      [8, 390, 126],
      [17, 299, 153],
      [-17, 299, 153],
    ])
    panel(color, [
      [-17, 301, 153],
      [17, 301, 153],
      [20, 151, 139],
      [0, 133, 138],
      [-20, 151, 139],
    ])
    tube(
      mul(color, 1.3),
      [
        [0, 386, 128],
        [0, 300, 154],
        [0, 144, 143],
      ],
      2,
    )
    for (let s of both)
      tube(
        ruth ? t.canvas : t.leather,
        [
          [s * 73, 440, 76],
          [s * 78, 387, 107],
          [s * 49, 300, 151],
          [s * 4, 186, 158],
        ],
        4.5,
      )
    panel(t.ink, [
      [-38, 179, 160],
      [38, 179, 160],
      [38, 82, 154],
      [-38, 82, 154],
    ])
    panel(t.paper, [
      [-34, 175, 162],
      [34, 175, 162],
      [34, 86, 156],
      [-34, 86, 156],
    ])
    panel(ruth ? 0x842b23 : t.navy, [
      [-34, 174, 163],
      [34, 174, 163],
      [34, 155, 162],
      [-34, 155, 162],
    ])
    form(mul(skin, 0.85), -15, 132, 162, 12, 17, 3, 9, 5)
    for (let y of [139, 131, 124])
      tube(
        t.navy,
        [
          [2, y, 162],
          [26, y, 162],
        ],
        1.6,
        4,
      )
    tube(
      mul(t.navy, 0.83),
      [
        [-26, 103, 160],
        [26, 103, 160],
      ],
      2,
      4,
    )
    if (ruth) {
      const x = -108
      form(t.brass, x, 299, 128, 22, 25, 6, 12, 6)
      form(t.navy, x, 299, 133, 16, 18, 5, 10, 5)
      form(t.brassLight, x, 300, 138, 9, 10, 3, 8, 4)
      tube(
        t.brassLight,
        [
          [-132, 299, 120],
          [-108, 299, 141],
          [-84, 299, 137],
        ],
        2,
      )
    }
  }
  if (w.apron) {
    const a = w.apronColor
    for (const s of both)
      tube(
        a,
        [
          [s * 75, 432, 62],
          [s * 97, 397, 110],
          [s * 98, 343, 147],
          [s * 93, 308, 162],
        ],
        10,
        7,
      )
    // Stitched bib contoured over the chest and an inset towel pocket.
    const rs = [
      [323, 104, 169],
      [288, 109, 174],
      [204, 133, 165],
      [132, 159, 159],
      [28, 173, 167],
      [-64, 182, 166],
      [-129, 184, 157],
    ]
    for (let i = 1; i < rs.length; i++)
      for (let s of both) {
        const [y1, x1, z1] = rs[i - 1],
          [y2, x2, z2] = rs[i]
        const edge = 31
        panel(a, [
          [0, y1, z1],
          [x1 * s, y1, z1 - edge, 0.87],
          [x2 * s, y2, z2 - edge, 0.87],
          [0, y2, z2],
        ])
      }
    form(t.canvas, 0, 251, 173, 29, 27, 3, 13, 5)
    form(a, 0, 251, 176, 23, 21, 3, 12, 5)
    tube(
      t.canvas,
      [
        [-10, 258, 179],
        [-8, 243, 179],
        [9, 243, 179],
        [11, 258, 179],
        [-10, 258, 179],
      ],
      2,
    )
    panel(mul(a, 0.78), [
      [-95, 87, 167],
      [95, 87, 167],
      [95, -30, 171],
      [-95, -30, 171],
    ])
    for (let x of [-88, 7, 88])
      tube(
        mul(a, 1.5),
        [
          [x, 83, 169],
          [x, -28, 173],
        ],
        1.6,
      )
    tube(
      t.canvas,
      [
        [-95, 85, 170],
        [95, 85, 170],
      ],
      2,
    )
  }
  if (mina || (student && w.seed % 6 === 4)) {
    const bag = mina ? t.teak : mul(coat, 0.45)
    const path = [
      [-124, 398, -68],
      [-124, 440, -15],
      [-124, 442, 44],
      [-111, 392, 101],
      [-55, 332, 139],
      [27, 236, 146],
      [104, 128, 112],
      [151, 49, 77],
      [150, 45, -66],
      [40, 171, -133],
      [-105, 338, -106],
      [-124, 398, -68],
    ]
    tube(t.umber, path, 15, 7)
    tube(
      bag,
      path.map(([x, y, z]) => [x + 2, y + 4, z + (z > 0 ? 6 : -6)]),
      12,
      7,
    )
    ring(
      bag,
      [
        [-80, 21, 58, -7, 163, 0.52],
        [-73, 48, 97, -7, 166, 0.75],
        [-40, 49, 102, -5, 168],
        [43, 53, 103, -5, 169],
        [90, 42, 98, -9, 164],
        [101, 24, 71, -8, 160],
      ],
      16,
      0.54,
    )
    tube(
      t.umber,
      [
        [211, 78, 69],
        [223, 3, 69],
        [221, 0, -78],
        [203, 68, -95],
      ],
      4,
    )
    form(t.brass, 223, 16, 0, 4, 11, 12, 8, 5)
    if (mina) {
      // Press pass and pencil.
      panel(t.paper, [
        [-132, 288, 118],
        [-63, 291, 150],
        [-60, 240, 145],
        [-130, 239, 116],
      ])
      tube(
        t.crimson,
        [
          [-127, 281, 124],
          [-67, 284, 151],
        ],
        4.6,
      )
      tube(
        t.ink,
        [
          [-124, 262, 123],
          [-70, 266, 149],
        ],
        2,
      )
      tube(
        t.brassLight,
        [
          [192, 78, -71],
          [195, 151, -67],
        ],
        4.3,
      )
    }
  }
  if (kit || (student && w.seed % 6 === 1)) {
    for (const s of both) {
      tube(
        w.accent,
        [
          [s * 138, 305, 105],
          [s * 96, 283, 127],
          [0, 268, 146],
        ],
        5,
      )
      tube(
        t.paper,
        [
          [s * 131, 322, 108],
          [s * 97, 300, 129],
          [0, 287, 149],
        ],
        3,
      )
    }
  }
  if (student) {
    if (w.seed % 6 === 1) {
      for (const s of both)
        tube(
          t.paper,
          [
            [s * 67, 449, 68],
            [s * 42, 429, 78],
            [0, 421, 89],
          ],
          4,
          5,
        )
    } else if (w.seed % 6 === 0) {
      const c = mul(w.coat, 1.43)
      for (const i of [0, 1])
        ring(
          i ? c : mul(w.coat, 0.83),
          [
            [197 + i * 50, 186, 140, 0],
            [210 + i * 50, 187, 141, 0],
          ],
          24,
          0.87,
        )
    } else if (w.seed % 6 === 3) {
      // Two-digit intramural singlet.
      tube(
        t.paper,
        [
          [-45, 312, 149],
          [-21, 327, 151],
          [-21, 226, 147],
        ],
        6,
        5,
      )
      tube(
        t.paper,
        [
          [3, 326, 151],
          [53, 325, 147],
          [20, 227, 145],
        ],
        6,
        5,
      )
    } else if (w.seed % 6 === 5) {
      for (const s of both) {
        panel(hem, [
          [s * 65, 318, 135],
          [s * 122, 318, 114],
          [s * 117, 252, 119],
          [s * 66, 250, 139],
        ])
        tube(
          sun,
          [
            [s * 65, 318, 136],
            [s * 122, 318, 115],
          ],
          5,
        )
      }
      tube(
        t.brass,
        [
          [44, 428, 93],
          [31, 356, 131],
          [0, 310, 146],
          [-31, 356, 131],
          [-44, 428, 93],
        ],
        2,
        4,
      )
      form(t.brass, 0, 303, 147, 8, 10, 4, 8, 4)
    }
  }
  if (w.backpack) backpack(body, w)
}

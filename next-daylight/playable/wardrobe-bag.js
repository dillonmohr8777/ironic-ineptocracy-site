import { trim as t, mul, both, cos, sin } from './wardrobe-pattern.js'

// A faded canvas field pack with a tucked top flap, buckled leather tabs,
// piped side heel, a crumpled timetable and one button sewn back on.
export function backpack(a, w) {
  const simple = w.student
  const { ring, tube, panel, form } = a
  const cover = simple ? [0x485a71, 0x66434a, 0x46675d, 0x706453][w.seed % 4] : t.teal
  const shadow = mul(cover, 0.46),
    highlight = mul(cover, 1.36)
  const leather = simple ? t.umber : t.teak
  for (const s of both) {
    // Model each strap as a slightly padded and beveled web, with separate
    // stitch lines and edge tape following the curvature over the shoulder.
    const path = [
      [117, -13, 111],
      [121, 37, 111],
      [132, 139, 115],
      [141, 228, 116],
      [146, 310, 120],
      [143, 368, 102],
      [134, 405, 66],
      [128, 423, 19],
      [127, 424, -13],
      [126, 409, -65],
      [120, 391, -109],
      [104, 343, -152],
    ]
    const p = path.map(([x, y, z], i) => [s * x, y, z, i === 0 ? 10 : i < 2 ? 16 : 24])
    tube(shadow, p, 23, simple ? 5 : 10)
    if (!simple) {
      tube(
        cover,
        p.map(([x, y, z], i) => [
          x,
          y + (i === 7 || i === 8 ? 22 : 0),
          z + (i < 7 ? 20 : i > 8 ? -16 : 0),
          i < 2 ? 6 : 12,
        ]),
        12,
        7,
      )
      tube(
        highlight,
        [
          [s * 122, 43, 129],
          [s * 132, 136, 140],
          [s * 142, 236, 144],
          [s * 146, 305, 150],
          [s * 139, 372, 126],
          [s * 122, 409, 87],
          [s * 114, 443, 2],
          [s * 114, 428, -59],
        ],
        1.6,
        4,
      )
      const x = 132 * s
      tube(
        t.brass,
        [
          [x - 20, 153, 146],
          [x + 20, 153, 146],
          [x + 20, 178, 146],
          [x - 20, 178, 146],
          [x - 20, 153, 146],
        ],
        3,
      )
      tube(
        t.umber,
        [
          [x, 170, 145],
          [x - 4 * s, 120, 148],
          [x - 7 * s, 89, 139],
        ],
        8,
      )
      tube(
        t.leather,
        [
          [s * 113, 30, 111],
          [s * 149, 25, 75],
          [s * 161, 21, 0],
          [s * 153, 28, -94],
          [s * 132, 24, -170],
        ],
        9,
      )
    }
  }
  ring(
    cover,
    [
      [-63, 16, 14, -190, 0, 0.38],
      [-60, 103, 54, -192, 0, 0.64, leather],
      [-48, 136, 69, -192, 0, 0.73, leather],
      [-7, 143, 76, -191, 0, 0.92, leather],
      [-1, 145, 79, -193, 0, 0.75, shadow],
      [8, 144, 76, -193, 0, 0.96],
      [54, 142, 78, -192, 0, 0.98],
      [131, 147, 73, -194, 0, 1.03],
      [194, 142, 78, -196],
      [254, 139, 72, -193],
      [317, 132, 65, -190],
      [346, 114, 51, -190],
      [355, 84, 37, -190],
      [361, 18, 8, -190],
    ],
    simple ? 14 : 24,
    0.61,
    (v, a, i, x, z) => {
      let d = Math.sin(11 * a + v.y * 19) * Math.sin(a * 3 + i * 0.61)
      v.k *= 1 + d * 0.085
      v.x += x * d * 0.0025
      v.z += z * d * 0.002
    },
  )
  tube(
    t.leather,
    [
      [-53, 339, -182],
      [-37, 379, -173],
      [-17, 385, -172],
      [30, 384, -172],
      [49, 376, -172],
      [52, 343, -179],
    ],
    9,
    6,
  )
  const flap = [
    [137, 202, -202],
    [123, 178, -268],
    [96, 166, -284],
    [0, 157, -290],
    [-93, 165, -284],
    [-122, 179, -268],
    [-137, 203, -205],
  ]
  ring(
    cover,
    [
      [161, 72, 19, -259, 0, 0.54],
      [169, 122, 42, -246],
      [187, 138, 61, -226],
      [257, 145, 74, -213, 0, 1.14],
      [307, 140, 76, -202, 0, 1.1],
      [339, 122, 64, -194],
      [354, 106, 57, -190],
      [363, 56, 32, -190],
      [364, 9, 4, -190],
    ],
    simple ? 14 : 24,
    0.6,
  )
  tube(shadow, flap, 5, 5)
  ring(
    shadow,
    [
      [11, 92, 12, -269, 0, 0.5],
      [19, 111, 20, -272],
      [50, 116, 26, -273, 0, 0.98, cover],
      [124, 115, 24, -271, 0, 0.92, cover],
      [136, 106, 24, -272],
      [142, 86, 10, -264],
    ],
    simple ? 12 : 18,
    0.48,
  )
  if (simple) return
  tube(
    highlight,
    flap.map(([x, y, z]) => [x * 0.96, y + 9, z - 1]),
    2,
    4,
  )
  // Leather closure loops and antique brass buckles.
  for (let s of both) {
    let x = s * 78
    ring(
      leather,
      [
        [82, 6, 5, -299, x, 0.6],
        [93, 12, 5, -301, x, 0.87],
        [154, 13, 7, -291, x],
        [213, 14, 6, -289, x],
        [288, 14, 6, -284, x],
        [312, 10, 5, -280, x],
        [314, 5, 3, -280, x],
      ],
      10,
      0.47,
    )
    tube(
      t.brassLight,
      [
        [x - 16, 165, -299],
        [x - 16, 141, -306],
        [x + 16, 141, -306],
        [x + 16, 165, -299],
        [x - 16, 165, -299],
      ],
      3,
    )
    tube(
      t.brass,
      [
        [x, 141, -307],
        [x, 163, -307],
      ],
      2.3,
    )
    for (let i = 0; i < 2; i++) form(t.umber, x, 116 - i * 10, -306, 2.2, 2.2, 1.6, 6, 3)
    tube(
      t.umber,
      [
        [s * 143, 174, -223],
        [s * 142, 279, -232],
        [s * 125, 325, -229],
        [s * 93, 348, -225],
      ],
      3.4,
    )
    tube(
      t.teak,
      [
        [s * 140, 30, -223],
        [s * 155, 96, -228],
        [s * 155, 169, -212],
        [s * 147, 183, -182],
      ],
      4,
    )
  }
  // A faded white diamond stitched to the flap.
  panel(t.umber, [
    [-34, 252, -290],
    [0, 222, -292],
    [35, 252, -290],
    [0, 283, -288],
  ])
  panel(t.canvas, [
    [-30, 252, -292],
    [0, 226, -294],
    [31, 252, -292],
    [0, 279, -290],
  ])
  for (const s of both)
    tube(
      t.leather,
      [
        [s * 6, 241, -295],
        [s * 6, 263, -295],
      ],
      2.3,
    )
  tube(
    t.leather,
    [
      [-107, 132, -284],
      [0, 133, -297],
      [107, 132, -284],
    ],
    3.1,
  )
  for (let i = -5; i < 6; i++)
    tube(
      t.brass,
      [
        [i * 16, 130, -298 + Math.abs(i) * 1.4],
        [i * 16 + 7, 130, -298 + Math.abs(i) * 1.4],
      ],
      1.3,
      4,
    )
  for (const [x, y, c] of [
    [-51, 81, 0x8f3025],
    [-17, 60, 0xdec893],
  ]) {
    form(t.brass, x, y, -299, 15, 15, 5, 11, 5)
    form(c, x, y, -303, 12, 12, 3, 10, 4)
    tube(
      t.paper,
      [
        [x - 5, y, -306],
        [x + 5, y, -306],
      ],
      1.4,
    )
  }
  for (let j = 0; j < 3; j++) {
    const x = 149 + j * 2,
      y = 203 + j * 6
    panel(j === 1 ? t.canvas : t.paper, [
      [x, 123, -157],
      [x, 129, -209],
      [x, y - 12, -213],
      [x, y, -158],
    ])
  }
}

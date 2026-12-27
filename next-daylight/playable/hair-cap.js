// A six-panel cap with the visor, back cutout, woven strap and relief
// embroidery all modelled on the fabric. No alpha masks or screen sprites.
const { sin, cos, PI, max } = Math
export function ballCap(cut, head) {
  cut.surface('canvas')
  const hat = cut.bone(head, 'Ballcap', 0, 0.174, -0.019)
  const h = cut.points(hat)
  // A dark cotton facing just inside the rear cutout stays with the hat.
  h.oval('#221a1b', 0, -0.003, -0.106, 0.036, 0.021, 0.004, 12, 5)
  const cloth = '#7b2533',
    lower = '#681923',
    shade = '#481c25',
    thread = '#c34a4d',
    ecru = '#ead8b5'
  const panels = [
    [-0.019, 0.093, 0.111, 0, 0, 0.7, lower],
    [-0.016, 0.095, 0.114, 0, 0, 0.89, cloth],
    [-0.01, 0.096, 0.115, 0.001, 0, 0.97],
    [-0.006, 0.096, 0.115, 0.001, 0, 0.98],
    [0.017, 0.094, 0.114, 0.002, 0, 1.03],
    [0.037, 0.09, 0.108, 0.001, 0, 1.02],
    [0.056, 0.08, 0.096, -0.002, 0, 0.99],
    [0.072, 0.063, 0.077, -0.003, 0, 1.12],
    [0.082, 0.043, 0.052, -0.003, 0, 1.06],
    [0.088, 0.021, 0.026, -0.003, 0, 1.08],
    [0.091, 0.0002, 0.0002, -0.003, 0, 1.17],
  ]
  const cutout = (a, k) =>
    0.039 *
    Math.sqrt(max(0, 1 - ((a - PI) / 0.456) ** 2)) *
    [1, 1, 0.975, 0.966, 0.55, 0.21, 0, 0, 0, 0, 0][k]
  const panelPoint = (a, k, out = 0) => {
    const [y, w, d, z] = panels[k],
      fold = 0.0011 * cos(a * 6)
    return [(w + out + fold) * sin(a), y + cutout(a, k) + 0.005 * cos(a), (d + out + fold) * cos(a) + z]
  }
  h.rings(cloth, panels, 48, 1, (v, a, i, s, c) => {
    const [x, y, z] = panelPoint(a, i)
    v.x = x
    v.y = y
    v.z = z
    v.k *= 1 + 0.032 * cos(a * 38) + 0.043 * cos(a * 6) - 0.04 * sin(a * 11 + i * 0.28)
  })
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * PI) / 3
    const fold = [],
      stitch = []
    for (let k = 1; k < panels.length; k++) {
      fold.push(panelPoint(a, k, 0.00036))
      stitch.push(panelPoint(a + 0.018, k, 0.00036))
    }
    h.line(lower, fold, 0.00083, 5)
    h.line(thread, stitch, 0.00041, 4)
    // Eyelets are individually set into the curved cloth.
    const b = (i * PI) / 3,
      q = panelPoint(b, 6, 0.00026)
    h.oval(lower, ...q, 0.0034, 0.0034, 0.0034, 7, 4)
    h.oval(
      shade,
      q[0] + sin(b) * 0.0026,
      q[1] + 0.0015,
      q[2] + cos(b) * 0.0026,
      0.0016,
      0.0017,
      0.0016,
      6,
      3,
    )
  }
  h.oval(lower, 0, 0.093, -0.003, 0.009, 0.004, 0.009, 12, 6)
  h.oval(cloth, 0, 0.094, -0.003, 0.0088, 0.004, 0.0088, 12, 6)
  const edge = []
  for (let i = 0; i <= 48; i++) edge.push(panelPoint((i * PI) / 24, 2, 0.0008))
  h.line(thread, edge, 0.00069, 4)
  // Dark back tab and an aged brass clasp over the open half moon.
  const tab = (x, y, d = 0) => [x, y, -0.116 + 0.068 * (x / 0.1) ** 2 + d]
  for (let i = 0; i < 10; i++) {
    let x = -0.052 + i * 0.0104,
      b = x + 0.0104
    h.face(i < 5 ? lower : cloth, [tab(x, -0.021), tab(x, -0.007), tab(b, -0.007), tab(b, -0.021)])
  }
  for (let y of [-0.021, -0.007]) {
    const border = []
    for (let j = 0; j <= 12; j++) border.push(tab((j - 6) * 0.00867, y, -0.0005))
    h.line(thread, border, 0.00083, 4)
  }
  const buckle = [
    [-0.023, -0.023],
    [-0.023, -0.005],
    [-0.005, -0.005],
    [-0.005, -0.023],
    [-0.023, -0.023],
  ].map(([x, y]) => tab(x, y, -0.0017))
  h.line('#b9945d', buckle, 0.00174, 6)
  h.line('#d6ab69', [tab(-0.014, -0.022, -0.0026), tab(-0.014, -0.006, -0.0026)], 0.00144, 6)
  for (let i = 0; i < 4; i++)
    h.oval(shade, ...tab(0.009 + i * 0.009, -0.014, -0.0005), 0.0015, 0.0015, 0.0015, 6, 3)
  // Laminated bill with a shaped top, darker underside and bound edge.
  const visor = (t, u, rise = 0) => {
    const x = u * (0.083 + 0.005 * sin(t * PI) - 0.004 * t ** 4)
    const arc = 1 - u * u
    return [
      x,
      -0.006 - 0.024 * u * u - 0.011 * t + 0.002 * sin(PI * t) + rise,
      0.042 + 0.067 * arc + t * (0.035 + 0.042 * arc),
    ]
  }
  const subdivisions = 26
  for (let i = 0; i < subdivisions; i++) {
    const u = (i * 2) / subdivisions - 1,
      v = u + 2 / subdivisions
    for (let j = 0; j < 3; j++) {
      const a = j / 3,
        b = a + 1 / 3
      h.face(cloth, [visor(a, u), visor(b, u), visor(b, v), visor(a, v)])
      h.face('#491c24', [
        visor(a, v, -0.004),
        visor(b, v, -0.004),
        visor(b, u, -0.004),
        visor(a, u, -0.004),
      ])
    }
    h.face(lower, [visor(1, u), visor(1, u, -0.004), visor(1, v, -0.004), visor(1, v)])
  }
  for (const t of [0.79, 0.87, 0.966]) {
    const path = []
    for (let i = 0; i <= subdivisions; i++) path.push(visor(t, (i * 2) / subdivisions - 1, 0.0006))
    h.line(t === 0.966 ? lower : thread, path, t === 0.966 ? 0.0011 : 0.00058, 4)
  }
  // Large collegiate H with a two-thread embroidered border.
  for (let side of [-1, 1]) {
    for (const [thickness, color, off] of [
      [0.0039, shade, 0.0002],
      [0.00283, ecru, 0.0014],
    ]) {
      const p = (x, y) => [side * x, y, 0.1193 - y * 0.17 - x * x * 4.43 + off]
      h.line(color, [p(0.012, 0.008), p(0.012, 0.026), p(0.012, 0.044)], thickness, 5)
      h.line(color, [p(0, 0.026), p(0.012, 0.026)], thickness * 0.82, 5)
      for (let y of [0.008, 0.044])
        h.line(color, [p(0.006, y), p(0.012, y), p(0.018, y)], thickness * 0.78, 5)
    }
  }
  return hat
}

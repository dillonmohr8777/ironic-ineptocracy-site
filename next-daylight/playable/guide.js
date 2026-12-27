// The collision rectangles already include the character's shoulder radius.
// Search from the actual save point so resuming next to a wall never snaps the player.
export function pathToGoal(x, z, goal, { bounds, blocks, inside }) {
  const reach = inside ? 2.03 : 2.91
  const cell = inside ? 0.27 : 0.5
  const pad = Math.ceil((2 * bounds) / cell) + 2
  const width = 2 * pad + 1
  const seen = new Uint8Array(width * width)
  const start = { x, z, prev: null }
  const queue = [start]
  const distance = (a) => Math.hypot(goal.x - a.x, goal.y - a.z)
  const valid = (u, v) =>
    Math.abs(u) <= bounds && Math.abs(v) <= bounds &&
    !blocks.some(([l, n, r, f]) => u > l && u < r && v > n && v < f)
  const index = (a, b) => (b + pad) * width + a + pad
  seen[index(0, 0)] = 1
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    if (distance(p) <= reach) {
      const path = []
      for (let q = p; q.prev; q = q.prev) path.push(q)
      return path.reverse().map(({ x, z }) => ({ x, z }))
    }
    for (let u = -1; u <= 1; u++) {
      for (let v = -1; v <= 1; v++) {
        const a = p.x + u * cell
        const b = p.z + v * cell
        const id = index(Math.round((a - x) / cell), Math.round((b - z) / cell))
        if (seen[id] || !valid(a, b)) continue
        if (u && v && (!valid(p.x, b) || !valid(a, p.z))) continue
        seen[id] = 1
        queue.push({ x: a, z: b, prev: p })
      }
    }
  }
  return null
}

// Look ahead before a lane change. A car close behind also blocks a merge.
export function cruise(s, cars, max) {
  let lane = s.autoLane ?? (s.lane > 3.52 ? 5.32 : 1.72)
  const other = lane < 3 ? 5.32 : 1.72
  const ahead = (center) => cars
    .filter((car) => car.at > s.d && Math.abs(car.lane - center) < 2.05)
    .sort((a, b) => a.at - b.at)[0]
  const lead = ahead(lane)
  if (lead && lead.at - s.d < 44 && Math.abs(s.lane - lane) < 0.3) {
    const room = !cars.some((car) => Math.abs(car.lane - other) < 2.05 &&
      car.at - s.d > -15 && car.at - s.d < 35)
    if (room) lane = other
  }
  const steer = Math.min(1, Math.max(-1, (lane - s.lane) * 0.58))
  let speed = max
  for (const car of [ahead(s.lane), ahead(lane)]) {
    if (car) speed = Math.min(speed, Math.max(0, car.speed + (car.at - s.d - 10) * 0.68))
  }
  return { lane, steer, speed }
}

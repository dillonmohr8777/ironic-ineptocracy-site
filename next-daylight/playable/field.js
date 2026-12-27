import * as T from 'three'
import { worlds } from './worlds.js'
import { district, highway, dispose } from './district.js'
import { Lens } from './lens.js'
import { loadSurfaces, surfaces } from './surfaces.js'
import { Sound } from './sound.js'
import { pathToGoal, cruise } from './guide.js'
import { puzzle } from './instruments.js'
const $ = (s) => document.getElementById(s),
  clip = (x, a, b) => Math.min(b, Math.max(a, x)),
  V = (...a) => new T.Vector3(...a)
const handheld = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0,
  reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const hud = $('glass').getContext('2d'),
  keys = new Set(),
  sound = new Sound(),
  cam = new T.PerspectiveCamera(54, 1, 0.045, 320)
const local = location.protocol === 'file:',
  touch = { x: 0, y: 0 }
let world,
  foreign,
  stage,
  s,
  db,
  driving,
  drawer,
  scene,
  quality = handheld ? 0 : 1,
  live = false,
  clock = 0,
  now = 0,
  notice = '',
  until = 0,
  proximity,
  renderer,
  lens,
  dirty = true,
  muted = true,
  saving = true,
  stats = [],
  uid = 0
function save() {
  if (!world || !s) return
  Object.assign(db, { x: s.x, z: s.z, d: s.d, lane: s.lane, yaw: s.yaw })
  try {
    localStorage.setItem('ironic.preview.2.' + world.key, JSON.stringify(db))
  } catch {
    saving = false
  }
}
function read(w) {
  try {
    const d = JSON.parse(localStorage.getItem('ironic.preview.2.' + w.key))
    if (
      d &&
      Number.isInteger(d.index) &&
      w.stages[d.index] &&
      Number.isInteger(d.n) &&
      d.n >= 0 &&
      d.n <= w.stages[d.index].goals.length &&
      Array.isArray(d.notes) &&
      Array.isArray(d.choices) &&
      Array.isArray(d.extra) &&
      ['x', 'z', 'd', 'lane', 'yaw', 'time'].every((k) => Number.isFinite(d[k]))
    )
      return d
  } catch {}
}
function track(event) {
  if (window.parent !== window && world)
    window.parent.postMessage({ ironic: event, world: world.key, chapter: db.index + 1 }, location.origin)
}
function report(t, d = 4) {
  notice = t
  until = clock + d
}
let path = null
function cancelGuide() {
  path = null
  $('guide').textContent = driving ? 'Drive' : 'Walk to goal'
  $('guide').setAttribute('aria-pressed', 'false')
}
function guide() {
  if (!live) return
  if (path) {
    cancelGuide()
    if (driving) s.autoBrake = true
    return
  }
  if (proximity && (driving || proximity === current())) return interact()
  if (driving) {
    s.autoLane = undefined
    s.autoBrake = false
  }
  path = driving ? [] : pathToGoal(s.x, s.z, current(), drawer)
  if (!path) return report('Take a step into the open and try again.')
  $('guide').textContent = 'Stop'
  $('guide').setAttribute('aria-pressed', 'true')
}
function silence() {
  cancelGuide()
  keys.clear()
  touch.x = touch.y = 0
  $('joy').firstElementChild.style.transform = ''
}
function audio() {
  sound.frame({
    mode: !live ? 'pause' : driving ? 'drive' : 'play',
    place: drawer?.inside ? 'records' : 'yard',
    speed: s?.pace || 0,
    motor: s?.speed || 0,
    tension: stage?.danger ? 0.18 * stage.danger : 0,
    night: foreign ? 0.25 : 0.66,
    muted: muted || !live || document.hidden,
  })
}
function toggleSound() {
  if (muted) sound.unlock()
  muted = !muted
  audio()
}
function resize() {
  let scale = Math.min(
    devicePixelRatio || 1,
    [1080, 1440, 1920][quality] / Math.max(innerWidth, innerHeight),
  )
  renderer.setPixelRatio(scale)
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = quality > 0
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  let r = Math.min(devicePixelRatio || 1, 2)
  $('glass').width = innerWidth * r
  $('glass').height = innerHeight * r
  hud.setTransform(r, 0, 0, r, 0, 0)
  dirty = true
}
function enter() {
  if (!s || !drawer) return
  live = true
  silence()
  $('popup').hidden = true
  $('top').hidden = false
  $('touch').hidden = !handheld
  $('run').textContent = driving ? 'Brake' : 'Run'
  $('view').textContent = driving ? 'View' : 'Look'
  s.reading = false
  s.speaker = null
  $('popup').classList.remove('speaking')
  audio()
  overlay()
  dirty = true
  document.activeElement?.blur()
}
function menu(label, title, body, actions) {
  live = false
  silence()
  if (s) {
    s.reading = true
    s.speaker = null
  }
  $('popup').classList.remove('speaking')
  $('touch').hidden = $('top').hidden = $('action').hidden = $('radio').hidden = true
  hud.clearRect(0, 0, innerWidth, innerHeight)
  $('popup').hidden = false
  let paper = $('paper')
  paper.innerHTML = '<small></small><h1 id="title"></h1>' + body + '<section></section>'
  paper.firstChild.textContent = label
  $('title').textContent = title
  for (const [i, [name, fn]] of actions.entries()) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = fn
    b.className = i ? '' : 'primary'
    paper.lastChild.append(b)
  }
  paper.scrollTop = 0
  if (!paper.querySelector('#puzzle')) paper.querySelector('button')?.focus({ preventScroll: true })
  audio()
}
function choose(i, start = false) {
  if (world && live) save()
  foreign = i === 1
  world = worlds[i]
  if (local)
    try {
      history.replaceState(null, '', '#' + world.key)
    } catch {}
  db = (!start && read(world)) || { index: 0, n: 0, notes: [], choices: [], time: 0, extra: [], hits: 0 }
  s = null
  load()
}
function load() {
  const ticket = ++uid
  live = false
  dirty = false
  stage = { ...world.stages[db.index] }
  if (!foreign && db.index === 5 && db.choices[2]?.value) stage.lead = 'darnell'
  driving = !!stage.length
  const inside = ['flat', 'study', 'hangar'].includes(stage.type)
  s = {
    x: db.x ?? 0,
    z: db.z ?? (inside ? 1.5 : 24.5),
    yaw: db.yaw ?? 0,
    pitch: 0,
    pace: 0,
    face: Math.PI,
    reach: 0,
    d: db.d ?? 0,
    lane: db.lane ?? 2.2,
    speed: 0,
    steer: 0,
    brake: false,
    view: 0,
    next: 0,
    hurt: 0,
    last: 0,
    stamina: 1,
    beat: 0,
  }
  notice = ''
  until = 0
  proximity = null
  $('progress').textContent = stage.title
  $('boot').hidden = false
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (ticket !== uid) return
      try {
        if (drawer) dispose(drawer.scene)
        drawer = driving ? highway(stage, foreign, db.index) : district(stage, foreign, db.index)
        scene = drawer.scene
        if (!driving && (!db.time || db.yaw === 0)) aim()
        dirty = true
        render(0)
        $('boot').hidden = true
        if (db.complete) finale()
        else intro()
      } catch (e) {
        crash(e)
      }
    }),
  )
}
const who = () => (stage.lead === 'darnell' ? 'Darnell' : 'Javon')
function intro() {
  let how = driving
    ? handheld
      ? 'Tap Drive to follow the road. Touch the stick to take over or hold Brake to slow down. Tap Step out when you arrive.'
      : 'W to accelerate. A and D steer. S brakes. C changes view. Slow down in the amber zone at the end.'
    : handheld
      ? 'Tap Walk to goal to follow the route, then tap the gold prompt. Touch the stick to take over. Drag to look around.'
      : 'WASD to walk, Shift to sprint. Drag to look or use the arrows. R faces the objective. E interacts.'
  menu(
    who() + '  /  ' + stage.place + '  /  ' + (db.index + 1) + ' of 10',
    stage.title,
    '<p>' + stage.brief + '</p><p class="quiet">' + how + '</p>',
    [
      [
        db.n || s.d || db.time > 0 ? 'Continue' : driving ? 'Start engine' : 'Begin',
        () => {
          enter()
          track('chapter_start')
          save()
        },
      ],
      ['Notes', log],
      ['Options', pause],
    ],
  )
}
function current() {
  return stage.goals[db.n] || stage.goals.at(-1)
}
function aim() {
  if (!driving) {
    const g = current()
    s.yaw = Math.atan2(g.x - s.x, s.z - g.y)
    s.pitch = 0
    s.face = Math.PI - s.yaw
  } else s.view = (s.view + 1) % 3
}
function close() {
  if (s) return enter()
}
function next() {
  track('chapter_complete')
  if (db.index === world.stages.length - 1) {
    db.complete = true
    save()
    track('world_complete')
    return finale()
  }
  db.index++
  db.n = 0
  for (const k of ['x', 'z', 'yaw', 'd', 'lane']) delete db[k]
  const spawn = ['flat', 'study', 'hangar'].includes(world.stages[db.index].type) ? 1.5 : 24.5
  Object.assign(s, { x: 0, z: spawn, d: 0, lane: 2.2, yaw: 0 })
  save()
  load()
}
function finale() {
  const x = db.choices.map((i) => i.value)
  const copy = foreign
    ? x.at(-1) === 1
      ? 'The official account will have to explain the empty city.'
      : 'Every name gets a line in the report.'
    : x.at(-1) === 1
      ? 'You write in the first person. You can testify to what happened to you.'
      : 'Ten faces. On the line marked Purpose, a blank.'
  const callback = foreign
    ? x[0]
      ? 'The torn photograph made it through the forest.'
      : 'Darnell still has your letter.'
    : x[1]
      ? 'The other names remain covered.'
      : 'You leave the other students out of the account.'
  menu(
    world.title + '  /  Field record',
    foreign ? 'Roll call' : 'The eleventh page',
    '<p>' +
      copy +
      ' ' +
      callback +
      '</p><p>' +
      db.choices
        .filter((c) => c.message)
        .slice(1, 3)
        .map((c) => c.message)
        .join(' ') +
      '</p><p>' +
      db.notes.length +
      ' entries, ' +
      db.extra.length +
      ' optional finds, ' +
      db.hits +
      ' setbacks. ' +
      duration() +
      ' of active play.</p><p class="quiet">End of this preview. The full game is in development.</p>',
    [
      ['Play the other world', () => choose(foreign ? 0 : 1)],
      ['Review notes', log],
      ['Replay', restart],
      ['Back to the book', leave],
    ],
  )
}
function leave() {
  save()
  if (parent !== window) parent.postMessage({ ironic: 'exit' }, location.origin)
  else if (!local) location.href = '/play/'
  else choose(foreign ? 0 : 1)
}
function duration() {
  return Math.floor(db.time / 60) + 'm ' + String(Math.floor(db.time % 60)).padStart(2, '0') + 's'
}
function restart() {
  menu(world.title, 'Start over?', '<p>This replaces the save for this world on this device.</p>', [
    ['Keep progress', () => (db.complete ? finale() : pause())],
    ['Start fresh', () => choose(foreign ? 1 : 0, true)],
  ])
}
function pause() {
  save()
  menu(
    world.title + '  /  ' + duration(),
    stage.title,
    '<p>' +
      stage.brief +
      '</p><p class="quiet">' +
      (saving ? 'Checkpoint saved on this device.' : 'Storage unavailable. Keep this window open.') +
      ' ' +
      (handheld
        ? 'Drag to look.'
        : 'N opens notes. R faces the next location. Esc pauses. V toggles sound.') +
      '</p>',
    [
      ['Resume', close],
      [
        'Sound ' + (muted ? 'off' : 'on'),
        () => {
          toggleSound()
          pause()
        },
      ],
      [
        'Detail ' + ['Low', 'High', 'Fine'][quality],
        () => {
          quality = (quality + 1) % 3
          resize()
          pause()
        },
      ],
      [
        'Reset position',
        () => {
          Object.assign(s, { x: 0, z: drawer.inside ? 1.5 : 24.5, lane: 2, speed: 0 })
          if (!driving) aim()
          close()
        },
      ],
      ['Other world', () => choose(foreign ? 0 : 1)],
      ['Restart', restart],
      ['Leave', leave],
    ],
  )
}
function log() {
  menu(
    world.title,
    'Field notes',
    '<p>' +
      (db.complete ? 'Complete.' : driving ? stage.brief : current().name) +
      '</p><div id="journal"></div>',
    [
      [db.complete ? 'Return' : 'Resume', () => (db.complete ? finale() : enter())],
      ['Options', () => (db.complete ? finale() : pause())],
    ],
  )
  const journal = $('journal')
  for (const item of [...db.notes].reverse()) {
    const p = document.createElement('p'),
      b = document.createElement('strong')
    b.textContent = item.title + '   '
    p.append(b, document.createTextNode(item.text))
    journal.append(p)
  }
  if (!db.notes.length)
    journal.textContent = 'What you discover and the decisions you make will appear here.'
}
function interact() {
  if (!live || !proximity) return
  if (driving) {
    db.notes.push({ title: stage.title, text: stage.radio.at(-1) })
    return next()
  }
  const g = proximity,
    extra = g !== current()
  s.reach = 1
  sound.fx('paper')
  let resolved = false
  const finish = (choice = '') => {
    if (resolved) return
    resolved = true
    s.speaker = null
    if (choice) {
      const val = Number(g.test.split('|')[2] === choice)
      const replies = foreign
        ? [
            [
              'Darnell can still read your handwriting in the dark.',
              'Darnell kept your half of the photograph.',
            ],
            [
              'Javon can warn the others about the next impact.',
              'The private calls out before the next impact.',
            ],
            [
              'The list you sent back fits on one page.',
              'The coordinates lead the driver back for one more search.',
            ],
            [
              'Nobody takes a step until their partner is up.',
              'The roll call carries through the trees.',
            ],
            [
              'Back at the coast they read your tally twice.',
              'The receiver fills with nineteen separate voices.',
            ],
          ]
        : [
            [
              'The address slides out at the first stop. Javon tucks it behind the visor.',
              'Somebody back at school knows where to look for you.',
            ],
            [
              'Javon leaves the other faces out of the notes.',
              'Javon folds paper over the names before you take a picture.',
            ],
            [
              'Javon will open the downstairs rooms.',
              'Darnell takes the first floor while Javon keeps watch.',
            ],
            ['You have the only copies in the car.', 'There is one person left to ask about the dates.'],
          ]
      db.choices.push({ key: g.name, value: val, message: replies[db.choices.length]?.[val] })
    }
    db.notes.push({ title: g.name, text: g.text + (choice ? '   ' + choice : '') })
    if (extra) db.extra.push(db.index + '-' + g.name)
    else db.n++
    proximity = null
    if (db.n === stage.goals.length) return next()
    save()
    if (!extra) aim()
    enter()
    report(choice || 'Added to field notes', 2.5)
  }
  menu(
    stage.place + '  /  ' + (drawer.speakers.get(g)?.label ?? (extra ? 'Optional find' : who())),
    g.name,
    '<p>' +
      g.text +
      '</p>' +
      (g.test ? '<div id="puzzle"></div><div id="note" role="status"></div>' : ''),
    g.test
      ? [['Back', close], ...(handheld && !g.test.startsWith('choose:') ? [['Skip puzzle', () => finish()]] : [])]
      : [['Continue', () => finish()]],
  )
  if (drawer.speakers.has(g)) {
    s.speaker = g
    s.pace = 0
    s.conversationTime = clock
    $('popup').classList.add('speaking')
    dirty = true
  }
  if (g.test) {
    puzzle(g.test, db.index * 3541 + db.n * 191 + 114, finish)
    $('puzzle').querySelector('input,button')?.focus({ preventScroll: true })
  }
}
const held = (a, b) => Number(keys.has(a) || keys.has(b))
function tick(dt) {
  const L = held('KeyA', 'ArrowLeft'),
    R = held('KeyD', 'ArrowRight'),
    W = held('KeyW', 'ArrowUp'),
    S = held('KeyS', 'ArrowDown')
  s.reach = Math.max(0, s.reach - dt)
  db.time += dt
  clock += dt
  s.beat += dt
  if (driving) {
    const throttle = path ? 1 : Math.max(W, -touch.y),
      max = foreign ? 15.5 : 18.5
    if (throttle > 0) s.autoBrake = false
    s.brake = s.autoBrake || S || touch.y > 0.22 || held('Space')
    const pilot = path ? cruise(s, drawer.cars, max) : null
    if (pilot) s.autoLane = pilot.lane
    const steering = pilot ? pilot.steer : clip(R - L + touch.x, -1, 1)
    s.steer += (steering - s.steer) * Math.min(1, dt * 8)
    const prev = Math.abs(s.lane),
      bend = Math.abs(drawer.road(s.d + 32).yaw - drawer.road(s.d).yaw)
    const friction = prev > 6.5 ? 5.8 : throttle ? 0.48 : 2.5
    s.speed = clip(s.speed + (s.brake ? -10 : throttle * 6.2 - friction) * dt, 0, max - bend * 5)
    if (pilot) {
      s.speed = Math.min(s.speed, Math.max(pilot.speed, s.speed - 14 * dt))
    }
    if (s.d > stage.length - 42)
      s.speed = Math.min(s.speed, Math.sqrt(7 * Math.max(0, stage.length - s.d)))
    s.lane = clip(s.lane + s.steer * dt * Math.min(5.8, 0.44 * s.speed), -6.68, 6.68)
    for (const car of drawer.cars) {
      const gap = car.at - s.d
      if (gap > 0 && gap < 4.74 && Math.abs(s.lane - car.lane) < 1.89 && s.hurt < clock) {
        db.hits++
        s.hurt = clock + 2.5
        s.speed = car.speed < 0 ? 0 : Math.max(0, car.speed - 4)
        s.lane = car.lane > 3.55 ? 1.67 : 5.41
        report('Close call. Change lanes before the next car.')
        sound.fx('paper')
      }
    }
    s.d = Math.min(stage.length, s.d + s.speed * dt)
    if (s.d >= stage.length - 0.03) {
      s.speed = 0
      s.d = stage.length
    }
    if (s.d >= s.next && s.next < stage.length) {
      let i = Math.floor((s.d / stage.length) * 5)
      const extra = i === 1 && db.choices.length ? db.choices.at(-1).message : null
      report(extra || stage.radio[i], 6)
      s.next = (stage.length * (i + 1)) / 5
    }
    proximity = s.d >= stage.length - 0.08 ? { name: 'Step out' } : null
    if (path && proximity) cancelGuide()
    if (s.d > stage.length - 55) report('Pull in at the end of the road.', 1)
  } else {
    let a = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touch.x,
      b = W - S - touch.y
    let targetAngle
    if (path) {
      if (!path.length) cancelGuide()
      else {
        const next = path[0]
        targetAngle = Math.atan2(next.x - s.x, s.z - next.z)
        const ahead = path[Math.min(3, path.length - 1)]
        const yaw = Math.atan2(ahead.x - s.x, s.z - ahead.z)
        s.yaw += Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * Math.min(1, dt * 6)
        s.pitch *= Math.max(0, 1 - 6 * dt)
        a = 0
        b = 1
      }
    }
    const mag = Math.hypot(a, b)
    s.yaw += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2.68
    s.crouch = keys.has('KeyC')
    const run = held('ShiftLeft', 'ShiftRight') && !s.crouch && s.stamina > 0.03
    s.pace = Math.min(mag, 1) * (s.crouch ? 1.14 : run ? 5.14 : 2.56)
    s.stamina = clip(s.stamina + (run && mag ? -0.084 : 0.114) * dt, 0, 1)
    if (path && stage.danger === 4 && s.beat % 10 > 6.9) {
      s.pace = 0
      report('Hold still. We move when it passes.', 0.28)
    } else if (stage.danger === 4 && s.beat % 10 > 6.9) {
      if (mag && s.beat % 10 > 8.15 && clock > s.hurt) {
        s.hurt = clock + 2
        db.hits++
        s.pace = 0
        report('Stay still. Let it pass.', 2)
      } else report('Listen. Hold still.', 0.28)
    }
    if (s.hurt > clock && stage.danger === 4) s.pace = 0
    if (mag > 0.02) {
      const angle = targetAngle ?? (s.yaw + Math.atan2(a, b)),
        dx = Math.sin(angle),
        dz = -Math.cos(angle)
      s.face +=
        Math.atan2(Math.sin(Math.PI - angle - s.face), Math.cos(Math.PI - angle - s.face)) *
        Math.min(1, dt * 15)
      const free = (x, z) => !drawer.blocks.some(([l, n, r, f]) => x > l && x < r && z > n && z < f)
      const step = path ? Math.min(s.pace * dt, Math.hypot(path[0].x - s.x, path[0].z - s.z)) : s.pace * dt
      const x = clip(s.x + dx * step, -drawer.bounds, drawer.bounds),
        z = clip(s.z + dz * step, -drawer.bounds, drawer.bounds)
      if (free(x, s.z)) s.x = x
      if (free(s.x, z)) s.z = z
      if (path && Math.hypot(path[0].x - s.x, path[0].z - s.z) < 0.001) path.shift()
    }
    for (let [i, h] of drawer.hazards.entries()) {
      let period = 7.6 - stage.danger * 0.51 + (db.choices[1]?.value ? 0.9 : 0),
        phase = (s.beat + (i * period) / 3) % period
      if (!h.userData.placed || phase < h.userData.phase) {
        const angle = s.yaw + (path ? (i % 2 ? 1.35 : -1.35) : i * 0.5)
        const radius = path ? 6.2 : 4
        h.position.set(s.x + Math.sin(angle) * radius, 0.15, s.z - Math.cos(angle) * radius)
        h.userData.placed = true
      }
      h.userData.phase = phase
      h.scale.setScalar(3.7)
      h.visible = phase < 3.9
      h.material.opacity = phase > 3.22 ? 1 : 0.38 + Math.sin(phase * 8) * 0.25
      if (
        !path &&
        phase > 3.2 &&
        phase < 3.75 &&
        clock > s.hurt &&
        Math.hypot(s.x - h.position.x, s.z - h.position.z) < 3.8
      ) {
        db.hits++
        s.hurt = clock + 1.2
        s.stamina = 0
        report('Impact. Clear the next warning circle.', 2)
        sound.fx('paper')
      }
    }
    proximity = [
      current(),
      ...stage.extras.filter((g) => !db.extra.includes(db.index + '-' + g.name)),
    ].find((g) => Math.hypot(g.x - s.x, g.y - s.z) < (drawer.inside ? 2.22 : 3.14))
  }
  if (path && !driving && proximity === current()) {
    cancelGuide()
    aim()
  }
  if (clock - s.last > 5) {
    save()
    s.last = clock
  }
}
function render(dt) {
  let eye, aimAt
  if (driving) {
    drawer.update(s, clock, dt)
    const sway = reduced ? 0 : -s.steer * 0.42
    const p = drawer.road(s.d - (s.view === 1 ? -2.38 : s.view === 2 ? 9.6 : 6.65), s.lane + sway)
    const q = drawer.road(s.d + (s.view === 1 ? 26 : 12), s.lane + sway * 0.22)
    const bob = reduced ? 0 : Math.sin(s.d * 0.72) * Math.min(0.018, s.speed * 0.0012)
    eye = V(p.x, (s.view === 1 ? 1.52 : s.view === 2 ? 5.38 : 2.94) + bob, p.z)
    aimAt = V(q.x, s.view === 1 ? 1.19 : 0.68, q.z)
    cam.fov = (innerWidth < 600 ? 69 : 53) + s.speed * 0.32 - (s.brake ? 1.5 : 0)
  } else {
    drawer.update(s, s.speaker ? s.conversationTime : clock, dt, current())
    let boom = drawer.inside ? 2.68 : 4.15
    const dx = Math.sin(s.yaw),
      dz = -Math.cos(s.yaw)
    for (let t = 0.08; t < boom; t += 0.05) {
      let x = s.x - dx * t,
        z = s.z - dz * t
      const limit = drawer.inside ? drawer.bounds + 0.01 : drawer.bounds + 0.31
      if (
        Math.max(Math.abs(x), Math.abs(z)) > limit ||
        drawer.blocks.some(([l, n, r, f]) => {
          const pad = s.x > l - 0.12 && s.x < r + 0.12 && s.z > n - 0.12 && s.z < f + 0.12 ? 0 : 0.12
          return x > l - pad && x < r + pad && z > n - pad && z < f + pad
        })
      ) {
        boom = Math.max(0.45, t - 0.22)
        break
      }
    }
    drawer.player.root.visible = boom > 0.72
    const eyeY = drawer.inside ? 1.66 + 0.18 * boom : 1.53 + 0.253 * boom
    eye = V(s.x - dx * boom, eyeY + s.pitch, s.z - dz * boom)
    aimAt = V(s.x + dx * 2.7, (drawer.inside ? 1.16 : 1.06) - s.pitch * 0.52, s.z + dz * 2.7)
    cam.fov = innerWidth < 600 ? 70 : drawer.inside ? 64 : 54
    const speaker = drawer.speakers.get(s.speaker)
    if (speaker) {
      const subject = speaker.root.position
      const a = speaker.root.rotation.y + 0.2
      const wide = innerWidth / innerHeight > 1.24
      drawer.player.root.visible = false
      const span = wide ? 1.42 : 1.32
      const height = subject.y + speaker.height * 0.89
      eye = V(subject.x + span * Math.sin(a), height + 0.03, subject.z + span * Math.cos(a))
      aimAt = V(subject.x, height - (wide ? 0.12 : 0.29), subject.z)
      cam.fov = wide ? 32 : 44
    }
    drawer.lightSubject(speaker?.root.position ?? drawer.player.root.position, eye, !!speaker)
  }
  cam.position.copy(eye)
  cam.lookAt(aimAt)
  if (cam.view?.enabled) cam.clearViewOffset()
  if (s.speaker && innerWidth / innerHeight > 1.24) {
    cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.23, 0, innerWidth, innerHeight)
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  lens.render(
    scene,
    cam,
    { live: !drawer.inside, settings: { quality }, mode: 'play' },
    driving ? 18 : 4,
    reduced ? 0 : 0.062,
    drawer.inside ? 1.26 : 1.02,
  )
  if (live) overlay()
}
function overlay() {
  const w = innerWidth,
    h = innerHeight
  hud.clearRect(0, 0, w, h)
  const g = current(),
    dist = driving ? stage.length - s.d : Math.hypot(s.x - g.x, s.z - g.y)
  const sub =
    who() +
    '   /   ' +
    (db.index + 1) +
    ' of 10   /   ' +
    (dist > 999 ? (dist / 1000).toFixed(1) + ' km' : Math.ceil(dist) + ' m')
  const mission =
    '<small>' +
    sub +
    '</small>' +
    (driving
      ? Math.round(s.speed * 3.6) + ' km/h   ' + (s.d > stage.length - 62 ? 'Arrival' : stage.title)
      : g.name)
  if ($('mission').innerHTML !== mission) $('mission').innerHTML = mission
  if (!driving) {
    const angle = Math.atan2(g.x - s.x, s.z - g.y) - s.yaw
    const rx = innerWidth < 640 ? 44 : 59,
      cx = w - rx - 16,
      cy = handheld ? rx + 91 : h - 93
    hud.save()
    hud.translate(cx, cy)
    hud.fillStyle = '#081317bd'
    hud.beginPath()
    hud.arc(0, 0, rx, 0, Math.PI * 2)
    hud.fill()
    hud.clip()
    hud.rotate(-s.yaw)
    const k = (rx / drawer.bounds) * 0.83
    hud.scale(k, k)
    hud.translate(-s.x, -s.z)
    hud.fillStyle = '#90b2b433'
    hud.fillRect(-drawer.bounds, -drawer.bounds, drawer.bounds * 2, drawer.bounds * 2)
    hud.fillStyle = '#f1e7ca88'
    for (let [l, n, r, f] of drawer.blocks) hud.fillRect(l, n, r - l, f - n)
    if (path?.length) {
      hud.beginPath()
      hud.moveTo(s.x, s.z)
      for (const node of path) hud.lineTo(node.x, node.z)
      hud.strokeStyle = '#ffd392'
      hud.lineWidth = 2 / k
      hud.stroke()
    }
    for (let a of stage.extras)
      if (!db.extra.includes(db.index + '-' + a.name)) {
        hud.fillStyle = '#b4f0ff'
        hud.fillRect(a.x - 1, a.y - 1, 2, 2)
      }
    hud.restore()
    hud.save()
    hud.translate(cx, cy)
    hud.fillStyle = 'white'
    hud.beginPath()
    hud.moveTo(0, -7)
    hud.lineTo(-5, 5)
    hud.lineTo(5, 5)
    hud.fill()
    hud.rotate(angle)
    hud.fillStyle = '#ffd58a'
    hud.beginPath()
    hud.arc(0, -Math.min(rx - 6, dist * k), 4.4, 0, Math.PI * 2)
    hud.fill()
    hud.restore()
    const v = V(g.x, 2.48, g.y).project(cam)
    if (v.z < 1 && v.z > 0 && !proximity) {
      const x = ((v.x + 1) * w) / 2,
        y = ((1 - v.y) * h) / 2
      hud.fillStyle = '#f3bb6e'
      hud.strokeStyle = '#171409'
      hud.beginPath()
      hud.moveTo(x, y)
      hud.lineTo(x - 7, y - 12)
      hud.lineTo(x + 7, y - 12)
      hud.closePath()
      hud.fill()
      hud.stroke()
    }
    hud.fillStyle = '#f0cc87'
    hud.fillRect(cx - rx * 0.7, cy + rx + 5, rx * 1.4 * s.stamina, 3)
  }
  if (s.hurt > clock) {
    hud.strokeStyle = '#cf522777'
    hud.lineWidth = 15
    hud.strokeRect(0, 0, w, h)
  }
  $('guide').hidden = !!proximity && (driving || proximity === current())
  $('action').hidden = !proximity
  if (proximity) $('action').textContent = (handheld ? '' : 'E   ') + proximity.name
  $('radio').hidden = until < clock || !!proximity
  if (!$('radio').hidden) $('radio').textContent = notice
}
function crash(error) {
  console.error(error)
  live = false
  $('boot').hidden = false
  $('progress').textContent = 'The graphics could not start.'
  $('boot').querySelector('p').textContent = 'Try reopening the game in a browser with WebGL 2 enabled.'
}
async function boot() {
  await loadSurfaces()
  if (!surfaces.cloth?.image?.complete) throw Error('Cloth texture did not load')
  surfaces.sky = surfaces.coast
  renderer = new T.WebGLRenderer({
    canvas: $('game'),
    antialias: !handheld,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.type = T.PCFShadowMap
  lens = new Lens(renderer)
  resize()
  $('game').addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    save()
    live = false
  })
  $('game').addEventListener('webglcontextrestored', () => location.reload())
  addEventListener('resize', resize)
  $('action').onclick = interact
  $('log').onclick = log
  $('pause').onclick = pause
  $('guide').onclick = guide
  $('view').onclick = () => {
    if (!driving) cancelGuide()
    aim()
  }
  addEventListener('keydown', (e) => {
    if (!s || !$('boot').hidden) return
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault()
      if (live) pause()
      else if (!db.complete && $('boot').hidden) enter()
      return
    }
    if (!live) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code !== 'Tab') e.preventDefault()
    if (path && /^(Key[WASD]|Arrow|Space)/.test(e.code)) cancelGuide()
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyV') {
      toggleSound()
      report(muted ? 'Sound off' : 'Sound on')
    }
    if (e.code === 'KeyR' || (e.code === 'KeyC' && driving)) aim()
    if (e.code === 'KeyN') log()
    if (e.code === 'KeyE' || e.code === 'Enter') interact()
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  addEventListener('blur', () => {
    silence()
    if (live) pause()
  })
  addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live) pause()
  })
  function hold(id, move, up) {
    const el = $(id)
    let active = -1
    el.onpointerdown = (e) => {
      if (!live) return
      if (path && (id !== 'game' || !driving)) cancelGuide()
      el.setPointerCapture((active = e.pointerId))
      move(e, true)
    }
    el.onpointermove = (e) => {
      if (e.pointerId === active && live) move(e, false)
    }
    el.onlostpointercapture =
      el.onpointerup =
      el.onpointercancel =
        (e) => {
          if (e.pointerId === active) {
            active = -1
            up()
          }
        }
  }
  hold(
    'game',
    (e, first) => {
      if (!first && !driving) {
        s.yaw -= (e.clientX - lastX) * 0.006
        s.pitch = clip(s.pitch + (e.clientY - lastY) * 0.006, -0.7, 1.15)
      }
      lastX = e.clientX
      lastY = e.clientY
    },
    () => {},
  )
  let lastX, lastY
  hold(
    'run',
    () => keys.add(driving ? 'Space' : 'ShiftLeft'),
    () => {
      keys.delete('Space')
      keys.delete('ShiftLeft')
    },
  )
  hold(
    'joy',
    (e) => {
      let r = $('joy').getBoundingClientRect()
      touch.x = clip((e.clientX - r.left - r.width / 2) / 34, -1, 1)
      touch.y = clip((e.clientY - r.top - r.height / 2) / 34, -1, 1)
      if (Math.abs(touch.x) < 0.18) touch.x = 0
      $('joy').firstElementChild.style.transform =
        'translate(' + touch.x * 32 + 'px,' + touch.y * 32 + 'px)'
    },
    () => {
      touch.x = touch.y = 0
      $('joy').firstElementChild.style.transform = ''
    },
  )
  if (__QA__)
    window.playtest = {
      choose,
      step(dt) {
        tick(dt)
        render(dt)
      },
      load,
      jump(i, n) {
        if (i !== Number(foreign)) {
          world = worlds[i]
          foreign = i === 1
        }
        db = { index: n, n: 0, notes: [], choices: [], time: 0, extra: [], hits: 0 }
        s = null
        load()
      },
      get frame() {
        return { db, stage, s, drawer, live, path, proximity }
      },
      tick,
      render,
      interact,
    }
  const start = location.hash.slice(1)
  choose(start === 'distance' ? 1 : 0)
  function frame(time) {
    const dt = clip((time - now) / 1000, 0, 0.085)
    now = time
    if (scene && live && !(__QA__ && window.filmLock)) {
      tick(dt)
      render(dt)
      audio()
      if (!document.hidden && quality && dt > 0) {
        stats.push(dt)
        if (stats.length === 160) {
          if (stats.reduce((a, b) => a + b) > 7.5) {
            quality--
            resize()
            report('Adjusted detail for smoother play', 3)
          }
          stats = []
        }
      }
    } else if (scene && s?.speaker && !$('popup').hidden && !$('boot').hidden && !reduced && !document.hidden) {
      // Keep facial motion alive without advancing the player's clock or mission state.
      s.conversationTime += dt
      render(dt)
      dirty = false
    } else if (dirty && scene) {
      render(0)
      dirty = false
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
boot().catch(crash)

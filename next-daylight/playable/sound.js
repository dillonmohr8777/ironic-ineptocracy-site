// "Room for Two". Original, self-contained Web Audio score and sound design.
// Build three felt piano keys, a string spectrum and a stereo room in memory, once,
// after user input. The audio clock, never the render rate, conducts the score.
const TAU = Math.PI * 2
const clamp = (x) => Math.min(1, Math.max(0, +x || 0))
const hz = (note) => 440 * Math.pow(2, (note - 69) / 12)
const between = (lo, hi) => lo + (hi - lo) * Math.random()
function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
}

// Slowly beating unisons and increasingly stiff partials, each with its own
// decay. Complex multiplication avoids per-sample transcendentals at startup.
function felt(ctx, key) {
  const rate = 24000
  const count = Math.floor(rate * (key < 54 ? 5.9 : key < 67 ? 4.7 : 3.9))
  const buf = ctx.createBuffer(1, count, rate)
  const out = buf.getChannelData(0)
  const rng = randomStream(key)
  const fundamental = hz(key)
  const spectrum = [1, 0.58, 0.21, 0.13, 0.075, 0.043, 0.021, 0.026, 0.008]
  for (let part = 1; part <= spectrum.length; part++) {
    const f = fundamental * part * Math.sqrt(1 + 0.000105 * part * part)
    const decay = Math.exp(
      (-(0.76 + 0.26 * part + 0.022 * part * part) * (fundamental / 250) ** 0.34) / rate,
    )
    for (const detune of part <= 3 ? [-0.0007, 0.00087] : [0]) {
      const omega = (TAU * f * (1 + detune)) / rate
      const c = Math.cos(omega) * decay,
        s = Math.sin(omega) * decay
      const level = spectrum[part - 1] * (detune ? 0.25 : 0.5)
      let x = level,
        y = 0
      for (let i = 0; i < count; i++) {
        out[i] += y
        const rot = x * c - y * s
        y = x * s + y * c
        x = rot
      }
    }
  }
  let keyDown = 0.115,
    wood = 0
  for (let i = 0; i < count; i++) {
    wood += 0.22 * (rng() - wood)
    out[i] = (out[i] + keyDown * wood) * Math.min(i / 95, 1, (count - i) / 2900)
    keyDown *= 0.9968
  }
  return buf
}

function roomTail(ctx) {
  const rate = ctx.sampleRate,
    length = Math.ceil(1.86 * rate)
  const buffer = ctx.createBuffer(2, length, rate)
  const rng = randomStream(3421)
  for (let ear = 0; ear < 2; ear++) {
    const out = buffer.getChannelData(ear)
    let amp = 1,
      low = 0
    const fall = Math.exp(-6.3 / length),
      start = Math.floor(rate * 0.028)
    for (let i = start; i < length; i++) {
      low += 0.39 * (rng() - low)
      out[i] = low * amp * Math.min(1, (i - start) / 500)
      amp *= fall
    }
    for (const seconds of [0.011, 0.019, 0.033, 0.045, 0.072, 0.115]) {
      out[Math.floor((seconds + 0.002 * rng()) * rate)] += 4 * rng()
    }
  }
  return buffer
}

// Bass, then chord tones in an open voicing. Both versions share the two
// falling notes at the end of the phrase. The registrar keeps changing the bass.
const lawn = [
  [38, 53, 57, 60, 64, 69],
  [34, 53, 57, 60, 62, 65],
  [33, 53, 57, 60, 65, 69],
  [36, 52, 55, 60, 62, 67],
  [31, 50, 55, 58, 62, 69],
  [41, 53, 57, 62, 64, 69],
  [33, 52, 55, 57, 62, 64],
  [33, 52, 55, 58, 61, 64],
  [38, 53, 57, 62, 64, 69],
  [36, 52, 55, 60, 65, 67],
  [34, 53, 57, 60, 62, 65],
  [41, 53, 57, 60, 65, 67],
  [43, 50, 55, 58, 62, 65],
  [34, 53, 57, 60, 62, 69],
  [36, 52, 55, 60, 62, 67],
  [38, 50, 53, 57, 60, 64],
]
const office = [
  [38, 50, 53, 57, 60, 64],
  [39, 51, 55, 58, 62, 67],
  [34, 50, 53, 57, 62, 64],
  [37, 52, 55, 58, 61, 67],
  [31, 50, 55, 58, 62, 65],
  [40, 52, 55, 58, 62, 67],
  [33, 52, 55, 57, 62, 64],
  [33, 52, 55, 58, 61, 64],
]
const home = [
  [38, 54, 57, 62, 64, 69],
  [35, 54, 57, 59, 62, 66],
  [31, 50, 54, 57, 59, 62],
  [33, 52, 57, 59, 62, 64],
]
// [eighth, MIDI, touch]  Breath after the question, silence before the answer.
const theme = [
  [
    [0, 62, 0.85],
    [3, 69, 0.64],
    [5, 72, 0.74],
  ],
  [
    [1, 76, 0.8],
    [4, 74, 0.94],
    [7, 69, 0.45],
  ],
  [
    [2, 67, 0.6],
    [4, 65, 0.72],
  ],
  [],
  [
    [0, 62, 0.8],
    [2, 65, 0.66],
    [3, 69, 0.69],
    [6, 70, 0.6],
  ],
  [
    [0, 69, 0.85],
    [6, 64, 0.55],
  ],
  [
    [1, 62, 0.62],
    [4, 64, 0.72],
  ],
  [[0, 61, 0.58]],
  [
    [0, 74, 0.82],
    [3, 69, 0.55],
    [5, 76, 0.6],
  ],
  [
    [0, 79, 0.83],
    [3, 76, 0.65],
    [5, 72, 0.42],
  ],
  [
    [1, 74, 0.75],
    [6, 65, 0.69],
  ],
  [
    [0, 67, 0.58],
    [3, 69, 0.77],
  ],
  [
    [0, 70, 0.64],
    [5, 69, 0.7],
  ],
  [
    [1, 65, 0.7],
    [4, 62, 0.48],
  ],
  [
    [0, 60, 0.55],
    [3, 64, 0.45],
    [6, 67, 0.39],
  ],
  [],
]
const rooms = {
  // wind/room LP, air level, machinery pitch, upper texture, step pitch, heel
  yard: [390, 0.087, 52, 3200, 123, 800],
  cup: [725, 0.07, 65, 1680, 164, 1540],
  annex: [330, 0.047, 88, 2450, 89, 550],
  records: [255, 0.056, 60, 1200, 139, 2010],
  print: [560, 0.09, 79, 2340, 107, 1010],
}
const gainAt = (node, level, time, seconds = 0.12) => {
  const gain = node.gain
  if (node.targetLevel === level) return
  if (level && node.targetLevel && Math.abs(node.targetLevel - level) < 0.003) return
  node.targetLevel = level
  gain.setTargetAtTime(level, time, seconds)
}

export class Sound {
  constructor() {
    this.place = 'yard'
    this.mode = 'title'
    this.volume = 0.8
    this.tension = this.night = 0
    this.muted = false
    this.foot = 1
    this.cool = Object.create(null)
  }

  unlock() {
    if (!this.ctx) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Audio || this.disabled) return
      try {
        this.ctx = new Audio({ latencyHint: 'interactive' })
        this.setup()
      } catch {
        this.disabled = true
        this.ctx?.close?.().catch(() => {})
        this.ctx = null
        return
      }
    }
    const ctx = this.ctx
    if (ctx.state !== 'running') ctx.resume()?.catch(() => {})
    if (!this.poked) {
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
      src.connect(ctx.destination)
      src.start()
      this.poked = true
    }
  }

  mix(volume) {
    this.volume = clamp(volume)
    if (this.ctx) this.masterLevel()
  }

  masterLevel() {
    gainAt(this.master, this.muted ? 0 : this.volume ** 1.35, this.ctx.currentTime, 0.018)
  }

  setup() {
    const c = this.ctx
    const bus = (to, volume) => {
      const g = c.createGain()
      g.gain.value = volume
      g.connect(to)
      return g
    }
    this.master = bus(c.destination, 0)
    const guard = c.createDynamicsCompressor()
    guard.threshold.value = -9
    guard.knee.value = 6
    guard.ratio.value = 8
    guard.attack.value = 0.003
    guard.release.value = 0.2
    guard.connect(this.master)
    const room = c.createConvolver()
    room.buffer = roomTail(c)
    room.connect(bus(guard, 0.36))
    this.score = bus(guard, 0.7)
    this.score.connect(room)
    this.air = bus(guard, 0)
    this.effects = bus(guard, 1)
    const send = bus(room, 0.29)
    this.effects.connect(send)
    this.keys = [45, 60, 72].map((k) => [k, felt(c, k)])
    this.wind = c.createBuffer(1, 6 * 24000, 24000)
    const samples = this.wind.getChannelData(0),
      rng = randomStream(9485)
    for (let i = 0; i < samples.length; i++) samples[i] = rng()
    const cosine = new Float32Array(18),
      sine = new Float32Array(18)
    sine.set([
      0, 0.83, 0.45, 0.28, 0.12, 0.105, 0.154, 0.087, 0.05, 0.039, 0.017, 0.026, 0.012, 0.006, 0.009,
      0.004, 0.002, 0.001,
    ])
    this.bow = c.createPeriodicWave(cosine, sine)
    const breeze = (type, pan, amp, offset) => {
      const noise = c.createBufferSource()
      noise.buffer = this.wind
      noise.loop = true
      const filter = c.createBiquadFilter()
      filter.type = type
      filter.Q.value = 0.6
      noise.connect(filter)
      filter.connect(bus(this.pan(this.air, pan), amp))
      noise.start(0, offset)
      return filter.frequency
    }
    this.low = breeze('lowpass', -0.31, 1, 0.13)
    this.high = breeze('bandpass', 0.48, 0.13, 2.1)
    this.rumble = breeze('bandpass', 0.1, 0.88, 4.9)
    const n = c.currentTime
    this.next = n + 0.045
    this.tick = 0
    this.stepTime = n
    this.spotTime = n + 2.2
    this.masterLevel()
    this.route()
  }

  pan(bus, x) {
    if (!x || !this.ctx.createStereoPanner) return bus
    const p = this.ctx.createStereoPanner()
    p.pan.value = Math.min(1, Math.max(-1, x))
    p.connect(bus)
    return p
  }

  route() {
    const n = this.ctx.currentTime
    const [wind, , fan, texture] = rooms[this.place]
    this.low.setTargetAtTime(wind, n, 0.38)
    this.high.setTargetAtTime(texture, n, 0.38)
    this.rumble.setTargetAtTime(fan, n, 0.4)
    this.spotTime = n + between(0.75, 2.8)
  }

  // A finite voice owns its envelope. Web Audio retires it as soon as the
  // source ends. No timers, references to finished notes or network requests.
  voice(src, bus, time, peak, attack, length, pan, tail = 0.01) {
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(peak, time + attack)
    g.gain.exponentialRampToValueAtTime(Math.max(0.000001, peak * tail), time + length)
    g.gain.linearRampToValueAtTime(0, time + length + 0.018)
    src.connect(g)
    g.connect(this.pan(bus, pan))
    return g
  }

  key(note, time, velocity = 0.7, bus = this.score, pan = (note - 60) * 0.013) {
    const [anchor, buf] = this.keys[note < 53 ? 0 : note < 67 ? 1 : 2]
    const sample = this.ctx.createBufferSource()
    sample.buffer = buf
    sample.playbackRate.value = 2 ** ((note - anchor + between(-0.011, 0.011)) / 12)
    const vol = 0.219 * velocity * (note < 50 ? 1.12 : note > 72 ? 0.83 : 1)
    const g = this.ctx.createGain()
    g.gain.value = vol
    sample.connect(g)
    g.connect(this.pan(bus, pan))
    sample.start(time)
  }

  strings(note, time, length, volume, side) {
    const c = this.ctx
    const blend = c.createGain(),
      g = blend.gain
    g.setValueAtTime(0, time)
    g.linearRampToValueAtTime(volume, time + length * 0.31)
    g.linearRampToValueAtTime(volume * 0.75, time + length * 0.59)
    g.linearRampToValueAtTime(0, time + length)
    blend.connect(this.pan(this.score, side))
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1250 - 560 * this.tension
    filter.Q.value = 0.2
    filter.connect(blend)
    for (const sign of [-1, 1]) {
      const s = c.createOscillator()
      s.setPeriodicWave(this.bow)
      s.frequency.value = hz(note)
      s.detune.setValueAtTime(5.5 * sign, time)
      for (let i = 1; i < 10; i++)
        s.detune.linearRampToValueAtTime(sign * 4 + between(-4, 4), time + (length * i) / 10)
      s.connect(filter)
      s.start(time)
      s.stop(time + length + 0.01)
    }
  }

  tone(time, f, end, level, length, pan = 0, attack = 0.006, bus = this.effects, shape = 'sine') {
    const oscillator = this.ctx.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(f, time)
    oscillator.frequency.exponentialRampToValueAtTime(end, time + length)
    this.voice(oscillator, bus, time, level, Math.min(length * 0.42, attack), length, pan)
    oscillator.start(time)
    oscillator.stop(time + length + 0.02)
  }

  rustle(time, freq, q, peak, length, pan = 0, attack = 0.003, bus = this.effects, until = freq) {
    const src = this.ctx.createBufferSource(),
      eq = this.ctx.createBiquadFilter()
    src.buffer = this.wind
    eq.type = 'bandpass'
    eq.frequency.setValueAtTime(freq, time)
    eq.frequency.exponentialRampToValueAtTime(until, time + length)
    eq.Q.value = q
    src.connect(eq)
    this.voice(eq, bus, time, peak, Math.min(attack, length * 0.45), length, pan)
    src.start(time, between(0.04, Math.max(0.05, 5.96 - length)))
    src.stop(time + length + 0.02)
  }

  phrase(time) {
    const beat = this.tick % 8,
      bar = Math.floor(this.tick / 8) % 16
    const end = this.mode === 'finish',
      title = this.mode === 'title'
    const quiet = this.mode === 'book' || this.mode === 'dialogue'
    const yard = this.place === 'yard'
    const strain = end
      ? 0
      : Math.max(this.tension, this.place === 'records' ? 0.58 : this.place === 'print' ? 0.38 : 0)
    // Changes land on a barline so talking to a witness never splits a chord.
    if (beat === 0 || !this.chord) {
      this.dark = strain > 0.46
      this.chord = end ? home[bar % 4] : this.dark ? office[bar % 8] : lawn[bar]
      this.bpm = end ? 69 : title ? 72 : 65 + 15 * strain - 5 * this.night
    }
    const chord = this.chord,
      eighth = 30 / this.bpm
    const t = time + (beat % 2 ? 0.021 : 0)
    const space = !title && !end && !this.dark && (bar === 3 || bar === 7 || bar >= 14)
    const solo = this.place === 'annex' || quiet
    if (!space && !beat) {
      this.key(chord[0], t, 0.65)
      if (!solo || end) {
        this.strings(chord[1], t, eighth * 10, 0.041, -0.36)
        if (title || end || (bar + 1) % 3 || this.dark)
          this.strings(chord[4], t + 0.19, eighth * 8.5, 0.031, 0.47)
      }
      if (title || end || this.dark) this.key(chord[2], t + 0.061, 0.35)
    }
    if (!space && !quiet) {
      if (beat === 2 || (beat === 6 && (this.dark || bar % 2 || title)))
        this.key(chord[beat === 2 ? 3 : 2], t, 0.32)
      if (beat === 4 && (this.place === 'cup' || this.dark || title || end)) this.key(chord[1], t, 0.32)
      if (this.place === 'cup' && (beat === 3 || beat === 7)) this.key(chord[5], t + 0.085, 0.25)
    }
    if (end && (beat === 0 || beat === 3 || beat === 5)) {
      const notes = [
        [62, 69, 73],
        [71, 66, 62],
        [62, 66, 69],
        [64, 62, 57],
      ]
      this.key(notes[bar % 4][beat === 0 ? 0 : beat === 3 ? 1 : 2], t + 0.03, 0.68)
    } else if (!end && !space && (!quiet || bar % 2 === 0)) {
      for (const [where, note, touch] of theme[bar]) {
        if (where !== beat) continue
        let pitch = note
        if (this.dark) {
          const n = this.chord.slice(1).flatMap((v) => [v, v + 12, v + 24])
          pitch = n.reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a))
        }
        if (quiet || (solo && pitch >= 72)) pitch -= 12
        this.key(pitch, t + 0.033, touch * (title ? 1.08 : this.dark ? 0.78 : 0.95))
      }
    }
    if (strain > 0.28 && !end) {
      if (beat === 0 || beat === 3 || beat === 6) {
        this.tone(time, 90, 43, 0.078 * strain, 0.35, -0.06, 0.021, this.score)
        this.rustle(time, 270, 0.5, 0.15 * strain, 0.21, 0.1, 0.006, this.score)
      }
      if (beat === 1 || beat === 4 || beat === 7)
        this.rustle(
          time,
          1650,
          1.5,
          0.074 * strain,
          0.071,
          beat === 1 ? -0.51 : 0.49,
          0.003,
          this.score,
          730,
        )
    } else if (yard && !quiet && bar % 4 === 0 && beat === 0) {
      this.tone(t + 0.04, hz(chord[0] + 24), hz(chord[0] + 24), 0.023, 3, 0.5, 0.08, this.score)
    }
    this.tick++
    return eighth
  }

  spot(n) {
    const pan = between(-0.75, 0.75),
      room = this.air
    const ring = (t, f, amp, dur) => this.tone(t, f, f * 0.997, amp, dur, pan, 0.004, room)
    switch (this.place) {
      case 'yard': {
        if (Math.random() < 0.34) {
          // A distant pass on the road, below the plane of the leaves.
          this.rustle(n, 145, 0.59, 0.9, 4.5, pan, 1.52, room, 72)
          this.rustle(n + 0.29, 680, 0.65, 0.29, 3.98, -pan, 1.38, room, 218)
        } else if (Math.random() < this.night) {
          for (let i = 0; i < 7; i++) this.rustle(n + i * 0.104, 3965, 20, 0.29, 0.073, pan, 0.016, room)
        } else {
          const bird = between(1450, 2120)
          this.tone(n, bird, bird * 1.34, 0.073, 0.21, pan, 0.041, room)
          this.tone(n + 0.17, bird * 1.24, bird * 0.79, 0.084, 0.27, pan, 0.04, room)
          if (Math.random() > 0.53) this.tone(n + 0.54, bird, bird * 1.23, 0.064, 0.14, pan, 0.034, room)
        }
        return between(4.3, 9.5)
      }
      case 'cup': {
        const f = between(720, 985)
        ring(n, f, 0.14, 0.29)
        ring(n, f * 2.61, 0.07, 0.37)
        ring(n + 0.085, f * 0.99, 0.1, 0.26)
        this.rustle(n + 0.19, 1020, 0.6, 0.4, 0.73, pan, 0.14, room)
        return between(2.5, 6)
      }
      case 'records':
        // A return cart or a folio opening two aisles away.
        this.rustle(n, 955, 0.7, 0.58, 0.65, pan, 0.1, room, 2620)
        this.rustle(n + 0.36, 128, 0.77, 0.7, 0.4, pan, 0.004, room)
        ring(n + 0.37, 89, 0.19, 0.3)
        return between(5, 10)
      case 'print':
        for (let i = 0; i < 3; i++) {
          const at = n + i * 0.65
          this.rustle(at, 334, 0.8, 0.48, 0.48, pan, 0.04, room, 1040)
          this.rustle(at + 0.28, 136, 0.5, 0.81, 0.22, pan, 0.005, room)
          ring(at + 0.28, 91, 0.26, 0.22)
          ring(at + 0.38, 423, 0.08, 0.091)
        }
        return between(3.6, 6)
      default:
        this.rustle(n, 490, 0.7, 0.72, 2, pan, 0.74, room, 1310)
        this.tone(n + 0.5, 166, 143, 0.09, 1.25, pan, 0.21, room)
        return between(6, 12)
    }
  }

  footsteps(n, speed) {
    if (speed < 0.45 || this.mode !== 'play' || n < this.stepTime) return
    const [, , , , sole, scuff] = rooms[this.place]
    this.foot *= -1
    const x = this.foot * 0.12
    const power = 0.53 + 0.53 * clamp(speed / 6.5)
    const floor = sole * between(0.89, 1.05)
    this.rustle(n, floor * 1.8, 0.68, 0.51 * power, 0.14, x, 0.006, this.effects, floor)
    this.tone(n, floor, floor * 0.56, 0.081 * power, 0.139, x, 0.007)
    this.rustle(
      n + 0.042,
      scuff * between(0.9, 1.25),
      0.78,
      0.17 * power,
      0.135,
      x,
      0.005,
      this.effects,
      scuff * 0.49,
    )
    if (this.place === 'yard') this.rustle(n + 0.07, 2140, 1.35, 0.051 * power, 0.13, x, 0.02)
    this.stepTime = n + Math.max(0.23, 0.54 - speed * 0.052)
  }

  frame({
    place = 'yard',
    mode = 'play',
    tension = 0,
    speed = 0,
    night = 0,
    motor = 0,
    muted = false,
  } = {}) {
    const oldPlace = this.place,
      oldMode = this.mode,
      wasMuted = this.muted
    this.place = Object.hasOwn(rooms, place) ? place : 'yard'
    this.mode = mode
    this.tension = clamp(tension)
    this.night = clamp(night)
    this.muted = !!muted
    if (!this.ctx) return
    const n = this.ctx.currentTime
    if (oldPlace !== this.place || (mode !== oldMode && oldMode === 'drive')) this.route()
    if (mode === 'drive') {
      this.rumble.setTargetAtTime(52 + motor * 3.4, n, 0.15)
      this.low.setTargetAtTime(430 + motor * 45, n, 0.13)
    }
    if (wasMuted !== this.muted) this.masterLevel()
    if (this.muted || this.volume === 0) return
    if (mode === 'finish' && oldMode !== 'finish') {
      this.tick = 0
      this.next = n + 0.075
    }
    if (mode === 'title' && oldMode !== 'title') {
      this.tick = 0
      this.next = n + 0.25
    }
    const talk = mode === 'dialogue',
      pause = mode === 'pause'
    const music = pause
      ? 0.13
      : talk
        ? 0.265
        : mode === 'book'
          ? 0.42
          : mode === 'finish' || mode === 'title'
            ? 0.84
            : 0.62
    gainAt(this.score, music, n, talk || pause ? 0.105 : 0.37)
    const swell = 0.95 + 0.09 * Math.sin(n * 0.67) + 0.066 * Math.sin(n * 0.33 + 0.45)
    gainAt(this.air, rooms[this.place][1] * swell * (pause ? 0.28 : talk ? 0.63 : 1), n, 0.35)
    // Skip missed notes when the tab returns instead of playing them in a burst.
    if (this.next < n - 0.07) this.next = n + 0.028
    if (this.next < n + 0.23) this.next += this.phrase(Math.max(n + 0.005, this.next))
    if (n >= this.spotTime && !pause && !talk) this.spotTime = n + this.spot(n + 0.02)
    this.footsteps(n + 0.007, Number.isFinite(speed) ? speed : 0)
  }

  fx(name) {
    if (!this.ctx || this.muted || this.volume === 0) return
    const t = this.ctx.currentTime + 0.005
    if (this.cool[name] > t) return
    this.cool[name] = t + (name === 'tap' ? 0.036 : name === 'bus' ? 2.35 : 0.105)
    const ping = (offset, pitch, strength, duration) =>
      this.tone(t + offset, pitch, pitch * 0.998, strength, duration)
    const run = (notes, step, level) =>
      notes.forEach((k, i) => this.key(k, t + step * i, level * (1 - 0.06 * i), this.effects))
    switch (name) {
      case 'tap':
        this.rustle(t, 1420, 1.7, 0.148, 0.044)
        ping(0.003, 412, 0.039, 0.07)
        break
      case 'paper':
        this.rustle(t, 865, 0.64, 0.265, 0.29, -0.17, 0.032, this.effects, 3130)
        this.rustle(t + 0.084, 3340, 0.74, 0.163, 0.24, 0.19, 0.037, this.effects, 545)
        this.rustle(t + 0.177, 312, 0.6, 0.27, 0.11, 0.13)
        break
      case 'save':
        run([57, 64, 69], 0.078, 0.38)
        this.rustle(t, 1740, 1.5, 0.093, 0.067)
        break
      case 'insight':
        run([50, 57, 65, 69, 76], 0.091, 0.7)
        ping(0.37, 1320, 0.031, 1.21)
        break
      case 'error':
        run([52, 51], 0.136, 0.56)
        this.rustle(t, 174, 0.9, 0.35, 0.24)
        break
      case 'door':
        this.rustle(t, 1620, 0.8, 0.334, 0.108)
        ping(0.021, 483, 0.091, 0.153)
        this.tone(t + 0.075, 121, 198, 0.037, 0.412, -0.2, 0.081, this.effects, 'triangle')
        this.rustle(t + 0.335, 183, 0.61, 0.73, 0.43, 0.12)
        this.tone(t + 0.346, 90, 57, 0.151, 0.3)
        this.stepTime = t + 0.42
        break
      case 'jump':
        this.rustle(t, 336, 0.82, 0.28, 0.28, -0.06, 0.026, this.effects, 1020)
        this.tone(t, 145, 68, 0.059, 0.176)
        this.stepTime = t + 0.73
        break
      case 'land':
        this.tone(t, 108, 51, 0.133, 0.231)
        this.rustle(t, 236, 0.54, 0.62, 0.235, -0.1)
        this.rustle(t + 0.063, 655, 0.72, 0.31, 0.144, 0.17)
        this.stepTime = t + 0.18
        break
      case 'catch':
        this.rustle(t, 950, 0.64, 0.39, 0.14, 0.08)
        this.rustle(t + 0.009, 329, 0.68, 0.48, 0.25, -0.13)
        this.tone(t, 192, 87, 0.143, 0.154)
        this.tone(t + 0.015, 339, 183, 0.061, 0.09)
        break
      case 'throw':
        this.rustle(t, 321, 0.85, 0.39, 0.31, -0.32, 0.091, this.effects, 1830)
        this.rustle(t + 0.083, 1530, 0.91, 0.21, 0.22, 0.35, 0.032, this.effects, 271)
        break
      case 'whistle':
        this.tone(t, 1150, 1660, 0.042, 0.193, 0.33, 0.051)
        this.tone(t + 0.132, 1600, 1300, 0.041, 0.241, 0.31, 0.04)
        this.rustle(t, 1530, 12, 0.085, 0.349, 0.3, 0.048)
        break
      case 'bell':
        for (const [partial, amp, decay] of [
          [0.5, 0.057, 4.4],
          [1, 0.079, 4.2],
          [1.19, 0.042, 3.2],
          [1.51, 0.036, 2.7],
          [2.01, 0.022, 2.5],
          [2.72, 0.012, 1.45],
          [4.14, 0.019, 0.61],
        ])
          this.tone(t, 293.66 * partial, 293.41 * partial, amp, decay, 0.29, 0.017)
        this.rustle(t, 412, 0.97, 0.189, 0.185, 0.29)
        break
      case 'busDoor':
        this.rustle(t, 1840, 0.57, 0.21, 0.52, 0.45, 0.025, this.effects, 560)
        this.tone(t + 0.28, 130, 61, 0.12, 0.21, 0.47)
        break
      case 'bus':
        this.tone(t, 92, 42, 0.109, 2.86, -0.47, 0.54, this.effects, 'triangle')
        this.rustle(t, 336, 0.6, 0.54, 2.01, 0.59, 0.56, this.effects, 111)
        for (const tone of [196, 246.94]) {
          this.tone(t + 0.26, tone, tone * 0.96, 0.048, 0.394, -0.4, 0.064, this.effects, 'triangle')
          this.tone(t + 0.66, tone * 0.96, tone * 0.93, 0.039, 0.31, 0.1, 0.061, this.effects, 'triangle')
        }
        this.rustle(t + 1.13, 2510, 0.6, 0.226, 1.13, 0.32, 0.146, this.effects, 620)
        this.tone(t + 1.25, 1190, 690, 0.014, 0.816, 0.37, 0.129)
        this.rustle(t + 1.84, 131, 0.75, 0.56, 0.42, 0.46)
        break
      case 'stamp':
        this.rustle(t, 289, 0.56, 0.78, 0.19)
        this.tone(t, 136, 53, 0.17, 0.174)
        this.rustle(t + 0.061, 1980, 0.8, 0.29, 0.069)
        this.rustle(t + 0.194, 739, 0.87, 0.161, 0.11)
        break
      case 'final':
        run([38, 45, 54, 57, 62, 69], 0.109, 0.63)
        this.strings(62, t + 0.12, 5.2, 0.044, 0.32)
        this.strings(57, t + 0.14, 5.9, 0.035, -0.48)
        break
    }
  }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { assets } from './bundle-game.mjs'
import { worlds } from '../playable/worlds.js'
const file = (path) => readFile(new URL('../' + path, import.meta.url))
test('the two independent campaigns keep complete chapters and original save identifiers', () => {
  assert.deepEqual(
    worlds.map((w) => w.key),
    ['south', 'distance'],
  )
  assert.deepEqual(
    worlds.map((w) => w.stages.length),
    [10, 10],
  )
  assert.deepEqual(
    worlds.map((w) => w.stages.flatMap((s) => s.goals).length),
    [31, 37],
  )
  assert.deepEqual(
    worlds.map((w) => w.stages.filter((s) => s.length).length),
    [3, 2],
  )
})
test('mesh is 16-bit geometry and every index is in range', async () => {
  const { triangles, count, landmarks, targets } = JSON.parse(await file('playable/geometry/head.json'))
  const data = await file('playable/geometry/head.bin')
  const vertices = triangles * 3
  assert.equal(
    data.length,
    2 * (vertices + count * 3 * landmarks.length + targets.reduce((n, t) => n + 4 * t, 0)),
  )
  for (let i = 0; i < vertices; i++) assert.ok(data.readUInt16LE(i * 2) < count)
  for (let offset = 2 * (vertices + count * 3 * landmarks.length); offset < data.length; offset += 8)
    assert.ok(data.readUInt16LE(offset) < count)
})
test('production always builds the game from source and only includes the declared surfaces', async () => {
  const shell = (await file('playable/field.html')).toString()
  assert.ok(shell.length < 30000 && shell.includes('<!--bundle-->'))
  const game = (await file('public/playable/worlds.html')).toString()
  const pack = JSON.parse(game.match(/id="materials">([^<]+)<\/script>/)[1])
  assert.deepEqual(Object.keys(pack), assets)
  for (const name of assets)
    assert.deepEqual(Buffer.from(pack[name], 'base64'), await file('playable/surfaces/' + name))
  assert.ok(!/window\.playtest|window\.testGame|<script [^>]*src=/.test(game))
  assert.ok(game.includes("connect-src 'none'"))
  for (const w of worlds) assert.ok(game.includes(w.title))
})

import { pathToGoal, cruise } from '../playable/guide.js'

test('route around a wall from a non-grid save and stop within reach', () => {
  const scene = { inside: true, bounds: 9.22, blocks: [[-1, -5, 1, 5]] }
  const route = pathToGoal(-4.17, 0.066, { x: 4, y: 0 }, scene)
  assert.ok(route.length && route.some(({ z }) => Math.abs(z) >= 5))
  assert.ok(route.every(({ x,z }) => Math.abs(x) >= 1 || Math.abs(z) >= 5))
  const last = route.at(-1)
  assert.ok(Math.hypot(last.x - 4, last.z) < 2.22)
  scene.blocks = [[-1, -10, 1, 10]]
  assert.equal(pathToGoal(-4, 0, { x: 4, y: 0 }, scene), null)
  assert.deepEqual(pathToGoal(-4, 0, { x: -4, y: 0 }, scene), [])
})

test('cruise slows in a queue and waits for space to pass', () => {
  const s = { d: 100, lane: 1.72 }
  const slow = { at: 110, lane: 1.72, speed: 6 }
  const right = { at: 97, lane: 5.32, speed: 8 }
  assert.deepEqual(cruise(s, [slow, right], 18), { lane: 1.72, speed: 6, steer: 0 })
  assert.equal(cruise(s, [slow], 18).lane, 5.32)
  assert.equal(cruise(s, [], 18).speed, 18)
})

test('dialogue animation runs once loading finishes, outside the mission tick', async () => {
  const source = (await file('playable/field.js')).toString()
  const body = source.match(/else if \(scene && s\?\.speaker && (.*)\) \{([\s\S]+?)\} else if \(dirty/)
  assert.ok(body)
  assert.ok(body[1].includes("!$('popup').hidden && $('boot').hidden"))
  assert.match(body[1], /!reduced && !document.hidden/)
  assert.match(body[2], /s\.conversationTime \+= dt/)
  assert.doesNotMatch(body[2], /tick\(|db\.time/)
})

import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { lights, advance, fresh, pilot, duration, length } from './run.js'
import { district } from './town.js'
import { origami } from './fold.js'
assert.equal(lights.length, 72)
assert.ok(lights.every((o, i) => o.s < length && (!i || lights[i - 1].s < o.s)))
for (const hz of [15, 24, 30, 50, 60, 90, 120, 144]) {
  for (const strategy of [
    pilot,
    () => ({ up: false, x: 0 }),
    () => ({ up: true, x: 0 }),
    () => ({ up: false, x: 5 }),
  ]) {
    let r = fresh(),
      events = {},
      maxX = 0
    const log = (k) => {
      events[k] = (events[k] || 0) + 1
    }
    for (let i = 0; i < duration * hz + 5; i++) {
      advance(r, 1 / hz, strategy(r.s), log)
      maxX = Math.max(maxX, Math.abs(r.x))
      assert.ok(r.y >= 0 && r.y <= 5.15)
    }
    assert.ok(maxX <= 4.95)
    assert.equal(events.end, 1)
    assert.equal(r.n, lights.length)
    assert.equal((events.miss || 0) + (events.hit || 0), lights.length)
    assert.equal(r.time, duration)
    assert.ok(r.over)
    if (strategy === pilot) {
      assert.equal(r.best, 72)
      assert.equal(r.count, 72)
      assert.ok(events.splash > 0 && events.fold > 0)
    } else assert.ok(r.count < lights.length)
  }
}
function inspect(g) {
  g.traverse((o) => {
    if (!o.geometry) return
    const attrib = o.geometry.attributes
    for (const a of Object.values(attrib)) {
      assert.equal(a.count, attrib.position.count)
      assert.ok(a.array.every(Number.isFinite))
    }
  })
}
for (let i = -1; i <= Math.floor(length / 28) + 5; i++) inspect(district(i))
let f = origami()
for (let i = 0; i < 60; i++) {
  f.pose(i / 59, i * 0.1)
  inspect(f.root)
}
if (existsSync('index.html')) {
  const h = readFileSync('index.html', 'utf8')
  assert.ok(!h.includes('127.0.0.1') && !h.includes('file:///'))
  assert.ok(!/<script[^>]*\bsrc=/.test(h))
}
console.log(
  'Verified 32 runs, 72 reachable lanterns, all districts, 60 paper poses and the standalone build.',
)

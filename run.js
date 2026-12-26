import { ease, clamp, abs, max, lerp } from './paint.js'
export const duration = 60,
  speed = 12,
  length = 720
// The gaps in each phrase are long enough for a complete change of altitude.
export const route = [
  [0, 0],
  [0, 2.8],
  [1, 2],
  [1, -2.4],
  [0, -3],
  [0, 1.3],
  [1, 3.2],
  [0, 0],
  [1, -3.3],
  [1, 1.5],
  [0, 3.3],
  [0, -2.4],
  [1, 0],
  [1, 3.4],
  [0, -1.4],
  [1, -3.4],
  [0, 0.3],
  [0, 3.5],
  [1, 1.3],
  [0, -3.4],
  [1, -1.5],
  [0, 3],
  [1, 1],
  [1, 0],
]
export const lights = route.flatMap(([air, x], i) =>
  [0, 1, 2].map((j) => ({
    s: 12 + i * 29.7 + j * 6.1,
    x: x + (j - 1) * ((i % 3) - 1) * 0.49 * (i === 0 || i === 23 ? 0 : 1),
    air,
  })),
)
export function fresh() {
  return {
    s: 0,
    x: 0,
    y: 0,
    f: 0,
    tilt: 0,
    time: 0,
    n: 0,
    count: 0,
    streak: 0,
    best: 0,
    lit: 1,
    glow: 0,
    fly: false,
    nextTrail: 0,
    over: false,
    shots: 0,
  }
}
export function pilot(s) {
  const f = clamp((s - 12) / 29.7, 0, route.length - 1)
  let a = Math.floor(f),
    b = Math.min(route.length - 1, a + 1)
  const k = ease((f - a - 0.34) / 0.58)
  return { x: lerp(route[a][1], route[b][1], k), up: !!route[k < 0.41 ? a : b][0] }
}
export function advance(r, dt, input, emit) {
  if (r.over) return
  r.time = Math.min(duration, r.time + dt)
  r.s = speed * r.time
  let dx = clamp(input.x - r.x, -1.8, 1.8) * (1 - Math.exp(-8.8 * dt))
  r.x = clamp(r.x + dx, -4.95, 4.95)
  r.tilt = lerp(r.tilt, clamp((dx / dt) * 0.091, -1, 1), 1 - Math.exp(-6 * dt))
  if (input.up !== r.fly) {
    r.fly = input.up
    emit('fold')
  }
  let prev = r.f
  r.f = clamp(r.f + dt * (r.fly ? 1.43 : -1.62))
  r.y = ease(r.f) * 5.15
  if (prev > 0 && r.f === 0) emit('splash')
  r.glow *= Math.exp(-dt * 4.2)
  const o = lights[r.n]
  if (o && r.s >= o.s - 0.83) {
    const hit = abs(r.x - o.x) < 1.47 && abs(r.y - o.air * 5.15) < 1.85
    if (hit || r.s > o.s + 1.0) {
      r.n++
      if (hit) {
        r.count++
        r.streak++
        r.best = max(r.streak, r.best)
        r.lit = r.s + 39
        r.glow = 1
        emit('hit', o)
        if (r.streak % 6 === 0) emit('bloom')
      } else {
        r.streak = 0
        emit('miss')
      }
    }
  }
  if (r.time >= r.nextTrail) {
    r.nextTrail += 1 / 50
    emit('trail')
  }
  if (r.time > 55 + r.shots * 0.72) {
    r.shots++
    emit('bloom')
  }
  if (r.time >= duration) {
    r.over = true
    emit('end')
  }
}

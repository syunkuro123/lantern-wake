// One little folded bird for each rescued light.
import { Batch, river, ease, clamp, rng, sin, cos, PI } from './paint.js'
export function flock(scene) {
  const pieces = [],
    R = rng(6729)
  for (let i = 0; i < 72; i++)
    pieces.push({
      x: R(1.7, 11.8) * (i % 2 ? 1 : -1),
      y: R(-2.5, 6.65),
      phase: R(0, 6.28),
      scale: R(0.45, 1.22),
      z: R(0, 30),
    })
  let m
  return function (s, t, finish, count) {
    const e = finish
    if (e <= 0) {
      if (m) m.visible = false
      return
    }
    const b = new Batch()
    for (let i = 0; i < 72; i++) {
      let bird = pieces[i],
        p = bird.phase
      let f = clamp((e - (i % 8) * 0.16) / 2.7)
      const x = river(s) + bird.x * (0.5 + ease(f) * 0.55) + 0.64 * sin(p + t * 1.7),
        y = 0.27 + (8.6 + bird.y) * ease(f) + 0.35 * sin(p + 4 * t),
        z = -s - (1 + bird.z) * (0.21 + 0.86 * ease(f)) - 0.93 * sin(t + p)
      let scale = i < count ? bird.scale * (1 - 0.37 * f) * ease(5 * f) : 0,
        angle = 0.39 + 0.72 * sin(p + 9 * t)
      const point = (a, h, c) => [x + scale * a, y + scale * h, z + scale * c]
      for (let a of [-1, 1]) {
        let A = point(0.09 * a, 0.1, -0.19),
          B = point(0, -0.19, 0.2),
          C = point(0.075 * a, 0.04, 0.35),
          D = point(a * cos(angle), sin(angle), 0.25)
        let hue = i % 7 === 2 ? 0xfa521e : 0xfff4d4
        b.tri(A, C, D, hue)
        b.tri(A, B, C, 0xf49c57)
        b.tri(A, B, point(0, 0.49, -0.68), 0xffedbe)
        b.tri(C, B, point(0, 0.3, 0.73), hue)
      }
    }
    if (!m) {
      m = b.finish().children[0]
      scene.add(m)
    } else {
      let attr = m.geometry.attributes.position
      attr.array.set(b.v)
      attr.needsUpdate = true
    }
    m.visible = true
  }
}

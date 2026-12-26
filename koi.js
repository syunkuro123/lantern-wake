// A swimming wave runs from the gill plates to the caudal fin.
// The centre line follows a ballistic arc and the body turns along its tangent.
import * as T from 'three'
import { Batch, PI, TAU, sin, cos, rgb, abs, max, clamp, river } from './paint.js'
const ivory = 0xffefca,
  vermilion = 0xff350f,
  ink = 0x20132b,
  fin = 0xffad51
function fish() {
  const b = new Batch()
  const profile = [
    0.018, 0.255, 0.352, 0.396, 0.42, 0.432, 0.425, 0.405, 0.385, 0.348, 0.297, 0.247, 0.195, 0.136,
    0.102, 0.094, 0.046,
  ]
  function pt(i, j) {
    const q = (j * TAU) / 20,
      t = i / 16,
      r = profile[i]
    return [r * cos(q), r * 1.25 * sin(q) + sin(t * PI) * 0.04, 2.7 * (t - 0.5)]
  }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 20; j++) {
      let y = sin(((j + 0.5) * TAU) / 20),
        f = cos(((j + 0.5) * TAU) / 20),
        u = i + 0.5
      const pigment =
        ((u - 3) ** 2 + 12 * f * f < 4.6 && y > 0.28) ||
        (abs(u - 7 - 0.77 * f) < 1.66 && y + 0.63 * sin(j * 1.7 + u) > 0.12) ||
        (u >= 10 && u < 13 && y + 0.53 * f > -0.09) ||
        i === 14
      let c = pigment ? vermilion : ivory
      let light = 0.74 + 0.28 * y + 0.16 * (i % 2 === 0 && j % 3 === 1 ? 1 : 0)
      b.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), rgb(c, light))
      if (i >= 5 && i < 13 && y > -0.3 && j % 2 === i % 2) {
        const shine = (v) => [v[0] * 1.018, v[1] * 1.012, v[2]]
        let a = shine(pt(i, j)),
          z = shine(pt(i, j + 1))
        b.tri(a, z, [(a[0] + z[0]) * 0.51, (a[1] + z[1]) * 0.505, a[2] + 0.085], rgb(0xffdd82, 0.89))
      }
    }
  for (let sign of [-1, 1]) {
    const pt = (x, y, z) => [sign * x, y, z]
    for (const [x, r, col] of [
      [0.325, 0.101, 0xffb12b],
      [0.355, 0.072, ink],
      [0.376, 0.025, ivory],
    ]) {
      let y = col === ivory ? 0.193 : 0.165
      b.rod(pt(x - 0.046, y, -0.957), pt(x, y, -0.964), r, col, r, 10)
      for (let i = 0; i < 10; i++) {
        const a = (k) => pt(x, y + r * sin((k * TAU) / 10), -0.964 + r * cos((k * TAU) / 10))
        b.tri(pt(x + 0.024, y, -0.964), a(i), a(i + 1), col)
      }
    }
    b.rod(pt(0.077, -0.04, -1.31), pt(0.34, -0.16, -1.23), 0.016, fin, 0.008, 4)
    b.rod(pt(0.34, -0.16, -1.23), pt(0.42, -0.23, -0.98), 0.009, fin, 0.001, 4)
    const base = pt(0.29, -0.08, -0.58)
    for (let i = 0; i < 9; i++) {
      const corner = (j) =>
        pt(0.51 + 0.384 * sin(j * 0.335), -0.09 - 0.29 * sin(j * 0.39), -0.31 + j * 0.109)
      b.tri(base, corner(i), corner(i + 1), [ivory, fin, 0xffc883][i % 3])
    }
    for (let i = 0; i < 8; i++) {
      const tip = (k) =>
        pt(0.064 * sin(0.39 * k), sign * (0.037 + 0.088 * k), 1.72 + 0.081 * k + 0.08 * sin(k * 0.68))
      b.tri(pt(0, 0.074 * sign, 1.06), tip(i), tip(i + 1), [ivory, fin, 0xff6d29, 0xffe9a7][i % 4])
    }
    b.tri(pt(0, 0.44, -0.41), pt(0, 0.785, 0.16), pt(0, 0.216, 0.762), fin)
    b.tri(pt(0, 0.785, 0.16), pt(0, 0.64, 0.61), pt(0, 0.216, 0.762), ivory)
    b.tri(pt(0, 0.21, 0.65), pt(0.04, 0.42, 0.91), pt(0.05, 0.13, 1.25), 0xff9136)
  }
  const obj = b.finish(),
    attrib = obj.children[0].geometry.attributes.position,
    original = attrib.array.slice()
  return {
    obj,
    swim(t) {
      for (let i = 0; i < original.length; i += 3) {
        const z = original[i + 2],
          a = (z + 1.36) / 3.7,
          u = t * 9.4 - a * 6.8
        attrib.array[i] = original[i] + (0.05 + 0.58 * a * a) * sin(u)
        attrib.array[i + 1] = original[i + 1] + 0.095 * a * cos(u)
        attrib.array[i + 2] = z - 0.12 * a * a * (1 - cos(u))
      }
      attrib.needsUpdate = true
    },
  }
}
const jumps = [91, 146, 224, 339, 398, 477, 535, 629, 681]
export function carp(scene, water, fx) {
  const fishies = [fish(), fish(), fish()]
  for (let a of fishies) scene.add(a.obj)
  let index = -1
  function render(s, t, score) {
    const event = jumps.findIndex((k) => s >= k && s - k < 39)
    if (event !== index) {
      index = event
      for (let f of fishies) {
        f.out = false
        f.into = false
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = fishies[i],
        k = a.obj
      k.visible = false
      if (index < 0 || score < 3 + i * 4) continue
      const span = 26 + i * 1.54,
        u = (s - jumps[event] - i * 4.56) / span
      if (u < 0 || u > 1) continue
      let sign = event % 2 === 0 ? 1 : -1
      let amp = event === 2 ? 6.45 : 9.2
      let height = amp - i * 0.86
      const path = (q) => {
        let d = s + (q - u) * span + 3.6 + 9 * q
        return new T.Vector3(
          river(d) + (q * 2 - 1) * sign * (4.66 - i * 0.62),
          4 * height * q * (1 - q) - 1.23,
          -d,
        )
      }
      let p = path(u),
        v = path(u + 0.001)
          .sub(p)
          .normalize()
      k.visible = true
      k.position.copy(p)
      k.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), v)
      k.rotateY(-sign * 0.66 * sin(u * PI))
      k.rotateZ(0.275 * sin(u * 6 + i))
      k.scale.setScalar(i === 0 ? 1.38 : 0.81 - i * 0.085)
      a.swim(t + i)
      if ((!a.out && p.y >= 0) || (!a.into && p.y < 0 && u > 0.5)) {
        if (u > 0.5) a.into = true
        else a.out = true
        water.splash(p.x, p.z, t, 4.8)
        fx.burst(p.x, 0.34, p.z, t, false, 0x7cdeff)
      }
    }
  }
  return render
}

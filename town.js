import * as T from 'three'
import { Batch, rng, river, slope, sin, cos, TAU, abs, rgb, min, max, clamp } from './paint.js'
const black = 0x130f28,
  tile = 0x20243e,
  wood = 0x552033,
  red = 0xb82923,
  gold = 0xffad4d,
  cream = 0xffeca1
const gem = new T.IcosahedronGeometry(1, 0).getAttribute('position')
export const bridges = [79, 192, 382, 520, 671]
export const gates = [39, 137, 222, 266, 274, 282, 290, 298, 306, 314, 322, 330, 456, 578, 623, 706]
function lamp(b, x, y, z, r, c = 0xff4422, lit = 0) {
  b.cylinder(x, y, z, r, r * 1.9, c, r, 8, lit)
  for (let a of [-1, 1]) {
    b.cylinder(x, y + a * r * 1.15, z, r, r * 0.4, c, r * 0.67, 8, lit)
    b.cylinder(x, y + a * r * 1.4, z, r * 0.74, r * 0.21, black)
  }
  b.dot(x, y, z + r * 0.36, r * 12, c, 0.86, lit ? -lit : 0)
}
function eaves(b, x, y, z, w, d, h, n = 8) {
  const top = tile
  for (let s of [-1, 1]) {
    for (let side of [false, true]) {
      const edge = (v, f) => {
        let a = 1 - f * 0.72,
          k = f * f
        let u = (1 - side) * s * w * 0.5 * a + side * v * w * 0.5 * a
        let j = side * s * d * 0.5 * a + (1 - side) * v * d * 0.5 * a
        return [x + u, y + h * (k * 0.57 + 0.43 * f) + (0.2 + 0.045 * h) * v ** 6 * (1 - f), z + j]
      }
      for (let i = 0; i < n; i++) {
        let v = (i * 2) / n - 1,
          V = ((i + 1) * 2) / n - 1,
          A = edge(v, 0),
          B = edge(V, 0)
        let C = edge(V, 0.51),
          D = edge(v, 0.51)
        let c = rgb(top, 0.84 + (side ? 0.17 : 0) + (i % 2) * 0.095)
        b.quad(A, B, C, D, c)
        b.quad(D, C, edge(V, 1), edge(v, 1), rgb(c, 1.25))
        b.quad(A, B, [B[0], B[1] - 0.17, B[2]], [A[0], A[1] - 0.17, A[2]], black)
        b.quad(A, B, [B[0], B[1] - 0.043, B[2]], [A[0], A[1] - 0.043, A[2]], 0x766077)
        if (i === 0) {
          b.rod(A, D, 0.079, 0x51445c)
          b.rod(D, edge(v, 1), 0.08, 0x51445c)
        }
      }
    }
  }
  b.box(x, y + h, z, w * 0.29, 0.145, d * 0.29, 0x343145)
}
function shop(b, s, sign, R, rear) {
  const z = -s,
    x = river(s) + sign * (rear ? 17 + R(0, 3) : 11.7 + R(-0.1, 0.7))
  const W = rear ? 6.5 : 5.6,
    D = R(5.15, 6.18),
    X = x - sign * W * 0.5
  let floors = rear ? Math.floor(R(2, 4.9)) : R() > 0.52 ? 2 : 1
  let wall = R() > 0.53 ? 0x743039 : 0x3f2539
  let h = 2.73
  for (let i = 0; i < floors; i++) {
    let y = 1.05 + h * i,
      w = W - i * 0.19,
      u = x - (sign * w) / 2
    b.box(x, y + h / 2, z, w, h, D, wall, -0.087)
    b.box(x, y + 0.21, z, w + 0.05, 0.44, D + 0.03, black)
    const lantern = R(0.16, 0.59)
    for (let j = 0; j < 4; j++) {
      let t = z + ((j - 1.5) * D) / 4
      let l = R() > 0.18 ? lantern : 0.08,
        c = R() > 0.4 ? 0xffc25c : 0xff773b
      b.box(u - sign * 0.019, y + 1.34, t, 0.04, 1.59, D / 4 - 0.12, c, l)
      b.box(u - sign * 0.065, y + 1.34, t, 0.076, 1.65, 0.054, wood)
      if (!rear) b.dot(u - sign * 0.23, y + 1.35, t, 4.5, 0xff7925, 0.44, -l)
      b.box(x + ((j - 1.5) * w) / 4, y + 1.36, z + D / 2 + 0.012, w / 4 - 0.17, 1.45, 0.07, c, l)
    }
    for (let a of [0, 0.5, 1]) b.box(u - sign * 0.088, y + 0.55 + a * 1.6, z, 0.05, 0.079, D, wood)
    b.box(x, y + 1.36, z + D / 2 + 0.06, w, 0.09, 0.12, wood)
    for (let a of [-1, 1])
      b.box(u - sign * 0.085, y + 1.44, z + a * (D * 0.5 - 0.06), 0.21, 2.75, 0.18, black)
    if (!rear) {
      b.box(u - sign * 0.35, y - 0.04, z, 0.94, 0.2, D + 0.22, 0x362033)
      if (i) {
        b.box(u - sign * 0.79, y + 0.79, z, 0.085, 0.093, D + 0.1, 0x922334)
        b.box(u - sign * 0.79, y + 0.18, z, 0.072, 0.09, D + 0.1, wood)
        for (let j = -6; j <= 6; j++)
          b.box(u - sign * 0.79, y + 0.4, z + j * (D / 12), 0.072, 0.83, 0.067, 0x55202b)
      } else if (R() < 0.7) {
        let flag = R() > 0.5 ? 0x146174 : 0xa12529
        for (let k = -2; k <= 2; k++)
          b.box(u - sign * 0.44, y + 1.85, z + k * 0.6, 0.04, 0.78, 0.55, flag, -0.15)
        b.box(u - sign * 0.46, y + 2.25, z, 0.086, 0.05, 3.33, 0xe7a267)
      }
      for (let a of [-1, 1])
        lamp(
          b,
          u - sign * 0.66,
          y + 1.7,
          z + a * (D / 2 - 0.38),
          0.214,
          R() < 0.75 ? 0xff4121 : 0xffac4d,
          0.65,
        )
    }
    if (i + 1 === floors) eaves(b, x, y + h, z, w + 1.82, D + 0.79, 1.58, rear ? 3 : 6)
    else {
      b.box(x, y + h, z, w + 1.23, 0.31, D + 0.44, tile)
      b.box(x, y + h - 0.19, z, w + 1.05, 0.12, D + 0.4, 0x64192b)
    }
  }
}
function pagoda(b, s, side, tiers = 5) {
  let x = river(s) + side * 16.3,
    z = -s,
    y = 1.15
  b.box(x, y, z, 9, 2, 9, 0x312941)
  for (let i = 0; i < tiers; i++) {
    let w = 6.8 - i * 0.71,
      h = 3.35 - i * 0.2
    b.box(x, y + h / 2, z, w, h, w, red)
    for (let k of [-1, 1]) {
      b.box(x, y + h * 0.6, z + k * w * 0.5, w * 0.94, 1.23, 0.09, 0xffaf4b, 0.86)
      b.box(x + k * w * 0.5, y + h * 0.6, z, 0.08, 1.23, w * 0.94, 0xffaf4b, 0.86)
      for (let j = -3; j <= 3; j++) {
        b.box(x + (j * w) / 7, y + h * 0.52, z + k * w * 0.51, 0.168, h, 0.16, wood)
        b.box(x + k * w * 0.51, y + h * 0.52, z + (j * w) / 7, 0.179, h, 0.16, wood)
      }
      for (let a of [-1, 1])
        lamp(b, x + k * (w / 2 + 0.41), y + h - 0.85, z + a * (w / 2 + 0.41), 0.24, 0xff7325)
    }
    b.box(x, y + 0.28, z, w + 1.32, 0.3, w + 1.32, wood)
    b.box(x, y + h - 0.23, z, w + 1.15, 0.19, w + 1.15, 0xdc4630)
    eaves(b, x, y + h, z, w + 3.13, w + 3.13, i + 1 === tiers ? 2.25 : 1.45)
    y += h + 1.05
  }
  y += 0.8
  b.cylinder(x, y + 2.45, z, 0.22, 5.4, 0x6e3834, 0.024)
  for (let i = 0; i < 8; i++) b.cylinder(x, y + i * 0.45 + 0.15, z, 0.74 - 0.065 * i, 0.111, gold)
  b.dot(x, y + 4.9, z, 3, gold)
}
function tree(b, s, side, R, season, small = false) {
  const x = river(s) + side * R(8.2, 10.6),
    z = -s,
    Y = R(4.55, 6.9) * (small ? 0.7 : 1.1)
  const A = [x, 0.45, z],
    B = [x - side * 0.6, Y * 0.63, z + 0.31]
  b.rod(A, B, 0.33, black, 0.21)
  let colors =
    season === 0
      ? [0x902047, 0xd43148, 0xf45155, 0xff7649, 0xffbb54]
      : season === 1
        ? [0x0c2236, 0x0b4451, 0x116361, 0x2e8580, 0x76aaa1]
        : [0x86264c, 0xe34b73, 0xff7c91, 0xffabb4, 0xffdde4]
  for (let j = 0; j < 6; j++) {
    let t = (TAU * j) / 5 + 0.32,
      a = j === 5 ? 0.4 : R(1.1, 2.9)
    const X = B[0] + a * sin(t) - side * 0.59,
      Z = z + a * cos(t),
      y = Y + R(-0.7, 0.68) + (j === 5 ? 1.3 : 0)
    b.rod(B, [X, y, Z], 0.19, 0x271327, 0.048)
    for (let g = 0; g < (small ? 3 : 6); g++) {
      let x1 = X + R(-1.28, 1.28),
        y1 = y + R(-0.6, 0.7),
        z1 = Z + R(-1, 1),
        r = R(0.61, 1.62)
      let color = colors[Math.floor(R(0.25, 3.65))]
      let pt = (k) => [x1 + r * gem.getX(k), y1 + r * 0.68 * gem.getY(k), z1 + r * gem.getZ(k)]
      for (let k = 0; k < 60; k += 3) {
        let A = pt(k),
          B = pt(k + 1),
          C = pt(k + 2)
        b.tri(
          A,
          B,
          C,
          rgb(
            color,
            clamp(0.71 + ((A[1] + B[1] + C[1]) / 3 - y1) * 0.34 + R(-0.105, 0.104), 0.37, 1.12),
          ),
          -0.095,
        )
      }
    }
    for (let k = 0; k < (small ? 9 : 64); k++) {
      let a = X + R(-1.99, 1.99),
        h = y + R(-1.61, 1.5),
        d = Z + R(-1.74, 1.74),
        r = R(0.04, 0.19)
      b.tri(
        [a - r, h + r, d],
        [a + r, h - r, d + 0.12],
        [a + r, h + r * 0.35, d - 0.12],
        colors[Math.floor(R(1, 5))],
      )
    }
  }
}
function torii(b, s) {
  let x = river(s),
    z = -s,
    h = 8.63
  for (let j of [-1, 1]) {
    let u = x + 6.84 * j
    b.rod([u, -0.1, z], [x + 6.44 * j, h, z], 0.38, red, 0.343, 10, -0.22)
    b.cylinder(u, 0.65, z, 0.48, 1.5, black)
    b.cylinder(u, 1.45, z, 0.444, 0.13, gold)
    b.box(x + j * 6.48, h - 0.33, z, 1, 0.3, 1, black)
    b.box(x + j * 6.48, h - 0.18, z, 1.18, 0.13, 1.18, red)
    b.box(u - j * 0.86, h - 1.97, z, 0.05, 1.51, 0.056, black)
    lamp(b, u - j * 0.86, h - 2.86, z, 0.37, 0xff6624)
  }
  b.box(x, h - 1.39, z, 15.34, 0.39, 0.48, red, -0.15)
  b.box(x, h - 0.66, z, 1.02, 1.84, 0.51, gold)
  b.box(x, h - 0.66, z, 0.9, 1.72, 0.57, 0x20223a)
  for (let i = 0; i < 16; i++) {
    const p = (j, k) => [x + (j - 8) * 1.1, h + k + 0.79 * ((j - 8) / 8) ** 4, z + 0.47]
    b.quad(p(i, -0.1), p(i + 1, -0.1), p(i + 1, 0.35), p(i, 0.35), red, -0.2)
    b.quad(p(i, 0.35), p(i + 1, 0.35), p(i + 1, 0.73), p(i, 0.73), black)
    b.quad(p(i, 0.71), p(i + 1, 0.71), p(i + 1, 0.76), p(i, 0.76), gold)
  }
}
function bridge(b, s) {
  let x = river(s),
    z = -s
  const h = (i) => 3.78 - 0.021 * i * i
  for (let i = -10; i < 10; i++) {
    let a = h(i),
      u = h(i + 1)
    for (let side of [-1, 1]) {
      const p = (j, o, d = 1.47) => [x + j, h(j) + o, z + side * d]
      b.quad(p(i, -0.61), p(i + 1, -0.61), p(i + 1, 0), p(i, 0), red, -0.19)
      for (let k of [-0.5, 0.24, 0.81])
        b.rod(p(i, k, 1.51), p(i + 1, k, 1.51), k > 0.8 ? 0.094 : 0.068, k < 0 ? black : red)
      b.box(x + i, a + 0.41, z + side * 1.48, 0.126, 0.94, 0.125, red)
      if (i % 3 === 0) {
        b.cylinder(x + i, a + 0.969, z + side * 1.48, 0.121, 0.15, gold)
        lamp(b, x + i, a - 0.96, z + side * 1.5, 0.19)
      }
    }
    for (let o of [-0.59, 0])
      b.quad(
        [x + i, a + o, z + 1.47],
        [x + i + 1, u + o, z + 1.47],
        [x + i + 1, u + o, z - 1.47],
        [x + i, a + o, z - 1.47],
        o === 0 ? 0x8c3b26 : 0x221122,
      )
  }
  for (let k of [-1, 1]) b.box(x + k * 7.36, 1, z, 0.86, 2.76, 3.2, wood)
}
export function district(id) {
  const R = rng(300031 + id * 373),
    b = new Batch(),
    S = id * 28
  let season = S < 220 ? 0 : S < 440 ? 1 : 2
  for (let side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      let s = S + i * 2,
        x = river(s) + side * 7.94
      b.box(x + side * 2.08, 0.26, -s, 5.12, 1.27, 2.15, 0x30243b)
      b.box(x + side * 1.1, 0.89, -s, 3.49, 0.16, 2.16, 0x5b4150)
      for (let j = 0; j < 2; j++)
        b.box(
          x - side * 0.49,
          0.3 + j * 0.34,
          -s + 0.19 * j,
          0.13,
          0.32,
          1.96,
          rgb(0x3a3449, R(0.68, 1.26)),
          -0.095,
        )
      if (i % 2 === 0) {
        const p = [x - side * 0.38, 1.61, -s]
        b.box(p[0], 1.32, -s, 0.13, 1, 0.16, wood)
        b.rod(p, [river(s + 4) + side * 7.56, 1.61, -s - 4], 0.063, red)
        if (i % 4 === 0) {
          lamp(b, p[0], 2.1, -s, 0.23, 0xff9e39, 0.8)
          b.dot(p[0], 0.31, -s + 0.3, 5, 0xff5221, 0.35)
        }
      }
      for (let j = 0; j < 2; j++) {
        let x1 = x - side * R(0.65, 2.36),
          z1 = -s - R(0, 2),
          r = R(0.09, 0.173)
        b.box(x1, r, z1, r * 1.66, 0.32, r * 1.66, R() > 0.34 ? 0xff7737 : 0xff3550, 0.72)
        b.box(x1, 0.048, z1, r * 2.15, 0.096, r * 2.16, 0x592332)
        b.dot(x1, 0.221, z1, r * 14, 0xff611c, 1.18)
      }
    }
    for (let j = 0; j < 4; j++) {
      let s = S + j * 7 + 3.5
      let forest = season === 1 && (S < 335 || S > 382)
      if (!forest || R() < 0.12) shop(b, s, side, R, true)
      if ((j + (side === 1 ? 1 : 0) + id * 7) % 4 === 0 || forest)
        tree(b, s, side, R, season, forest && j % 2 === 0)
      else shop(b, s, side, R, false)
    }
    if ((id + 9) % 4 === (side === 1 ? 2 : 0)) pagoda(b, S + 17, side)
    if (id % 3 === 0 || season === 1) {
      for (let j = 0; j < 24; j++) {
        let s = R(S, S + 28),
          x = river(s) + side * R(13, 28),
          h = R(6, 19)
        b.cylinder(x, h * 0.49, -s, R(0.17, 0.39), h, 0x161b2e, 0.07, 5)
        for (let k = 0; k < 4; k++)
          b.cylinder(
            x,
            h * (0.48 + 0.133 * k),
            -s,
            2.8 - k * 0.4,
            h * 0.47,
            0x102138 + k * 0x010505,
            0.02,
            6,
          )
      }
    }
    for (let j = 0; j < 18; j++) {
      let s = R(S, S + 28),
        x = river(s) + side * R(4, 25),
        y = R(6.9, 24)
      lamp(b, x, y, -s, R(0.11, 0.28), R() > 0.58 ? 0xff8141 : 0xff4728)
    }
  }
  for (let s of gates) if (s >= S && s < S + 28) torii(b, s)
  for (let s of bridges) if (s >= S && s < S + 28) bridge(b, s)
  if ((id % 3 === 1 || id === 0) && id !== 25 && season !== 1) {
    let z = -S - 13,
      x = river(-z),
      p
    for (let j = -7; j <= 7; j++) {
      const q = [x + j * 1.13, 8.7 + j * j * 0.043, z + 0.3 * sin(j)]
      if (p) b.rod(p, q, 0.022, black, 0.022, 3)
      if (j % 2 !== 0) lamp(b, q[0], q[1] - 0.43, q[2], 0.295, j % 4 == 1 ? 0xffc65a : 0xff4622, 0.68)
      p = q
    }
  }
  return b.finish()
}

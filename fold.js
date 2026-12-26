import * as T from 'three'
import {
  Batch,
  geo,
  paperMat,
  dotMat,
  lerp,
  rgb,
  PI,
  sin,
  cos,
  TAU,
  clamp,
  ease,
  abs,
  rng,
  river,
} from './paint.js'
// A sheet of warm paper. Keel, neck and wing creases have separate hinge arcs.
export function origami() {
  const root = new T.Group(),
    amber = 0xff4b24,
    dark = 0xc3251a,
    rice = 0xfff5ce
  let b = new Batch()
  b.cylinder(0, 0.395, 0, 0.24, 0.39, 0xffb829, 0.24, 10)
  b.cylinder(0, 0.65, 0, 0.24, 0.13, 0xffec80, 0.005, 10)
  b.cylinder(0, 0.602, 0, 0.251, 0.059, 0x7e301b)
  b.dot(0, 0.56, 0.29, 2.5, 0xff7e22, 0.68)
  b.dot(0, 0.54, 0.29, 1.15, 0xffce47, 0.64)
  b.cylinder(0, 0.23, 0, 0.255, 0.042, 0xbc4325, 0.255, 10)
  for (let j = 0; j < 10; j++) {
    let x = 0.244 * cos((j * PI) / 5),
      z = 0.244 * sin((j * PI) / 5)
    b.cylinder(x, 0.405, z, 0.009, 0.365, 0xd3500f, 0.009, 4)
  }
  const heart = b.finish()
  root.add(heart)
  let mesh
  function pose(f, t) {
    let p = new Batch(),
      flap = sin(t * 6.9) * 0.375 + 0.1 * sin(13.8 * t)
    for (const k of [-1, 1]) {
      const point = (x, y, z, X, Y, Z) => [k * lerp(x, X, f), lerp(y, Y, f), lerp(z, Z, f)]
      const A = point(0, 0.63, -1.57, 0, 0.36, -0.77),
        B = point(0.6, 0.455, -0.18, 0.18, 0.185, -0.41),
        C = point(0.64, 0.41, 0.51, 0.18, 0.18, 0.46),
        D = point(0, 0.76, 1.36, 0, 0.48, 0.85),
        V = point(0.21, -0.1, -0.88, 0.09, -0.065, -0.33),
        W = point(0.26, -0.05, 0.78, 0.096, -0.095, 0.47),
        K = point(0, -0.09, -0.16, 0, 0.43, 0)
      p.tri(A, B, V, 0xe3c397)
      p.tri(V, B, C, 0xfff0ba)
      p.tri(C, W, V, 0xd89267)
      p.tri(C, D, W, rice)
      p.tri(K, C, D, 0xffe7b5)
      p.tri(K, B, C, 0xfff4c8)
      p.tri(K, A, B, 0xcb8056)
      const G = point(0.28, 0.52, -0.98, 0.044, 1.05, -1.19),
        H = point(0.11, 0.59, -1.36, 0.058, 1.16, -1.14)
      p.tri(B, G, A, rice)
      p.tri(H, A, G, amber)
      p.tri(G, H, [0, lerp(0.61, 0.91, f), lerp(-1.54, -1.58, f)], dark)
      p.tri(G, [0, G[1] + 0.03, G[2]], B, rice)
      p.tri(B, [0, G[1] + 0.03, G[2]], K, rice)
      p.tri(C, K, [0, D[1] + 0.012, D[2]], 0xffdd9f)
      p.tri(D, W, [0, W[1], W[2]], 0xffb66d)
      p.quad(V, W, [0, W[1], W[2]], [0, V[1], V[2]], 0xe28b3b)
      p.tri(W, D, [0, 0.02, 0], 0xd65e37)
      let theta = 0.215 + flap + 0.9 * (1 - f)
      const E = point(0.03, 0.14, 0.14, 2.1 * cos(theta), 0.27 + 1.96 * sin(theta), 0.48)
      const L = point(0.59, 0.35, 0.49, 0.95 * cos(theta), 0.24 + 0.83 * sin(theta), 0.696)
      const J = point(0.601, 0.46, -0.184, 1.1 * cos(theta), 0.33 + 0.94 * sin(theta), 0.057)
      const F = point(0.649, 0.41, 0.52, 0.815 * cos(theta), 0.275 + 0.71 * sin(theta), 0.16)
      p.tri(B, E, F, 0xfffada)
      p.tri(B, J, E, rice)
      p.tri(B, F, C, 0xff8640)
      p.tri(C, F, L, 0xffe9c1)
      p.tri(L, F, E, 0xffc093)
      p.tri(F, J, E, 0xfff2c9)
      function along(a, b, k) {
        return a.map((v, i) => lerp(v, b[i], k))
      }
      const q = along(E, J, 0.36),
        r = along(E, L, 0.34),
        q1 = along(E, J, 0.46),
        r1 = along(E, L, 0.44)
      for (let a of [q, r, q1, r1]) a[1] += 0.013
      p.tri(q, r, E, amber)
      p.quad(q, r, r1, q1, 0xffbb39)
      const tail = point(0, 0.77, 1.373, 0.02, 0.778, 1.62)
      p.tri(C, D, tail, 0xffb676)
      p.tri(C, tail, [0, 0.315, 0.27], 0xfff7d1)
      const stripe = (v) => [v[0] * 1.018, v[1] - 0.093, v[2]]
      p.quad(A, B, stripe(B), stripe(A), amber)
      p.quad(B, C, stripe(C), stripe(B), dark)
      p.quad(C, D, stripe(D), stripe(C), amber)
      p.tri(stripe(C), stripe(D), point(0.48, 0.18, 0.62, 0.2, 0.1, 0.52), 0xffc867)
    }
    if (!mesh) {
      mesh = p.finish().children[0]
      root.add(mesh)
    } else
      for (const [a, d] of [
        ['position', p.v],
        ['ink', p.c],
      ]) {
        let attr = mesh.geometry.getAttribute(a)
        attr.array.set(d)
        attr.needsUpdate = true
      }
    heart.position.y = f * 0.09
  }
  pose(0, 0)
  return { root, pose }
}
export function beacon() {
  const b = new Batch()
  const gold = 0xffb325,
    paper = 0xfff7a5
  b.cylinder(0, 0, 0, 0.316, 0.61, paper, 0.316, 8)
  for (let d of [-1, 1]) {
    b.cylinder(0, d * 0.353, 0, 0.314, 0.095, 0xff9331, 0.325, 8)
    b.cylinder(0, d * 0.404, 0, 0.21, 0.08, 0x8b3224)
  }
  for (let i = 0; i < 8; i++)
    b.cylinder(
      0.32 * cos((i * TAU) / 8),
      0,
      0.32 * sin((i * TAU) / 8),
      0.015,
      0.675,
      0xe77716,
      0.015,
      4,
    )
  for (let i = 0; i < 4; i++) {
    let pt = (t, r) => [r * cos((t * TAU) / 4), r * sin((t * TAU) / 4), 0]
    b.quad(pt(i, 0.844), pt(i + 1, 0.844), pt(i + 1, 0.793), pt(i, 0.793), 0xffd948)
    b.dot(...pt(i, 0.822), 0.78, gold)
  }
  b.dot(0, 0, 0.36, 3.51, 0xff8914, 0.88)
  b.dot(0, 0, 0.35, 1.82, paper, 0.83)
  return b.finish()
}
// Short-lived effects share one streaming GPU buffer. Their ages are in simulation time.
export function motes(scene) {
  const N = 11000,
    p = new Float32Array(3 * N),
    c = new Float32Array(3 * N),
    w = new Float32Array(N),
    h = new Float32Array(N)
  let idx = 0,
    a = [],
    R = rng(1771)
  const g = geo({ position: [p, 3], ink: [c, 3], size: [w, 1], glow: [h, 1] }),
    dots = new T.Points(g, dotMat)
  dots.frustumCulled = false
  scene.add(dots)
  for (const attr of Object.values(g.attributes)) attr.setUsage(T.DynamicDrawUsage)
  function emit(x, y, z, r, color, f, k = 1) {
    if (idx >= N) return
    let j = 3 * idx
    const pp = g.attributes.position.array,
      cc = g.attributes.ink.array
    pp[j] = x
    pp[j + 1] = y
    pp[j + 2] = z
    cc[j] = color[0] * f
    cc[j + 1] = color[1] * f
    cc[j + 2] = color[2] * f
    g.attributes.size.array[idx] = r
    g.attributes.glow.array[idx++] = k
  }
  const seeds = Array.from({ length: 935 }, () => [
    R(-13, 13),
    R(0, 17),
    R(0, 73),
    R(0.016, 0.135),
    R(0, 6),
  ])
  const peach = rgb(0xff9245),
    ice = rgb(0xffd7dd),
    sun = rgb(0xffc94d),
    blue = rgb(0x64dfff)
  function burst(x, y, z, t, big = false, tint = 0xff7343) {
    let co = rgb(tint),
      n = big ? 154 : 42
    for (let k = 0; k < n; k++) {
      let u = (2 * (k + 0.5)) / n - 1,
        phi = 2.399963 * k,
        r = Math.sqrt(1 - u * u),
        v = big ? R(8, 10) : R(1.55, 4.9)
      a.push({
        x,
        y,
        z,
        t,
        big,
        dx: r * cos(phi) * v,
        dy: u * v + (big ? 1 : 1.4),
        dz: r * sin(phi) * v,
        life: big ? R(1.6, 2.39) : R(0.31, 0.85),
        co: k % 7 === 0 ? sun : co,
      })
    }
  }
  function trail(x, y, z, t, flight) {
    for (let k of [-1, 1])
      a.push({
        x: x + k * (flight ? 1.95 : 0.43),
        y: y + (flight ? 0.34 + 0.68 * sin(t * 6.9) : 0.115),
        z: z + 0.34,
        t,
        dx: k * (flight ? 0.13 : 1.71),
        dy: R(0.044, 0.419),
        dz: R(-0.14, 1.4),
        life: R(0.43, 1.06),
        co: flight ? sun : blue,
      })
  }
  function tick(s, t) {
    idx = 0
    for (const [X, Y, Z, r, u] of seeds) {
      let d = ((Z - (s % 73) + 73) % 73) - 7,
        y = (Y + 17 - ((t * (0.42 + u * 0.06)) % 17)) % 17,
        x = river(s + d) + X + 1.16 * sin(t * 0.55 + u)
      emit(
        x,
        y,
        -s - d,
        r * (s > 430 ? 1.47 : 1),
        s < 430 ? peach : ice,
        0.55 + 0.41 * sin(t * 2 + u * 5),
      )
    }
    a = a.filter((o) => t - o.t < o.life)
    for (const o of a) {
      let e = t - o.t
      const m = o.big ? 8 : 1
      for (let i = 0; i < m; i++) {
        let dt = e - i * 0.024
        if (dt < 0) break
        let dis = o.big ? 1.22 * (1 - Math.exp(-dt * 1.34)) : dt
        let x = o.x + o.dx * dis,
          y = o.y + o.dy * dis - (o.big ? 2.45 : 0.92) * dt * dt,
          z = o.z + o.dz * dis
        let l = clamp(1 - e / o.life) ** 0.48 * (1 - i / m)
        emit(x, y, z, o.big ? 0.285 : 0.112, o.co, l * 1.8)
        if (i === 0) emit(x, y, z, o.big ? 0.98 : 0.36, o.co, l * 0.67, 0)
      }
    }
    g.setDrawRange(0, idx)
    for (const v of Object.values(g.attributes)) {
      v.clearUpdateRanges()
      v.addUpdateRange(0, idx * v.itemSize)
      v.needsUpdate = true
    }
  }
  return {
    tick,
    burst,
    trail,
    reset() {
      a = []
    },
  }
}

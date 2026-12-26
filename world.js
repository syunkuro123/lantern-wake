import * as T from 'three'
import {
  uniforms as U,
  river,
  slope,
  max,
  min,
  abs,
  sin,
  cos,
  clamp,
  ease,
  lerp,
  floor,
  PI,
} from './paint.js'
import { flock } from './flight.js'
import { carp } from './koi.js'
import { origami, beacon, motes } from './fold.js'
import { district, bridges, gates } from './town.js'
import { sky, surface } from './tide.js'
import { lights } from './run.js'
export function world(canvas, high = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: high,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.075, 174),
    look = new T.Vector3(),
    water = surface(),
    craft = origami()
  scene.add(sky(), water.mesh, craft.root)
  const target = beacon()
  const markers = lights.map((o) => {
    let g = target.clone()
    scene.add(g)
    return g
  })
  const fx = motes(scene),
    map = new Map()
  const school = carp(scene, water, fx),
    birds = flock(scene)
  let cap = high ? 4000000 : 1950000
  function resize() {
    let w = innerWidth,
      h = innerHeight,
      a = w / h,
      d = min(high ? 1 : devicePixelRatio, Math.sqrt(cap / (w * h)), 2)
    renderer.setSize(floor(w * d), floor(h * d), false)
    water.resize(floor(w * d * 0.6), floor(h * d * 0.6))
    camera.aspect = a
    camera.fov = a < 0.9 ? 69 : 57
    camera.updateProjectionMatrix()
    U.pixel.value = (h * d) / (2 * Math.tan((camera.fov * PI) / 360))
  }
  resize()
  addEventListener('resize', resize)
  function load(s) {
    let chunk = floor(s / 28)
    for (let [i, g] of map)
      if (i < chunk - 1 || i > chunk + 5) {
        scene.remove(g)
        g.traverse((v) => v.geometry?.dispose())
        map.delete(i)
      }
    for (let i = chunk - 1; i <= chunk + 5; i++) {
      if (!map.has(i)) {
        let g = district(i)
        scene.add(g)
        map.set(i, g)
      }
      map.get(i).visible = i * 28 < s + 118
    }
  }
  const color = [0xffb243, 0xff4671, 0x54e5ff, 0xff702d, 0xffdd74]
  let count = 0
  function event(type, r, t, o) {
    let x = river(r.s) + r.x
    if (type === 'splash') water.splash(x, -r.s, t, 5)
    if (type === 'trail') fx.trail(x, r.y + 0.13, -r.s, t, r.y > 1)
    if (type === 'hit') {
      fx.burst(x, r.y + 0.63, -r.s, t)
      if (!o.air) water.splash(x, -r.s, t, 4)
    }
    if (type === 'bloom') {
      let n = ++count,
        s = r.s + 37 + (n % 4) * 4
      fx.burst(river(s) + sin(n * 4.6) * 10, 11.78 + cos(n) * 2.4, -s, t, true, color[n % color.length])
    }
  }
  function draw(r, t, mode, finish = 0) {
    const start = mode === 'intro'
    const wide = camera.aspect > 0.97,
      hero = start ? 1 : 1 - ease(r.time / 1.6)
    const rise = ease(finish / 3.9)
    let s = r.s,
      x = river(s) + r.x * (1 - rise),
      air = lerp(ease(r.f), 1, ease(finish / 0.8)),
      y = 0.11 + 5.15 * air + rise * 3.65
    U.night.value = ease((s - 155) / 88) * (1 - ease((s - 379) / 90))
    U.time.value = t
    U.run.value = s
    U.dawn.value = ease((s - 526) / 180)
    U.light.value = start ? 25 : r.lit
    U.pulse.value = r.glow * 0.66
    U.light.value += rise * 48
    load(s)
    let bob = 0.055 * sin(t * 3.4) + air * 0.061 * sin(6.9 * t + 1)
    craft.root.position.set(x, y + bob, -s)
    let rot = -Math.atan(slope(s))
    craft.root.rotation.set(
      0.037 * cos(t * 3.4) + 0.13 * sin(r.f * PI) * (r.fly ? 1 : -1),
      rot - r.tilt * 0.38 * (1 - rise) - hero * 0.75 + rise * 0.21,
      -r.tilt * (0.19 + air * 0.29) + 0.032 * sin(t * 2.7),
    )
    craft.pose(max(ease(r.f * 1.18), ease(finish / 0.76)), t)
    water.u.boat.value.set(x, -s, slope(s) + r.tilt * 0.56, 1 - air)
    markers.forEach((v, j) => {
      const o = lights[j],
        d = o.s - s
      v.visible = !start && j >= r.n && d < 78
      if (!v.visible) return
      v.position.set(river(o.s) + o.x, 0.914 + o.air * 5.15 + 0.113 * sin(t * 2 + j * 0.5), -o.s)
      v.rotation.set(0, -Math.atan(slope(o.s)) + 0.2 * sin(t * 2 + j), 0.067 * sin(t * 3 + j))
      v.scale.setScalar(1 + min(d * 0.013, 0.55))
    })
    school(s, t, r.count)
    birds(s, t, finish, r.count)
    fx.tick(s, t)
    let gap = wide ? 6.55 : 7.9,
      back = lerp(gap, wide ? 4.27 : 5.1, hero)
    let bridge = 0,
      gate = 0
    for (let z of gates) gate = max(gate, 1 - ease((abs(s - back - z) - 3.8) / 9.3))
    for (let z of bridges) bridge = max(bridge, 1 - ease((abs(s - back - z) - 2.3) / 6.5))
    let sight = wide ? 0.52 : 0.82
    let cx = river(s - back) + r.x * sight + hero * (wide ? 1.05 : 0.57) + hero * 0.19 * sin(t * 0.32)
    let cy = lerp(3.37, 7.88, air) + hero * (wide ? -1.225 : -0.92) - bridge * (1 - air) * 1.47
    let px = river(s + 16) + r.x * 0.41 - hero * (wide ? 5.3 : 1.7)
    let py = lerp(0.23, 3.35, air) + hero * 0.87 - bridge * (1 - air) * 0.14
    cy -= gate * air * 1.57
    py += gate * air * 0.31
    cy = lerp(cy, 11.45, rise)
    py = lerp(py, 8.85, rise)
    cx = lerp(cx, river(s) - 1.19, rise)
    px = lerp(px, river(s) + 2.26, rise)
    camera.position.set(cx, cy, -s + back + rise * 3.07)
    look.set(px, py, -s - 16)
    camera.lookAt(look)
    camera.rotateZ(-r.tilt * 0.029 * (1 - rise))
    water.render(renderer, scene, camera, look)
  }
  return {
    draw,
    event,
    reset() {
      fx.reset()
      count = 0
      water.u.ripples.value.forEach((v) => (v.z = -100))
    },
    adapt() {
      if (!high && cap > 800000) {
        cap *= 0.68
        resize()
      }
    },
    stats: () => ({ draws: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  }
}

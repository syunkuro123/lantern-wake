// All world geometry is built locally. One triangle batch and one light field per block.
import * as T from 'three'
export const { PI, sin, cos, sqrt, abs, floor, max, min, pow } = Math
export const TAU = 2 * PI,
  clamp = (n, a = 0, b = 1) => max(a, min(b, n)),
  lerp = (a, b, t) => a + (b - a) * t
export const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const river = (s) =>
  4.1 * sin(s * 0.036) + 6.3 * sin(s * 0.018 - 1.2) + 1.6 * cos(0.055 * s + 0.4)
export const slope = (s) => (river(s + 1) - river(s - 1)) * 0.5
export const rgb = (c, f = 1) =>
  Array.isArray(c)
    ? c.map((k) => k * f)
    : [((c >> 16) * f) / 255, (((c >> 8) & 255) * f) / 255, ((c & 255) * f) / 255]
export function rng(i) {
  return (a = 0, b = 1) => {
    i = (Math.imul(1664525, i) + 1013904223) >>> 0
    return lerp(a, b, i / 4294967296)
  }
}
export const uniforms = {
  time: { value: 0 },
  run: { value: 0 },
  light: { value: -100 },
  dawn: { value: 0 },
  night: { value: 0 },
  fog: { value: 1 },
  pulse: { value: 0 },
  pixel: { value: 1 },
}
export const fogCode = `
uniform float time,run,light,dawn,fog,pulse,night;
float haze(float z){return 1.-exp(-pow(max(0.,z-5.)*.015*fog,1.65));}
vec3 mist(float y){
 vec3 low=mix(vec3(.81,.405,.473),vec3(.994,.62,.38),dawn);
 return mix(mix(low,vec3(.193,.214,.444),smoothstep(-.07,.33,y)),mix(vec3(.026,.32,.445),vec3(.074,.113,.29),smoothstep(.0,.33,y)),night);}
`
export const paperMat = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms,
  vertexShader: `
attribute vec3 ink; attribute float lit; varying vec3 col; varying float dist;
${fogCode}
void main(){
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 float d=-p.z;
 vec3 v=p-cameraPosition; dist=length(v);
 float load=1.-smoothstep(0.,11.,d-light);
 float flash=exp(-abs(d-light)*.19);
 float nearLight=max(load,flash);
 vec3 c=ink;
 if(lit>0.) {
    float l=mix(lit,1.,nearLight);
    c=mix(vec3(.13,.14,.235),ink,l)*(1.+.3*flash);
 }
 if(lit<-.1)c+=vec3(1.,.275,.062)*nearLight*(-lit);
 c+=vec3(.087,.032,.016)*pulse*clamp(1.-abs(d-run)*.1,0.,1.);
 c*=1.-night*vec3(.25,.12,.035)*step(0.,dist-5.); col=mix(c,mist(v.y/dist),haze(dist));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
  fragmentShader: `
varying vec3 col; varying float dist;
void main(){gl_FragColor=vec4(col,1.);}
`,
})
export const dotMat = new T.ShaderMaterial({
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  uniforms,
  vertexShader: `
attribute vec3 ink; attribute float size; attribute float glow; varying vec3 col; varying float kind;
uniform float pixel;
${fogCode}
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 float d=-(modelMatrix*vec4(position,1.)).z;
 float f=1.-smoothstep(-1.,11.,d-light);
 kind=glow;
 float alpha=glow<0.?mix(abs(glow),1.,f):1.;
 col=ink*alpha*(1.-haze(length(mv.xyz)))*smoothstep(.5,2.5,-mv.z);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(pixel*size/max(.001,-mv.z),1.,480.);
}`,
  fragmentShader: `
varying vec3 col; varying float kind;
void main(){
 float d=length(gl_PointCoord-.5)*2.;
 if(d>=1.)discard;
 float r=kind>0.?exp(-5.*d*d):pow(1.-d,3.)*.90+.10*exp(-26.*d*d);
 gl_FragColor=vec4(col*r,1.);
}`,
})
export function geo(attrs) {
  const g = new T.BufferGeometry()
  for (let [name, [a, n]] of Object.entries(attrs))
    g.setAttribute(name, new T.Float32BufferAttribute(a, n))
  return g
}
export class Batch {
  constructor() {
    this.v = []
    this.c = []
    this.l = []
    this.p = []
    this.a = []
    this.w = []
    this.h = []
  }
  dot(x, y, z, w, c, f = 1, k = 0) {
    this.p.push(x, y, z)
    this.a.push(...rgb(c, f))
    this.w.push(w)
    this.h.push(k)
  }
  tri(a, b, c, co, l = 0) {
    this.v.push(...a, ...b, ...c)
    let t = rgb(co)
    this.c.push(...t, ...t, ...t)
    this.l.push(l, l, l)
  }
  quad(a, b, c, d, col, l = 0) {
    this.tri(a, b, c, col, l)
    this.tri(c, d, a, col, l)
  }
  box(x, y, z, w, h, d, c, l = 0) {
    let x1 = x - w / 2,
      x2 = x + w / 2,
      z1 = z - d / 2,
      z2 = z + d / 2,
      y1 = y - h / 2,
      y2 = y + h / 2
    let a = [x1, y1, z1],
      b = [x2, y1, z1],
      e = [x2, y1, z2],
      f = [x1, y1, z2],
      A = [x1, y2, z1],
      B = [x2, y2, z1],
      E = [x2, y2, z2],
      F = [x1, y2, z2]
    this.quad(A, B, E, F, rgb(c, 1.22), l)
    this.quad(a, b, e, f, rgb(c, 0.59), l)
    this.quad(e, f, F, E, rgb(c, 0.88), l)
    this.quad(a, b, B, A, rgb(c, 0.78), l)
    this.quad(b, e, E, B, c, l)
    this.quad(a, f, F, A, c, l)
  }
  rod(a, b, r, c, r2 = r, n = 5, l = 0) {
    let A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      N = B.clone().sub(A).normalize(),
      U = new T.Vector3(0, 1, 0)
    if (abs(N.y) > 0.95) U.set(0, 0, 1)
    U.cross(N).normalize()
    let V = U.clone().cross(N),
      p,
      q
    for (let i = 0; i <= n; i++) {
      let t = (TAU * i) / n,
        u = U.clone().multiplyScalar(cos(t)).addScaledVector(V, sin(t))
      let f = A.clone().addScaledVector(u, r).toArray(),
        g = B.clone().addScaledVector(u, r2).toArray()
      if (i) this.quad(p, q, g, f, rgb(c, 0.86 + 0.18 * u.y + 0.11 * u.x), l)
      p = f
      q = g
    }
  }
  cylinder(x, y, z, r, h, col, top = r, n = 8, l = 0) {
    this.rod([x, y - h / 2, z], [x, y + h / 2, z], r, col, top, n, l)
    if (n >= 8)
      for (let i = 0; i < n; i++) {
        let a = (i * TAU) / n,
          q = ((i + 1) * TAU) / n
        this.tri(
          [x, y + h / 2, z],
          [x + top * sin(a), y + h / 2, z + top * cos(a)],
          [x + top * sin(q), y + h / 2, z + top * cos(q)],
          rgb(col, 1.04),
          l,
        )
        this.tri(
          [x, y - h / 2, z],
          [x + r * sin(a), y - h / 2, z + r * cos(a)],
          [x + r * sin(q), y - h / 2, z + r * cos(q)],
          rgb(col, 0.79),
          l,
        )
      }
  }
  finish() {
    let g = new T.Group()
    if (this.v.length) {
      const m = new T.Mesh(geo({ position: [this.v, 3], ink: [this.c, 3], lit: [this.l, 1] }), paperMat)
      m.frustumCulled = false
      g.add(m)
    }
    if (this.p.length) {
      const p = new T.Points(
        geo({ position: [this.p, 3], ink: [this.a, 3], size: [this.w, 1], glow: [this.h, 1] }),
        dotMat,
      )
      p.frustumCulled = false
      g.add(p)
    }
    return g
  }
}

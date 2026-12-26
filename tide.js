import * as T from 'three'
import { uniforms } from './paint.js'
const noise = `
float h(vec2 p){vec3 h3=fract(p.xyx*.1031);h3+=dot(h3,h3.yzx+33.33);return fract((h3.x+h3.y)*h3.z);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(h(a),h(a+vec2(1,0)),b.x),mix(h(a+vec2(0,1)),h(a+1.),b.x),b.y);
}
float fb(vec2 p){return .55*noise(p)+.29*noise(p*2.18)+.11*noise(p*4.2)+.05*noise(p*9.2);}
`
export function sky() {
  const m = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `
 varying vec3 ray;
 void main(){
    ray=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w;
 }`,
    fragmentShader: `varying vec3 ray;
 uniform float time,dawn,night;
 ${noise}
 void main(){
  vec3 d=normalize(ray); vec2 p=vec2(atan(d.x,-d.z),asin(d.y));
  vec2 sun=vec2(.07,.203+dawn*.05);
  float r=length((p-sun)*vec2(.977,1.));
  vec3 top=mix(vec3(.035,.038,.146),vec3(.055,.182,.356),dawn);
  vec3 mid=mix(vec3(.31,.209,.439),vec3(.28,.47,.636),dawn);
  vec3 horizon=mix(vec3(1.,.415,.372),vec3(1.,.687,.434),dawn);
  top=mix(top,vec3(.009,.015,.095),night);mid=mix(mid,vec3(.035,.138,.33),night);
  horizon=mix(horizon,vec3(.053,.62,.66),night);
  vec3 sky=mix(horizon,mid,smoothstep(.0,.29,p.y));
  sky=mix(sky,top,smoothstep(.175,.65,p.y));
  float grain=h(gl_FragCoord.xy);
  vec2 k=p*178.; float st=h(floor(k));
  sky+=smoothstep(.97,1.,st)*(1.-smoothstep(.0,.172,length(fract(k)-.52)))*smoothstep(.13,.48,p.y)*(.64+.3*sin(2.*time+st*318.));
  sky+=mix(vec3(.92,.4,.13),vec3(.18,.64,.98),night)*(exp(-r*6.)*.85+.5*exp(-abs(r-.096)*28.));
  float disc=1.-smoothstep(.095,.0965,r);
  sky=mix(sky,mix(vec3(1.,.698,.354),vec3(1.,.997,.839),smoothstep(.097,.28,p.y)),disc);
  sky=mix(sky,vec3(.7,.952,1.),disc*night);vec2 c=p*vec2(3.,30.)+vec2(time*.009,9.46);
  float cloud=fb(c)+.09*noise(c*vec2(1.,4.))-.07*max(0.,c.y-16.);
  sky=mix(sky,mix(vec3(.97,.436,.386),vec3(.251,.157,.373),smoothstep(.16,.435,p.y)),smoothstep(.51,.63,cloud)*.63*(1.-.83*night));
  sky+=smoothstep(.51,.59,cloud)*(1.-smoothstep(.59,.65,cloud))*vec3(.18,.06,.012);
  for(int i=0;i<3;i++){
    float a=float(i); float x=p.x*(4.+a*1.3)+a*31.36;
    float height=.023+.212*fb(vec2(x,5.65))-.035*a-.047*exp(-abs(p.x)*8.);
    height+=.004*noise(vec2(x*61.,0.));
    vec3 m=mix(vec3(.55,.296,.429),vec3(.159,.166,.328),a*.5);
    m+=vec3(.16,.066,.037)*(dawn+.78*(1.-smoothstep(.015,.12,p.y)));
    m=mix(m,vec3(.085,.235,.377)*(1.-.24*a),night);sky=mix(sky,m,1.-smoothstep(height-.0008,height+.0008,p.y));
  }
  gl_FragColor=vec4(sky+(grain-.5)*.018,1.);
 }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(20, 36, 24), m)
  dome.renderOrder = -999
  dome.frustumCulled = false
  return dome
}
export function surface() {
  const lake = new T.WebGLRenderTarget(800, 450, {
    depthBuffer: true,
    magFilter: T.LinearFilter,
    minFilter: T.LinearFilter,
  })
  const mirror = new T.PerspectiveCamera()
  const u = {
    ...uniforms,
    map: { value: lake.texture },
    boat: { value: new T.Vector4() },
    ripples: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, -100, 1)) },
  }
  const m = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
 varying vec3 pos; varying vec4 screen;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 screen=gl_Position;}`,
    fragmentShader: `
 uniform sampler2D map; uniform float time,run,pulse,dawn,night;
 uniform vec4 boat, ripples[5];
 varying vec3 pos; varying vec4 screen;
 ${noise}
 void main(){
  vec3 v=cameraPosition-pos; float dist=length(v);
  vec2 p=pos.xz;
  float q=dot(vec2(.76,.65),p);
  vec2 w=p*vec2(1.05,5.2);
  float s1=noise(w+vec2(.24,-1.65)*time);
  float s2=noise(w*vec2(2.4,3.36)+vec2(1.3,1.29)*time);
  float s3=noise(w*.419+vec2(-.22,.78)*time);
  float f=(s1-.5)*.59+(s2-.5)*.36+(s3-.5)*.83;
  f+=.08*sin(17.*p.y+2.*time+sin(q*1.3))+.09*sin(3.*p.y+5.*s2-time*1.45);
  float wake=0.,ring=0.;
  vec2 b=p-boat.xy;
  float wide=.43+b.y*.31;
  float margin=abs(b.x+boat.z*b.y)-wide;
  float strength=smoothstep(-.5,1.4,b.y)*(1.-smoothstep(1.,10.,b.y))*boat.w;
  wake=strength*(.36+.64*s2)*(exp(-9.*abs(margin+.22*f))+.5*exp(-6.*abs(margin+.5+.22*f)));
  for(int i=0;i<5;i++){
    vec4 rr=ripples[i];
    float age=time-rr.z;
    float off=length(p-rr.xy)-age*rr.w;
    if(age>0. && age<1.95) ring+=exp(-abs(off)*9.)*(1.-age*.5);
  }
  vec2 uv=screen.xy/screen.w*.5+.5;
  vec2 refl=vec2(uv.x,1.-uv.y);
  float fac=clamp(13./dist,.15,1.3);
  refl+=vec2(.009*(f+s3-.45),.071*f+.035*ring+.036*wake)*fac;
  vec3 pic=texture2D(map,clamp(refl,vec2(.002),vec2(.998))).rgb;
  vec3 lake=mix(vec3(.018,.122,.204),vec3(.072,.355,.426),clamp(f*.68+.33,0.,1.));
  lake+=vec3(.12,.025,.05)*dawn;
  lake+=night*vec3(-.024,.142,.18);vec3 c=mix(lake,pic,.86-.54*abs(v.y)/dist);
  float gold=smoothstep(.42,.92,pic.r);
  c+=vec3(.24,.085,.014)*gold+vec3(.14,.245,.208)*smoothstep(.46,.65,f);
  c+=vec3(.38,.72,.77)*wake+vec3(.95,.625,.245)*ring;
  c+=vec3(.9,.397,.087)*exp(-length(b)*1.65)*boat.w*(1.+pulse)*(.23+s2);
  float flicker=smoothstep(.76,.811,s2*.6+s1*.4)*smoothstep(.09,.35,s3);
  c+=vec3(.49,.59,.55)*flicker*(.13+gold*.7+max(0.,f-.2));
  gl_FragColor=vec4(c,1.);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(140, 295), m)
  mesh.rotation.x = -Math.PI / 2
  mesh.frustumCulled = false
  let i = 0
  return {
    mesh,
    u,
    resize: (w, h) => lake.setSize(w, h),
    splash(x, z, t, speed = 3) {
      u.ripples.value[i++ % 5].set(x, z, t, speed)
    },
    render(renderer, scene, camera, target) {
      mesh.position.z = camera.position.z - 105
      mesh.visible = false
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      mirror.position.copy(camera.position)
      mirror.position.y *= -1
      mirror.lookAt(target.x, -target.y, target.z)
      renderer.setRenderTarget(lake)
      const saved = uniforms.pixel.value
      uniforms.pixel.value *= lake.height / renderer.domElement.height
      renderer.render(scene, mirror)
      uniforms.pixel.value = saved
      mesh.visible = true
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    },
  }
}

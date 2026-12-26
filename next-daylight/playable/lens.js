import * as T from 'three'
import { mirror } from './surfaces.js'

const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`
// A separable filter in linear light preserves the colour of bright glass,
// headlamps and the sky. Tonemapping happens once, after compositing.
const bloomShader = `varying vec2 coord;
uniform sampler2D inputMap;
uniform vec2 axis;
uniform float extract;
vec3 glow(vec2 p){
 vec3 v=min(texture2D(inputMap,p).rgb,vec3(9.));
 return mix(v,v*smoothstep(.53,2.4,max(v.r,max(v.g,v.b))),extract);
}
void main(){
 vec3 c=glow(coord)*.227027;
 c+=.316216*(glow(coord+axis*1.384615)+glow(coord-axis*1.384615));
 c+=.070270*(glow(coord+axis*3.230769)+glow(coord-axis*3.230769));
 gl_FragColor=vec4(c,1.);
}`
const lensShader = `
varying vec2 coord;
uniform sampler2D sceneRGB,sceneDepth,halation;
uniform vec2 dp;
uniform vec2 bounds;
uniform float focus,iris,exposure;
uniform vec2 frustum;
float luma(vec3 s){return dot(s,vec3(.22,.7,.08));}
float distanceZ(vec2 p){
 float depth=texture2D(sceneDepth,p).r;
 return bounds.x*bounds.y/(bounds.y-depth*(bounds.y-bounds.x));
}
vec3 reconstruct(vec2 p,float d) {return vec3((p*2.-1.)*frustum*d,-d);}
float grain(vec2 v){ return fract(52.982*fract(dot(v,vec2(.06711056,.00583715)))); }
float contact(float z, float phase) {
 vec3 pt=reconstruct(coord,z);
 vec3 normal=normalize(cross(dFdx(pt),dFdy(pt)));
 if(z>58.)return 1.;
 float radius=clamp(.085*z,.075,1.13);
 float scale=radius/(z*frustum.y*2.);
 vec2 ray=vec2(cos(phase),sin(phase));
 float sum=0.;
 for(int i=0;i<12;i++){
   float f=(float(i)+1.)/12.;
   vec2 st=coord+ray*scale*(.035+.965*f*f)*vec2(dp.x/dp.y,1.);
   vec3 diff=reconstruct(st,distanceZ(st))-pt;
   float len2=dot(diff,diff);
   float nd=dot(normal,diff)*inversesqrt(max(.00001,len2));
   sum+=max(0.,nd-.11)*max(0.,1.-len2/(radius*radius));
   ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
 }
 return clamp(1.-sum*.19,.35,1.);
}
vec3 depthLens(float z,float phase){
 vec3 c=texture2D(sceneRGB,coord).rgb;
 float circle=min(1.,max(0.,abs(z-focus)/max(z,.035)-.095))*iris;
 if(circle<.92)return c;
 float weight=1.;
 vec2 dir=vec2(cos(phase),sin(phase));
 for(int j=0;j<16;j++) {
   vec2 st=coord+dp*dir*circle*sqrt((float(j)+.5)/16.);
   float zt=distanceZ(st);
   vec3 tap=texture2D(sceneRGB,st).rgb;
   float farSide=smoothstep(z*.65,z*.9,zt);
   float k=mix(1.,farSide,smoothstep(focus,focus*1.4,z))*(1.+min(2.,luma(tap)*.55));
   c+=k*tap; weight+=k;
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return c/weight;
}
void main(){
 float scatter=grain(gl_FragCoord.xy);
 float z=distanceZ(coord);
 float shade=mix(contact(z,scatter*6.28),1.,smoothstep(.3,3.,iris*abs(z-focus)/max(.001,z)));
 vec3 hdr=depthLens(z,scatter*6.28)*shade;
 vec3 glow=texture2D(halation,coord).rgb;
 hdr+=glow*.105;
 // A copper shoulder with cooler reflected sky in shaded areas.
 float y=luma(hdr);
 hdr=mix(vec3(y),hdr,.94);
 hdr*=mix(vec3(.87,.993,1.13),vec3(1.08,1.,.93),smoothstep(.045,.92,y));
 vec2 off=coord-.5;
 hdr*=exposure*max(.65,1.02-dot(off,off)*.58);
 gl_FragColor=vec4(max(vec3(0.),hdr),1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=gl_FragColor.rgb*.972+vec3(.012,.018,.024)+(scatter-.5)*.016;
}`
const target = (samples = 0, depth = false) =>
  new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    samples,
    depthBuffer: depth,
    depthTexture: depth && samples ? new T.DepthTexture(2, 2, T.UnsignedIntType) : null,
  })
export class Lens {
  constructor(r) {
    this.renderer = r
    const gl = r.getContext()
    this.ready =
      gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    if (!this.ready) return
    this.scene = target(4, true)
    this.blur = [target(), target()]
    this.bounce = target(0, true)
    this.reflect = new T.PerspectiveCamera()
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2))
    this.quad.frustumCulled = false
    this.screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const shader = (fragmentShader, obj, toneMapped = false) =>
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        toneMapped,
        depthWrite: false,
        depthTest: false,
        uniforms: Object.fromEntries(Object.entries(obj).map(([k, value]) => [k, { value }])),
      })
    this.glow = shader(bloomShader, { inputMap: null, axis: new T.Vector2(), extract: 0 })
    this.output = shader(
      lensShader,
      {
        sceneRGB: this.scene.texture,
        sceneDepth: this.scene.depthTexture,
        halation: this.blur[1].texture,
        bounds: new T.Vector2(),
        frustum: new T.Vector2(),
        dp: new T.Vector2(),
        focus: 0,
        iris: 0,
        exposure: 1,
      },
      true,
    )
  }
  reflection(scene, camera, level) {
    const r = this.renderer,
      c = this.reflect
    // Flip world Y around the plane. A mirrored camera also needs its left
    // axis reversed. The oblique near plane excludes everything below it.
    camera.updateMatrixWorld()
    const reflection = new T.Matrix4().makeScale(1, -1, 1).setPosition(0, level * 2, 0)
    c.matrixWorld
      .multiplyMatrices(reflection, camera.matrixWorld)
      .multiply(new T.Matrix4().makeScale(-1, 1, 1))
    c.matrixWorld.decompose(c.position, c.quaternion, c.scale)
    c.updateMatrixWorld()
    c.projectionMatrix.copy(camera.projectionMatrix)
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -level - 0.047).applyMatrix4(c.matrixWorldInverse)
    const clip = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const corner = new T.Vector4(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(
      camera.projectionMatrixInverse,
    )
    clip.multiplyScalar(2 / clip.dot(corner))
    const p = c.projectionMatrix.elements
    p[2] = clip.x
    p[6] = clip.y
    p[10] = clip.z + 1
    p[14] = clip.w
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    mirror.enabled.value = 0
    mirror.map.value = null
    r.setRenderTarget(this.bounce)
    const old = r.shadowMap.autoUpdate
    r.shadowMap.autoUpdate = !scene.children.some((o) => o.isDirectionalLight && o.shadow.map)
    r.render(scene, c)
    r.shadowMap.autoUpdate = old
    mirror.enabled.value = 1
    mirror.map.value = this.bounce.texture
    mirror.vp.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
  }
  render(scene, camera, g, focus = 6, iris = 0, exposure = 1) {
    const r = this.renderer
    mirror.enabled.value = 0
    if (!this.ready || !g.settings.quality) {
      r.render(scene, camera)
      return
    }
    const w = r.domElement.width,
      h = r.domElement.height,
      bw = Math.ceil(w / 5),
      bh = Math.ceil(h / 5)
    this.scene.setSize(w, h)
    for (const v of this.blur) v.setSize(bw, bh)
    const road = g.road
    if (road || (scene.fog && g.mode !== 'dialogue' && g.live)) {
      this.bounce.setSize(Math.ceil(w * 0.42), Math.ceil(h * 0.42))
      this.reflection(scene, camera, road && road.at >= 135 && road.at < 220 ? -3.2 : 0)
    }
    r.setRenderTarget(this.scene)
    r.render(scene, camera)
    this.quad.material = this.glow
    const b = this.glow.uniforms
    for (let i = 0; i < 2; i++) {
      b.inputMap.value = i ? this.blur[0].texture : this.scene.texture
      b.extract.value = 1 - i
      b.axis.value.set(i ? 0 : 1.58 / bw, i ? 1.58 / bh : 0)
      r.setRenderTarget(this.blur[i])
      r.render(this.quad, this.screen)
    }
    const u = this.output.uniforms
    u.dp.value.set(1 / w, 1 / h)
    u.bounds.value.set(camera.near, camera.far)
    u.frustum.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5])
    u.focus.value = focus
    u.iris.value = (iris * h) / 900
    u.exposure.value = exposure
    this.quad.material = this.output
    r.setRenderTarget(null)
    r.render(this.quad, this.screen)
  }
}

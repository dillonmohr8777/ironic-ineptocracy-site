// The four swatches share one sampler. Project in the unposed mesh's coordinates,
// so folds stay in the same place when the limb or its parent rotates.
import * as T from 'three'
import { surfaces } from './surfaces.js'
import { skinLight } from './skin-light.js'

export const cloth = { detail: 0, canvas: 1, denim: 2, field: 3, hide: 4, skin: 5 }
const material = new T.MeshStandardMaterial({
  vertexColors: true, roughness: 0.88, metalness: 0, side: T.DoubleSide,
})
material.name = 'Dyed cloth, ripstop, denim and leather'
const projection = `
varying vec3 pattern,cutNormal;
varying vec2 weave;
uniform sampler2D fabrics;
vec3 readPanel(vec2 p, vec2 offset){
  // Mirror at a fold, with a gutter for filtered pixels from the adjacent swatch.
  vec2 uv=1.-abs(mod(p,2.)-1.);
  return texture2D(fabrics,offset+.018+.464*uv).rgb;
}
vec3 dress(vec3 c, float kind) {
  float camo=1.-step(.45,abs(kind-3.));
  float hide=1.-step(.45,abs(kind-4.));
  float jean=1.-step(.45,abs(kind-2.));
  vec2 swatch=vec2((jean+hide)*.5,(1.-camo-hide)*.5);
  vec3 p=pattern*mix(2.46,1.61,camo)+vec3(.53,.07,.28);
  vec3 w=cutNormal*cutNormal;
  w*=w; w/=max(.0001,w.x+w.y+w.z);
  vec3 scan=readPanel(p.zy+vec2(.22,.14),swatch)*w.x+
            readPanel(p.xz+vec2(.17,.29),swatch)*w.y+
            readPanel(p.xy,swatch)*w.z;
  float value=dot(scan,vec3(.26,.62,.12));
  float mid=mix(mix(.24,.092,jean),.088,hide);
  float cloth=clamp(value/mid,.23,2.46);
  vec3 dyed=c*mix(1.,cloth,.82);
  dyed=mix(dyed,scan*(.30+5.8*c),.38*jean);
  dyed=mix(dyed,scan*(.13+8.15*c),camo);
  // Dust lightens the cuff and heel, but leaves the soles, hair and skin alone.
  float dust=(1.-smoothstep(.06,.42,pattern.y))*.18;
  return mix(dyed,vec3(.16,.125,.085),dust*(.85+.15*cloth));
}
`
material.onBeforeCompile = (sh) => {
  sh.uniforms.fabrics = { value: surfaces.cloth }
  sh.vertexShader = 'attribute vec2 fabric; varying vec3 pattern,cutNormal; varying vec2 weave;\n' +
    sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n pattern=position; cutNormal=normal; weave=fabric;')
  sh.fragmentShader = projection + skinLight + sh.fragmentShader
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      float kind=floor(weave.x+.5);
      float flesh=step(4.5,kind);
      float dressed=step(.5,kind)*(1.-flesh);
      vec3 dyed=dress(diffuseColor.rgb,kind);
      diffuseColor.rgb=mix(diffuseColor.rgb,dyed,dressed)*weave.y;
      float relief=dot(dyed,vec3(.24,.62,.14));
    `)
    .replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor-=.26*float(kind==4.)+.16*flesh;
    `)
    .replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      // Screen-space slope of the scan. Fade below a thread's projected size.
      vec3 pu=dFdx(-vViewPosition),pv=dFdy(-vViewPosition);
      vec3 ru=cross(pv,normal),rv=cross(normal,pu);
      float det=dot(pu,ru);
      vec3 grad=sign(det)*(dFdx(relief)*ru+dFdy(relief)*rv);
      float falloff=1.-smoothstep(.001,.009,length(fwidth(pattern)));
      normal=normalize(normal-grad*(.00065*dressed*falloff/max(abs(det),.0000001)));
    `)
    .replace('#include <opaque_fragment>', `
      outgoingLight=mix(outgoingLight,easeSkin(outgoingLight,diffuseColor.rgb),flesh);
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.038,.039,.043)*pow(max(0.,rim),3.7)*dressed*weave.y;
      #include <opaque_fragment>
    `)
}
export function fabricMaterial() { return material }

// Occlusion baked into the bind pose, including on the phone detail level
// where the renderer doesn't allocate shadow maps.
export function occlusion(x, y, z, kind) {
  const a=Math.abs(x), bell=(u,w)=>Math.exp(-u*u/(w*w))
  if (kind===cloth.skin) return y>1.46 ? .93-.22*bell(y-1.545,.047) : .89
  if (kind===cloth.detail) return 1
  let v=1
  if(y<1.04){
    v-=.35*bell(a,.058)*bell(y-.81,.26)
    v-=.32*bell(y-.95,.076)*bell(a-.09,.11)
    v-=.21*bell(y-.14,.05)
  } else if(y<1.56) {
    v-=.43*bell(a-.177,.042)*bell(y-1.28,.164)*bell(z,.11)
    v-=.29*bell(y-1.497,.068)*bell(a,.114)
    if(z<-.04) v-=.23*bell(z+.119,.036)*bell(y-1.27,.18)
  }
  return Math.max(.42,v)
}

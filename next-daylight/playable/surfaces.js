import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

// The pack is in the HTML. Decoding it once before scene construction prevents
// untextured frames and avoids a separate asset server in the Mac wrapper.
export const surfaces = {}
export async function loadSurfaces() {
  const tag = document.getElementById('materials')
  const pack = JSON.parse(tag.textContent)
  tag.remove()
  await Promise.all(
    Object.entries(pack).map(async ([name, data]) => {
      const [id, format] = name.split('.')
      let tex
      if (format === 'hdr') {
        const bin = atob(data),
          bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bytes.length; i++) bytes[i] = bin.charCodeAt(i)
        const map = new HDRLoader().parse(bytes.buffer)
        tex = new T.DataTexture(map.data, map.width, map.height, T.RGBAFormat, map.type)
        tex.flipY = true
        tex.colorSpace = T.LinearSRGBColorSpace
        tex.minFilter = tex.magFilter = T.LinearFilter
        if (id === 'courtyard') tex.mapping = T.EquirectangularReflectionMapping
        else tex.wrapS = T.RepeatWrapping
      } else {
        const im = new Image()
        im.src = 'data:image/webp;base64,' + data
        await im.decode()
        tex = new T.Texture(im)
        if (id.startsWith('leaves-')) {
          // The atlas contains several UV islands. Only the central stem is a
          // coherent branch. The unoccupied lower-right area is fully opaque.
          tex.repeat.set(0.28, 0.564)
          tex.offset.set(0.545, 0.411)
        }
        tex.anisotropy = id.includes('alpha') ? 2 : 8
        if (!id.endsWith('-N') && !id.endsWith('-alpha')) tex.colorSpace = T.SRGBColorSpace
        tex.wrapS = tex.wrapT = T.RepeatWrapping
      }
      tex.name = id
      tex.needsUpdate = true
      surfaces[id] = tex
    }),
  )
}
export function daylight(scene, power = 0.25) {
  if (!surfaces.courtyard) return
  scene.environment = surfaces.courtyard
  scene.environmentIntensity = power
}
// The reflected picture is kept in linear light. The water and asphalt
// shaders sample a smaller mirrored view with independent distortion.
export const mirror = { map: { value: null }, vp: { value: new T.Matrix4() }, enabled: { value: 0 } }
export function makeWater() {
  return new T.ShaderMaterial({
    uniforms: {
      picture: mirror.map,
      projection: mirror.vp,
      reflectionsOn: mirror.enabled,
      time: { value: 0 },
      sky: { value: surfaces.sky },
    },
    vertexShader: `
    varying vec3 surface;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      surface=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    uniform sampler2D picture,sky;
    uniform mat4 projection;
    uniform float time,reflectionsOn;
    varying vec3 surface;
    float hash(vec2 p){
      vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);
      return fract((r.x+r.y)*r.z);
    }
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float swell(vec2 p) {
      return noise(p*vec2(1.3,4.7)+time*vec2(.77,.58))*.54+
             noise(p*vec2(2.9,9.2)-time*vec2(.82,.37))*.27+
             noise(p*vec2(4.,13.6)+time*vec2(.53,-.89))*.19;
    }
    void main(){
      vec2 p=surface.xz;
      vec2 q=p+vec2(sin(p.y*.42),sin(p.x*.73))*.11;
      float a=swell(q);
      vec3 n=normalize(vec3((swell(q+.031*vec2(1.,0.))-a)*.72,1.,(swell(q+.037*vec2(0.,1.))-a)*.66));
      vec3 eye=normalize(cameraPosition-surface);
      vec3 ray=reflect(-eye,n);
      vec4 at=projection*vec4(surface,1.);
      vec2 coord=at.xy/at.w*.5+.5+n.xz*.23;
      vec3 reflection=reflectionsOn>.5?texture2D(picture,clamp(coord,.002,.998)).rgb:texture2D(sky,vec2(atan(ray.z,ray.x)*.15915,.57)).rgb;
      float k=pow(1.-max(0.,dot(n,eye)),3.);
      vec3 color=mix(vec3(.029,.094,.102)*(.53+.72*a),reflection,.12+.72*k);
      color+=vec3(4.1,2.8,1.3)*pow(max(0.,dot(ray,normalize(vec3(.53,.35,-.85)))),350.);
      gl_FragColor=vec4(mix(color,vec3(.85,.76,.63),smoothstep(60.,150.,distance(cameraPosition,surface))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}

function scanned(id, repeat, rough, amp, tint) {
  const map = surfaces[id],
    normalMap = surfaces[id + '-N']
  if (map) {
    normalMap.repeat.setScalar(repeat)
    map.repeat.setScalar(repeat)
  }
  const mat = new T.MeshStandardMaterial({
    map: map || null,
    normalMap: normalMap || null,
    vertexColors: true,
    roughness: rough,
    normalScale: new T.Vector2(amp, amp),
  })
  mat.name = id
  mat.color.setRGB(...tint)
  return mat
}
function wetStone(mat, road) {
  mat.customProgramCacheKey = () => (road ? 'route-asphalt' : 'stone')
  mat.onBeforeCompile = (s) => {
    s.uniforms.puddleMirror = mirror.map
    s.uniforms.puddleVP = mirror.vp
    s.uniforms.useMirror = mirror.enabled
    s.vertexShader =
      'varying vec3 spot;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    spot=(modelMatrix*vec4(transformed,1.)).xyz;`,
      )
    s.fragmentShader =
      `
    uniform mat4 puddleVP;
    uniform float useMirror;
    uniform sampler2D puddleMirror;
    varying vec3 spot;
    float hh(vec2 p){vec3 u=fract(p.xyx*.1031);u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
    float ns(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hh(p),hh(p+vec2(1.,0.)),f.x),mix(hh(p+vec2(0.,1.)),hh(p+1.),f.x),f.y);}
    ` +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    vec2 pos=spot.xz;
    float damage=ns(pos*vec2(.5,.28))*.45+ns(pos*.18)*.28+ns(pos*1.42)*.2+ns(pos*5.6)*.07;
    float wet=smoothstep(.39,.63,damage);
    roughnessFactor=mix(.78,.21,wet);
    diffuseColor.rgb*=mix(1.14,.63,wet);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(useMirror>.5 && spot.y<.045){
      vec4 sc=puddleVP*vec4(spot,1.);
      vec2 st=.5+.5*sc.xy/sc.w;
      vec2 jitter=texture2D(normalMap,vNormalMapUv).rg-.5;
      st+=jitter*.017+vec2(ns(pos*16.),ns(pos*23.))*.003-.0015;
      vec3 re=texture2D(puddleMirror,clamp(st,.001,.999)).rgb;
      float glint=pow(1.-max(0.,dot(vec3(0.,1.,0.),normalize(cameraPosition-spot))),3.);
      outgoingLight=mix(outgoingLight,min(re,vec3(4.)),(.017+.42*wet)*(.08+.92*glint));
    }
    #include <opaque_fragment>`,
        )
  }
}
export function surfaceKit(m, wind) {
  m.bond = scanned('wall', 1.52, 0.83, 0.86, [1.08, 1.04, 1.03])
  m.pavers = scanned('paver', 1.08, 0.67, 0.75, [1.45, 1.49, 1.56])
  m.tile = scanned('border', 0.81, 0.8, 0.74, [1.6, 1.75, 1.8])
  m.road = scanned('road', 1, 0.8, 0.49, [0.59, 0.62, 0.69])
  m.grass = scanned('turf', 0.53, 0.91, 0.64, [1.21, 1.96, 0.92])
  m.bark = scanned('bark', 1, 0.91, 1.4, [1.6, 1.63, 1.64])
  // Derive tint from the old dyed materials, never multiply two dark albedos.
  for (const id of ['bond', 'grass', 'tile', 'road', 'bark', 'pavers']) {
    const mat = m[id]
    if (id === 'pavers' || id === 'road') wetStone(mat, id === 'road')
    const old = mat.onBeforeCompile
    const code =
      id === 'bond'
        ? 'diffuseColor.rgb*=mix(vec3(.85),vec3(.46)+vColor.rgb*3.6,.54);'
        : id === 'grass'
          ? 'diffuseColor.rgb*=mix(vec3(.84),vColor.rgb*2.1,.56);'
          : id === 'tile'
            ? 'diffuseColor.rgb*=mix(vec3(.8),vColor.rgb,.55);'
            : id === 'pavers'
              ? 'diffuseColor.rgb*=mix(vec3(.9),vColor.rgb,.4);'
              : ''
    mat.onBeforeCompile = (s, r) => {
      old(s, r)
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', code)
    }
    mat.customProgramCacheKey = () => id
  }
  m.plaster = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 })
  m.copper = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.67,
    roughness: 0.26,
    envMapIntensity: 1.9,
  })
  m.glow = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(5, 3.45, 2.22) })
  m.steel = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.36,
    roughness: 0.48,
    envMapIntensity: 1.6,
  })
  m.steel.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 metalP;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      metalP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`,
      )
    s.fragmentShader =
      'varying vec3 metalP;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float n=sin(5.6*metalP.x+1.7*metalP.y)*sin(1.51*metalP.z+4.6*metalP.y)+.3*sin(metalP.z*315.);
      diffuseColor.rgb*=.92+n*.12;`,
      )
  }
  m.glass = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.5,
    roughness: 0.124,
    envMapIntensity: 1.65,
  })
  for (const [id, tex] of [
    ['spray', 'spray'],
    ['shoot', 'leaves'],
  ]) {
    const leaf = (m[id] = new T.MeshLambertMaterial({
      map: surfaces[tex + '-diff'] || null,
      alphaMap: surfaces[tex + '-alpha'] || null,
      side: T.DoubleSide,
      vertexColors: true,
      alphaTest: 0.44,
    }))
    leaf.color.setRGB(1.68, 1.49, 1.53)
    leaf.onBeforeCompile = (s) => {
      s.uniforms.season = wind
      s.vertexShader =
        'uniform float season;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      vec3 center=instanceMatrix[3].xyz;
      transformed.y+=.016*sin(season*1.45+center.z*2.+center.x)*uv.x;
      transformed.x+=.024*sin(season*1.12+center.x+center.z*.31)*uv.y;`,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight+=diffuseColor.rgb*vec3(.38,.36,.21);
      #include <opaque_fragment>`,
      )
    }
  }
}

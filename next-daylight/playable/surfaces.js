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
export const weather = { time: { value: 0 }, night: { value: 0 }, foreign: { value: 0 } }

// Seamless 3D spherical-direction atmospheric scattering + drifting cloud deck.
// Eliminates equirectangular panel seams and flat grey horizon halves.
export function makeSky(mode = 'inland') {
  const isNight = mode === 'night' ? 1 : 0
  const isCoast = mode === 'coast' ? 1 : 0
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      isNight: { value: isNight },
      isCoast: { value: isCoast },
      sunDir: {
        value: new T.Vector3(
          isCoast ? 0.53 : isNight ? -0.45 : -0.36,
          isCoast ? 0.24 : isNight ? 0.34 : 0.21,
          isCoast ? -0.82 : isNight ? -0.82 : -0.91,
        ).normalize(),
      },
    },
    vertexShader: `
    varying vec3 vDir;
    void main(){
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
    fragmentShader: `
    uniform float time, isNight, isCoast;
    uniform vec3 sunDir;
    varying vec3 vDir;
    float hash3(vec3 p){
      p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise3(vec3 x){
      vec3 i = floor(x), f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
            mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
            mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
        f.z);
    }
    float fbm(vec3 p){
      float v = 0.0, a = 0.52;
      for(int i = 0; i < 5; i++){
        v += a * noise3(p);
        p = p * 2.04 + vec3(13.1, 7.7, 5.3);
        a *= 0.48;
      }
      return v;
    }
    void main(){
      vec3 d = normalize(vDir);
      float elev = d.y;
      float up = clamp(elev, 0.0, 1.0);
      vec3 zNight = vec3(0.055, 0.088, 0.165);
      vec3 hNight = vec3(0.24, 0.30, 0.37);
      vec3 zCoast = vec3(0.14, 0.33, 0.54);
      vec3 hCoast = vec3(0.86, 0.77, 0.64);
      vec3 zInland = vec3(0.20, 0.31, 0.44);
      vec3 hInland = vec3(0.75, 0.67, 0.62);
      vec3 zenith = mix(mix(zInland, zCoast, isCoast), zNight, isNight);
      vec3 horizon = mix(mix(hInland, hCoast, isCoast), hNight, isNight);
      vec3 col = mix(horizon, zenith, pow(up, 0.52));

      float mu = max(0.0, dot(d, sunDir));
      // Warm Mie scattering / cool moonlight halo
      vec3 glowCol = mix(mix(vec3(1.0, 0.72, 0.48), vec3(1.0, 0.86, 0.64), isCoast), vec3(0.55, 0.72, 0.96), isNight);
      col += glowCol * (pow(mu, 6.0) * mix(0.24, 0.14, isNight) + pow(mu, 48.0) * mix(0.55, 0.28, isNight));
      // Crisp disk for sun or veiled moon
      float disk = smoothstep(isNight > 0.5 ? 0.9988 : 0.9983, isNight > 0.5 ? 0.9994 : 0.9991, mu);
      col += glowCol * disk * mix(1.35, 0.95, isNight) * smoothstep(-0.02, 0.06, elev);

      // Subtle pinpoint stars visible in clear patches at night
      if(isNight > 0.5 && elev > 0.06){
        vec3 sp = floor(d * 290.0);
        float star = pow(max(0.0, hash3(sp) - 0.9945) / 0.0055, 2.5);
        float twinkle = 0.72 + 0.28 * sin(time * 2.2 + hash3(sp + 7.1) * 40.0);
        col += vec3(0.76, 0.86, 1.0) * star * twinkle * smoothstep(0.06, 0.28, elev);
      }

      // Drifting 3D volumetric-style clouds in seamless spherical coordinates
      if(elev > -0.02){
        float h = max(elev + 0.16, 0.16);
        vec3 cp = vec3(d.x / h, 0.0, d.z / h) * 0.58 + vec3(time * 0.0085, 0.0, time * 0.0042);
        vec3 c3 = vec3(d.x, elev * 2.4, d.z) * 2.45 + vec3(time * 0.011, 0.0, -time * 0.006);
        float n1 = fbm(mix(c3, cp, 0.42));
        float n2 = fbm(c3 * 1.9 + vec3(4.2, 0.0, -3.1));
        float density = smoothstep(mix(0.42, 0.36, isNight), mix(0.78, 0.72, isNight), n1 * 0.74 + n2 * 0.26);
        float edge = smoothstep(0.0, 0.14, elev);
        vec3 shadowCol = mix(mix(vec3(0.32, 0.36, 0.44), vec3(0.48, 0.50, 0.56), isCoast), vec3(0.08, 0.11, 0.18), isNight);
        vec3 litCol = mix(mix(vec3(0.95, 0.82, 0.72), vec3(1.0, 0.94, 0.85), isCoast), vec3(0.38, 0.46, 0.58), isNight);
        float rim = smoothstep(0.34, 0.76, n2) * 0.55 + pow(mu, 4.0) * 0.6;
        vec3 cloudCol = mix(shadowCol, litCol, clamp(0.28 + rim, 0.0, 1.0));
        col = mix(col, cloudCol, density * edge * mix(0.82, 0.92, isNight));
      }

      // Soft horizon ridge silhouette + atmospheric ground haze (no flat gray edge)
      float ridgeA = 0.016 + 0.018 * noise3(vec3(d.x * 7.5, 0.3, d.z * 7.5));
      float ridgeB = 0.008 + 0.011 * noise3(vec3(d.x * 16.0 + 9.0, 1.2, d.z * 16.0));
      float band = smoothstep(ridgeA, ridgeA - 0.012, elev);
      vec3 farHill = mix(mix(vec3(0.33, 0.35, 0.39), vec3(0.46, 0.46, 0.47), isCoast), vec3(0.11, 0.15, 0.20), isNight);
      vec3 nearHill = farHill * 0.72;
      col = mix(col, farHill, band * 0.65);
      col = mix(col, nearHill, smoothstep(ridgeB, ridgeB - 0.01, elev) * 0.82);

      // Blend cleanly into lower atmosphere so reflections/water stay rich
      float lower = smoothstep(0.02, -0.22, elev);
      vec3 groundFog = mix(mix(vec3(0.42, 0.43, 0.44), vec3(0.55, 0.52, 0.48), isCoast), vec3(0.19, 0.24, 0.30), isNight);
      col = mix(col, groundFog, lower);
      col = mix(col, horizon * 0.98, smoothstep(0.08, 0.0, abs(elev)) * 0.28);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
  })
}

export function makeWater() {
  return new T.ShaderMaterial({
    uniforms: {
      picture: mirror.map,
      projection: mirror.vp,
      reflectionsOn: mirror.enabled,
      time: { value: 0 },
      sky: { value: surfaces.sky },
      sunDir: { value: new T.Vector3(0.53, 0.24, -0.82).normalize() },
      fogCol: { value: new T.Color('#c8b69e') },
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
    uniform vec3 sunDir, fogCol;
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
      return noise(p*vec2(1.2,4.4)+time*vec2(.72,.52))*.46+
             noise(p*vec2(2.8,9.5)-time*vec2(.86,.39))*.28+
             noise(p*vec2(5.1,15.8)+time*vec2(.47,-.95))*.17+
             noise(p*vec2(9.2,24.1)-time*vec2(.32,.66))*.09;
    }
    void main(){
      vec2 p=surface.xz;
      vec2 q=p+vec2(sin(p.y*.38+time*.25),sin(p.x*.64-time*.19))*.14;
      float a=swell(q);
      vec3 n=normalize(vec3((swell(q+.035*vec2(1.,0.))-a)*.88,1.,(swell(q+.04*vec2(0.,1.))-a)*.78));
      vec3 eye=normalize(cameraPosition-surface);
      vec3 ray=reflect(-eye,n);
      vec4 at=projection*vec4(surface,1.);
      vec2 coord=at.xy/at.w*.5+.5+n.xz*.21;
      vec3 skyRef=mix(vec3(.24,.39,.56),vec3(.88,.80,.66),pow(1.-max(0.,ray.y),2.6));
      vec3 reflection=reflectionsOn>.5?mix(skyRef,texture2D(picture,clamp(coord,.002,.998)).rgb,.76):skyRef;
      float fres=0.08+0.88*pow(1.-max(0.,dot(n,eye)),3.2);
      vec3 deepCol=mix(vec3(.018,.078,.102),vec3(.036,.155,.168),a);
      vec3 color=mix(deepCol,reflection,fres);
      // Sun glitter path + crisp micro-sparkles
      float spec=pow(max(0.,dot(ray,sunDir)),260.);
      float sparkle=pow(max(0.,dot(ray,sunDir)),58.)*smoothstep(.58,.86,noise(p*3.8+time*vec2(1.4,-.9)));
      color+=vec3(4.2,3.1,1.65)*(spec*1.25+sparkle*.95);
      // Subtle seawall whitewater edge foam near x=30..33 (harbor) or coastal edge
      float distFog=smoothstep(55.,175.,distance(cameraPosition,surface));
      gl_FragColor=vec4(mix(color,fogCol,distFog),1.);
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
    s.uniforms.wetTime = weather.time
    s.uniforms.wetNight = weather.night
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
    uniform float useMirror, wetTime, wetNight;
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
    float damage=ns(pos*vec2(.44,.25))*.44+ns(pos*.16)*.28+ns(pos*1.38)*.20+ns(pos*5.4)*.08;
    float wet=smoothstep(mix(.38,.31,wetNight),mix(.63,.56,wetNight),damage);
    roughnessFactor=mix(.82,mix(.19,.10,wetNight),wet);
    diffuseColor.rgb*=mix(1.13,.56,wet);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(useMirror>.5 && spot.y<.045){
      vec4 sc=puddleVP*vec4(spot,1.);
      vec2 st=.5+.5*sc.xy/sc.w;
      vec2 jitter=texture2D(normalMap,vNormalMapUv).rg-.5;
      float ripple=0.;
      if(wetNight>.5 && wet>.25){
        vec2 cell=floor(pos*1.65);
        vec2 loc=fract(pos*1.65)-.5;
        float ph=fract(wetTime*.95+hh(cell)*6.17);
        float d=length(loc);
        ripple=sin((d-ph*.58)*48.)*exp(-abs(d-ph*.58)*16.)*(1.-ph)*wet;
      }
      st+=jitter*.015+vec2(ns(pos*16.),ns(pos*23.))*.0028-.0014+vec2(ripple*.009,-ripple*.007);
      vec3 re=texture2D(puddleMirror,clamp(st,.001,.999)).rgb;
      float glint=pow(1.-max(0.,dot(vec3(0.,1.,0.),normalize(cameraPosition-spot))),2.65);
      float reflStrength=(.028+mix(.44,.58,wetNight)*wet)*(.14+.86*glint);
      outgoingLight=mix(outgoingLight,min(re,vec3(4.5)),reflStrength);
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

// The fastback faces local +Z.
// Combine fixed pieces by finish so detail costs vertices, not one draw per rivet.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  sides = [-1, 1]
const finish = (color, roughness = 0.49, metalness = 0.08, reflect = 1) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: reflect })
const chromed = finish(0xd9d7c8, 0.25, 0.82, 2.36)
const black = finish(0x14191d, 0.74, 0.1)
const trim = finish(0x283036, 0.29, 0.52, 2)
const tire = finish(0x161617, 0.91)
const white = new T.MeshBasicMaterial({ color: new T.Color(3.8, 2.9, 2.05) })

function beamMaterial(color, opacity = 0.22) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { color: { value: new T.Color(color) }, opacity: { value: opacity } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float opacity;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main(){
        float along = 1.0 - vUv.y;
        float fade = smoothstep(0.0, 0.16, along) * pow(max(0.0, 1.0 - along), 1.35);
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 0.9);
        gl_FragColor = vec4(color, opacity * fade * edge);
      }`,
  })
}
function lightPoolMaterial(color, opacity = 0.36) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { color: { value: new T.Color(color) }, opacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float opacity;
      varying vec2 vUv;
      void main(){
        vec2 q = (vUv - vec2(0.5, 0.06)) * vec2(2.0, 1.08);
        float r = length(q);
        float a = smoothstep(1.0, 0.04, r) * smoothstep(0.0, 0.12, vUv.y);
        gl_FragColor = vec4(color, opacity * a);
      }`,
  })
}

function parts(parent) {
  const byMaterial = new Map()
  function set(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed()
    geo.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z),
    )
    if (!byMaterial.has(mat)) byMaterial.set(mat, [])
    byMaterial.get(mat).push(geo)
  }
  const slab = (mat, x, y, z, w, h, d, r = 0, rx, ry, rz) =>
    set(
      r ? new RoundedBoxGeometry(w, h, d, r > 0.08 ? 3 : 1, r) : new T.BoxGeometry(w, h, d),
      mat,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    )
  const drum = (mat, x, y, z, r, h, axis = 0, n = 32) =>
    set(
      new T.CylinderGeometry(r, r, h, n),
      mat,
      x,
      y,
      z,
      axis === 2 ? pi / 2 : 0,
      0,
      axis === 1 ? pi / 2 : 0,
    )
  const ring = (mat, x, y, z, r, t, axis = 0) =>
    set(new T.TorusGeometry(r, t, 6, 36), mat, x, y, z, axis === 0 ? pi / 2 : 0, axis === 1 ? pi / 2 : 0)
  function flush() {
    for (const [mat, list] of byMaterial) {
      const geo = mergeGeometries(list)
      const mesh = new T.Mesh(geo, mat)
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
      parent.add(mesh)
    }
    byMaterial.clear()
  }
  return { set, slab, drum, ring, flush }
}
function decal(canvasWidth, canvasHeight, draw, emissive = 0) {
  if (typeof document === 'undefined') return black
  const cv = document.createElement('canvas')
  cv.width = canvasWidth
  cv.height = canvasHeight
  const c = cv.getContext('2d')
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  draw(c, canvasWidth, canvasHeight)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.41,
    alphaTest: 0.37,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: emissive,
  })
}
function ground(parent, w, d) {
  if (typeof document === 'undefined') return
  const mat = decal(192, 384, (c, w, h) => {
    c.filter = 'blur(11px)'
    c.fillStyle = '#07090d'
    c.fillRect(22, 24, w - 44, h - 48)
  })
  const a = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: mat.map, depthWrite: false, transparent: true, opacity: 0.83 }),
  )
  a.rotation.x = -pi / 2
  a.position.y = 0.047
  parent.add(a)
}
// Meridian fastback. Transverse profiles taper through the hood, fenders,
// passenger glass and rear haunches. Each rim rotates about its own axle.
export function meridian(color, utility) {
  const root = new T.Group(),
    body = finish(color, 0.18, 0.55, 2.05),
    { slab, flush, ring } = parts(root)
  const glassTint = finish(0x16242c, 0.12, 0.54, 3.2)
  function loft(profile, material) {
    const verts = [],
      idx = []
    profile.forEach(([z, w, b, h, r], j) => {
      const points = [
        [-w * 0.84, b],
        [-w, b + 0.085],
        [-w, h - 0.108],
        [-w * r, h - 0.021],
        [-w * r * 0.84, h],
        [0, h + 0.022],
        [w * r * 0.84, h],
        [w * r, h - 0.021],
        [w, h - 0.108],
        [w, b + 0.085],
        [w * 0.84, b],
      ]
      for (let [x, y] of points) verts.push(x, y, z)
      if (j)
        for (let i = 0; i < 11; i++) {
          let a = (j - 1) * 11 + i,
            b = (j - 1) * 11 + ((i + 1) % 11)
          idx.push(a, a + 11, b, b, a + 11, b + 11)
        }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    material.side = T.DoubleSide
    const m = new T.Mesh(g, material)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
  loft(
    [
      [-2.26, 0.831, 0.43, 0.823, 0.9],
      [-2.11, 0.925, 0.34, 0.943, 0.84],
      [-1.47, 0.967, 0.285, 1.007, 0.89],
      [-1, 0.956, 0.273, 0.979, 0.86],
      [0.6, 0.926, 0.25, 0.968, 0.85],
      [1.42, 0.962, 0.266, 0.938, 0.84],
      [2.04, 0.909, 0.33, 0.804, 0.92],
      [2.27, 0.78, 0.43, 0.71, 0.85],
    ],
    body,
  )
  loft(
    [
      [-1.71, 0.749, 0.91, 0.98, 0.91],
      [-0.829, 0.841, 0.89, 1.392, 0.8],
      [-0.41, 0.848, 0.912, 1.464, 0.82],
      [0.32, 0.843, 0.909, 1.45, 0.82],
      [1.23, 0.778, 0.885, 0.96, 0.9],
    ],
    glassTint,
  )
  slab(body, 0, 1.45, -0.119, 1.396, 0.061, 1.048, 0.03)
  slab(body, 0, 0.635, -2.24, 1.721, 0.479, 0.144, 0.067)
  slab(trim, 0, 0.419, -2.246, 1.675, 0.177, 0.17, 0.071)
  slab(black, 0, 0.824, -2.266, 1.597, 0.132, 0.119, 0.034)
  slab(body, 0, 0.941, -2.099, 1.769, 0.078, 0.21, 0.032)
  slab(trim, 0, 0.559, 2.26, 1.56, 0.292, 0.101, 0.05)
  // Rear window frame trim, defroster glass strip, center brake lamp & dual chrome exhausts
  slab(trim, 0, 1.24, -1.24, 1.38, 0.05, 0.05, 0.015)
  slab(finish(0xee2412, 0.2, 0.1), 0, 1.39, -0.89, 0.34, 0.028, 0.04, 0.008)
  const chmsl = new T.Mesh(
    new T.BoxGeometry(0.32, 0.024, 0.02),
    new T.MeshBasicMaterial({ color: new T.Color(1.4, 0.08, 0.04) }),
  )
  chmsl.position.set(0, 1.39, -0.915)
  root.add(chmsl)
  for (const side of sides) {
    slab(chromed, side * 0.48, 0.33, -2.31, 0.095, 0.055, 0.14, 0.018)
    slab(finish(0xc62415, 0.25, 0.25), side * 0.72, 0.42, -2.315, 0.18, 0.034, 0.024, 0.006)
  }
  ground(root, 2.81, 5.36)
  const hubs = []
  const pivots = []
  for (let s of sides) {
    slab(black, s * 0.838, 1.174, -0.216, 0.045, 0.519, 0.104, 0.017, 0, 0, s * 0.25)
    slab(chromed, s * 0.857, 0.984, -0.247, 0.023, 0.028, 2.53)
    slab(body, s * 0.956, 1.064, 0.804, 0.295, 0.112, 0.252, 0.047)
    slab(trim, s * 0.936, 0.316, 0, 0.06, 0.096, 1.96)
    slab(chromed, s * 0.86, 0.415, -2.29, 0.214, 0.083, 0.15, 0.039)
    slab(white, s * 0.578, 0.717, 2.209, 0.44, 0.088, 0.13, 0.035)
    for (let k = 0; k < 4; k++) slab(trim, s * 0.447, 0.471 + k * 0.052, 2.321, 0.52, 0.019, 0.035)
    for (let z of [-1.462, 1.417]) {
      ring(black, s * 0.935, 0.391, z, 0.385, 0.042, 1)
      const steerPivot = new T.Group()
      steerPivot.position.set(0.9 * s, 0.378, z)
      root.add(steerPivot)
      if (z > 0) pivots.push(steerPivot)
      const h = new T.Group(),
        p = parts(h)
      steerPivot.add(h)
      p.drum(tire, 0, 0, 0, 0.373, 0.225, 1)
      p.drum(trim, s * 0.113, 0, 0, 0.261, 0.021, 1)
      p.ring(chromed, s * 0.126, 0, 0, 0.236, 0.012, 1)
      p.drum(chromed, s * 0.137, 0, 0, 0.061, 0.028, 1)
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5
        p.slab(chromed, s * 0.126, 0.133 * Math.cos(a), 0.133 * Math.sin(a), 0.023, 0.203, 0.022, 0, a)
      }
      p.flush()
      hubs.push(h)
    }
  }
  flush()
  // Optional volumetric headlight cones & rear brake puddle wash (toggled by highway/night scenes)
  const lightsGroup = new T.Group()
  lightsGroup.visible = false
  root.add(lightsGroup)
  const coneGeo = new T.ConeGeometry(2.75, 16.5, 18, 1, true)
  coneGeo.translate(0, -8.25, 0)
  coneGeo.rotateX(-pi / 2)
  const coneMat = beamMaterial(0xffe9c2, 0.24)
  const poolMat = lightPoolMaterial(0xffe1b4, 0.52)
  for (const s of sides) {
    const beam = new T.Mesh(coneGeo, coneMat)
    beam.position.set(s * 0.58, 0.72, 2.3)
    beam.rotation.x = 0.055
    lightsGroup.add(beam)
  }
  // Keep ground-projected light pools in a yaw-only group so pitch/roll never clip them into the road.
  const groundPools = new T.Group()
  // rotateX(-pi/2) faces +Y up; rotateY(pi) places uv.y=0 at the bumper end fading toward +Z.
  const roadPool = new T.Mesh(new T.PlaneGeometry(6.8, 22).rotateX(-pi / 2).rotateY(pi), poolMat)
  roadPool.position.set(0, 0.055, 13.0)
  roadPool.visible = false
  const tailWashMat = lightPoolMaterial(0xff2a14, 0.34)
  const tailWash = new T.Mesh(new T.PlaneGeometry(3.4, 4.2).rotateX(-pi / 2), tailWashMat)
  tailWash.position.set(0, 0.056, -4.1)
  tailWash.visible = false
  groundPools.add(roadPool, tailWash)
  root.add(groundPools)
  root.userData.groundPools = groundPools
  root.userData.setLights = (beamOn, beamPower = 1, brakeOn = false) => {
    lightsGroup.visible = !!beamOn
    roadPool.visible = !!beamOn
    tailWash.visible = !!beamOn || !!brakeOn
    coneMat.uniforms.opacity.value = 0.22 * beamPower
    poolMat.uniforms.opacity.value = 0.44 * beamPower
    tailWashMat.uniforms.opacity.value = brakeOn ? 0.68 : 0.28
    chmsl.material.color.setRGB(brakeOn ? 4.8 : 1.35, brakeOn ? 0.24 : 0.07, brakeOn ? 0.1 : 0.03)
  }
  root.userData.roll = (d, steer = 0) => {
    for (let h of hubs) h.rotation.x = d / 0.37
    for (let pv of pivots) pv.rotation.y = -steer * 0.38
  }
  return root
}

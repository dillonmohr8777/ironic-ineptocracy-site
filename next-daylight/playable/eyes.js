import * as T from 'three'

// Inner eyelid loop on the common MakeHuman topology, from nasal corner to temple.
// Only the exposed curved caps are drawn. The socket walls hide the rest of each globe.
const upper = [4227, 4225, 4226, 4231, 4233, 4221, 4214, 4215, 4220, 4219, 4218, 4217, 4216, 4239]
const lower = [4238, 4237, 4241, 4228, 4236, 4235, 4234, 4232, 4230, 4229, 4240, 4224, 4223, 4222]
const lash = [2236, 2233, 2230, 2177, 2176, 2182, 2185, 2188, 2191]
const ring = upper.concat(lower)
export function eyes(head, face, wear) {
  const vertices = [], shut = [], uv = [], indices = [], normals = []
  const pos = face.attributes.position
  const blink = face.morphAttributes.position[0]
  for (const sign of [-1, 1]) {
    const at = (i) => sign === 1 ? i : i - (i >= 4214 ? 2066 : 2176)
    const read = (a, i) => new T.Vector3().fromBufferAttribute(a, at(i))
    const middle = read(pos, 4214).lerp(read(pos, 4232), 0.5)
    middle.z += 0.0015
    const center = vertices.length / 3
    const put = (p, d, shade) => {
      vertices.push(...p.toArray())
      // Shade as a continuous sphere, independent of the moving aperture triangulation.
      const n = new T.Vector3(p.x - middle.x + sign * 0.0034, p.y - middle.y, 0.015).normalize()
      normals.push(...n.multiplyScalar(-sign).toArray())
      shut.push(...d.toArray())
      uv.push(middle.x, middle.y, shade)
    }
    const down = read(blink, 4214).multiplyScalar(0.5)
    down.z -= 0.002
    put(middle, down, 1)
    for (let row = 1; row <= 4; row++) {
      const f = row / 4
      for (const [j, id] of ring.entries()) {
        const p = middle.clone().lerp(read(pos, id), f)
        p.z += 0.003 * f * (1 - f) * Math.min(1, Math.abs(p.x - middle.x) * 200)
        const d = down.clone().lerp(read(blink, id), f)
        d.z -= 0.002 * f * (1 - f)
        put(p, d, 1 - f ** 2 * (j < upper.length ? 0.78 : 0.52))
        const i = center + 1 + (row - 1) * ring.length + j
        const next = j + 1 === ring.length ? i + 1 - ring.length : i + 1
        if (row === 1) indices.push(center, i, next)
        else indices.push(i - ring.length, i, next, next, next - ring.length, i - ring.length)
      }
    }
    // Tapered lash fringe bound to the same upper lid motion, including a full blink.
    for (let j = 1; j < lash.length; j++) {
      const a = lash[j - 1], b = lash[j]
      const root = vertices.length / 3
      for (const id of [a, b]) {
        const v = read(pos, id)
        const shift = read(blink, id)
        put(v, shift, -1)
        put(v.add(new T.Vector3(0, 0.00058, 0.00049)), shift, -1)
      }
      indices.push(root, root + 1, root + 2, root + 2, root + 1, root + 3)
      const count = wear.student ? 4 : 8
      for (let k = 0; k < count; k++) {
        const u = k / count
        const p = read(pos, a).lerp(read(pos, b), u)
        const d = read(blink, a).lerp(read(blink, b), u)
        const l = (wear.woman ? 0.005 : 0.0038) * (0.76 + 0.22 * Math.sin(37 * k + j))
        const i = vertices.length / 3
        put(p, d, -1)
        put(p.clone().add(new T.Vector3(sign * 0.0005, 0.00035, 0)), d, -1)
        put(p.add(new T.Vector3(sign * l * (j - 2) * 0.11, 0.51 * l, l)), d, -1)
        indices.push(i, i + 1, i + 2)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('orbit', new T.Float32BufferAttribute(uv, 3))
  g.setIndex(indices)
  g.morphTargetsRelative = true
  g.morphAttributes.position = [new T.Float32BufferAttribute(shut, 3)]
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  const focus = new T.Vector2()
  const mat = new T.MeshStandardMaterial({ roughness: 0.48, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.focus = { value: focus }
    s.uniforms.iris = { value: new T.Color(wear.seed === 17 ? 0x605b3b : 0x382218) }
    s.vertexShader = 'attribute vec3 orbit; varying vec3 pupil;\n' + s.vertexShader.replace(
      '#include <morphtarget_vertex>',
      '#include <morphtarget_vertex>\n pupil=vec3((transformed.xy-orbit.xy)*1000.,orbit.z);',
    )
    s.fragmentShader = 'uniform vec2 focus; uniform vec3 iris; varying vec3 pupil;\n' + s.fragmentShader.replace(
      '#include <color_fragment>', `
      vec2 p=pupil.xy-focus;
      float r=length(p);
      float fibre=sin(atan(p.y,p.x)*43.+sin(r*3.));
      vec3 brown=iris*(.94+.14*fibre-.068*p.y);
      vec3 dark=vec3(.005,.003,.003);
      vec3 ring=mix(dark,brown,smoothstep(2.35,2.9,r)*(1.-smoothstep(4.6,5.9,r)));
      vec3 eye=mix(ring,vec3(.50,.454,.40),smoothstep(5.85,6.45,r));
      float glint=1.-smoothstep(.30,1.12,length(p-vec2(-1.9,1.7)));
      eye*=1.+.16*fibre*(1.-smoothstep(4.5,6.,r));
      eye*=1.-.25*smoothstep(8.,14.,abs(pupil.x));
      diffuseColor.rgb=pupil.z<0.?dark:eye*pupil.z*(.90-.29*smoothstep(-.5,3.5,pupil.y));
      `,
    )
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
      // Preserve a moist, readable catchlight at dusk without blowing out the cornea.
      outgoingLight = outgoingLight/(1.+outgoingLight*1.45);
      if (pupil.z>0.) outgoingLight+=eye*.085*pupil.z+vec3(.76,.84,.94)*glint;
      #include <opaque_fragment>
    `)
  }
  const pair = new T.Mesh(g, mat)
  pair.receiveShadow = true
  head.add(pair)
  return (time, amount, look) => {
    pair.morphTargetInfluences[0] = amount
    const glance = Math.tanh(8*Math.sin(time*1.62)) * .37
    focus.set(look * 2.25 + glance + .13 * Math.sin(time * 2.14), .03 + .2 * Math.sin(time * 1.34))
  }
}

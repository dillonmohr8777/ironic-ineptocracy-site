import * as T from 'three'

// A single dynamic batch of soft footprints and joint projections. On phones
// this runs even with shadow maps disabled. No additional scene render required.
export function contacts(scene, people, foreign, night, inside) {
  const geom = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite:false,
    vertexShader:`
      varying vec2 p;
      varying float amount;
      void main() {
        p = uv * 2. - 1.;
        amount = instanceColor.r;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float amount;
      void main(){
        float d = dot(p,p);
        gl_FragColor=vec4(.017,.015,.018,amount*(1.-smoothstep(.06,1.,d)));
      }`,
  })
  const batch=new T.InstancedMesh(geom,mat,people.length*12)
  batch.frustumCulled=false
  batch.renderOrder=2
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(batch)
  const atom = new T.Object3D(), color = new T.Color(), pt = new T.Vector3()
  batch.setColorAt(0, color)
  let n=0
  const spot=(x,z,w,h,angle,depth)=>{
    atom.position.set(x,.059,z)
    atom.rotation.y=angle
    atom.scale.set(w,1,h)
    atom.updateMatrix()
    batch.setMatrixAt(n,atom.matrix)
    batch.setColorAt(n++,color.setRGB(depth,0,0))
  }
  const sx=inside?.25:(foreign&&!night?-1:1)*(night?.55:1.14)
  const sz=inside?.22:night?.74:1.4
  const opacity=inside?.105:night?.11:.25
  function segment(a,b,width,strength){
    const p=a.matrixWorld.elements,q=b.matrixWorld.elements
    const x=p[12]+sx*p[13], z=p[14]+sz*p[13]
    const dx=q[12]+sx*q[13]-x, dz=q[14]+sz*q[13]-z
    spot(x+dx*.5,z+dz*.5,width,Math.hypot(dx,dz)*1.22+width,Math.atan2(dx,dz),strength)
  }
  return function update(){
    n=0
    for(const actor of people) {
      const {root,head,hip,limbs}=actor
      if(!root.visible)continue
      root.updateMatrixWorld(true)
      const {x,z}=root.position
      spot(x,z,1.25,.92,root.rotation.y,.33)
      segment(hip,head,.83,opacity)
      pt.setFromMatrixPosition(head.matrixWorld)
      spot(pt.x+sx*(pt.y+.12),pt.z+sz*(pt.y+.12),.56,.64,0,opacity*.92)
      for (const {foot,shin,upper,wrist} of limbs) {
        pt.set(0,-.058,.051).applyMatrix4(foot.matrixWorld)
        const weight=Math.min(1,Math.max(.01,1-(pt.y-.07)*3.35))
        spot(pt.x,pt.z,.38,.54,root.rotation.y,.61*weight)
        segment(foot,shin,.32,opacity*1.13)
        segment(shin,hip,.43,opacity)
        segment(upper,wrist,.32,opacity*.66)
      }
    }
    batch.count=n
    batch.instanceMatrix.needsUpdate=true
    if(batch.instanceColor)batch.instanceColor.needsUpdate=true
  }
}

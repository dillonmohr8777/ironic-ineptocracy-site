import * as T from 'three';
import fit from './darnell-fit.json';

// Coordinates refer only to the illustrated character plate, 896 x 1200.
// A sparse fit of the head, extended through the hairline, neck and coat.
const W=896,H=1200,U=.005,lim=(x,a,b)=>Math.max(a,Math.min(x,b));
const pins=fit.slice(0,468).filter(([x,y,z])=>z<158&&x>185&&x<681);
pins.push([354,75,80],[501,100,75],[540,204,3],[377,177,-12],[290,204,36],[210,240,120],[680,165,174],[730,306,162],[747,475,155],[701,544,138],[738,610,159],[674,697,152],[609,787,135],[440,923,129],[513,886,111],[353,888,90],[440,1172,120],[510,1100,150],[254,918,196],[199,762,199],[148,970,134],[38,1120,74],[798,964,42],[879,1103,30],[629,979,71],[684,821,108],[702,1115,3]);
function depth(x,y){
 let sum=0,w=0;
 for(const [a,b,d] of pins){
   const d2=(x-a)**2+(y-b)**2+610;
   const f=1/(d2*d2);w+=f;sum+=f*d;
 }
 return (10-sum/w)*U*.78
}
function position(x,y,z=0){
 const h=depth(x,y)+z, projection=1-h/10;
 return new T.Vector3((x-W/2)*U*projection,(H/2-y)*U*projection,h)
}
function cutout(){
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
 c.width=W;c.height=H;const g=c.getContext('2d');
 const curve=new Path2D('M0 1200 V1037 Q49 987 116 954 L158 882 L218 785 L224 712 Q198 600 191 567 L160 562 Q145 532 138 455 L190 442 L194 371 Q151 304 192 208 Q227 127 306 102 Q422 28 521 61 Q677 80 710 174 Q758 250 740 350 L727 449 Q760 467 735 544 L707 598 L701 648 L678 671 Q737 697 740 766 L780 810 L896 860 V1200 Z');
 g.fillStyle='white';g.filter='blur(4px)';g.fill(curve);
 // Hair breaks the silhouette in small groups of tightly curled strands.
 g.filter='blur(1px)';
 for(let i=0;i<750;i++){
  const a=(i*.61803398875%1)*3.39-.12;
  const x=465+Math.cos(a)*(278+6*Math.sin(i*76.3)),y=318-Math.sin(a)*(257+Math.cos(i*193)*10);
  g.globalAlpha=.18+.26*Math.abs(Math.cos(i*41));
  g.beginPath();g.arc(x,y,1.3+(i%11),0,6.284);g.fill();
 }
 const m=new T.CanvasTexture(c);m.minFilter=T.LinearFilter;m.generateMipmaps=false;return m;
}
const vert=`
varying vec2 v; varying vec3 n; varying vec3 eye;
uniform float breath;
void main(){
 v=uv; vec3 q=position;
 q.y+=breath*.022*(1.-smoothstep(.09,.47,v.y));
 q.z+=breath*.044*(1.-smoothstep(.24,.5,v.y));
 n=normalize(normalMatrix*normal);
 vec4 mv=modelViewMatrix*vec4(q,1.);
 eye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;
}`;
const frag=`
varying vec2 v; varying vec3 n; varying vec3 eye;
uniform sampler2D photo,matte;
uniform float t,face,day,unweave;
uniform vec2 cursor;
float hash(vec2 p){return fract(sin(dot(p,vec2(45.768,32.414)))*47127.17);}
void main(){
 vec2 pixel=vec2(v.x,1.-v.y)*vec2(896.,1200.);
 float a=texture2D(matte,v).a;
 a*=smoothstep(.0,.157,v.y)*smoothstep(.0,.13,min(v.x,1.-v.x));
 if(a<.003)discard;
 vec3 rgb=texture2D(photo,v).rgb;
 vec3 N=normalize(n);
 float noise=hash(floor(pixel*1.25));
 float luma=dot(rgb,vec3(.225,.68,.095));
 vec3 key=normalize(vec3(-.7+.68*cursor.x,.45+.22*cursor.y,.9));
 float soft=max(dot(N,key),0.);
 float edge=1.-smoothstep(.09,.85,dot(eye,N));
 vec3 c=mix(vec3(luma),rgb,.87)*vec3(1.05,1.015,1.);
 c*=.82+.27*soft+.09*sin(v.x*5.+t*.38)+.17*day;
 c+=pow(soft,10.)*vec3(.08,.045,.028)*luma;
 c+=vec3(.155,.156,.18)*smoothstep(.44,.95,v.x)*(.025+.22*edge+.32*luma);
 c+=vec3(1.,.17,.045)*pow(max(0.,.69-v.x),3.)*(.04+.44*edge+.69*luma);
 float rim=max(0.,a-texture2D(matte,v+vec2(.011,.009)).a);
 c+=vec3(.61,.39,.25)*rim*(.018+.12*luma);
 float cut=1.28-v.x*.6-v.y*.34+.068*sin(19.*v.y+4.*v.x+t*.25)+.04*noise;
 float d=cut-1.42*unweave;
 float line=pow(.5+.5*cos(448.*v.y+9.*sin(9.*v.x+t*.44)),12.);
 c+=vec3(.98,.63,.23)*(1.-smoothstep(.0,.13,abs(d)))*(.21+line);
 c+=vec3(noise-.5)*.003;
 gl_FragColor=vec4(max(c,0.),a*face*smoothstep(-.035,.032,d));
 #include <colorspace_fragment>
}`;

// Curved eyelid patches slide across the cornea, under the spectacle lens.
// Texture samples come from the skin immediately above each eye.
function lid(group,photo,inds){
 const [l,u,m,r,k,b]=inds.map(i=>fit[i]),verts=[],uv=[],idx=[],steps=24;
 const mat=new T.ShaderMaterial({uniforms:{shade:{value:l[0]<300?.34:.53},power:{value:0},tex:{value:photo}},side:T.DoubleSide,transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform sampler2D tex;uniform float shade,power;
 void main(){
  float s=sin(3.141593*v.x);
  vec3 skin=texture2D(tex,vec2(.47+v.x*.064,.70-v.y*.017)).rgb;
  vec3 tone=mix(skin,vec3(.183,.111,.079),.28)*shade*(.42+.6*s)*(.63+.37*sin(v.y*3.14));
  tone*=mix(1.,.09,smoothstep(.65,.95,v.y));
  gl_FragColor=vec4(tone,power*smoothstep(0.,.08,s));
  #include <colorspace_fragment>
 }`});
 for(let i=0;i<=steps;i++){
  const f=i/steps,s=Math.sin(Math.PI*f),x=l[0]+(r[0]-l[0])*f;
  const y=l[1]+(r[1]-l[1])*f;
  for(let j=0;j<=5;j++){
    verts.push(x,y,s);
    uv.push(f,j/5);
    if(i&&j){const a=i*6+j;idx.push(a-7,a-1,a,a-7,a,a-6)}
  }
 }
 const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(verts,3);
 geo.setAttribute('position',attr);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=4;group.add(mesh);
 return (f,opacity)=>{
  mesh.visible=f>.015&&opacity>.01;if(!mesh.visible)return;
  mat.uniforms.power.value=opacity;
  for(let i=0;i<attr.count;i++){
   const [x,y,s]=[verts[i*3],verts[i*3+1],verts[i*3+2]];
   const yy=y-s*(y-m[1]+1.5)+(i%6)/5*f*s*(b[1]-m[1]+4);
   const p=position(x,yy,.022+.018*s);attr.setXYZ(i,p.x,p.y,p.z);
  }
  attr.needsUpdate=true
 }
}
export async function protagonist(low=false){
 const image=await fetch('/images/cast/char-darnell.webp',{credentials:'omit'});
 if(!image.ok)throw Error('Missing Darnell portrait');
 const bitmap=await createImageBitmap(await image.blob(),{imageOrientation:'flipY'});
 const photo=new T.Texture(bitmap);photo.colorSpace=T.SRGBColorSpace;photo.needsUpdate=true;
 const group=new T.Group(),matte=cutout();
 const geo=new T.PlaneGeometry(1,1,low?80:140,low?108:186);
 const p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){
  const q=position(uv.getX(i)*W,(1-uv.getY(i))*H);p.setXYZ(i,q.x,q.y,q.z)
 }
 geo.computeVertexNormals();
 const uniforms={photo:{value:photo},matte:{value:matte},t:{value:0},cursor:{value:new T.Vector2()},day:{value:0},face:{value:1},breath:{value:0},unweave:{value:0}};
 const surface=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false}));
 surface.renderOrder=2;group.add(surface);
 const lids=[lid(group,photo,[33,160,159,133,153,145]),lid(group,photo,[362,385,386,263,373,374])];
 // Lens geometry sits independently in front of the cheek and brow.
 const optics=new T.Group();group.add(optics);
 const highlights=[];
 for(const [cx,cy,rx,ry,angle] of [[242,496,78,74,-.02],[475,490,108,80,-.095]]){
  const lens=new T.CircleGeometry(1,64),p=lens.attributes.position;
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i)*rx,dy=p.getY(i)*ry;
    const q=position(cx+dx,cy+dy+angle*dx,.094);
    p.setXYZ(i,q.x,q.y,depth(cx,cy)+.164-dx*.00032-(dx*dx+dy*dy)*.000007);
  }
  lens.computeVertexNormals();
  const uniform={studioLight:{value:null},sun:{value:0},strength:{value:1}};
  const glass=new T.Mesh(lens,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:uniform,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform sampler2D studioLight;uniform float sun,strength;void main(){
     float u=v.x+.31*v.y+sun;
     float oblique=clamp(1.-length(v-.5)*1.64,0.,1.);
     vec3 reflection=texture2D(studioLight,vec2(oblique,.085)).rgb;
     float soft=exp(-pow(abs(u-.8)*3.,2.))*(.055+.5*reflection.b+.21*reflection.g);
     float stripe=(1.-smoothstep(.01,.04,abs(u-.86)))*.07;
     gl_FragColor=vec4(.73,.9,1.,(soft+stripe)*(1.-smoothstep(.32,.49,length(v-.5)))*strength);
   }`}));
  glass.renderOrder=5;optics.add(glass);highlights.push(uniform);
 }
 const specs=[];
 for(const i of [468,473]){
   const [x,y]=fit[i],spark=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0xffebc9,transparent:true,depthWrite:false}));
   spark.position.copy(position(x+3,y-4,.043));spark.renderOrder=6;optics.add(spark);specs.push(spark)
 }
 return {group,update(t,x,y,day,dissolve=0,opacity=1){
   uniforms.breath.value=Math.sin(t*1.29);uniforms.t.value=t;uniforms.cursor.value.set(x,y);
   uniforms.unweave.value=dissolve;uniforms.face.value=opacity;uniforms.day.value=day?1:0;
   const f=(t+1)%10.69;
   const blink=Math.max(0,1-Math.abs(f-4.41)/.151,1-Math.abs(f-9.91)/.134);
   const level=opacity*(1-lim(dissolve*3,0,1));
   for(const l of lids)l(Math.sin(blink*1.571),level);
   for(const s of specs)s.material.opacity=(1-blink)*level*.67;
   highlights.forEach((h,i)=>{h.sun.value=.16*Math.sin(t*.55+i*.16)+x*.27+.44;h.strength.value=level});
   optics.visible=level>.01
 },close(){bitmap.close();matte.dispose()}}
}

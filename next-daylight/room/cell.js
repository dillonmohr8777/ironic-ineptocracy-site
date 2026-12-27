// One cell of his skin and everything that touches it. All sizes are in radii of
// that cell, so the same model holds from a speck on his cheek to a seat in the DNA.
import * as T from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {sky,dice} from './gel';
import {MARK as M} from './shot.mjs';

const add=(geometry,name,values,size)=>geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),size));
const ball=detail=>{
 const raw=new T.IcosahedronGeometry(1,detail);raw.deleteAttribute('uv');raw.deleteAttribute('normal');
 const g=mergeVertices(raw,1e-4);raw.dispose();g.setAttribute('normal',g.attributes.position.clone());return g;
};
const shared=noise=>({day:{value:0},s:{value:0},tick:{value:0},grainMap:{value:noise}});
const premultiplied={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor};
const spin=`
mat3 spin(vec3 k,float a){
 float c=cos(a),s=sin(a),t=1.-c;
 return mat3(t*k.x*k.x+c,t*k.x*k.y+s*k.z,t*k.x*k.z-s*k.y,t*k.x*k.y-s*k.z,t*k.y*k.y+c,t*k.y*k.z+s*k.x,t*k.x*k.z+s*k.y,t*k.y*k.z-s*k.x,t*k.z*k.z+c);
}`;
// A rounded body pressed against flat walls, one for each neighbour. The same
// expression gives the exact normal, so the facets stay smooth at any size.
const hull=`
void hull(vec3 d,vec4 a,vec4 b,vec4 c,vec4 e,float ease,out float r,out vec3 n){
 float sum=0.;vec3 g=vec3(0.);
 vec2 w[8];w[0]=a.xy;w[1]=a.zw;w[2]=b.xy;w[3]=b.zw;w[4]=c.xy;w[5]=c.zw;w[6]=e.xy;w[7]=e.zw;
 for(int i=0;i<8;i++){
  vec2 u=vec2(cos(w[i].x),sin(w[i].x));float h=w[i].y*ease;
  float q=max(0.,dot(d.xy,u))/h,k=q*q*q*q*q*q;
  sum+=k*q;g.xy+=k*u/h;
 }
 float h=d.z>0.?.64:.52,q=abs(d.z)/h,k=q*q*q;
 sum+=k*q*q*q*q;g.z+=k*q*q*q*sign(d.z)/h;
 r=pow(sum,-1./7.);n=normalize(g);
}`;

// ---------------------------------------------------------------- his skin
function lattice(low){
 const rnd=dice(5113),reach=low?12:19,step=1.93,pts=[[0,0]];
 const rows=Math.ceil((reach+2)/(step*.866));
 for(let j=-rows;j<=rows;j++)for(let i=-rows-2;i<=rows+2;i++){
  const x=(i+(j&1?.5:0))*step,y=j*step*.866;
  if((i||j)&&Math.hypot(x,y)<reach+2)pts.push([x+(rnd()-.5)*.74,y+(rnd()-.5)*.74]);
 }
 // Let crowded cells push apart until their sizes even out.
 for(let pass=0;pass<5;pass++)for(let i=1;i<pts.length;i++){
  let fx=0,fy=0;
  for(let j=0;j<pts.length;j++){
   if(i===j)continue;
   const dx=pts[i][0]-pts[j][0],dy=pts[i][1]-pts[j][1],d=Math.hypot(dx,dy);
   if(d<2.05){fx+=dx/d*(2.05-d)*.22;fy+=dy/d*(2.05-d)*.22}
  }
  pts[i][0]+=fx;pts[i][1]+=fy;
 }
 return pts.map(([x,y],i)=>{
  const near=pts.map(([a,b],k)=>[Math.hypot(a-x,b-y),Math.atan2(b-y,a-x),k]).filter(v=>v[2]!==i&&v[0]<4).sort((a,b)=>a[0]-b[0]).slice(0,8);
  const walls=[];for(let k=0;k<8;k++)walls.push(near[k]?near[k][1]:k,near[k]?near[k][0]*(near[k][2]===0?.466:.5):9);
  // The edge of him travels upward. The cells that hold ours let go last.
  const d=Math.hypot(x,y),holds=i&&d<2.75&&y>.35;
  const leaves=i===0?1e4:holds?M.release+7+8*rnd():847+3.1*y+.35*Math.abs(x)+10*(rnd()-.5);
  return {x,y,d,walls,leaves,holds,spin:rnd(),tone:rnd(),seed:rnd()};
 }).filter(p=>p.d<reach);
}
export function skin(low,noise){
 const cells=lattice(low),group=new T.Group(),u={...shared(noise),open:{value:0},strain:{value:0}};
 const body=ball(low?4:7),g=new T.InstancedBufferGeometry();
 g.index=body.index;g.setAttribute('position',body.attributes.position);
 const rest=cells.slice(1);g.instanceCount=rest.length;
 for(let k=0;k<4;k++)add(g,'wall'+k,rest.flatMap(c=>c.walls.slice(k*4,k*4+4)),4);
 add(g,'seat',rest.flatMap(c=>[c.x,c.y,.20*Math.sin(c.x*.31+1.1)+.16*Math.sin(c.y*.27-c.x*.12)+.16*(c.seed-.5)-.0042*c.d*c.d]),3);
 add(g,'trait',rest.flatMap(c=>[c.leaves,c.spin,c.tone,c.seed]),4);
 const sheet=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,vertexShader:`
 attribute vec4 wall0,wall1,wall2,wall3,trait;attribute vec3 seat;
 uniform float s,tick,strain;
 varying vec3 normalW,eyeW,local,eyeL;varying vec4 kind;varying float gone;
 ${spin}${hull}
 void main(){
  float t=max(0.,s-trait.x)/24.,early=smoothstep(trait.x-26.,trait.x,s);
  float r;vec3 n;hull(position,wall0,wall1,wall2,wall3,1.035-.10*strain-.10*early,r,n);
  float free=smoothstep(0.,.55,t);
  r=mix(r,.86,free);n=normalize(mix(n,position,free));
  mat3 turn=spin(normalize(vec3(trait.y-.5,trait.z-.5,trait.w-.35)),t*(1.4+2.6*trait.w)+early*.10*sin(tick*7.+trait.w*40.));
  vec3 at=seat;
  at.z+=.05*sin(tick*.9+trait.w*6.3)+early*.22;
  at+=vec3((trait.y-.5)*1.7*t,-(.35*t+2.3*t*t),(1.15+trait.w)*t*(1.-.18*t));
  local=position*r;
  vec4 mv=modelViewMatrix*vec4(at+turn*local,1.);
  normalW=normalize(mat3(modelMatrix)*(turn*n));
  eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;
  eyeL=eyeW*turn;kind=trait;gone=t;
  gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform float day,open,tick,strain;uniform sampler2D grainMap;
 varying vec3 normalW,eyeW,local,eyeL;varying vec4 kind;varying float gone;
 ${sky}
 void main(){
  vec3 N=normalize(normalW),V=normalize(eyeW),into=-normalize(eyeL);
  vec3 heart=vec3((kind.y-.5)*.36,(kind.z-.5)*.36,-.05);
  float size=.265+.075*kind.w;
  // Look through the surface to the plane where the fibres run.
  vec2 deep=(local+into*clamp((heart.z-local.z)/min(-.22,into.z),0.,1.6)).xy-heart.xy;
  float far=length(deep),turn=atan(deep.y,deep.x)/6.2831853,lod=max(0.,log2(fwidth(far)*210.));
  float f0=textureLod(grainMap,vec2(turn*2.+kind.y*3.,far*.085+kind.z*5.),lod).b;
  float f1=textureLod(grainMap,vec2(turn*5.+kind.w*3.,far*.14+kind.y*7.),lod+.4).b;
  float fibre=smoothstep(.34,.92,f0*.58+f1*.42);
  vec4 fine=texture2D(grainMap,local.xy*.55+kind.yz*5.),broad=texture2D(grainMap,local.xy*.14+kind.zw*3.);
  N=normalize(N+vec3(fine.r-.5,broad.b-.5,fine.b-.5)*.26);
  float ndv=clamp(dot(N,V),0.,1.),edge=pow(1.-ndv,2.6);
  float b=dot(heart-local,into);vec3 miss=local+into*b-heart;
  float m=length(miss)/size,core=(1.-smoothstep(.86,1.05,m))*step(0.,b),wall=(1.-smoothstep(.0,.13,abs(m-.97)))*step(0.,b);
  // Melanin: fine grains gathered over the nucleus like a shade.
  float dust=texture2D(grainMap,deep*2.6+kind.zw*5.).r*.55+texture2D(grainMap,deep*5.2+kind.yw*9.).r*.45;
  float over=(1.-smoothstep(.55,2.35,length((deep-vec2(0.,size*.42))*vec2(1.,1.25))/size));
  float cap=smoothstep(.505,.60,dust+.10*over)*over;
  float thick=.28+1.25*ndv,tone=.82+.52*kind.z;
  vec3 stain=mix(vec3(.40,.99,1.66),vec3(.52,1.22,2.00),day)*tone*(1.22-.62*fibre);
  vec3 through=exp(-stain*(thick*.95+.85*core)-vec3(1.5,1.9,2.2)*cap);
  float facing=max(dot(-V,SUN),0.),cold=max(dot(-V,MOON),0.),warm=max(dot(-V,LAMP),0.);
  vec3 lit=sky(normalize(-V-N*.30),day)*through*mix(1.25,1.10,day);
  vec3 flesh=vec3(.52,.255,.128);
  lit+=flesh*(mix(vec3(.050,.050,.056)+vec3(.20,.27,.37)*cold*cold*cold+vec3(.20,.018,.012)*warm*warm,vec3(.30,.255,.205)+vec3(.62,.46,.28)*facing*facing*facing,day)*(.36+1.05*fibre))*(1.-.62*core)*(1.-.80*cap);
  // A soft key from our side keeps the relief readable.
  vec3 key=mix(normalize(vec3(.62,.42,.66)),normalize(vec3(-.52,.55,.66)),day);
  float front=max(dot(N,key),0.);
  lit+=flesh*mix(vec3(.12,.165,.235),vec3(.46,.36,.27),day)*front*front*(1.-.6*cap);
  lit+=sky(reflect(-V,N),day)*(.030+.50*edge);
  lit+=pow(max(dot(N,normalize(V+key)),0.),130.)*mix(vec3(.34,.46,.66),vec3(1.05,.88,.66),day)*(.30+.7*fine.a);
  lit+=wall*mix(vec3(.018,.022,.030),vec3(.10,.060,.030),day)*(.4+.6*fine.r);
  lit+=(1.-day)*(1.-.78*cap)*vec3(.62,.205,.060)*(.42+.30*sin(tick*.8+kind.w*44.))*(exp(-m*m*1.9)*(.55+.7*fine.r)+.13*exp(-m*m*.32)*(.4+fibre))*step(0.,b);
  // Seams rest in shadow, then leak light as he comes apart.
  float low=smoothstep(-.42,.34,local.z);
  lit*=mix(.20+.38*strain,1.,low);
  lit+=edge*mix(vec3(.070,.125,.225),vec3(.52,.325,.165),day)*(.24+1.15*strain)*(1.-.55*low);
  lit*=mix(1.,.80,day);
  gl_FragColor=vec4(lit,open);
  #include <colorspace_fragment>
 }`}));
 sheet.frustumCulled=false;sheet.renderOrder=4;group.add(sheet);

 // Threads that join our cell to its neighbours. They stretch, thin and snap.
 const rnd=dice(77),ties=[];
 const ring=rest.filter(c=>c.d<2.95);
 for(const c of ring)for(let i=0;i<(c.holds?(low?3:5):(low?2:3));i++){
  const a=Math.atan2(c.y,c.x),side=(rnd()-.5)*1.05,h=(rnd()-.5)*.72;
  const from=[Math.cos(a+side*.72)*.90,Math.sin(a+side*.72)*.90,h];
  const to=[c.x-Math.cos(a)*c.d*.44-Math.sin(a)*side*.62,c.y-Math.sin(a)*c.d*.44+Math.cos(a)*side*.62,h*.9+.05];
  ties.push({from,to,snap:c.holds?M.release-9+rnd()*21:c.leaves+2+rnd()*5,seed:rnd(),width:.030+.060*Math.pow(rnd(),2)});
 }
 const strip=new T.PlaneGeometry(1,1,1,22),tg=new T.InstancedBufferGeometry();
 tg.index=strip.index;tg.setAttribute('position',strip.attributes.position);tg.instanceCount=ties.length;
 add(tg,'from',ties.flatMap(t=>t.from),3);add(tg,'to',ties.flatMap(t=>t.to),3);add(tg,'trait',ties.flatMap(t=>[t.snap,t.seed,t.width,0]),4);
 const tu={...u,offset:{value:new T.Vector3()},tear:{value:0}};
 const threads=new T.Mesh(tg,new T.ShaderMaterial({uniforms:tu,...premultiplied,side:T.DoubleSide,vertexShader:`
 attribute vec3 from,to;attribute vec4 trait;uniform vec3 offset;uniform float s,tick,tear;
 varying vec2 across;varying float thin,alive;varying vec3 eyeW;
 void main(){
  float v=position.y+.5,past=max(0.,s-trait.x)/9.,half0=step(.5,v);
  vec3 a=from*vec3(1.-.25*tear*max(0.,from.y),1.+.8*tear*max(0.,from.y),1.)+offset,b=to;
  float len=length(b-a),pull=len/max(.12,length(to-from));
  // After it breaks each half springs back to its own end.
  float back=1.-exp(-past*2.2)*cos(past*7.);back=clamp(back,0.,1.3);
  float reach=half0>.5?mix(v,mix(.93,1.,v),min(1.,back)):mix(v,mix(0.,.07,v),min(1.,back));
  vec3 p=mix(a,b,reach);
  float belly=sin(3.14159*reach);
  p+=vec3(sin(trait.y*40.+v*9.+tick*1.3)*.05,-.07*belly/max(.6,pull),cos(trait.y*61.+v*7.+tick)*.05)*belly*(1.+past);
  vec3 dir=normalize(b-a);vec4 mv=modelViewMatrix*vec4(p,1.);
  vec3 dv=normalize((modelViewMatrix*vec4(dir,0.)).xyz),sidev=normalize(cross(dv,normalize(mv.xyz)));
  float w=trait.z*(.30+1.1*pow(abs(2.*v-1.),3.))/sqrt(max(.55,pull));
  float scale=length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);
  mv.xyz+=sidev*position.x*2.*w*scale;
  across=vec2(position.x*2.,v);thin=clamp(1./pull,.15,1.);alive=1.-smoothstep(1.6,4.,past);
  eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;
  gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform float day,open,strain;varying vec2 across;varying float thin,alive;varying vec3 eyeW;
 ${sky}
 void main(){
  float r=max(0.,1.-across.x*across.x);vec3 V=normalize(eyeW);
  vec3 c=sky(-V,day)*mix(vec3(.75,.55,.42),vec3(.95,.62,.34),day)+mix(vec3(.10,.15,.22),vec3(.55,.34,.16),day);
  float a=r*alive*open*(.30+.60*thin)*smoothstep(.18,.62,strain);
  gl_FragColor=vec4(c*a*1.5+a*pow(r,7.)*mix(vec3(.46,.62,.88),vec3(1.1,.85,.52),day),a*.72);
  #include <colorspace_fragment>
 }`}));
 threads.frustumCulled=false;threads.renderOrder=5;group.add(threads);
 return {group,sheet,strings:threads,uniforms:u,threads:tu,walls:cells[0].walls,close(){body.dispose();strip.dispose()}};
}

// ---------------------------------------------------------------- the DNA in it
function coil(low){
 // A loose tangle that brings one clear stretch across the front.
 const pts=[[-.34,-.16,.15],[-.13,-.062,.238],[.10,.047,.246],[.33,.155,.16],[.30,.27,-.06],[.05,.355,-.12],[-.24,.24,-.02],[-.335,.02,-.14],[-.16,-.20,-.27],[.10,-.33,-.11],[.31,-.19,.05],[.27,.02,-.22],[.05,.10,-.33],[-.18,.17,-.24],[-.09,.30,.13],[.16,.22,.17],[.21,-.06,.03],[.0,-.17,.09],[-.22,-.28,.05]].map(p=>new T.Vector3(...p));
 const line=new T.CatmullRomCurve3(pts,true,'centripetal'),long=line.getLength(),turns=Math.round(long/.158);
 const steps=turns*(low?12:22),sides=low?6:9,frames=line.computeFrenetFrames(steps,true),spots=line.getSpacedPoints(steps);
 const c=[],n=[],b=[],k=[],index=[];let at=0;
 const ring=(i,strand)=>{for(let j=0;j<sides;j++){c.push(...spots[i%steps]);n.push(...frames.normals[i]);b.push(...frames.binormals[i]);k.push(i/steps*turns*2*Math.PI+strand*Math.PI,j/sides*2*Math.PI,strand,i/steps)}};
 for(let strand=0;strand<2;strand++)for(let i=0;i<=steps;i++){
  ring(i,strand);
  if(i)for(let j=0;j<sides;j++){const p=at-sides+j,q=at-sides+(j+1)%sides;index.push(p,q,at+j,q,at+(j+1)%sides,at+j)}
  at+=sides;
 }
 const rungs=turns*(low?7:10);
 for(let r=0;r<rungs;r++){
  const i=Math.floor((r+.5)/rungs*steps),a=(i/steps)*turns*2*Math.PI;
  for(const end of [-1,1]){for(let j=0;j<5;j++){c.push(...spots[i]);n.push(...frames.normals[i]);b.push(...frames.binormals[i]);k.push(a,j/5*2*Math.PI,end<0?2:3,i/steps)}}
  for(let j=0;j<5;j++){const p=at+j,q=at+(j+1)%5;index.push(p,p+5,q,q,p+5,q+5)}
  at+=10;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(c,3));g.setAttribute('side0',new T.Float32BufferAttribute(n,3));
 g.setAttribute('side1',new T.Float32BufferAttribute(b,3));g.setAttribute('kind',new T.Float32BufferAttribute(k,4));g.setIndex(index);
 return g;
}

// ---------------------------------------------------------------- the cell
export function cell(low,walls,noise){
 const group=new T.Group(),inside=new T.Group(),disposables=[];
 const u={...shared(noise),mist:{value:null},view:{value:new T.Vector2(1,1)},eyeL:{value:new T.Vector3()},disc:{value:1},loose:{value:0},tear:{value:0},seated:{value:0},
  hasMist:{value:0},glow:{value:0},near:{value:0},part:{value:0},twist:{value:0},wobble:{value:0},open:{value:1},radius:{value:1},clean:{value:0}};
 const wallsU=Object.fromEntries([0,1,2,3].map(k=>['wall'+k,{value:new T.Vector4(...walls.slice(k*4,k*4+4))}]));
 const surface=ball(low?9:19);disposables.push(surface);
 const shape=`
 uniform vec4 wall0,wall1,wall2,wall3;uniform float loose,tear,tick,wobble,seated;
 varying vec3 normalW,eyeW,local;varying float depthV;
 ${hull}
 void body(out vec3 p,out vec3 n){
  float r;hull(position,wall0,wall1,wall2,wall3,1.0,r,n);
  // Its own heartbeat, then the shiver after it lets go.
  float w=.018*sin(3.1*position.x+tick*1.1)*sin(2.7*position.y-tick*.9)+wobble*(.10*sin(2.*atan(position.x,position.z)+tick*4.3)*(1.-position.y*position.y)+.085*(1.5*position.y*position.y-.5)*sin(tick*5.1));
  r=mix(r,.965,loose)+w;n=normalize(mix(n,position,loose));p=position*r;
  // Hanging, it draws out into a drop.
  float up=max(0.,p.y),a=1.-.46*tear*up*up,b=1.+.95*tear*up;
  p*=vec3(a,b,a);n=normalize(n/vec3(a,b,a)+vec3(0.,.35*tear*up,0.));
  p*=mix(vec3(1.),vec3(1.06,.97,.97),seated);
 }`;
 const outer=(extra,fragmentShader)=>{
  const m=new T.Mesh(surface,new T.ShaderMaterial({uniforms:{...u,...wallsU},vertexShader:shape+`
  void main(){vec3 p,n;body(p,n);local=p;vec4 mv=modelViewMatrix*vec4(p,1.);normalW=normalize(mat3(modelMatrix)*n);eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;depthV=-mv.z;gl_Position=projectionMatrix*mv;}`,fragmentShader,...extra}));
  m.frustumCulled=false;return m;
 };
 // Everything you see through it, bent and stained by the gel.
 const gel=outer({side:T.BackSide,depthWrite:true,transparent:true},`
 uniform float day,disc,hasMist,tick,glow,near,open,loose,part;uniform vec2 view;uniform vec3 eyeL;uniform sampler2D mist,grainMap;
 varying vec3 normalW,eyeW,local;varying float depthV;
 ${sky}
 void main(){
  vec3 V=normalize(eyeW),dir=normalize(local-eyeL);
  float b=dot(-eyeL,dir),h=max(0.,1.-(dot(eyeL,eyeL)-b*b)),a0=max(0.,b-sqrt(h)),a1=b+sqrt(h),chord=max(.02,a1-a0);
  vec2 at=gl_FragCoord.xy/view,lean=(viewMatrix*vec4(normalW,0.)).xyz.xy;
  lean*=disc*vec2(view.y/view.x,1.);at+=(lean*pow(max(0.,1.-chord*.5),1.35)*-.55+lean*.06)*mix(.12,1.,loose);
  vec4 seen=min(texture2D(mist,clamp(at,.002,.998)),vec4(1.15))*hasMist;
  vec3 back=seen.rgb+sky(normalize(-V-normalW*.22),day)*(1.-seen.a)*mix(.7,1.,hasMist);
  // Cytoplasm: six depths of slow cloud, combed outward from the nucleus.
  float cloud=0.,dust=0.,comb=0.;
  for(int i=0;i<6;i++){
   vec3 p=eyeL+dir*mix(a0,a1,(float(i)+.5)/6.);
   vec2 q=p.xy*.33+p.z*vec2(.17,.23)+vec2(tick*.006,-tick*.004)*(1.+float(i)*.3);
   vec4 g=texture2D(grainMap,q);cloud+=g.r;dust+=smoothstep(.80,.96,texture2D(grainMap,q*2.7).b)*(.6+.4*g.a);
   vec3 o=normalize(p+1e-4);comb+=smoothstep(.42,.95,texture2D(grainMap,o.xy*.72+o.z*vec2(.31,.47)).b);
  }
  cloud/=6.;dust/=6.;comb/=6.;
  vec2 deep=(local+dir*clamp((-.05-local.z)/(abs(dir.z)<.2?-.2:dir.z),-2.,0.)).xy;
  float reach=length(deep),turn=atan(deep.y,deep.x)/6.2831853,lod=max(0.,log2(fwidth(reach)*210.));
  float fibre=smoothstep(.34,.92,textureLod(grainMap,vec2(turn*2.+.37,reach*.085+.61),lod).b*.58+textureLod(grainMap,vec2(turn*5.+.13,reach*.14+.29),lod+.4).b*.42);
  fibre=mix(comb,fibre,near*(1.-loose*.55)*(1.-part));
  vec3 stain=mix(vec3(.34,.86,1.46),vec3(.40,.98,1.66),day)*(1.30-.72*fibre);
  vec3 through=exp(-stain*chord*(.50+.62*cloud));
  float facing=max(dot(-V,SUN),0.),cold=max(dot(-V,MOON),0.),warm=max(dot(-V,LAMP),0.);
  vec3 scatter=vec3(.60,.315,.150)*(mix(vec3(.070,.070,.078)+vec3(.24,.31,.42)*cold*cold*cold+vec3(.22,.02,.014)*warm*warm,vec3(.40,.34,.27)+vec3(.80,.60,.36)*pow(facing,4.),day))*(.42+1.15*fibre);
  vec3 c=back*through+scatter*(1.-exp(-chord*(.30+1.15*cloud)))+dust*mix(vec3(.032,.036,.044),vec3(.22,.15,.08),day);
  c=mix(c,vec3(1.,.50,.17)*(.30+.55*cloud)*mix(.85,1.05,day),(1.-near)*.62*open*smoothstep(0.,.3,glow));
  c+=glow*mix(vec3(1.,.56,.21),vec3(.86,.40,.115),day)*(.45+.45*cloud)*chord*mix(.42,.34,day);
  // Inside, the walls fall back into shade so the strand carries the light.
  c*=1.-part*mix(.40,.70,day);
  gl_FragColor=vec4(c,open);
  #include <colorspace_fragment>
 }`);
 gel.renderOrder=20;
 const film=outer({...premultiplied,side:T.FrontSide},`
 uniform float day,tick,near,glow,radius,open;uniform sampler2D grainMap;
 varying vec3 normalW,eyeW,local;varying float depthV;
 ${sky}
 void main(){
  vec3 V=normalize(eyeW),N=normalize(normalW);
  vec4 g=texture2D(grainMap,local.xy*.55+local.z*.21),f=texture2D(grainMap,local.yx*1.9+local.z*.7);
  N=normalize(N+(vec3(g.r,f.r,g.b)-.5)*.34*near);
  float ndv=clamp(dot(N,V),0.,1.),rim=pow(1.-ndv,2.5),thin=pow(1.-ndv,6.);
  vec3 shine=sky(reflect(-V,N),day),wrap=sky(normalize(-V+N*.75),day);
  vec3 c=shine*(.030+.50*rim)+wrap*thin*.55;
  c+=mix(vec3(.10,.17,.27),vec3(.95,.53,.20),day)*rim*.62;
  // Oil on water, barely.
  c+=(.5+.5*cos(6.2832*(vec3(0.,.33,.67)+1.35*ndv+.7*g.r)))*rim*mix(.030,.075,day);
  vec3 key=mix(normalize(vec3(.55,.45,.72)),normalize(vec3(-.52,.55,.66)),day);
  c+=pow(max(dot(N,normalize(V+key)),0.),240.)*mix(vec3(1.6,2.1,2.9),vec3(5.,4.2,3.),day);
  c+=smoothstep(.86,.98,f.b)*(.25+.75*ndv)*mix(vec3(.030,.038,.052),vec3(.20,.13,.07),day)*near;
  c+=glow*vec3(1.,.62,.26)*rim*mix(.9,.55,day);
  float a=clamp(rim*.62+.045,0.,.85),clear=smoothstep(.04,.62,depthV/radius);
  gl_FragColor=vec4(c,a)*clear*open;
  #include <colorspace_fragment>
 }`);
 film.renderOrder=32;group.add(gel,film,inside);

 // Solid things floating in the gel share one light.
 const organ=(geometry,items,extra='',options={})=>{
  const g=geometry.isInstancedBufferGeometry?geometry:Object.assign(new T.InstancedBufferGeometry(),{index:geometry.index});
  if(g!==geometry){g.setAttribute('position',geometry.attributes.position);g.setAttribute('normal',geometry.attributes.normal);g.instanceCount=items.length;
   add(g,'place',items.flatMap(i=>i.place),3);add(g,'size',items.flatMap(i=>i.size),3);add(g,'turn',items.flatMap(i=>i.turn),4);add(g,'dye',items.flatMap(i=>i.dye),4)}
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,...options,vertexShader:`
  attribute vec3 place,size;attribute vec4 turn,dye;uniform float tick,part,clean;uniform vec3 eyeL;
  varying vec3 normalW,eyeW,own;varying vec4 tint;varying float haze;
  ${spin}
  void main(){
   mat3 q=spin(normalize(turn.xyz),turn.w+tick*.10*(dye.w-.5));vec3 p=q*(position*size*(1.-clean))+place;
   p+=.012*vec3(sin(tick*.7+turn.w*9.),cos(tick*.6+turn.w*5.),sin(tick*.5+turn.w*7.));
   // They drift aside for the lens.
   vec3 ax=normalize(eyeL);float al=dot(place,ax);vec3 off=place-ax*al;float l=length(off),need=part*(.235+.34*max(0.,al));
   p+=off/max(l,.02)*(sqrt(l*l+need*need)-l);
   ${extra}
   vec4 mv=modelViewMatrix*vec4(p,1.);normalW=normalize(mat3(modelMatrix)*(q*(normal/size)));eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;
   haze=length(p-eyeL)-max(0.,length(eyeL)-1.);tint=dye;own=position;gl_Position=projectionMatrix*mv;
  }`,fragmentShader:`
  uniform float day;uniform sampler2D grainMap;varying vec3 normalW,eyeW,own;varying vec4 tint;varying float haze;
  ${sky}
  void main(){
   vec3 V=normalize(eyeW),N=normalize(normalW);float ndv=clamp(dot(N,V),0.,1.),rim=pow(1.-ndv,2.6);
   vec4 g=texture2D(grainMap,own.xy*.5+own.z*.3+tint.w*7.);
   vec3 behind=sky(normalize(-V-N*.4),day),c=behind*tint.rgb*mix(1.5,1.05,day)*(.55+.45*g.r);
   c+=tint.rgb*mix(vec3(.16,.20,.27),vec3(.62,.52,.40),day)*(.35+.65*max(0.,dot(N,normalize(vec3(-.3,.75,.5)))));
   c+=sky(reflect(-V,N),day)*(.03+.42*rim)+mix(vec3(.05,.08,.13),vec3(.62,.34,.12),day)*rim*.55;
   vec3 fog=mix(vec3(.014,.011,.012),vec3(.25,.130,.058),day);
   c=mix(c,fog,1.-exp(-haze*mix(.42,.50,day)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}));
  m.frustumCulled=false;m.renderOrder=23;inside.add(m);disposables.push(g,geometry);return m;
 };
 const rnd=dice(20261226),dir=()=>{const z=2*rnd()-1,a=2*Math.PI*rnd(),r=Math.sqrt(1-z*z);return [r*Math.cos(a),r*Math.sin(a),z]};
 // Melanin gathers over the nucleus, on the side that faces the sun.
 const pigment=[];
 while(pigment.length<(low?170:430)){
  const d=dir(),lean=d[1]*.93+d[2]*.30;if(lean<.40+.34*rnd())continue;
  const r=.452+.125*Math.pow(rnd(),1.7),s=.0072+.0095*rnd();
  pigment.push({place:d.map(v=>v*r),size:[s,s*(1.25+.9*rnd()),s],turn:[...dir(),6.28*rnd()],dye:[.150+.07*rnd(),.056+.026*rnd(),.018,rnd()]});
 }
 organ(ball(low?1:2),pigment);
 const power=[];
 while(power.length<(low?8:13)){
  const d=dir(),r=.62+.17*rnd();if(d[2]>.62)continue;
  power.push({place:d.map(v=>v*r),size:[.034,.062+.03*rnd(),.034],turn:[...dir(),6.28*rnd()],dye:[.72,.235,.085,rnd()]});
 }
 organ(new T.CapsuleGeometry(.8,1.1,low?4:8,low?10:18),power);
 const sacs=[];
 for(let i=0;i<(low?26:64);i++){const d=dir(),r=.52+.36*rnd(),s=.012+.034*Math.pow(rnd(),2);sacs.push({place:d.map(v=>v*r),size:[s,s,s],turn:[0,1,0,rnd()],dye:[.80,.62,.40,rnd()]})}
 organ(ball(low?1:3),sacs);
 // Fine scaffolding from the centre to the wall.
 const spokes=low?16:38,rod=new T.CylinderGeometry(1,1,1,5,1,true),posts=[];
 for(let i=0;i<spokes;i++){
  const a=dir().map(v=>v*.50),e=dir().map((v,k)=>v*.42+a[k]*1.12),mid=a.map((v,k)=>(v+e[k])/2),v=new T.Vector3(e[0]-a[0],e[1]-a[1],e[2]-a[2]),l=v.length();
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()),ang=2*Math.acos(Math.min(1,Math.abs(q.w))),sn=Math.sign(q.w)||1,ax=Math.sin(ang/2)>1e-4?[q.x*sn,q.y*sn,q.z*sn].map(x=>x/Math.sin(ang/2)):[0,1,0];
  posts.push({place:mid,size:[.0042,l,.0042],turn:[...ax,ang],dye:[.85,.60,.34,.5]});
 }
 organ(rod,posts);

 // The nucleus: two layers of a dimpled shell with the strand folded between them.
 const shellGeometry=ball(low?7:13);disposables.push(shellGeometry);
 const shell=(side,order)=>{
  const m=new T.Mesh(shellGeometry,new T.ShaderMaterial({uniforms:u,...premultiplied,side,vertexShader:`
  uniform float tick;varying vec3 normalW,eyeW,local;varying float gap;
  void main(){vec3 p=position*(.428+.010*sin(position.x*7.+tick*.5)*sin(position.y*6.-tick*.4));local=position;vec4 mv=modelViewMatrix*vec4(p,1.);normalW=normalize(mat3(modelMatrix)*position);eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;gap=length(mv.xyz)/length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`
  uniform float day;uniform sampler2D grainMap;varying vec3 normalW,eyeW,local;varying float gap;
  ${sky}
  void main(){
   vec3 V=normalize(eyeW),N=normalize(normalW);if(!gl_FrontFacing)N=-N;
   vec3 w=pow(abs(local),vec3(6.));w/=w.x+w.y+w.z;
   float cells=texture2D(grainMap,local.yz*.62).g*w.x+texture2D(grainMap,local.zx*.62).g*w.y+texture2D(grainMap,local.xy*.62).g*w.z;
   float cloud=texture2D(grainMap,local.xy*.4+local.z*.3).r;
   float ndv=clamp(dot(N,V),0.,1.),rim=pow(1.-ndv,2.);
   float pore=smoothstep(.72,.93,cells),lip=smoothstep(.30,.62,cells)*(1.-pore);
   vec3 c=sky(reflect(-V,N),day)*(.05+.5*rim)+mix(vec3(.040,.058,.092),vec3(.46,.29,.155),day)*(rim*.95+lip*.16);
   c+=mix(vec3(.026,.018,.017),vec3(.125,.058,.026),day)*(.35+.65*cloud);
   float a=clamp((.20+.62*rim+.10*lip)*(1.-.55*pore),0.,.92)*smoothstep(.02,.20,gap)*${side===T.BackSide?'.80':'mix(.62,.30,day)'};
   c*=mix(.80,.50,day);
   gl_FragColor=vec4(c*a*1.25,a);
   #include <colorspace_fragment>
  }`}));
  m.frustumCulled=false;m.renderOrder=order;inside.add(m);return m;
 };
 shell(T.BackSide,21);shell(T.FrontSide,26);
 const strand=coil(low);disposables.push(strand);
 const dna=new T.Mesh(strand,new T.ShaderMaterial({uniforms:u,vertexShader:`
 attribute vec3 side0,side1;attribute vec4 kind;uniform float twist,tick;uniform vec3 eyeL;
 varying vec3 normalW,eyeW;varying vec4 k;varying float haze;
 void main(){
  float a=kind.x+twist,rho=.0470,pitch=.158;vec3 out0=cos(a)*side0+sin(a)*side1,t=normalize(cross(side0,side1)),c=position,n;
  float b=kind.y;
  if(kind.z<1.5){
   vec3 along=normalize(t*pitch/6.2832+rho*(cos(a)*side1-sin(a)*side0)),e=cross(along,out0);
   n=cos(b)*out0+sin(b)*e;c+=out0*rho+n*.0112;
  }else{
   vec3 e=cross(out0,t);n=cos(b)*t+sin(b)*e;c+=out0*rho*(kind.z>2.5?1.:-1.)+n*.0054;
  }
  c+=.006*vec3(sin(tick*.5+kind.w*40.),cos(tick*.43+kind.w*31.),sin(tick*.37+kind.w*27.));
  vec4 mv=modelViewMatrix*vec4(c,1.);normalW=normalize(mat3(modelMatrix)*n);eyeW=(vec4(-mv.xyz,0.)*viewMatrix).xyz;
  k=vec4(kind.z,kind.w,b,kind.x);haze=length(c-eyeL)-max(0.,length(eyeL)-1.);gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform float day,tick;varying vec3 normalW,eyeW;varying vec4 k;varying float haze;
 ${sky}
 void main(){
  vec3 V=normalize(eyeW),N=normalize(normalW);float ndv=clamp(dot(N,V),0.,1.),rim=pow(1.-ndv,2.4);
  vec3 dye=k.x<.5?vec3(.80,.010,.022):k.x<1.5?vec3(.010,.085,.80):vec3(.74,.76,.79);
  // Bases alternate in pairs of light and dark along the rungs.
  if(k.x>1.5)dye*=.86+.14*sin(k.w*2.3);
  vec3 key=mix(normalize(vec3(.58,.60,.55)),normalize(vec3(-.50,.70,.51)),day);
  float light=max(0.,dot(N,key));
  vec3 c=dye*(mix(vec3(.075,.085,.110),vec3(.26,.215,.165),day)+mix(vec3(.62,.74,.95),vec3(1.12,.98,.78),day)*light*.78+sky(normalize(-V-N*.5),day)*.55);
  // The code carries its own faint light at night.
  c+=dye*mix(.26,.05,day)*(.8+.2*sin(tick*1.3-k.y*60.));
  c+=sky(reflect(-V,N),day)*(.05+.50*rim)+pow(max(dot(N,normalize(V+key)),0.),34.)*mix(vec3(.24,.30,.40),vec3(.46,.40,.30),day);
  c+=dye*rim*mix(vec3(.30,.34,.42),vec3(.55,.42,.30),day);
  vec3 fog=mix(vec3(.016,.012,.014),vec3(.215,.108,.048),day);
  c=mix(c,fog,1.-exp(-max(0.,haze-.16)*mix(1.05,1.10,day)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}));
 dna.frustumCulled=false;dna.renderOrder=22;inside.add(dna);

 // A little warmth around it once it is small in the frame.
 const halo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 varying vec2 q;void main(){q=position.xy;float k=length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*k*5.2;gl_Position=projectionMatrix*mv;}`,fragmentShader:`
 uniform float glow,day;varying vec2 q;void main(){float r=length(q);if(r>1.)discard;float v=pow(1.-r,3.4)*glow;gl_FragColor=vec4(mix(vec3(1.,.58,.24),vec3(1.,.60,.22),day)*v*mix(.95,.60,day),v);
 #include <colorspace_fragment>
 }`}));
 halo.frustumCulled=false;halo.renderOrder=33;group.add(halo);disposables.push(halo.geometry);
 return {group,inside,dna,uniforms:u,halo,close(){for(const g of disposables)g.dispose()}};
}

// ---------------------------------------------------------------- company on the way down
// The rest of his cheek, streaming past the lens so the fall has speed.
export function company(low,noise){
 const rnd=dice(4409),n=low?120:300,quad=new T.PlaneGeometry(2,2),g=new T.InstancedBufferGeometry();
 g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.instanceCount=n;
 const place=[],trait=[];
 for(let i=0;i<n;i++){const a=2*Math.PI*rnd(),r=2.7+15*Math.pow(rnd(),.8);place.push(r*Math.cos(a),(rnd()-.5)*40,r*Math.sin(a));trait.push(rnd(),.30+.62*Math.pow(rnd(),1.7),rnd(),rnd())}
 add(g,'place',place,3);add(g,'trait',trait,4);
 const u={...shared(noise),travel:{value:0},amount:{value:0},eyeR:{value:new T.Vector3()},dyed:{value:0},streak:{value:0}};
 const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,vertexShader:`
 attribute vec3 place;attribute vec4 trait;uniform float travel,amount,tick,streak;uniform vec3 eyeR;
 varying vec2 disc;varying vec3 mvC;varying vec4 kind;varying float rad,fade;
 float kind0(vec4 t){return t.x;}
 void main(){
  vec3 p=place;p.y=mod(p.y+travel*(.75+.5*trait.x)+20.,40.)-20.;
  p.xz+=.35*vec2(sin(tick*.8+trait.x*20.),cos(tick*.7+trait.z*20.));
  // Keep the line of sight open.
  vec3 d=normalize(eyeR);float al=dot(p,d);vec3 off=p-d*al;float l=length(off),need=al>-1.?2.1+.12*max(0.,al):0.;
  p+=off/max(l,.05)*max(0.,need-l);
  vec4 mv=modelViewMatrix*vec4(p,1.);float k=length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);
  fade=amount*(1.-smoothstep(14.,20.,abs(p.y)))*smoothstep(.9,2.6,-mv.z/k);
  rad=trait.y*k*step(.004,fade);mvC=mv.xyz;disc=position.xy*1.04;
  vec2 way=(modelViewMatrix*vec4(0.,1.,0.,0.)).xy/k;float speed=length(way)*streak;way=speed>1e-4?normalize(way):vec2(0.,1.);
  vec2 o=disc*rad;mv.xy+=o+way*dot(o,way)*speed*(.6+kind0(trait));kind=trait;fade/=1.+speed*.8;
  gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform float day,dyed;uniform sampler2D grainMap;varying vec2 disc;varying vec3 mvC;varying vec4 kind;varying float rad,fade;
 ${sky}
 void main(){
  float d=dot(disc,disc);if(d>1.||fade<.01)discard;
  vec3 n=vec3(disc,sqrt(1.-d)),V=normalize(-mvC);
  vec3 N=normalize((vec4(n,0.)*viewMatrix).xyz),E=normalize((vec4(V,0.)*viewMatrix).xyz);
  float ndv=clamp(dot(N,E),0.,1.),rim=pow(1.-ndv,2.6);vec4 g=texture2D(grainMap,disc*.3+kind.xw*4.);
  vec3 stain=mix(vec3(.45,1.05,2.05),mix(vec3(.18,2.3,2.2),vec3(2.4,1.35,.16),step(.5,kind.z)),dyed);
  vec3 c=sky(normalize(-E-N*.35),day)*exp(-stain*(.3+1.3*ndv)*(.7+.6*g.r));
  c+=mix(vec3(.05,.055,.07),vec3(.42,.25,.12),day)*exp(-stain*.7)*(.5+.5*g.r);
  c+=mix(vec3(.52,.255,.128),mix(vec3(.80,.012,.024),vec3(.012,.085,.78),step(.5,kind.z)),dyed)*mix(vec3(.10,.13,.18),vec3(.42,.38,.33),day)*(.45+.55*max(0.,n.y*.6+n.z*.5));
  c*=1.-.38*(1.-smoothstep(.30,.46,length(disc-.16*vec2(cos(kind.x*6.),sin(kind.x*6.)))));
  c+=sky(reflect(-E,N),day)*(.03+.6*rim)+pow(max(0.,dot(n,normalize(vec3(-.42,.5,.76)))),60.)*mix(vec3(.5,.65,.9),vec3(1.2,1.,.7),day);
  gl_FragColor=vec4(c,fade);
  #include <colorspace_fragment>
 }`}));
 mesh.frustumCulled=false;mesh.renderOrder=6;
 return {mesh,uniforms:u,close(){quad.dispose()}};
}

// The air behind the cells once the room is too large to see.
export function ground(noise){
 const u={day:{value:0},cover:{value:0},right:{value:new T.Vector3()},up:{value:new T.Vector3()},ahead:{value:new T.Vector3()},tick:{value:0},grainMap:{value:noise}};
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,vertexShader:`
 uniform vec3 right,up,ahead;varying vec3 ray;varying vec2 q;void main(){q=position.xy;ray=ahead+right*position.x+up*position.y;gl_Position=vec4(position.xy,.9999,1.);}`,fragmentShader:`
 uniform float day,cover,tick;uniform sampler2D grainMap;varying vec3 ray;varying vec2 q;
 ${sky}
 void main(){
  vec3 d=normalize(ray);float haze=texture2D(grainMap,d.xy*.21+vec2(tick*.003,0.)).r*.6+texture2D(grainMap,d.xy*.09-vec2(0.,tick*.002)).r*.4;
  vec3 c=sky(d,day)*(.55+.9*haze);
  gl_FragColor=vec4(c,cover);
  #include <colorspace_fragment>
 }`}));
 mesh.frustumCulled=false;mesh.renderOrder=-90;
 return {mesh,uniforms:u,aim(camera){
  const e=camera.matrixWorld.elements;
  // The lens can be shifted. Use its true frustum, not only its angle.
  const p=camera.projectionMatrix.elements,cx=p[8]/p[0],cy=p[9]/p[5],hx=1/p[0],hy=1/p[5];
  u.right.value.set(e[0],e[1],e[2]).multiplyScalar(hx);u.up.value.set(e[4],e[5],e[6]).multiplyScalar(hy);
  u.ahead.value.set(-e[8]+e[0]*cx+e[4]*cy,-e[9]+e[1]*cx+e[5]*cy,-e[10]+e[2]*cx+e[6]*cy);
 }};
}

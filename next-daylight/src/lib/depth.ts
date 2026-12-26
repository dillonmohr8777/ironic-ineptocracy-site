// Depth pictures. Each one is a photograph on its own measured geometry.
// Every picture on a page shares a single WebGL context and is copied to a plain
// canvas, so a page can hold dozens of them without exhausting a phone.
// Frames sleep once settled so visible pictures burn zero CPU while idle.
export type Kind='portrait'|'scene';
type Shape={vao:WebGLVertexArrayObject;buffers:(WebGLBuffer|null)[];seen:number;count:number;photo:WebGLTexture;detail:WebGLTexture|null;far:WebGLTexture|null;aspect:number};
export type Handle={visible:(on:boolean)=>void;point:(x:number,y:number)=>void;stop:()=>void};
type Item={id:string;kind:Kind;canvas:HTMLCanvasElement;paint:CanvasRenderingContext2D;on:boolean;x:number;y:number;tx:number;ty:number;scroll:number;dirty:boolean;shape?:Shape;ready:()=>void;shown:boolean};

const SETTLE_EPS=0.0005;

const vert=`#version 300 es
layout(location=0) in vec3 p;uniform vec4 pose;uniform vec4 lens;uniform float layer;out vec2 v;out vec3 w;
void main(){
 v=vec2(p.x+.5,p.y);
 vec3 q=vec3(p.x,(.5-p.y)*lens.y,p.z);
 if(layer>.5)q=vec3(p.x*1.34,(.5-p.y)*lens.y*1.34,-.38);
 float a=pose.x,b=pose.y;
 q=vec3(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));
 q=vec3(q.x,q.y*cos(b)-q.z*sin(b),q.z*cos(b)+q.y*sin(b));
 w=q;float d=2.6-q.z;vec2 s=q.xy*lens.zw*2.6/d;
 gl_Position=vec4(s*2.,(d-1.)/4.,1.);
}`;
const frag=`#version 300 es
precision highp float;in vec2 v;in vec3 w;uniform sampler2D photo,detail;uniform vec4 pose;uniform float layer,matted,glow;out vec4 o;
void main(){
 vec3 c=texture(photo,layer>.5?(v-.5)*1.1+.5:v).rgb;float a=1.;
 if(layer>.5)c*=.8;
 else if(matted>.5){
  vec3 d=texture(detail,v).rgb;a=smoothstep(.06,.86,d.b);if(a<.01)discard;
  vec2 xy=d.rg*2.-1.;vec3 n=normalize(vec3(xy,sqrt(max(.02,1.-dot(xy,xy)))));
  vec3 key=normalize(vec3(-.55+pose.x*7.,.5-pose.y*6.,.9));
  float lit=max(dot(n,key),0.),edge=1.-max(n.z,0.),luma=dot(c,vec3(.25,.65,.1));
  c=c*(.72+.42*lit)+c*vec3(1.,.72,.5)*pow(lit,6.)*.3;
  c+=vec3(1.,.2,.06)*pow(edge,2.6)*max(0.,n.x)*(.12+.8*luma)*(.5+glow);
  c+=vec3(.36,.55,.85)*pow(edge,3.)*max(0.,-n.x)*(.1+.5*luma)*.4;
 }
 o=vec4(c*a,a);
}`;
let gl:WebGL2RenderingContext|null|undefined,screen:HTMLCanvasElement,program:WebGLProgram,at:Record<string,WebGLUniformLocation|null>={},tick=0,listenersReady=false;
const items=new Set<Item>(),shapes=new Map<string,Promise<Shape>>();

function bump(){
 let any=false;
 for(const i of items){
  if(i.on&&i.shape){i.dirty=true;any=true}
 }
 if(any)wake();
}

function attachGlobals(){
 if(listenersReady||typeof window==='undefined')return;
 listenersReady=true;
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)bump()});
 window.addEventListener('scroll',bump,{passive:true});
 window.addEventListener('resize',bump,{passive:true});
}

function start(){
 if(gl!==undefined)return gl;
 attachGlobals();
 screen=document.createElement('canvas');screen.width=screen.height=16;
 gl=screen.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!gl)return gl=null;
 const g=gl;program=g.createProgram()!;
 for(const [type,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]] as const){const s=g.createShader(type)!;g.shaderSource(s,src);g.compileShader(s);g.attachShader(program,s)}
 g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS))return gl=null;
 g.useProgram(program);
 for(const n of ['pose','lens','layer','matted','glow','photo','detail'])at[n]=g.getUniformLocation(program,n);
 g.uniform1i(at.photo,0);g.uniform1i(at.detail,1);
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;for(const i of items)i.canvas.style.opacity='0'});
 return g;
}
async function image(url:string,mip:boolean){
 const g=gl!,r=await fetch(url,{credentials:'omit'});if(!r.ok)throw Error(url);
 const b=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=g.createTexture()!;
 g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,b);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);if(mip)g.generateMipmap(g.TEXTURE_2D);
 const size=[b.width,b.height];b.close();return {t,size};
}
function load(id:string,kind:Kind){
 let p=shapes.get(id);
 if(!p){p=(async()=>{
  const g=gl!,base=(kind==='portrait'?'/relief/':'/scenes/')+id;
  const [photo,detail,far,raw]=await Promise.all([image(base+(kind==='portrait'?'-c.webp':'.webp'),true),kind==='portrait'?image(base+'-n.webp',false):null,kind==='portrait'?image(base+'-b.webp',false):null,
   fetch(base+'-z.bin',{credentials:'omit'}).then(async r=>{if(!r.ok)throw Error(base);return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()})]);
  const d=new DataView(raw),W=d.getUint16(0,true),H=d.getUint16(2,true),s=d.getFloat32(4,true),o=d.getFloat32(8,true),step=W>130?2:1,w=Math.floor((W-1)/step)+1,h=Math.floor((H-1)/step)+1;
  const v=new Float32Array(w*h*3),ix=new Uint32Array((w-1)*(h-1)*6);let k=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=(j*w+i)*3;v[n]=i/(w-1)-.5;v[n+1]=j/(h-1);v[n+2]=d.getUint16(12+(j*step*W+i*step)*2,true)/65535*s+o;
   if(i&&j){const c=j*w+i;ix.set([c-w-1,c-1,c,c-w-1,c,c-w],k);k+=6}}
  const vao=g.createVertexArray()!;g.bindVertexArray(vao);
  const buffers=[g.createBuffer(),g.createBuffer()];
  g.bindBuffer(g.ARRAY_BUFFER,buffers[0]);g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,buffers[1]);g.bufferData(g.ELEMENT_ARRAY_BUFFER,ix,g.STATIC_DRAW);g.bindVertexArray(null);
  return {vao,buffers,seen:performance.now(),count:ix.length,photo:photo.t,detail:detail?.t??null,far:far?.t??null,aspect:photo.size[1]/photo.size[0]};
 })();shapes.set(id,p);p.catch(()=>shapes.delete(id))}
 return p;
}
function draw(){
 tick=0;const g=gl;if(!g)return;let busy=false;
 for(const i of items){
  if(!i.on||!i.shape||(!i.dirty&&i.shown))continue;
  const {canvas:c,shape:s}=i,dpr=Math.min(devicePixelRatio||1,1.6),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
  if(!w||!h)continue;
  const resized=c.width!==w||c.height!==h;
  if(resized){c.width=w;c.height=h}
  if(screen.width<w||screen.height<h){screen.width=Math.max(screen.width,w);screen.height=Math.max(screen.height,h)}
  const box=c.getBoundingClientRect(),travel=Math.max(-1,Math.min(1,(box.top+box.height/2)/Math.max(1,innerHeight)-.5));
  if(!i.shown){i.scroll=travel;i.x=i.tx;i.y=i.ty}
  else{i.x+=(i.tx-i.x)*.12;i.y+=(i.ty-i.y)*.12;i.scroll+=(travel-i.scroll)*.14}
  const settled=Math.abs(i.tx-i.x)<SETTLE_EPS&&Math.abs(i.ty-i.y)<SETTLE_EPS&&Math.abs(travel-i.scroll)<SETTLE_EPS;
  if(settled){i.x=i.tx;i.y=i.ty;i.scroll=travel;i.dirty=false}
  else{i.dirty=true;busy=true}
  const reach=i.kind==='portrait'?1:.62;
  const yaw=reach*(i.x*.13),pitch=reach*(i.y*.07+i.scroll*.11);
  const frame=h/w,cover=frame>s.aspect?frame/s.aspect:1,zoom=(i.kind==='portrait'?1.035:1.09)*cover;
  g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.uniform4f(at.pose,yaw,pitch,0,0);g.uniform4f(at.lens,1,s.aspect,zoom,zoom/frame);
  g.uniform1f(at.glow,Math.abs(i.x)*.5);g.bindVertexArray(s.vao);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,s.detail);g.activeTexture(g.TEXTURE0);
  if(s.far){g.disable(g.DEPTH_TEST);g.uniform1f(at.layer,1);g.uniform1f(at.matted,0);g.bindTexture(g.TEXTURE_2D,s.far);g.drawElements(g.TRIANGLES,s.count,g.UNSIGNED_INT,0);g.enable(g.DEPTH_TEST)}
  g.uniform1f(at.layer,0);g.uniform1f(at.matted,s.detail?1:0);g.bindTexture(g.TEXTURE_2D,s.photo);g.drawElements(g.TRIANGLES,s.count,g.UNSIGNED_INT,0);
  i.paint.clearRect(0,0,w,h);i.paint.drawImage(screen,0,screen.height-h,w,h,0,0,w,h);
  if(!i.shown){i.shown=true;i.ready()}
 }
 if(busy)wake();
}
// A long gallery would otherwise keep every texture it ever showed. The last frame stays on the page.
const room=()=>innerWidth<700?8:18;
function tidy(){
 const g=gl;if(!g)return;
 const held=[...items].filter(i=>i.shape),spare=held.filter(i=>!i.on).sort((a,b)=>a.shape!.seen-b.shape!.seen);
 for(let n=new Set(held.map(i=>i.id)).size-room();n>0&&spare.length;n--){
  const {id,shape}=spare.shift()!;if([...items].some(i=>i.id===id&&i.on)||!shape)continue;
  for(const i of items)if(i.id===id)i.shape=undefined;
  shapes.delete(id);g.deleteVertexArray(shape.vao);shape.buffers.forEach(b=>g.deleteBuffer(b));for(const t of [shape.photo,shape.detail,shape.far])if(t)g.deleteTexture(t);
 }
}
function wake(){if(!tick&&!document.hidden)tick=requestAnimationFrame(draw)}

export function mount(canvas:HTMLCanvasElement,id:string,kind:Kind,ready:()=>void):Handle|null{
 if(!start()||typeof DecompressionStream==='undefined')return null;
 const paint=canvas.getContext('2d');if(!paint)return null;
 const i:Item={id,kind,canvas,paint,on:false,x:0,y:0,tx:0,ty:0,scroll:0,dirty:true,ready,shown:false};
 items.add(i);
 return {
  visible(on){
   i.on=on;
   if(!on){i.dirty=false;if(i.shape)i.shape.seen=performance.now();tidy();return}
   i.dirty=true;
   if(i.shape)wake();else load(id,kind).then(s=>{if(items.has(i)){i.shape=s;i.dirty=true;if(i.on)wake()}}).catch(()=>{});
  },
  point(x,y){
   if(Math.abs(i.tx-x)<SETTLE_EPS&&Math.abs(i.ty-y)<SETTLE_EPS)return;
   i.tx=x;i.ty=y;i.dirty=true;
   if(i.on&&i.shape)wake();
  },
  stop(){i.on=false;i.dirty=false;items.delete(i)},
 };
}

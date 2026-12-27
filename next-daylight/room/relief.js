// One relief for every portrait: measured depth, measured surface normals, a hair-accurate matte
// and the room behind the sitter. Darnell's copy can also play the simulated melt.
import * as T from 'three';

export const SPAN=4.48,ASPECT=1.25; // world width of a portrait, height / width
export async function bytes(url){
 const r=await fetch(url,{credentials:'omit'});if(!r.ok)throw Error('Missing '+url);
 return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function picture(url,srgb=true,signal){
 const r=await fetch(url,{credentials:'omit',signal});if(!r.ok)throw Error('Missing '+url);
 const b=await createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
 const t=new T.Texture(b);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;
 t.generateMipmaps=srgb;t.minFilter=srgb?T.LinearMipmapLinearFilter:T.LinearFilter;t.needsUpdate=true;
 return t;
}
// Geometry file: u16 columns, u16 rows, f32 scale, f32 offset, then rows of u16 depth from the top left.
async function geometry(url){
 const b=await bytes(url),v=new DataView(b.buffer),w=v.getUint16(0,true),h=v.getUint16(2,true),s=v.getFloat32(4,true),o=v.getFloat32(8,true);
 const z=new Float32Array(w*h);for(let i=0;i<w*h;i++)z[i]=v.getUint16(12+i*2,true)/65535*s+o;
 return {w,h,z,at(u,y){
  const x=Math.min(w-1.001,Math.max(0,u*(w-1))),k=Math.min(h-1.001,Math.max(0,y*(h-1))),i=x|0,j=k|0,f=x-i,g=k-j,p=j*w+i;
  return (z[p]*(1-f)+z[p+1]*f)*(1-g)+(z[p+w]*(1-f)+z[p+w+1]*f)*g;
 }};
}
// Melt file: header, then per frame u16 xyz stored as differences from the frame before, high bytes first.
export async function meltdown(url){
 const b=await bytes(url),v=new DataView(b.buffer),[w,h,n]=[0,2,4].map(i=>v.getUint16(i,true));
 const lo=[8,12,16].map(i=>v.getFloat32(i,true)),hi=[20,24,28].map(i=>v.getFloat32(i,true));
 const size=w*h,head=32,total=size*3*n,out=new Uint16Array(size*4*n),half=T.DataUtils.toHalfFloat,last=new Uint16Array(size*3);
 for(let f=0;f<n;f++)for(let c=0;c<3;c++)for(let i=0;i<size;i++){
  const k=(f*3+c)*size+i,d=(b[head+k]<<8)|b[head+total+k],q=(last[c*size+i]+d)&65535;
  last[c*size+i]=q;out[(f*size+i)*4+c]=half(lo[c]+q/65535*(hi[c]-lo[c]));
 }
 const order=b.subarray(head+total*2,head+total*2+size);
 for(let f=0;f<n;f++)for(let i=0;i<size;i++)out[(f*size+i)*4+3]=half(order[i]/255);
 const t=new T.DataArrayTexture(out,w,h,n);
 t.format=T.RGBAFormat;t.type=T.HalfFloatType;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 const quant=new Uint16Array(size*3*n);last.fill(0);
 for(let f=0;f<n;f++)for(let c=0;c<3;c++)for(let i=0;i<size;i++){const k=(f*3+c)*size+i;quant[k]=last[c*size+i]=(last[c*size+i]+((b[head+k]<<8)|b[head+total+k]))&65535}
 const index=(u,y)=>Math.round(y*(h-1))*w+Math.round(u*(w-1)),read=(i,f,c)=>lo[c]+quant[(f*3+c)*size+i]/65535*(hi[c]-lo[c]);
 return {texture:t,w,h,n,at(u,y,m){const i=index(u,y),f=Math.min(n-1,Math.max(0,m*(n-1))),a=Math.floor(f),e=Math.min(n-1,a+1);return [0,1,2].map(c=>read(i,a,c)+(read(i,e,c)-read(i,a,c))*(f-a))},
  // First moment, 0 to 1, at which this patch of skin has fallen a third of the width of the picture.
  leaves(u,y){const i=index(u,y),y0=read(i,0,1);for(let f=1;f<n;f++)if(y0-read(i,f,1)>.3)return f/(n-1);return 1.2}};
}
const vert=`
precision highp sampler2DArray;
uniform float breath,melt,frames,feed,neck,unit,angle,drain;uniform vec2 cells;uniform sampler2DArray flow;
varying vec2 v;varying vec3 n,eye,wpos;varying float heat,stretch,fall;
vec4 cell(vec2 c,float f){float a=floor(f),b=min(a+1.,frames-1.);vec2 q=(c+.5)/cells;return mix(texture(flow,vec3(q,a)),texture(flow,vec3(q,b)),f-a);}
void main(){
 v=uv;vec3 q=position;vec3 nn=normal;heat=0.;stretch=1.;fall=0.;
#ifdef MELT
 vec2 c=vec2(uv.x,1.-uv.y)*(cells-1.);
 float f=clamp(melt,0.,1.)*(frames-1.);
 vec4 p=cell(c,f);
 vec3 dx=cell(min(c+vec2(1.,0.),cells-1.),f).xyz-cell(max(c-vec2(1.,0.),vec2(0.)),f).xyz;
 vec3 dy=cell(max(c-vec2(0.,1.),vec2(0.)),f).xyz-cell(min(c+vec2(0.,1.),cells-1.),f).xyz;
 vec3 x=cross(dx,dy);float area=length(x),rest=4./((cells.x-1.)*(cells.x-1.));
 float moved=distance(p.xyz,cell(c,0.).xyz);
 stretch=area/rest;
 heat=smoothstep(.002,.035,moved);
 q=mix(position,p.xyz*SPAN,step(.0001,melt));
 nn=normalize(mix(normal,x/max(area,1e-7),smoothstep(.004,.05,moved)));
 fall=moved;
#endif
 q.z+=breath*.03*(1.-smoothstep(.24,.5,uv.y))*(1.-heat);
 q.y+=breath*.016*(1.-smoothstep(.09,.47,uv.y))*(1.-heat);
 n=normalize(normalMatrix*nn);
 vec4 w=modelMatrix*vec4(q,1.);
#ifdef MELT
 // Gather the simulated lower jaw into the two gold outlets. Deform in world
 // space so the profile stays joined to the helix as the camera moves.
 // The last molten cap drains into the same outlets instead of leaving
 // a transparent shell above the molecule as the camera moves down.
 w.y=mix(w.y,neck+.08*unit,drain);
 float gathered=feed*(1.-smoothstep(.02,.74,(w.y-neck)/unit));
 gathered=mix(gathered,1.,drain*drain);
 float rail=2.*smoothstep(.479,.521,v.x)-1.;
 w.xz=mix(w.xz,rail*.525*unit*vec2(cos(angle),sin(angle)),gathered);
#endif
 wpos=w.xyz;vec4 mv=viewMatrix*w;eye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;
}`;
const frag=`
varying vec2 v;varying vec3 n,eye,wpos;varying float heat,stretch,fall;
uniform sampler2D photo,detail;uniform float t,face,day,gild,plate,landing,unit,feed;uniform vec2 cursor;uniform mat3 normalMatrix;
float hash(vec2 p){return fract(sin(dot(p,vec2(45.768,32.414)))*47127.17);}
float soft(vec3 d,vec3 c,float w){return smoothstep(w,1.,dot(d,normalize(c)));}
vec3 room(vec3 r){
 float up=smoothstep(-.9,1.,r.y);
 vec3 c=mix(vec3(.004,.007,.012),vec3(.02,.04,.07),up);
 // two tall softboxes, a horizon line and a red lamp behind him
 float box=(1.-smoothstep(.0,.10,abs(r.x+.46-cursor.x*.4)-.10))*smoothstep(-.35,.25,r.y)*(1.-smoothstep(.6,1.02,r.y));
 float strip=(1.-smoothstep(.0,.05,abs(r.x-.34-cursor.x*.3)-.025))*smoothstep(-.7,.1,r.y);
 c+=vec3(2.9,2.4,1.8)*box+vec3(1.5,1.4,1.25)*strip;
 c+=vec3(.9,.19,.07)*pow(max(dot(r,normalize(vec3(.98,-.08,.02))),0.),11.)*.55;
 c+=vec3(.16,.27,.42)*pow(max(dot(r,normalize(vec3(-.9,-.2,.3))),0.),3.)*.5;
 c+=vec3(.5,.36,.2)*(1.-smoothstep(.0,.07,abs(r.y+.12)))*.22;
 return c;
}
void main(){
 vec4 d=texture2D(detail,v);float a=smoothstep(.06,.86,d.b)*smoothstep(0.,.13,v.y);
 vec3 rgb=texture2D(photo,v).rgb;
 vec2 xy=d.rg*2.-1.;vec3 fine=normalize(normalMatrix*normalize(vec3(xy,sqrt(max(.02,1.-dot(xy,xy))))));
 float liquid=smoothstep(.0,.06,fall);
 vec3 N=normalize(mix(fine,normalize(n),max(liquid,smoothstep(0.,.05,fall))));
 if(!gl_FrontFacing)N=-N;
 float luma=dot(rgb,vec3(.225,.68,.095));
 vec3 key=normalize(vec3(-.62+.8*cursor.x,.5+.35*cursor.y,.9));
 float lit=max(dot(N,key),0.),edge=1.-clamp(dot(eye,N),0.,1.);
 // The photograph keeps its own light. Moving the key light only leans on it.
 vec3 c=mix(vec3(luma),rgb,.93)*(.7+.42*lit+.14*day);
 c+=rgb*vec3(1.,.72,.5)*pow(lit,6.)*.34;
 c+=vec3(1.,.2,.06)*pow(edge,2.6)*max(0.,N.x)*(.12+.8*luma)*.62;
 c+=vec3(.36,.55,.85)*pow(edge,3.2)*max(0.,-N.x)*(.1+.5*luma)*.4;
 c=mix(c,rgb*(.86+.2*lit),plate);
#ifdef MELT
 vec3 R=reflect(-eye,N);
 float fres=.05+.95*pow(edge,4.);
 vec3 wax=mix(rgb,vec3(luma)*vec3(1.25,.92,.7),.35)*(.42+.72*lit);
 wax+=vec3(.75,.16,.05)*rgb*pow(1.-min(1.,abs(dot(N,key))),2.)*.7;
 wax+=room(R)*(fres*.9+.1);
 vec3 metal=mix(vec3(1.,.66,.24),vec3(1.,.87,.62),fres);
 vec3 gold=metal*(room(R)+vec3(.05,.03,.012)+.16*lit*lit)+vec3(1.,.86,.6)*pow(max(dot(R,key),0.),60.)*1.4;
 gold+=rgb*metal*.22*(1.-smoothstep(.1,.5,fall));
 float turn=smoothstep(.006,.085,fall+.012*sin(v.x*70.+v.y*31.));
 // A hot edge travels down the jaw. The metal brightens where the liquid narrows.
 float front=gild-.30 + .028*sin(24.*v.x)+.026*cos(v.x*53.+v.y*6.);
 float rim=exp(-abs(v.y-front)*100.);
 turn=max(turn,smoothstep(-.025,.035,front-v.y));
 gold+=vec3(.39,.155,.018)*(.4+.6*fres);
 c=mix(c,wax,liquid);c=mix(c,gold,turn)+rim*vec3(.65,.33,.06);
 // Hand off the moving surface to the individual flows above the backbone.
 float ripple=.085*sin(27.*v.x+1.4)+.025*sin(79.*v.x-2.1);
 a*=smoothstep(-.012,.195,(wpos.y-landing)/unit+1.06*ripple);
 a*=smoothstep(.0,.13,v.y-.223*feed+.28*ripple*feed);
 // Open the underside between the two streams as the jaw separates.
 float cleft=1.-smoothstep(.19,.61,(wpos.y-landing)/unit+.8*ripple);
 a*=1.-feed*cleft*(1.-smoothstep(.014,.076,abs(v.x-.5)));
 c=mix(c,gold,smoothstep(.0,.72,feed)*(1.-smoothstep(.0,.56,(wpos.y-landing)/unit)));
 // Skin that has been pulled thin opens up instead of smearing.
 float finger=.55+.9*(.5+.5*sin(v.x*118.+3.*sin(v.y*9.)))*(.6+.4*sin(v.x*41.+1.7));
 a*=1.-smoothstep(3.4,8.,stretch*finger);
#endif
 float g=hash(gl_FragCoord.xy+fract(t)*61.)-.5;c+=g*.012;
 a*=face;if(a<.004)discard;
 gl_FragColor=vec4(max(c,0.),a);
 #include <colorspace_fragment>
}`;
export const beadpaint={
 vertexShader:'varying vec3 n,eye;void main(){mat4 m=modelViewMatrix*instanceMatrix;n=normalize(mat3(m)*normal);vec4 p=m*vec4(position,1.);eye=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 n,eye;uniform vec2 cursor;uniform float a;${frag.slice(frag.indexOf('vec3 room('),frag.indexOf('void main(){'))}
 void main(){vec3 N=normalize(n),R=reflect(-eye,N);float f=.05+.95*pow(1.-clamp(dot(N,eye),0.,1.),4.);
  vec3 c=mix(vec3(1.,.66,.24),vec3(1.,.87,.62),f)*(room(R)*1.1+vec3(.10,.06,.024)+.3*max(N.y,0.)*vec3(1.,.8,.6));gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
 }`};
const flat='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const wallpaint=`varying vec2 v;uniform sampler2D photo;uniform float a;void main(){
 vec2 e=smoothstep(vec2(0.),vec2(.24,.2),v)*smoothstep(vec2(0.),vec2(.24,.2),1.-v);
 gl_FragColor=vec4(texture2D(photo,(v-.5)*1.22+.5).rgb*.82,a*e.x*e.y);
 #include <colorspace_fragment>
}`;
export async function relief(id,{low=false,melt=false,backdrop=true}={}){
 const base='/relief/'+id;
 const [photo,detail,shape,far,flow]=await Promise.all([
  picture(base+'-c.webp'),picture(base+'-n.webp',false),geometry(base+'-z.bin'),
  backdrop?picture(base+'-b.webp'):null,melt?meltdown('/relief/melt'+(low?'-s':'')+'.bin'):null]);
 const group=new T.Group(),W=SPAN,H=SPAN*ASPECT;
 const geo=flow?new T.PlaneGeometry(1,1,flow.w-1,flow.h-1):new T.PlaneGeometry(1,1,low?96:176,low?120:220);
 const p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){const u=uv.getX(i),y=1-uv.getY(i);p.setXYZ(i,(u-.5)*W,(.5-y)*H,shape.at(u,y)*W)}
 geo.computeVertexNormals();
 const uniforms={photo:{value:photo},detail:{value:detail},t:{value:0},cursor:{value:new T.Vector2()},day:{value:0},face:{value:1},
  breath:{value:0},gild:{value:0},landing:{value:-12},plate:{value:0},melt:{value:0},frames:{value:flow?.n??1},
  cells:{value:new T.Vector2(flow?.w??1,flow?.h??1)},flow:{value:flow?.texture??null},feed:{value:0},neck:{value:0},unit:{value:1},angle:{value:0},drain:{value:0}};
 const surface=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,side:T.DoubleSide,
  defines:flow?{MELT:1,SPAN:SPAN.toFixed(2)}:{}}));
 surface.renderOrder=2;surface.frustumCulled=false;group.add(surface);
 let wall;
 if(far){
  wall=new T.Mesh(new T.PlaneGeometry(W*1.5,H*1.5),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{photo:{value:far},a:{value:1}},vertexShader:flat,fragmentShader:wallpaint}));
  wall.position.z=-1.75;wall.renderOrder=0;group.add(wall);
 }
 const phase=[...id].reduce((s,c)=>s+c.charCodeAt(0),0)%7;
 return {group,surface,uniforms,shape,flow,inside:(u,y)=>shape.at(u,y)>-.42&&Math.abs(u-.5)<.44,update(t,x,y,day,{melt:m=0,opacity=1,gild=0,plate=0}={}){
  uniforms.t.value=t;uniforms.cursor.value.set(x,-y);uniforms.day.value=day?1:0;uniforms.breath.value=Math.sin(t*1.29+phase);
  uniforms.melt.value=m;uniforms.face.value=opacity;uniforms.gild.value=gild;uniforms.plate.value=plate;
  if(wall)wall.material.uniforms.a.value=opacity*(day?.35:1);
 },close(){for(const q of [photo,detail,far]){q?.image?.close?.();q?.dispose()}flow?.texture.dispose()}};
}

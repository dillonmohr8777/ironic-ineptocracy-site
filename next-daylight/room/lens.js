// The camera's glass and film. Used only while the shot is close to him.
//   1. The scene is drawn in linear light, with depth.
//   2. A soft copy is what the cell bends when you look through it.
//   3. Focus falls off by distance, bright areas bleed, light streams through gaps.
//   4. Everything lands on the canvas over the existing sky.
import * as T from 'three';

const vertexShader='varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const head='precision highp float;varying vec2 uv0;\n';

// Gather blur on a golden spiral. A sample counts only where its own circle of
// confusion reaches the pixel, so sharp edges stay clean against a soft ground.
const focusShader=head+`
layout(location=1) out highp vec4 cover;
uniform sampler2D source,depths;
uniform vec2 texel,span;uniform float focus,strength,limit;uniform int taps;
float dist(vec2 u){float z=texture2D(depths,u).r;return span.x*span.y/max(1e-9,span.y-z*(span.y-span.x));}
float circle(float z){return clamp(strength*(z-focus)/z,-limit,limit);}
void main(){
 float z=dist(uv0),mine=circle(z);
 vec4 sum=texture2D(source,uv0);float total=1.,near=0.;
 float reach=limit,golden=2.39996323,seed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
 for(int i=1;i<64;i++){
  if(i>=taps)break;
  float r=sqrt(float(i)/float(taps))*reach,a=float(i)*golden+seed;
  vec2 u=uv0+vec2(cos(a),sin(a))*r*texel;
  float zz=dist(u),c=circle(zz),size=abs(c);
  if(zz>z)size=min(size,abs(mine)*1.6);
  float w=smoothstep(r-.9,r+.9,size);
  vec4 s=min(texture2D(source,u),vec4(2.6));
  // Bright points open into discs instead of averaging away.
  float lum=dot(s.rgb,vec3(.3,.6,.1));
  float k=w*(1.+min(lum,5.)*.55);
  sum+=s*k;total+=k;
  if(c<0.&&zz<z)near+=w;
 }
 gl_FragColor=sum/total;
 cover=vec4(max(smoothstep(.45,1.7,abs(mine)),smoothstep(.02,.32,near/float(taps))),0.,0.,1.);
}`;

const shrinkShader=head+`
uniform sampler2D source;uniform vec2 texel;uniform float floor0;
void main(){
 vec4 c=texture2D(source,uv0)*.25;
 c+=(texture2D(source,uv0+texel)+texture2D(source,uv0-texel)+texture2D(source,uv0+vec2(texel.x,-texel.y))+texture2D(source,uv0+vec2(-texel.x,texel.y)))*.125;
 c+=(texture2D(source,uv0+vec2(2.*texel.x,0.))+texture2D(source,uv0-vec2(2.*texel.x,0.))+texture2D(source,uv0+vec2(0.,2.*texel.y))+texture2D(source,uv0-vec2(0.,2.*texel.y)))*.0625;
 if(floor0>0.){float l=max(c.r,max(c.g,c.b));c.rgb=min(c.rgb,vec3(14.))*smoothstep(floor0*.6,floor0*1.7,l);}
 gl_FragColor=c;
}`;
const growShader=head+`
uniform sampler2D source,under;uniform vec2 texel;uniform float keep;
void main(){
 vec4 c=texture2D(source,uv0)*.25;
 c+=(texture2D(source,uv0+texel)+texture2D(source,uv0-texel)+texture2D(source,uv0+vec2(texel.x,-texel.y))+texture2D(source,uv0+vec2(-texel.x,texel.y)))*.0625;
 c+=(texture2D(source,uv0+vec2(texel.x,0.))+texture2D(source,uv0-vec2(texel.x,0.))+texture2D(source,uv0+vec2(0.,texel.y))+texture2D(source,uv0-vec2(0.,texel.y)))*.125;
 gl_FragColor=texture2D(under,uv0)+c*keep;
}`;
// Light that reaches the lens through the gaps he leaves.
const shaftShader=head+`
uniform sampler2D depths;uniform vec2 sun;uniform float aspect;
void main(){
 vec2 to=sun-uv0;float far=length(to*vec2(aspect,1.));
 vec2 stepv=to*min(1.,.62/max(far,.001))/30.;
 float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(41.3,289.1)))*45758.5453);
 vec2 u=uv0+stepv*jitter;float sum=0.,w=1.,all=0.;
 for(int i=0;i<30;i++){
  float open=step(.9999995,texture2D(depths,u).r);
  sum+=open*w;all+=w;w*=.955;u+=stepv;
 }
 gl_FragColor=vec4(vec3(sum/all*exp(-far*1.35)),1.);
}`;
const printShader=head+`
uniform sampler2D sharp,soft,cover,glow,shafts;
uniform vec2 centre,texel,sun;uniform vec3 shaftTint;
uniform float amount,day,tick,speed,aspect,shaftGain,glowGain,flash,ripple,dark;
vec4 smoothed(vec2 u){vec2 e=texel*1.9;return texture2D(soft,u)*.28+(texture2D(soft,u+vec2(e.x,e.y*.4))+texture2D(soft,u+vec2(-e.y*.4*e.x/e.y,e.y))+texture2D(soft,u-vec2(e.x,e.y*.4))+texture2D(soft,u-vec2(-e.y*.4*e.x/e.y,e.y)))*.18;}
vec4 pick(vec2 u){float k=texture2D(cover,u).r;return k<.004?texture2D(sharp,u):mix(texture2D(sharp,u),smoothed(u),k);}
vec3 encode(vec3 c){c=max(c,vec3(0.));return mix(1.055*pow(c,vec3(.41666))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
vec3 shoulder(vec3 c){vec3 k=vec3(.7);vec3 over=max(c-k,vec3(0.));return min(c,k)+(1.-k)*(1.-exp(-over/(1.-k)));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 vec2 from=uv0-centre,u=uv0;
 float r=length(from*vec2(aspect,1.));
 // Passing through the membrane bends the picture for an instant.
 if(ripple>0.){float front=(r-ripple*.85)*3.4,wave=sin(r*21.-ripple*9.)*exp(-front*front);u+=from/max(r,.02)*wave*.032*sin(min(1.,ripple)*3.14159);}
 vec4 c;
 if(speed>.0008){
  c=vec4(0.);float j=hash(gl_FragCoord.xy+fract(tick)*31.);
  for(int i=0;i<9;i++)c+=pick(u-from*speed*(float(i)+j)/9.);
  c/=9.;
 }else{
  c=pick(u);
  // Glass fringes only the corners.
  float edge=.0016*amount*r*r;
  c.r=mix(c.r,pick(u-from*edge*2.).r,step(.0001,edge));
  c.b=mix(c.b,pick(u+from*edge*2.).b,step(.0001,edge));
 }
 vec3 light=c.rgb/max(c.a,.0001);
 vec3 bleed=texture2D(glow,u).rgb*glowGain*amount;
 vec3 beam=shaftTint*texture2D(shafts,u).r*shaftGain;
 light+=bleed/max(c.a,.25)*step(.02,c.a)+beam;
 // Grade. Day holds warm shadows, Night holds blue ones and lets red stay red.
 float l=dot(light,vec3(.2126,.7152,.0722));
 vec3 graded=mix(vec3(l),light,mix(1.09,1.05,day));
 graded=mix(graded,graded*mix(vec3(.86,.97,1.16),vec3(1.05,.99,.93),day),.55*(1.-smoothstep(.0,.42,l)));
 graded=pow(max(graded,vec3(0.)),vec3(mix(1.085,1.05,day)))*1.045;
 light=mix(light,graded,amount);
 light=mix(light,shoulder(light),step(.0001,amount));
 light+=flash*mix(vec3(.85,.93,1.),vec3(1.,.93,.80),day);
 vec3 outc=encode(light)*c.a+encode(bleed*.8)*(1.-c.a)*.55*amount;
 float v=amount*dark*smoothstep(.42,1.18,r)*mix(.62,.34,day);
 float a=1.-(1.-c.a)*(1.-v);
 outc*=1.-v;
 float g=hash(gl_FragCoord.xy+floor(tick*24.)*vec2(17.1,9.7))+hash(gl_FragCoord.xy+vec2(31.7,11.3)+floor(tick*24.)*7.3)-1.;
 outc+=g*mix(.021,.016,day)*amount*(1.-.55*l);
 gl_FragColor=vec4(max(outc,vec3(0.)),a);
}`;

export function lens(renderer,low){
 const gl=renderer.getContext();
 const able=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 if(!able||!gl.getParameter)return null;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const eye=new T.OrthographicCamera(-1,1,1,-1,0,1),page=new T.Scene(),sheet=new T.Mesh(geometry);
 sheet.frustumCulled=false;page.add(sheet);
 const make=(fragmentShader,uniforms,extra={})=>new T.ShaderMaterial({vertexShader,fragmentShader,depthTest:false,depthWrite:false,
  uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),...extra});
 const v2=()=>new T.Vector2();
 const focus=make(focusShader,{source:null,depths:null,texel:v2(),span:v2(),focus:1,strength:0,limit:1,taps:low?24:46});
 const shrink=make(shrinkShader,{source:null,texel:v2(),floor0:0}),grow=make(growShader,{source:null,under:null,texel:v2(),keep:1});
 const shaft=make(shaftShader,{depths:null,sun:v2(),aspect:1});
 const print=make(printShader,{sharp:null,soft:null,cover:null,glow:null,shafts:null,centre:v2(),texel:v2(),sun:v2(),shaftTint:new T.Vector3(),
  amount:0,day:0,tick:0,speed:0,aspect:1,shaftGain:0,glowGain:0,flash:0,ripple:0,dark:1},
  {transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
 const plain={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false};
 // Stands in for the focus mask when everything is sharp.
 const none=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);none.needsUpdate=true;
 let sizeKey='',frame,soft,mist,rays,down=[],up=[];
 function free(){for(const t of [frame,soft,mist,rays,...down,...up]){t?.depthTexture?.dispose();t?.dispose()}down=[];up=[];frame=soft=mist=rays=undefined}
 function resize(w,h){
  const key=w+'x'+h;if(key===sizeKey)return;
  sizeKey=key;free();
  const depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);depthTexture.format=T.DepthFormat;
  frame=new T.WebGLRenderTarget(w,h,{...plain,depthBuffer:true,depthTexture});
  const half=n=>Math.max(2,Math.round(n));
  soft=new T.WebGLRenderTarget(half(w/2),half(h/2),{...plain,count:2});
  mist=new T.WebGLRenderTarget(half(w/4),half(h/4),plain);
  rays=new T.WebGLRenderTarget(half(w/4),half(h/4),plain);
  for(let i=0,k=2;i<(low?4:5);i++,k*=2){
   down.push(new T.WebGLRenderTarget(half(w/k),half(h/k),plain));
   up.push(new T.WebGLRenderTarget(half(w/k),half(h/k),plain));
  }
 }
 function run(material,target){sheet.material=material;renderer.setRenderTarget(target);renderer.render(page,eye)}
 const set=(m,values)=>{for(const [k,v] of Object.entries(values)){const u=m.uniforms[k];if(u.value?.set&&Array.isArray(v))u.value.set(...v);else u.value=v}};
 return {
  // draw(world) fills the frame. draw(cell) adds the cell, which may read .mist.
  expose({camera,width,height,drawSky,drawWorld,drawCell,look}){
   resize(width,height);
   const auto=renderer.autoClear,shade=renderer.getClearColor(new T.Color()),clearAlpha=renderer.getClearAlpha();
   renderer.setRenderTarget(null);renderer.autoClear=true;drawSky();
   renderer.setClearColor(0,0);
   renderer.setRenderTarget(frame);drawWorld();
   renderer.autoClear=false;
   if(drawCell){
    set(shrink,{source:frame.texture,texel:[2.2/width,2.2/height],floor0:0});run(shrink,mist);
    renderer.setRenderTarget(frame);drawCell(mist.texture);
   }
   const limit=Math.min(low?15:26,look.blur*height*.5*1.15);
   if(look.blur>.0002){
    set(focus,{source:frame.texture,depths:frame.depthTexture,texel:[2/width,2/height],span:[camera.near,camera.far],focus:look.focus,strength:look.blur*height*.5,limit:Math.max(1,limit)});
    run(focus,soft);
   }
   const blurred=look.blur>.0002;
   let source=blurred?soft.textures[0]:frame.texture;
   for(let i=0;i<down.length;i++){
    const w=i?down[i-1].width:source.image.width,h=i?down[i-1].height:source.image.height;
    set(shrink,{source,texel:[1/w,1/h],floor0:i?0:look.threshold});run(shrink,down[i]);source=down[i].texture;
   }
   for(let i=down.length-2;i>=0;i--){
    const from=i===down.length-2?down[i+1]:up[i+1];
    set(grow,{source:from.texture,under:down[i].texture,texel:[1/from.width,1/from.height],keep:.82});run(grow,up[i]);
   }
   if(look.shafts>.001){set(shaft,{depths:frame.depthTexture,sun:look.sun,aspect:width/height});run(shaft,rays)}
   set(print,{sharp:frame.texture,soft:blurred?soft.textures[0]:frame.texture,cover:blurred?soft.textures[1]:none,glow:up[0].texture,shafts:rays.texture,
    centre:look.centre,texel:[1/width,1/height],sun:look.sun,shaftTint:look.shaftTint,amount:blurred?look.amount:Math.max(.0001,look.amount),day:look.day,tick:look.tick,speed:look.speed,
    aspect:width/height,shaftGain:look.shafts,glowGain:look.glow,flash:look.flash,ripple:look.ripple,dark:look.dark});
   run(print,null);
   renderer.setClearColor(shade,clearAlpha);renderer.autoClear=auto;
  },
  // Ask for every program early. Browsers that can will compile them off the main path.
  // Nothing waits on the result, so leaving the page halfway is safe.
  warm(scene,camera,w,h,pairs){
   resize(w,h);
   const before=renderer.getRenderTarget(),kept=pairs.map(([mesh])=>mesh.material);
   renderer.setRenderTarget(frame);
   for(const [mesh,material] of pairs)mesh.material=material;
   renderer.compile(scene,camera);
   pairs.forEach(([mesh],i)=>{mesh.material=kept[i]});
   for(const [m,t] of [[focus,soft],[shrink,mist],[grow,mist],[shaft,rays],[print,null]]){sheet.material=m;renderer.setRenderTarget(t);renderer.compile(page,eye)}
   renderer.setRenderTarget(before);
  },
  close(){free();geometry.dispose();for(const m of [focus,shrink,grow,shaft,print])m.dispose();none.dispose()}
 };
}

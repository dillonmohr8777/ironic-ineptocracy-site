import {PITCH,RADIUS,TURNS} from './vertical.mjs';
import {sky} from './gel';
import {BOND_RANK,FACE,CHEEK,PORE,HOLD} from './shot.mjs';

const f1=v=>Number(v).toFixed(6);
export const common=`
uniform float height,crown,progress,unit,yaw,tick;
uniform sampler2D costume;
uniform vec2 spot;
const float tau=6.28318530718;
const vec3 ruby=vec3(.82,.005,.022),cobalt=vec3(.006,.078,.71);
float releaseAt(float rank){return .245+.325*pow(max(rank,0.),.49);}
// The skin around the cell the lens is following is the last to go.
float leaves(float rank,vec2 px){
  float near=1.-smoothstep(33.,54.,length(px-spot));
  return max(releaseAt(rank),near*(${f1(HOLD)}+.004*rank));
}
vec3 body(vec3 q){
  float chest=smoothstep(.43,.75,q.y)*(1.-smoothstep(.77,.9,q.y));
  q.z+=chest*.0027*sin(tick*1.43);
  q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;
  return q*height+vec3(0.,crown-height,0.);
}`;

// Each deeper photograph lies on the one above and takes over once the lens is
// close enough to need it. All of them share the pixels of the costume plate.
export const photograph=`
uniform sampler2D face,cheek,pore;
uniform vec3 depths;
float pane(vec2 q,float soft){vec2 e=smoothstep(vec2(0.),vec2(soft),q)*smoothstep(vec2(0.),vec2(soft),1.-q);return e.x*e.y;}
vec4 photograph(vec2 px,float grain){
  vec4 color=texture2D(costume,vec2(px.x/887.,1.-px.y/1774.));
  vec2 q=(px-vec2(${f1(FACE[0])},${f1(FACE[1])}))/vec2(${f1(FACE[2])},${f1(FACE[3])});
  float a=depths.x*pane(q,.075);
  if(a>0.)color=mix(color,texture2D(face,vec2(q.x,1.-q.y)),a);
  vec2 w=(px-spot)/${f1(CHEEK)}+.5;
  a=depths.y*pane(w,.17)*(1.-smoothstep(.09,.24,grain));
  if(a>0.)color.rgb=mix(color.rgb,texture2D(cheek,vec2(w.x,1.-w.y)).rgb,a);
  w=(px-spot)/${f1(PORE)}+.5;
  a=depths.z*pane(w,.20)*(1.-smoothstep(.016,.044,grain));
  if(a>0.)color.rgb=mix(color.rgb,texture2D(pore,vec2(w.x,1.-w.y)).rgb,a);
  return color;
}`;

// Exact outline of each cell at any magnification, from the same seeds that made
// the map. Returns distance to the edge of the cell called mine, or of the owner.
export const outline=`
uniform highp sampler2D seeds;
float owner(vec2 px,out float rank){
  ivec2 g=ivec2(floor((px-.5)/9.));float a=1e9,b=1e9;rank=-1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 k=g+ivec2(x,y);if(k.x<0||k.y<0||k.x>98||k.y>197)continue;
    vec4 t=texelFetch(seeds,k,0);float d=distance(px,t.xy);
    if(d<a){b=a;a=d;rank=t.z;}else if(d<b)b=d;
  }
  return .5*(b-a);
}
float within(vec2 px,float mine,float slack){
  ivec2 g=ivec2(floor((px-.5)/9.));float a=1e3,b=1e3;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 k=g+ivec2(x,y);if(k.x<0||k.y<0||k.x>98||k.y>197)continue;
    vec4 t=texelFetch(seeds,k,0);float d=distance(px,t.xy);
    if(abs(t.z-mine)<slack)a=d;else b=min(b,d);
  }
  return .5*(b-a);
}`;

// Each instance starts on the front of a garment or exposed skin. Each is
// permanently assigned a place on one of the two strands or a white bond.
export const cellVertex=common+`
attribute vec3 home;
attribute vec3 info;
attribute vec3 slot;
uniform float top,scale,turn,amount,leave,gap,pulse,clearing,shy;
uniform vec3 eyeP,cellP;
varying vec2 disc;
varying vec3 tint,middle;
varying float focus,phase,journey,depth,radius,lit,pale;
#ifdef CLOSE
varying vec2 chip;varying vec3 chipShape;varying float mine;
#endif
void main(){
  vec2 from0=vec2(home.x*1728.+434.,1753.-home.y*1728.);
  float age=progress-leaves(slot.x,from0);
  if(age<0.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float f=clamp(age/.064,0.,1.);
  float side=home.x<0.?-1.:1.;
  float seed=info.y;
  float phi=info.x*tau;
  float white=slot.y;
  vec3 origin=body(home);
  vec2 uv0=vec2(from0.x/887.,1.-from0.y/1774.);
  vec3 from=texture2D(costume,uv0).rgb;
  // Rank zero is the leading tip. Newly freed cells join at the top and
  // wind downwards. A bond holds its cohort together across the two rails.
  float rank=mix(slot.x,(floor(slot.x*49.)+.5)/49.,white);
  float s=${f1(TURNS)}*max(0.,amount-rank);
  // Ease into the first turn before arrival, avoiding a flat ledge.
  float feed=(1.-f)*(.22+.18*seed);

  float theta=turn+tau*(s-feed);
  vec3 radial=vec3(cos(theta),0.,sin(theta));
  vec3 across=vec3(-sin(theta),0.,cos(theta));
  float r=${f1(RADIUS)};
  vec3 stem=vec3(0.,top-${f1(PITCH)}*scale*s,0.);
  // One bond is left open in the middle for the cell the lens is following.
  float waits=white*step(abs(rank-${f1(BOND_RANK)}),.004);
  float along=mix(slot.z,(slot.z<0.?-1.:1.)*(gap+(1.-gap)*abs(slot.z)),waits);
  vec3 axis=radial*mix(side,along,white);
  float bundle=.065*sqrt(seed)*(1.-white);
  vec3 normal=normalize(2.04*across+vec3(0.,3.39,0.));
  vec3 target=stem+scale*(r*axis+bundle*(cos(phi)*radial+sin(phi)*normal));
  // An initial lateral impulse peels neighbouring pieces off the silhouette.
  // The free fall accelerates, curves around the body and catches the rail.
  float fan=sin(3.14159265*f);
  float filament=floor(seed*5.)/5.;
  float whirl=4.4*f+2.2*filament+home.y*3.8;
  float spray=pow(info.x,7.);
  float drift=sin(tick*1.56+phi+home.y*17.);
  float spread=.27+.22*filament+.43*spray;
  vec3 offset=vec3(side*(spread+.32*sin(whirl))+.084*sin(phi),.095*sin(whirl+phi),
                   .39*cos(whirl)+.18*sin(phi+f*3.)+.18);
  offset+=.052*drift*vec3(sin(phi),1.,cos(phi));
  vec3 track=target;
  track.y+=unit*fan*(.21+.22*filament);
  vec3 pos=mix(origin,track,vec3(smoothstep(.31,1.,f),f*f*(2.-f),smoothstep(.08,1.,f)))+unit*fan*offset;
  vec3 dye=side<0.?ruby:cobalt;
  float change=smoothstep(.09,.73,f+.18*(seed-.5));
  tint=mix(from,mix(dye,vec3(.87,.93,1.),white),change);
  pale=white*change;
  depth=axis.z;
  focus=seed;
  phase=phi;
  journey=f;
  disc=position.xy;
  float size0=height*info.z;
  float size1=scale*mix(.021+.026*pow(info.x,1.8),.026+.005*seed,white);
  float size=mix(size0,size1,smoothstep(.14,1.,f));
  size=size*(1.-fan*.37)+unit*fan*(.003+.021*pow(seed,20.));
  size*=1.-smoothstep(.0,.15,leave-s);
  // Light runs both ways along the molecule from the bond that just closed.
  float away=abs(s-${f1(TURNS)}*max(0.,amount-${f1(BOND_RANK)}));
  float wave=(away-pulse*3.2)*2.4;
  lit=pulse<0.?0.:exp(-wave*wave)*exp(-pulse*.8)+.30*exp(-away*2.1)*smoothstep(0.,.12,pulse);
  float stretch=1.+fan*.32;
#ifdef CLOSE
  // Nothing may drift between the lens and the cell it follows.
  if(clearing>0.){
    vec3 line=cellP-eyeP;float u=dot(pos-eyeP,line)/dot(line,line);
    if(u<1.08){
      vec3 c=eyeP+line*clamp(u,0.,1.),off=pos-c;float l=length(off),need=clearing*(.55+clamp(u,0.,1.))+size;
      if(l<need)pos=c+off/max(l,1e-5)*need;
    }
  }
  size*=smoothstep(shy,shy*2.3,length(pos-eyeP)/max(1e-5,size));
  stretch=1.;
  // Fresh pieces keep the outline and the photograph they were cut from.
  float cut=1.-smoothstep(.10,.30,f),reach=max(size,11.5/1728.*height*cut);
  if(size<=0.)reach=0.;
  chipShape=vec3(size/max(reach,1e-6),reach*1728./height,cut);mine=slot.x;
  float roll=(seed-.5)*5.*smoothstep(0.,.5,f),cr=cos(roll),sr=sin(roll);
  chip=from0+vec2(disc.x*cr+disc.y*sr,disc.x*sr-disc.y*cr)*chipShape.y;
  size=reach;
#endif
  vec4 view=modelViewMatrix*vec4(pos,1.);
  middle=view.xyz;radius=size;
  view.xy+=disc*size*vec2(1.,stretch);
  gl_Position=projectionMatrix*view;
}`;
export const cellFragment=`
uniform float day,near,total;
uniform mat4 projectionMatrix;
uniform sampler2D costume,grainMap;
uniform vec2 spot;
varying vec2 disc;
varying vec3 tint,middle;
varying float focus,phase,journey,depth,radius,lit,pale;
${sky}
#ifdef CLOSE
varying vec2 chip;varying vec3 chipShape;varying float mine;
${photograph}
${outline}
#endif
void main(){
  if(radius<=0.)discard;
  vec2 q=disc;vec3 dyed=tint;float r0=radius;
#ifdef CLOSE
  q=disc/max(chipShape.x,1e-4);r0=radius*chipShape.x;
  float cut=chipShape.z;
  if(cut>.001){
    float shape=mix(1.-length(q),within(chip,mine,.6/total)*.34,cut);
    if(shape<0.)discard;
    vec4 seen=photograph(chip,max(length(dFdx(chip)),length(dFdy(chip))));
    if(seen.a<.1&&cut>.5)discard;
    dyed=mix(tint,seen.rgb,smoothstep(0.,.6,cut));
    q*=mix(1.,.62,cut);
  }
#endif
  float d=dot(q,q);
  if(d>1.)discard;
  vec3 n=vec3(q,sqrt(max(.0,1.-d)));
#ifdef CLOSE
  // True spheres, so neighbours press into each other instead of overlapping like coins.
  vec3 hit=middle+n*r0*(1.-chipShape.z);vec4 clip=projectionMatrix*vec4(hit,1.);
  gl_FragDepth=clamp(.5+.5*clip.z/clip.w,0.,1.);
#endif
  vec3 E=normalize(-middle),N=normalize((vec4(n,0.)*viewMatrix).xyz),V=normalize((vec4(E,0.)*viewMatrix).xyz);
  float light=max(0.,dot(n,normalize(vec3(-.55,.66,.72))));
  float edge=1.-n.z,rim=pow(max(edge,0.),2.1);
  float glint=pow(max(0.,dot(n,normalize(vec3(-.42,.50,.76)))),64.);
  // Gel, not enamel: light enters above and pools low on the far side.
  float pool=pow(max(dot(n,normalize(vec3(.50,-.62,.42))),0.),3.);
  float nucleus=1.-smoothstep(.17,.44,length(q-.15*vec2(cos(phase),sin(phase))));
  vec3 rgb=dyed*(.40+.66*light+.17*focus-.24*nucleus);
  rgb+=(dyed*1.15+dyed*dyed*.7)*pool*mix(.62,.88,day)*(1.-.75*pale);
  rgb+=sky(reflect(-V,N),day)*(.035+.62*rim)*mix(1.4,.72,day)+vec3(.95,.97,1.)*(.74*glint+.13*rim);
#ifdef CLOSE
  // Under the lens each one is a bead of gel in the same light as the skin.
  if(near>0.){
    vec4 g=texture2D(grainMap,q*.26+vec2(phase*.37,focus*3.1)),h=texture2D(grainMap,q*.75+vec2(focus*5.3,phase*.21));
    vec3 M=normalize(N+(vec3(g.r,h.r,g.b)-.5)*.22);
    float ndv=n.z,wide=pow(1.-ndv,2.4);
    vec3 stain=mix(vec3(1.55)-1.42*normalize(dyed+.02)*vec3(1.,1.05,1.04),vec3(.30,.20,.13),pale)*mix(1.6,1.35,day);
    vec3 through=sky(normalize(-V-M*.62),day)*exp(-stain*(.30+1.15*ndv)*(.75+.5*g.r));
    vec3 key=mix(normalize(vec3(.58,.52,.62)),normalize(vec3(-.52,.58,.63)),day);
    float lamp=pow(clamp(dot(M,key)*.5+.5,0.,1.),2.2);
    vec3 skin=mix(dyed,vec3(.70,.715,.74),pale);
    vec3 c=skin*(mix(vec3(.085,.105,.155),vec3(.30,.27,.235),day)+mix(vec3(.60,.74,1.),vec3(.98,.88,.74),day)*lamp*mix(.62,.72,day))*(1.-.30*nucleus*(1.-.4*pale));
    c+=through*mix(1.5,.72,day)*mix(vec3(1.),vec3(.92,.96,1.),pale);
    // Light pools on the side away from the lamp, as it does in glass.
    c+=skin*pow(max(dot(M,normalize(-key+V*.9)),0.),2.5)*mix(vec3(.22,.27,.36),vec3(.62,.50,.36),day)*mix(1.,.45,pale);
    c+=sky(reflect(-V,M),day)*(.03+.58*wide)+pow(max(dot(M,normalize(V+key)),0.),120.)*mix(vec3(.9,1.1,1.4),vec3(1.5,1.35,1.1),day);
    c*=1.-.42*smoothstep(.70,1.,d)*(1.-.5*wide);
    rgb=mix(rgb,c,near);
  }
#endif
  rgb*=mix(1.,.68+.32*depth,journey);
  rgb*=1.-mix(.30,.40,day)*smoothstep(.78,1.,d)*(1.-near);
  rgb+=lit*mix(dyed*(.55+1.1*rim)+vec3(.30,.17,.06)*rim,vec3(.50,.30,.13)*(.18+.9*rim),pale);
  float settle=smoothstep(.0,.23,journey);
#ifdef CLOSE
  settle=max(smoothstep(.12,.34,journey),settle*.25*light);
#endif
  rgb=mix(dyed*mix(1.,1.10,day),rgb,settle);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}`;

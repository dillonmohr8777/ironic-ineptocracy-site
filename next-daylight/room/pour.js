import {PITCH,RADIUS} from './vertical.mjs';

export const common=`
uniform float height,crown,progress,unit,yaw,tick;
uniform sampler2D costume;
const float tau=6.28318530718;
const vec3 ruby=vec3(.82,.005,.022),cobalt=vec3(.006,.078,.71);
float releaseAt(float rank){return .245+.325*pow(rank,.49);}
vec3 body(vec3 q){
  float chest=smoothstep(.43,.75,q.y)*(1.-smoothstep(.77,.9,q.y));
  q.z+=chest*.0027*sin(tick*1.43);
  q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;
  return q*height+vec3(0.,crown-height,0.);
}`;

// Each instance starts on the front of a garment or exposed skin. Each is
// permanently assigned a place on one of the two strands or a white bond.
export const cellVertex=common+`
attribute vec3 home;
attribute vec3 info;
attribute vec3 slot;
uniform float top,scale,turn,amount,leave;
varying vec2 disc;
varying vec3 tint;
varying float focus,phase,journey,depth;
void main(){
  float age=progress-releaseAt(slot.x);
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
  vec2 uv0=vec2((home.x*1728.+434.)/887.,1.-(1753.-home.y*1728.)/1774.);
  vec3 from=texture2D(costume,uv0).rgb;
  // Rank zero is the leading tip. Newly freed cells join at the top and
  // wind downwards. A bond holds its cohort together across the two rails.
  float rank=mix(slot.x,(floor(slot.x*49.)+.5)/49.,white);
  float s=4.65*max(0.,amount-rank);
  // Ease into the first turn before arrival, avoiding a flat ledge.
  float feed=(1.-f)*(.22+.18*seed);

  float theta=turn+tau*(s-feed);
  vec3 radial=vec3(cos(theta),0.,sin(theta));
  vec3 across=vec3(-sin(theta),0.,cos(theta));
  float r=${RADIUS.toFixed(4)};
  vec3 stem=vec3(0.,top-${PITCH.toFixed(4)}*scale*s,0.);
  vec3 axis=radial*mix(side,slot.z,white);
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
  vec4 view=modelViewMatrix*vec4(pos,1.);
  view.xy+=disc*size*vec2(1.,1.+fan*.32);
  gl_Position=projectionMatrix*view;
}`;
export const cellFragment=`
varying vec2 disc;
varying vec3 tint;
varying float focus,phase,journey,depth;
void main(){
  float d=dot(disc,disc);
  if(d>1.)discard;
  vec3 n=vec3(disc,sqrt(max(.0,1.-d)));
  float light=max(0.,dot(n,normalize(vec3(-.55,.66,.72))));
  float rim=pow(max(1.-n.z,0.),1.8);
  float glint=pow(max(0.,dot(n,normalize(vec3(-.4,.46,.8)))),27.);
  float reflected=pow(max(dot(n,normalize(vec3(.58,-.48,.66))),0.),8.);
  float nucleus=1.-smoothstep(.19,.44,length(disc-.13*vec2(cos(phase),sin(phase))));
  vec3 rgb=tint*(.48+.82*light+.36*reflected+.23*focus-.26*nucleus);
  rgb+=vec3(.95,.97,1.)*(.94*glint+.28*rim+.12*reflected);
  rgb*=mix(1.,.68+.32*depth,journey);
  rgb*=1.-.32*smoothstep(.76,1.,d);
  rgb=mix(tint,rgb,smoothstep(.0,.23,journey));
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}`;

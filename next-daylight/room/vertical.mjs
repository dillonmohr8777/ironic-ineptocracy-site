// Stage units are measured at the plane through the head. There are six
// vertical units in a viewport. The shared centre line is always x = 0.
export const TAU = Math.PI * 2;
export const PITCH = 2.12;
export const RADIUS = .525;
export const mix = (a,b,t) => a+(b-a)*t;
export function ease(a,b,x){
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return u*u*(3-2*u);
}
const meltKeys=[[0,0],[.083,.051],[.152,.115],[.206,.253],[.258,.438],[.302,.513],[.38,.566],[.474,.616],[.525,.676],[.552,.739],[.591,.834],[.626,.978],[.64,1]];
function mapTime(keys,t){
 for(let i=1;i<keys.length;i++){
  const [a,x]=keys[i-1],[b,y]=keys[i];
  if(t<=b)return mix(x,y,(t-a)/(b-a));
 }
 return 1;
}

// The lens is shifted once. Neither the subject nor its optical axis travels
// from side to side. Centred cuts use the same geometry as the website.
export function opticalAxis(compact,centred){
 return compact||centred ? .5 : .739;
}

export function verticalPose(p,aspect,compact,centred=false){
 const phone=compact&&!centred;
 const width=phone ? Math.min(1,aspect/.452) : centred ? 1 : Math.min(1,aspect/1.32);
 const close=ease(.014,.105,p)*(1-ease(.12,.25,p));
 const spill=ease(.111,.273,p);
 const sink=ease(.557,.616,p);
 const dive=ease(.59,.692,p);
 const macro=ease(.702,.841,p);
 const exit=ease(.845,.987,p);
 const headSize=phone?Math.min(.70,aspect*1.44):centred?1.04:Math.min(1.036,aspect*.705);
 const headScale=mix(headSize,(phone ? 0.445:.774)*width,spill)*(1+.114*close);
 const headY=mix(phone ? 0.55:-.38,phone?1.395:.637,spill)-.108*close;
 const base=phone ? 0.864:-.284;
 const unit=(phone ? 0.594:1)*width;
 const scale=unit*(1+1.39*dive+.79*macro);
 // The lower lip forms the leading edge. After the liquid has grown out of
 // frame, follow it down the length of the molecule and let the head pass up.
 const rootY=base+.145*unit*(1-ease(.214,.381,p));
 const travel=(1.078*dive+.84*macro)*PITCH*scale;
 const turns=1.71*ease(.214,.521,p)+.84*ease(.463,.646,p)+2.45*ease(.57,.85,p);
 const start=3.16*exit;
 const top=rootY+travel;
 const turn= -.24+.44*ease(.235,.561,p)+2.8*dive+2.34*macro;
 return {p,compact:phone,melt:mapTime(meltKeys,p),headScale,headY,close,spill,sink,
   unit,scale,dive,macro,exit,rootY,top,start,turns,turn,tip:top-turns*PITCH*scale};
}

export function railPoint(frame,s,rail,out){
 const a=frame.turn+TAU*s;
 const radius=frame.scale*RADIUS*(rail===0?1:-1);
 return out.set(Math.cos(a)*radius,frame.top-PITCH*frame.scale*s,Math.sin(a)*radius);
}

// Six stage units in a viewport. Both outfits share the same lens axis.
export const PITCH=2.04;
export const RADIUS=.539;
// Turns from the first cell to the last.
export const TURNS=4.65;
const mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return u*u*(3-2*u);
}
export function opticalAxis(compact,centred){
 return compact||centred ? .5 : .739;
}
// Pass the rank of one bond to keep it in the frame while the lens closes in.
export function verticalPose(p,aspect,compact,centred=false,viewportHeight=900,bond=undefined){
 const phone=compact&&!centred;
 // In phone landscape the film occupies the right column below a 54px mast.
 const short=!centred&&viewportHeight<=510;
 const unit=phone ? Math.min(short ? .81 : .53,aspect*1.32) : centred ? 1.07 : Math.min(1,aspect*1.04);
 const reveal=ease(.015,.204,p),spill=ease(.255,.415,p),sink=ease(.51,.585,p);
 const dive=ease(.626,.699,p),macro=ease(.702,.841,p),exit=ease(.845,.987,p);
 const height=mix(phone?11.45:11.95,4.32,reveal)*unit*(1-.09*spill);
 const crown=(short?Math.min(2,3-6*68/viewportHeight):phone?2.18:centred?2.59:2.11)-.07*reveal;
 const scale=unit*(.93+1.38*dive+.82*macro);
 // Invert each cell's release clock after its flight so its arrival is continuous.
 const amount=Math.pow(Math.max(0,Math.min(1,(p-.245-.064)/.325)),1/.49);
 const standing=crown-(height+.39*unit)*(1-amount);
 let top=standing+(1.47*dive+.84*macro)*PITCH*scale;
 if(bond!==undefined){
  const drop=PITCH*scale*TURNS*(amount-bond),rest=(phone?1.12:centred?.35:.16)+.42*macro;
  top=mix(standing-drop,rest,ease(0,.62,dive))+drop;
 }
 const spun=bond===undefined?2.38*dive+2.12*macro:5.02*dive+1.42*macro;
 const turn=-.22+.49*ease(.332,.575,p)+spun;
 return {p,compact:phone,unit,scale,height,crown,spill,sink,dive,exit,top,amount,turn,leave:4.54*exit};
}

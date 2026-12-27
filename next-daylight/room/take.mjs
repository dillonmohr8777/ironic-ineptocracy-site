// The scroll line of the opening film. Shared by the page, the renderer, the
// recorded films and the tests, so a passage of text and the picture behind it
// always agree. Lengths are hundredths of a viewport, as the film was timed. The page
// may give a passage another height: src/lib/reel.ts reads where each one really starts.
export const PASSAGE={before:486,cell:210,inside:210,bond:240,after:354};
export const SCROLL=PASSAGE.before+PASSAGE.cell+PASSAGE.inside+PASSAGE.bond+PASSAGE.after-100;
export const MARK={push:368,face:505,cheek:556,skin:606,tissue:642,cell:676,enter:706,nucleus:742,strand:772,leave:806,out:836,release:858,chase:884,dive:930,dock:984,settle:1012,anatomy:1155};
export const at=mark=>mark/SCROLL;
// Where each passage starts on this line: the opening, the three close ones, what follows, the end.
export const STOPS=[0,PASSAGE.before,PASSAGE.before+PASSAGE.cell,PASSAGE.before+PASSAGE.cell+PASSAGE.inside,PASSAGE.before+PASSAGE.cell+PASSAGE.inside+PASSAGE.bond,SCROLL];
// Carry a position from one list of stops to another, evenly between each pair.
export const along=(from,to,x)=>{let i=1;while(i<from.length-1&&x>from[i])i++;return to[i-1]+(to[i]-to[i-1])*clamp((x-from[i-1])/Math.max(1e-6,from[i]-from[i-1]))};

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ramp=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};

// Monotone cubic through [x, y] marks. No overshoot, continuous speed.
export function curve(marks){
 const n=marks.length,x=marks.map(m=>m[0]),y=marks.map(m=>m[1]);
 const slope=[],tangent=[];
 for(let i=0;i<n-1;i++)slope.push((y[i+1]-y[i])/(x[i+1]-x[i]));
 for(let i=0;i<n;i++){
  if(i===0||i===n-1){tangent.push(slope[Math.min(i,n-2)]);continue}
  const a=slope[i-1],b=slope[i];
  if(a*b<=0){tangent.push(0);continue}
  const h=x[i]-x[i-1],k=x[i+1]-x[i],p=2*k+h,q=k+2*h;
  tangent.push((p+q)/(p/a+q/b));
 }
 return at=>{
  if(at<=x[0])return y[0];
  if(at>=x[n-1])return y[n-1];
  let i=1;while(at>x[i])i++;
  i--;
  const h=x[i+1]-x[i],u=(at-x[i])/h,v=1-u;
  return y[i]*(1+2*u)*v*v+tangent[i]*h*u*v*v+y[i+1]*u*u*(3-2*u)-tangent[i+1]*h*u*u*v;
 };
}

// Seconds to scroll, for readers who press Watch and for the recorded films.
// Quick to his face, slow inside the cell, slowest as it hangs.
export const SECONDS=34;
export const take=curve([[0,0],[1.1,20],[3.7,236],[6.6,372],[9.4,486],[11.7,566],[14.2,646],[16.4,700],[18.5,748],[20.9,786],[22.7,824],[24.7,847],[26.5,863],[28.2,892],[30.1,948],[31.3,984],[32.1,1001],[33.4,1090],[SECONDS,MARK.anatomy]].map(([t,s])=>[t,s/SCROLL]));

// How much of the reading shade to lift while the lens is close.
export const closeness=progress=>{const s=progress*SCROLL;return ramp(MARK.push+24,MARK.face-10,s)*(1-ramp(1064,MARK.anatomy-14,s))};

// The three captions: how strongly each one shows, and how far it has drifted, in pixels.
export const captions=progress=>{
 const s=progress*SCROLL,cell=PASSAGE.before,inside=cell+PASSAGE.cell,bond=inside+PASSAGE.inside,end=bond+PASSAGE.bond;
 const show=(from,to,a,b)=>{const held=to-from-100,come=ramp(from+a[0]*held,from+a[1]*held,s),go=ramp(b[0],b[1],s);return [come*(1-go),26*(1-come)-18*go]};
 return [show(cell,inside,[.36,.54],[cell+.92*110,inside-90]),show(inside,bond,[.06,.26],[inside+.92*110,bond-86]),show(bond,end,[.58,.74],[end-92,end-66])];
};
// The masthead turns to light on dark only while the frame is full of him.
export const surrounded=progress=>progress*SCROLL>498&&progress*SCROLL<870;

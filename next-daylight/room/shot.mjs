// One continuous take. The camera leaves the wide view of Darnell, goes into the
// skin under his eye, finds a single cell, passes through its membrane to the DNA
// folded in the nucleus, backs out as the cell tears loose, then falls behind it
// down the axis of the helix until it lands in the one open bond.
//
// Everything here is a pure function of scroll, so it runs in reverse and can be
// tested without a browser. Distances are in stage units (six to a viewport).
import {PITCH,RADIUS,TURNS,verticalPose,opticalAxis} from './vertical.mjs';
import {PASSAGE,SCROLL,MARK,at,ramp,curve} from './take.mjs';
export {PASSAGE,SCROLL,MARK,at,ramp};
// The original film took 740 hundredths of a viewport. Its clock still drives the
// body and the helix.
const FILM=740,ADDED=PASSAGE.cell+PASSAGE.inside+PASSAGE.bond;

// Where the shot looks. Pixels in the 887 x 1774 costume plates, clean skin under
// the rim of the glasses by day and the goggles by night.
export const TARGET={harvard:[437.4,204.4],military:[438.7,211.4]};
// The three photographs that carry the approach, in the same pixels: his head,
// five centimetres of cheek and seven millimetres of skin.
export const FACE=[308,14,240,300],CHEEK=49.198,PORE=7.397;
// The bond that waits for it: one of 49, in the lower half of the finished helix.
export const BOND=28;
export const BOND_RANK=(BOND+.5)/49;
// Radius of the cell in the skin and once it is seated between the strands.
export const SMALL=.00092,SEATED=.0385;

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
// Flat at both ends in speed and acceleration.
const glide=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*u*(u*(6*u-15)+10)};

// Scroll position to the clock that melts the body and builds the strands. It
// almost stops while the camera is inside the cell, then lets go.
const M=MARK;
const melt=curve([[0,0],[123,123/FILM],[246,246/FILM],[M.push,.4973],[440,.5315],[M.face,.5532],[M.skin,.5598],
 [M.leave,.5628],[M.release,.5661],[M.dive,.6035],[M.dock,.6335],[M.settle,.6375],[M.anatomy,(M.anatomy-ADDED)/FILM],
 [1230,(1230-ADDED)/FILM],[1310,(1310-ADDED)/FILM],[SCROLL,1]]);
export const clock=progress=>melt(clamp(progress)*SCROLL);
// The patch of skin around the cell lets go with it, whatever its turn was.
export const HOLD=melt(M.release-6);
// Find the scroll position that shows a moment of the original film.
export function moment(clockTime){
 let a=0,b=1;
 for(let i=0;i<48;i++){const c=(a+b)/2;if(clock(c)<clockTime)a=c;else b=c}
 return (a+b)/2;
}

// log10 of the distance from the lens to the cell, against scroll.
const reach=curve([[M.push-8,1],[M.push,1],[430,.93],[472,.55],[M.face,-.08],[M.cheek,-.70],[M.skin,-1.47],[M.tissue,-1.985],[M.cell,-2.40],
 [M.enter,-2.62],[M.nucleus,-3.02],[M.strand,-3.275],[790,-3.285],[M.leave,-3.10],[M.out,-2.36],[M.release,-2.17],[868,-1.92],[M.chase,-1.22],[900,-.86],
 [M.dive-12,-.60],[M.dive+12,-.44],[M.dock-16,-.52],[M.dock,-.70],[M.settle,-.40],[1050,.10],[1100,.66],[M.anatomy,1],[M.anatomy+8,1]]);
// Radius of the cell. It is a speck on his cheek and grows as the world opens around it.
const girth=curve([[M.release,Math.log(SMALL)],[868,Math.log(.00150)],[M.chase,Math.log(.0062)],[900,Math.log(.0128)],[M.dive-12,Math.log(.0205)],[M.dive+12,Math.log(.0280)],[M.dock-8,Math.log(SEATED)],[M.dock,Math.log(SEATED)]]);
const lift=curve([[M.push-8,0],[M.push,0],[M.face,.02],[M.cheek,.05],[M.skin,.02],[M.tissue,-.10],[M.cell,-.13],[M.enter,-.06],[M.strand,.10],[M.leave,.05],[M.out,-.11],[M.release,-.16],
 [M.release+12,.20],[M.chase+10,1.02],[M.dive,1.13],[M.dock-22,.74],[M.dock,.15],[M.settle,.10],[M.anatomy,0],[M.anatomy+8,0]]);
const swing=curve([[M.push-8,0],[M.push,0],[M.face,-.14],[M.cheek,-.02],[M.skin,.10],[M.tissue,.20],[M.cell,.12],[M.nucleus,-.16],[M.strand,-.52],[M.leave,-.42],[M.out,.18],[M.release,.27],[M.chase,.62],
 [M.dive,2.75],[M.dock-16,5.55],[M.dock,6.05],[M.settle,6.21],[M.anatomy,2*Math.PI],[M.anatomy+8,2*Math.PI]]);
const roll=curve([[M.push-8,0],[M.push,0],[M.cheek,.02],[M.skin,-.05],[M.cell,-.13],[M.nucleus,.10],[M.strand,.34],[M.leave,.20],[M.release,-.04],[M.chase,-.16],[M.dive,.13],[M.dock,0],[M.anatomy,0]]);
const lens=curve([[M.push-8,33.398],[M.push,33.398],[M.face,31],[M.tissue,33],[M.enter,42],[M.strand,50],[M.leave,46],[M.release,36],[M.chase,56],[M.dive,66],[M.dock-12,50],[M.dock,39],[M.settle,35],[1090,33.398],[1100,33.398]]);

// How far into the shot the lens effects are. Zero leaves the original film untouched.
export const cine=s=>s<=M.push||s>=M.anatomy?0:Math.max(1e-4,ramp(M.push,462,s)*(1-ramp(1070,M.anatomy,s)));

export function pose(progress,aspect,compact,centred=false,viewportHeight=900){
 const s=clamp(progress)*SCROLL,frame=verticalPose(melt(s),aspect,compact,centred,viewportHeight,BOND_RANK);
 frame.s=s;frame.cine=cine(s);
 frame.radius=Math.exp(girth(s))*mix(1,frame.scale/.93,glide(M.chase,M.dock,s));
 // A pulse of light leaves the bond the moment the cell is seated.
 frame.pulse=s<M.dock-2?-1:(s-M.dock+2)/92;
 return frame;
}

// Rotation and position of a point on the helix, in turns below the top.
export function helixPoint(frame,turns,radius,quarter=0){
 const angle=frame.turn+2*Math.PI*(turns+quarter);
 return [radius*frame.scale*Math.cos(angle),frame.top-PITCH*frame.scale*turns,radius*frame.scale*Math.sin(angle)];
}
export const bondTurns=frame=>TURNS*(frame.amount-BOND_RANK);

// The cell's own path. home is where it sits in his skin right now.
export function cellPath(frame,home){
 const s=frame.s;
 if(s<=M.release-22)return {position:[...home],fall:0,sag:0};
 const sag=ramp(M.release-22,M.release,s),f=clamp((s-M.release)/(M.dock-M.release));
 // It hangs, stretches, lets go and drops clear of his chin.
 const drop=1.55*f*f+.35*f*f*f;
 const start=[home[0]+.012*Math.sin(5*f)*f*f,home[1]-sag*.55*frame.radius*(1-f)-drop*frame.unit,home[2]+(.060*glide(.01,.42,f)-.050*ramp(.42,.68,f))*frame.unit];
 if(f===0)return {position:start,fall:0,sag};
 // Then it rides the open groove, a quarter turn away from every bond it passes.
 const end=bondTurns(frame),ease=1-Math.pow(1-f,1.7);
 const turns=mix(-.30,end,ease)-.052*Math.sin(Math.PI*ramp(.72,1,f));
 const inner=.47*RADIUS*(1-glide(.84,1,f));
 const groove=helixPoint(frame,turns,inner,.25);
 const w=glide(.06,.66,f);
 return {position:start.map((v,i)=>mix(v,groove[i],w)),fall:f,sag};
}

// Aim the lens. The target slides from the middle of the stage to the cell while
// the distance closes, so the cell drifts to the centre at a constant pace.
export function lensPose(frame,cell,{aspect,compact,centred=false,x=0,y=0,look=0,t=0}){
 const s=frame.s,inside=ramp(M.push,M.face,s)*(1-ramp(1080,M.anatomy,s));
 const narrow=Math.max(1,.92/Math.max(.3,aspect));
 // Tall screens need more distance to hold the same cell.
 const near=ramp(M.face,M.tissue,s)*(1-ramp(M.settle,1090,s))*(1-.85*ramp(M.enter,M.nucleus,s)*(1-ramp(M.leave,M.out,s)));
 // Inside the helix a tall screen stays between the strands instead of backing through one.
 const tight=ramp(M.chase-6,M.dive-14,s)*(1-ramp(M.dock-24,M.dock-6,s));
 let distance=Math.pow(10,reach(s))*mix(1,mix(narrow,Math.min(narrow,1.22),tight),near);
 // In the skin the distances above are for the desktop stage.
 distance*=mix(1,frame.unit,ramp(M.push,M.face,s)*(1-ramp(M.face,M.tissue,s)));
 const toward=ramp(M.push,M.face+16,s)*(1-glide(M.settle,M.anatomy,s));
 const slack=(1-toward)*distance/10;
 const target=cell.map(v=>v*(1-slack));
 const breath=inside*.012;
 const el=lift(s)+inside*-.09*y+breath*Math.sin(.53*t),az=swing(s)+inside*(.13*x+.42*look)+breath*Math.sin(.41*t+1.3);
 const dir=[Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)];
 const base=opticalAxis(compact,centred);
 const centre=mix(base,.5,ramp(M.push+20,M.face,s)*(1-ramp(1030,M.anatomy-8,s)));
 // On phones the words sit in the lower half, so the subject rides above them.
 const words=compact&&!centred?ramp(M.push+20,M.face,s)*(1-ramp(1060,M.anatomy,s)):0;
 const quiet=ramp(M.leave,M.release,s)*(1-ramp(M.dock-30,M.dock,s));
 return {target,distance,position:target.map((v,i)=>v+dir[i]*distance),direction:dir,roll:roll(s),fov:lens(s),axis:[centre,mix(.5,mix(.37,.46,quiet),words)],inside};
}

export const bearing=s=>{const e=lift(s),a=swing(s);return [Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)]};
// Depth of field as a share of the picture height, and where it is set.
export const iris=curve([[M.push,0],[M.push+8,0],[M.face-26,.007],[M.cheek,.013],[M.skin,.018],[M.tissue,.026],[M.cell,.034],[M.nucleus,.034],[M.strand,.040],[M.leave,.036],[M.out,.032],[M.release,.032],[M.chase,.030],[M.dive,.024],[M.dock,.022],[M.settle,.015],[1080,.0004],[M.anatomy,0]]);
export const racked=curve([[M.cell,1],[M.nucleus,.80],[M.strand,.565],[790,.560],[M.leave,.70],[M.out,.98],[M.release,1]]);

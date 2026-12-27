// All field clothing is built into the articulated mesh. Dimensions are in mm.
// Pouches move with the body underneath. Only the load on the back has its own sway.
import {yardage, both, mul, sin, cos, PI} from './wardrobe-pattern.js'

const web = 0x615b46, tape = 0x413f30, edge = 0x282b22, buckle = 0x323127
const olive = 0x585d48, shell=0x5a5945, thread = 0x928365
function pocket(a, color, x,y,z,w,h,d, buckleStrap=true, low=false) {
  const half=h/2
  const rows=[
    [-half, .78,.69,.45],[-half+6,.95,.91,.78],[-half+14,1,1,.97],
    [half-30,.96,1.04,.91],[half-28,.98,1.02,.54],[half-25,1.06,1.12,.95],
    [half-19,1.06,1.1,1.1],[half,1,1,1.04],[half+6,.82,.8,.9],[half+7,.02,.02,.77],
  ]
  a.ring(color, rows.map(([dy,r,r2,k])=>[y+dy,r*w/2,r2*d/2,z,x,k]),low?10:16,.42,
    (v,b,i,s,c)=>{v.k*=1+.11*sin(i+4*b);v.y+=.0018*sin(b*2.1+x*.21)})
  if (!buckleStrap||low) return
  const f=z+Math.sign(z)*d*.55, front=f+Math.sign(z)*3
  a.ring(tape,[[y-15,10,3,f,x],[y+half-20,10,4,f,x],[y+half+5,10,3,z+Math.sign(z)*d*.36,x]],8,.25)
  a.ring(buckle,[[y-9,13,4,front,x],[y-6,15,6,front,x],[y+14,15,6,front,x],[y+17,13,4,front,x]],10,.32)
  a.tube(web,[[x-9,y+9,front+Math.sign(z)*6],[x+9,y+9,front+Math.sign(z)*6]],2.2)
}

function helmet(cut,head,low) {
  const h=yardage(cut,head)
  cut.surface('field')
  // Rear skirt, ear cutouts and a shallow, forward-projecting brow.
  const profile=[
    [143,97,119,-17,0,.42],[147,105,129,-15,0,.68],[152,107,131,-14,0,.94],
    [164,107,130,-15],[176,106,129,-16],[188,104,125,-17],[210,100,119,-18],
    [230,91,108,-19],[249,78,95,-16],[260,61,77,-16],[270,41,54,-16],
    [275,20,26,-15],[276,.5,.5,-15],
  ]
  const skirt=(v,a,i,x,z)=>{
    const back=Math.max(0,-z)
    v.y+=(.022*Math.max(0,z)-.035*back-.013*Math.pow(Math.abs(x),6))*Math.max(0,1-i*.16)
    v.k*=1+.062*sin(a*17+i*.64)
  }
  h.ring(shell,profile,low?24:42,.91,skirt)
  cut.surface('canvas')
  h.ring(edge,profile.slice(0,3).map(([y,r,d,z])=>[y-2,r+1,d+1,z]),low?24:42,.91,skirt)
  h.ring(tape,[[178,108,131,-15],[180,109,132,-15],[194,107,128,-16],[197,104,126,-16]],32,.91)
  for(const s of both) {
    h.tube(tape,[[s*96,172,37],[s*87,100,38],[s*66,56,56],[s*39,21,65],[s*15,13,82],[0,12,85]],5.4,7)
    h.tube(web,[[s*89,142,-63],[s*88,85,-16],[s*75,61,38],[s*63,51,57]],5,7)
    h.form(buckle,s*84,76,28,6,13,13,10,5)
    if(low)continue
    // A pair of elastic retainers and two recognition strips on the nape.
    h.ring(web,[[177,13,5,-142,s*25],[197,13,5,-141,s*25]],10,.4)
    h.ring(0xb5af89,[[181,8,3,-147,s*25],[192,8,3,-146,s*25]],8,.25)
    h.tube(tape,[[s*68,171,82],[s*68,204,74],[s*57,247,49],[s*38,268,2],[s*40,262,-63],[s*53,231,-108],[s*60,195,-124]],2.7)
    h.form(tape,s*104,188,8,6,16,45,15,6)
    for(let j=0;j<4;j++)h.form(buckle,s*109,189,34-17*j,3,7,5,7,4)
  }
  if(!low) {
    h.ring(buckle,[[166,28,8,115],[181,28,9,116],[215,19,6,101],[217,9,4,97]],14,.32)
    h.ring(web,[[172,17,5,125],[186,17,4,126],[200,9,4,115]],10,.21)
    h.tube(edge,[[-17,182,131],[17,182,131]],3)
    h.tube(edge,[[-14,189,127],[14,189,127]],2)
    h.form(edge,0,14,81,25,8,9,14,6)
  }
}

export function fieldKit(cut, spine, head, legs, wear) {
  const low=wear.student
  helmet(cut,head,low)
  const a=yardage(cut,spine)
  cut.surface('canvas')
  const vest=[
    [16,161,124,-5,0,.51],[25,184,150,-4,0,.8],[36,185,152,-3],[58,183,151,-3],
    [75,176,148,-2],[121,170,143,1],[214,176,144,2],[282,181,149,5],
    [315,157,148,6],[348,137,140,1],[365,119,133,0],[369,108,123,-1,0,.57],
  ]
  a.ring(olive,vest,26,.7,(v,b,i)=>{v.k*=.91+.12*cos(8*b+i*.5)})
  for(let j=0;j<4;j++){
    const y=171+41*j
    a.ring(mul(web,.78+.08*j),[[y,156,146,6],[y+3,156,150,6],[y+22,156,151,6],[y+24,156,147,6]],24,.76)
    if(!low)for(const x of [-96,-64,-32,0,32,64,96]) {
      const z=158-22*(Math.abs(x)/96)**3
      a.tube(tape,[[x,y,z],[x,y+23,z]],2)
    }
  }
  for(const s of both){
    for(const j of [-1,0,1])a.tube(j===0?web:tape,
      [[s*(117+j*18),239,138],[s*(119+j*18),331,123],[s*(113+j*18),406,75],
       [s*(109+j*18),436,4],[s*(116+j*18),414,-83],[s*(121+j*18),342,-132],[s*(118+j*18),182,-144]],
      j===0?16:8,8)
    a.ring(tape,[[259,32,8,137,s*115],[284,34,8,139,s*115]],10,.35)
    a.ring(buckle,[[266,35,9,143,s*115],[277,35,9,143,s*115]],8,.29)
    const thigh=yardage(cut, legs[s<0?0:1].thigh)
    cut.surface('field')
    pocket(thigh,olive,s*95,-257,2,43,162,127,false,low)
    const arm=yardage(cut,legs[s<0?0:1].upper)
    pocket(arm,olive,s*68,-157,0,25,119,102,false,low)
    cut.surface('canvas')
    arm.ring(tape,[[-148,4,38,0,s*82],[-99,4,38,0,s*82]],10,.45)
    if(!low){
      const shin=yardage(cut,legs[s<0?0:1].shin)
      shin.ring(0x604f39,[[-429,58,68,0],[-384,61,80,1],[-339,63,74,0],[-317,69,78,1],[-311,68,77,1,0,.43]],18,.83)
      for(let j=0;j<4;j++)for(const d of both)
        shin.tube(0x352f22,[[d*35,-333-j*19,60],[-d*30,-350-j*19,75]],3)
      shin.ring(0x443e2e,[[-141,68,71,3],[-118,70,72,4]],17,.88)
      shin.form(0x494736,0,-64,67,63,79,22,18,10)
    }
  }
  for(let j=-1;j<=1;j++)pocket(a,web,j*85,94,168-12*Math.abs(j),80,132,64,true,low)
  const load=cut.bone(spine,'Field pack',0,.22,-.163)
  const pack=yardage(cut,load)
  cut.surface('field')
  pocket(pack,olive,0,-13,-59,312,382,148,false,low)
  pocket(pack,web,0,-57,-142,270,195,80,false,low)
  cut.surface('canvas')
  pocket(pack,web,0,98,-126,278,103,70,false,low)
  for(const s of both){
    pocket(pack,olive,s*164,-54,-65,74,218,127,true,low)
    const x=s*93
    pack.ring(tape,[[-158,12,5,-174,x],[-118,12,5,-191,x],[12,12,5,-191,x],[61,12,5,-173,x],[94,12,5,-168,x],[149,12,5,-154,x],[189,12,5,-71,x]],8,.36)
    pack.ring(buckle,[[-14,19,8,-195,x],[18,19,8,-194,x]],12,.32)
    if(!low)for(let j=-1;j<2;j++)pack.tube(mul(web,1.25),[[x-13,3+j*8,-202],[x+13,3+j*8,-202]],1.7)
  }
  if(!low){
    // Roll with two webbing loops, fabric seams, pull tabs and a clipped handset.
    pack.tube(0x635e47,[[-179,183,-68,40],[-165,185,-68,59],[-91,183,-68,51],[0,183,-67,57],[99,184,-68,54],[165,184,-68,57],[177,183,-68,39]],58,21)
    for(const x of [-100,100]){
      const loop=Array.from({length:25},(_,j)=>[x,183+56*cos(PI*j/12),-68+56*sin(PI*j/12)])
      for(const k of [-5,0,5])pack.tube(tape,loop.map(([u,...p])=>[u+k,...p]),4)
    }
    for(const x of [-53,0,53])for(let j=0;j<3;j++){
      const y=-125+27*j
      pack.ring(0x514e39,[[y,25,4,-188,x],[y+16,25,4,-187,x]],8,.22)
    }
    pack.tube(edge,[[-164,13,-63,12],[-170,96,-71,11],[-178,114,-74,6],[-192,297,-67,3]],5,8)
    a.ring(edge,[[216,20,11,154,-109],[256,20,11,151,-109],[271,16,10,150,-109]],10,.3)
    for(let j=0;j<5;j++)a.tube(web,[[-119,230+j*6,166],[-99,230+j*6,166]],1.1)
  }
  return load
}

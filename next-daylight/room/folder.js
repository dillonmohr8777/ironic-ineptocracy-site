import * as T from 'three';

const ink='#211f1b', red='#981e16';
const clamp = x => Math.max(0,Math.min(x,1));
export const ease=x=>{ x=clamp(x);return x*x*(3-2*x) };
function stock(width,height,base,paint){
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas');
  c.width=width;c.height=height;
  const g=c.getContext('2d',{willReadFrequently:true});
  let seed=117;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  g.fillStyle=base;g.fillRect(0,0,width,height);
  const shade=g.createLinearGradient(0,0,width,height);
  ['#4b230e27','#ffefcd26','#4624020c','#3c1a0026'].forEach((color,i)=>shade.addColorStop(i/3,color));
  g.fillStyle=shade;g.fillRect(0,0,width,height);
  g.fillStyle=ink;paint(g,rand);
  for(let i=0;i<width*height/145;i++){
    g.fillStyle=i%3?'#47291115':'#fff7d542';
    g.fillRect(width*rand(),height*rand(),.2+rand()*5,rand()*1.9);
  }
  const img=g.getImageData(0,0,width,height),d=img.data;
  for(let i=0;i<d.length;i+=4){
    const n=(rand()+rand()-1)*29;
    d[i]+=n;d[i+1]+=n;d[i+2]+=n;
  }
  g.putImageData(img,0,0);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function stamp(g,label,x,y,w,r,rand) {
 g.save();g.translate(x,y);g.rotate(r);g.strokeStyle=g.fillStyle=red;
 g.lineWidth=7;g.strokeRect(0,0,w,99);g.lineWidth=2;g.strokeRect(8,8,w-16,83);
 g.font='900 68px monospace';g.textAlign='center';g.fillText(label,w/2,73,w-43);
 g.fillStyle='#debf8766';for(let i=0;i<1200;i++)g.fillRect(rand()*w,rand()*102,rand()*6,rand()*2);
 g.restore();
}
function documentMap(kind,id,headline) {
 const cover=kind==='case'||kind==='dossier';
 return stock(1152,864,cover?'#d5b37c':'#fff3d6',(g,rand)=>{
  g.font='bold 23px monospace';g.fillText(cover?'OFFICE OF PUBLIC RECORDS':'THE IRONIC INEPTOCRACY     /     FIELD RECORD',68,78);
  g.fillText('NO. 017  /  0'+(id+1),842,78);
  g.fillRect(68,102,1016,5);g.fillRect(68,115,1016,1);
  g.font='bold 24px monospace';g.fillStyle=red;
  g.fillText(cover?'RESTRICTED CIRCULATION':kind==='memo'?'CORRESPONDENCE':'SUBJECT RECORD',70,189);
  g.fillStyle=ink;g.font='bold 84px Georgia,serif';
  const lines=kind==='memo'?(headline||'Public Archive').split(' ').reduce((a,w)=>{
    if(a[a.length-1].length+w.length>18)a.push(w);else a[a.length-1]+=' '+w;return a;
  },['']).map(s=>s.trim()).slice(0,3):cover?(id===2?['Garnier','Dossier']:['Case File','Nº 017']):[['Darnell','Covington'],['Javon','Whitfield']][id];
  lines.forEach((line,i)=>g.fillText(line,65,285+i*86,kind==='memo'?1000:640));
  g.font='bold 23px monospace';g.fillText(kind==='memo'?'THE IRONIC INEPTOCRACY':cover?'THE IRONIC INEPTOCRACY':id===0?'EAST ATLANTA    /    SAT 1600':'ROSEDALE    /    QUARTERBACK',70,lines.length===3?496:436);
  if(kind!=='memo') {
    g.fillStyle='#252018';g.fillRect(69,483,430,22);g.fillRect(514,483,83,22);
    g.translate(0,10);g.fillRect(69,515,255,21);g.fillRect(339,515,125,21);
    g.font='20px monospace';g.fillText('COPY 01',478,533);
    stamp(g,cover?'CLASSIFIED':'ON FILE',79,624,474,-.104,rand);
  } else {
    for(let i=0;i<7;i++)for(let x=70;x<850;){
       const w=25+rand()*105; g.fillRect(x,541+i*27,w,i===3?18:6); x+=w+16;
    }
    stamp(g,'FILED',759,664,290,-.22,rand);
  }
  g.fillStyle=ink;g.fillRect(68,754,1016,2);
  g.font='19px monospace';g.fillText('ARCHIVE   /   SUBJECT TO REVIEW',70,806);
  for(let x=810;x<1080;){const w=1+rand()*6;g.fillRect(x,772,w,42);x+=w+rand()*5;}
  if(cover) for(const y of [827,837,847]){g.fillStyle='#38220748';g.fillRect(0,y,1152,3);g.fillStyle='#fff5d15e';g.fillRect(0,y+3,1152,2)}
 });
}
async function photo(id) {
 const file=['darnell','javon','garnier'][id];
 const r=await fetch('/images/cast/char-'+file+'.webp',{credentials:'omit'});
 if(!r.ok)throw Error('Photo unavailable');
 const image=await createImageBitmap(await r.blob());
 const map=stock(440,604,'#fff9e9',g=>{
   const h=518,w=396,scale=Math.max(w/image.width,h/image.height);
   g.save();g.beginPath();g.rect(22,22,w,h);g.clip();
   g.drawImage(image,22+(w-image.width*scale)/2,22,image.width*scale,image.height*scale);
   const img=g.getImageData(22,22,w,h),d=img.data;
   for(let i=0;i<d.length;i+=4){
     const v=Math.min(242,Math.max(14,(d[i]*.3+d[i+1]*.58+d[i+2]*.12)*1.13+6));
     d[i]=v*1.04;d[i+1]=v;d[i+2]=v*.9;
   }
   g.putImageData(img,22,22);g.restore();
   g.font='bold 24px monospace';g.fillText(['D. COVINGTON','J. WHITFIELD','D. GARNIER'][id],24,579);
   g.fillText('017-'+(id+1),338,579);
 });
 image.close();return map;
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);parent.add(m);return m;
}
function paper(parent,w,h,z,map,curl=.04) {
 const geo=new T.PlaneGeometry(w,h,32,16),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i)/w,v=p.getY(i)/h;
   p.setZ(i,curl*(Math.pow(2*u,4)*(.66+v*.68)+.35*Math.sin(u*7+v)*Math.cos(v*4)+.23));
 }
 geo.computeVertexNormals();
 return mesh(parent,geo,new T.MeshStandardMaterial({map,roughness:.88,side:T.DoubleSide}),0,0,z);
}
function clip(parent,x,z){
 const pts=[[0,.02,-.06],[0,.64,-.06],[.01,.79,0],[.09,.85,.04],[.19,.81,.08],[.2,.62,.085],[.2,.03,.08],[.12,-.065,.08],[.055,.02,.08],[.055,.57,.083],[.11,.63,.083],[.148,.57,.083],[.148,.1,.083]];
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),96,.018,8,false);
 mesh(parent,geo,new T.MeshStandardMaterial({color:0xc7aa7b,metalness:.56,roughness:.28}),x,1.13,z);
}
function tab(parent,text,x,y,color){
 const shape=new T.Shape();
 shape.moveTo(-.79,0);shape.lineTo(-.71,.22);shape.quadraticCurveTo(-.68,.29,-.62,.29);
 shape.lineTo(.62,.29);shape.quadraticCurveTo(.68,.29,.71,.22);shape.lineTo(.79,0);shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false});
 const map=stock(384,72,color,g=>{g.fillStyle='#fff6dd';g.font='bold 41px monospace';g.textAlign='center';g.fillText(text,192,51,303)});
 const uv=geo.attributes.uv,p=geo.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/1.58+.5,p.getY(i)/.29);
 mesh(parent,geo,new T.MeshStandardMaterial({map,side:T.DoubleSide}),x,1.83,y);
}
export async function folder(kind,headline){
 const group=new T.Group(),layers=[],memo=kind==='memo';
 const h=3.72,w=4.96;
 const edge=new T.MeshStandardMaterial({color:0xb89868,roughness:.94});
 const back=mesh(group,new T.BoxGeometry(w+.1,h+.04,.08),edge,0,0,-.26);
 back.rotation.z=.025;
 const blank=stock(512,384,'#ebd2a4',g=>{g.fillRect(14,21,484,1);g.fillRect(14,28,484,2)});
 for(let i=0;i<7;i++){
   const leaf=paper(group,w,h,-.212+i*.026,blank,.022);
   leaf.rotation.z=Math.sin(i*25.45)*.078;leaf.position.x=Math.cos(i*7)*.055;
 }
 const photos=memo?[]:await Promise.all((kind==='case'?[0,1]:[2]).map(photo));
 function sheet(id,cover,z,angle){
    const pivot=new T.Group(),leaf=new T.Group();group.add(pivot);pivot.add(leaf);
    pivot.position.set(0,-h/2,z);leaf.position.y=h/2;leaf.rotation.z=angle;
    const mat=documentMap(cover?kind:'student',id,headline);
    paper(leaf,w,h,0,mat,.036);
    if(cover){
      mesh(leaf,new T.BoxGeometry(w,h,.034),edge,0,0,-.022);
      tab(leaf,kind==='case'?'CASE 017':memo?'ARCHIVE':'DG  /  04',-1.62,.017,'#a32015');
    } else tab(leaf,id?'02   JW':'01   DC',id?1.62:0,.014,id?'#92361c':'#36352e');
    if(!memo){
     const pic=paper(leaf,1.72,2.36,.089,photos[id===2?0:id],.058);
     pic.position.x=1.27;pic.position.y=.23;pic.rotation.z=-.104;
     clip(leaf,1,.104);
    }
    layers.push({pivot,leaf,angle});
 }
 if(kind==='case'){sheet(1,false,.004,-.046);sheet(0,false,.23,.032);}
 sheet(kind==='dossier'?2:0,true,.47,0);
 return {group,update(t,progress){
   for(let i=1;i<layers.length;i++){
      const {pivot,leaf,angle}=layers[i],f=ease(2*progress-(2-i));
      pivot.rotation.x=f*2.67;
      pivot.position.y=-h/2-2.8*ease((f-.69)/.26);
      pivot.visible=f<.95;
      leaf.rotation.z=angle+.003*Math.sin(.8*t+i);
   }
 }};
}

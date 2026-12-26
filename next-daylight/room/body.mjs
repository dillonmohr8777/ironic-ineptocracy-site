import * as T from 'three';

// Sections measured in the 887 x 1774 costume plate. Each describes the row,
// left and right silhouette, depth radius and distance towards the camera.
const sections=[
 [[19,386,474,7,0],[46,352,514,57,0],[93,329,540,92,0],[152,308,540,98,0],[201,327,541,91,0],[237,340,509,75,4],[272,358,508,69,4],[295,346,537,73,4],[321,293,592,91,0],[382,210,662,131,0],[466,244,626,129,0],[615,265,609,124,0],[721,248,632,118,0],[797,260,622,102,0],[902,240,636,111,0],[960,236,639,97,0],[1013,235,633,68,-10]],
 [[358,224,278,12,-6],[379,195,296,55,-5],[548,147,285,68,-2],[646,137,288,62,4],[791,125,252,55,12],[883,135,217,42,22],[936,128,243,46,34],[1000,130,250,39,43],[1049,160,246,30,56],[1075,192,242,10,63]],
 [[352,592,641,21,-6],[399,571,684,54,-5],[566,578,728,63,-3],[655,596,735,66,3],[796,631,749,55,10],[910,645,738,47,24],[978,617,733,48,41],[1032,614,720,44,55],[1068,623,684,9,64]],
 [[899,248,451,81,-26],[990,226,444,92,-13],[1083,229,418,83,-9],[1222,226,392,75,-4],[1334,209,366,68,5],[1500,202,359,60,-1],[1647,218,345,56,-4],[1685,207,342,80,14],[1739,183,340,129,58],[1760,185,320,112,63]],
 [[904,414,630,81,-26],[986,422,637,92,-13],[1086,440,641,83,-9],[1216,469,633,76,-4],[1319,490,649,68,5],[1440,496,660,64,-1],[1545,505,662,55,-9],[1649,527,652,57,-4],[1704,525,691,104,38],[1745,522,704,131,63],[1760,564,707,110,67]]
];
const bag=[[289,599,693,23,-100],[353,551,732,62,-113],[444,545,809,101,-125],[546,550,844,126,-119],[714,557,840,123,-117],[840,569,782,70,-111]];
const raisedArm=[[343,579,654,27,-6],[405,559,703,65,8],[444,548,735,85,33],[511,544,753,118,64],[559,562,766,110,69],[618,597,763,78,53],[670,667,742,17,40]];
const bump=(x,y,cx,cy,w,h)=>Math.exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
export function suit(low,day){
 const xyz=[],uv=[],indices=[];
 const edges=low?32:56;
 const pieces=[...sections];
 if(day){pieces[2]=raisedArm;pieces.push(bag)}
 for(const [part,shape] of pieces.entries()){
   let row=0;
   for(let k=1;k<shape.length;k++){
     const a=shape[k-1],b=shape[k],count=Math.ceil((b[0]-a[0])/(low?10:6));
     for(let j=k===1?0:1;j<=count;j++,row++){
       const [y,left,right,depth,offset]=b.map((v,i)=>T.MathUtils.lerp(a[i],v,j/count));
       const base=xyz.length/3;
       for(let i=0;i<edges;i++){
         const theta=i*2*Math.PI/edges;
         const x=(left+right+(right-left)*Math.sin(theta))*.5;
         const n=Math.cos(theta);
         let z=offset+depth*n;
         if(n>0){
           if(part===0){
             z+=34*bump(x,y,392,195,21,41)+8*bump(x,y,389,240,44,17);
             z+=13*bump(x,y,382,159,78,9)-10*bump(x,y,395,180,75,18);
             z+=day?17*bump(x,y,290,443,28,147)+19*bump(x,y,585,435,27,146):29*bump(x,y,428,580,150,139);
           }
           if(y>310)z+=n*(4*Math.sin(.07*x+.011*y)+3*Math.cos(.052*x-.024*y));
         }
         xyz.push((x-434)/1728,(1753-y)/1728,z/1728);
         uv.push(x/887,1-y/1774);
         if(row){
           const d=base+i,e=base+(i+1)%edges;
           indices.push(d-edges,d,e,e,e-edges,d-edges);
         }
       }
     }
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return geometry;
}

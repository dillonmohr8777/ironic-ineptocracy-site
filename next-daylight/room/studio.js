import * as T from 'three';
import brdf from './studio.json';

// 32 view angles x 16 roughnesses. Each cell integrates 524288 GGX samples.
// Red and green are the two Fresnel coefficients. Blue is the softbox response.
export function studio(group){
 const data=new Uint8Array(32*16*4);
 for(let i=0;i<512;i++)data.set([...brdf.slice(i*3,i*3+3),255],4*i);
 const tex=new T.DataTexture(data,32,16,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 const done=new Set();
 group.traverse(obj=>{
  for(const m of [obj.material].flat()){
   if(!m||done.has(m))continue;
   done.add(m);
   if(m.uniforms?.studioLight){m.uniforms.studioLight.value=tex;continue}
   if(!m.isMeshStandardMaterial)continue;
   const key=m.customProgramCacheKey(),previous=m.onBeforeCompile;
   m.customProgramCacheKey=()=>key+'-studio';
   m.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     shader.uniforms.studioLight={value:tex};
     shader.fragmentShader='uniform sampler2D studioLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 studioV = normalize(vViewPosition);
      vec3 studioR = reflect(-studioV, normal);
      float studioN = clamp(dot(normal,studioV),0.,1.);
      vec3 lightIntegral=texture2D(studioLight,vec2(studioN,roughnessFactor)).rgb;
      vec3 baseReflect=mix(vec3(.045),diffuseColor.rgb,metalnessFactor);
      float strip=pow(max(dot(studioR,normalize(vec3(.45,.45,.76))),0.),8.);
      vec3 lacquer=baseReflect*lightIntegral.r+lightIntegral.g;
      outgoingLight+=lacquer*(.035+strip*.37)*vec3(1.,.79,.53)+lightIntegral.b*vec3(.03,.052,.08);
      #include <opaque_fragment>
     `);
   };
  }
 });
 return ()=>tex.dispose();
}

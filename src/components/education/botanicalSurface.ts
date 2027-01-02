import * as T from 'three';

/** Object-space microrelief and color, including meshes with no UVs. */
export function applyBotanicalSurface(mesh:T.Mesh, asset:string){
 if(asset.includes('alleles'))return;
 const mat=mesh.material as T.MeshStandardMaterial;
 if(!mat.isMeshStandardMaterial)return;
 const name=(mesh.name+' '+mat.name).toLowerCase();
 const soil=/terra|solo|pedrisco|camalh/.test(name);
 const wood=/madeira|tutor|travessa/.test(name);
 const leaf=/folha|nervura|caule|casca|vagem|sutura/.test(name);
 const seed=/cotil|semente|ervilha/.test(name);
 const kind=soil?0:wood?1:leaf?2:seed?3:4;
 const strength=[.43,.33,.30,.20,.17][kind];
 const scale=[22,12,16,28,18][kind];
 mat.roughness=soil?.96:wood?.83:leaf?.60:seed?.56:.58;
 mat.onBeforeCompile=(s)=>{
  s.vertexShader='varying vec3 vBioPos;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBioPos=(modelMatrix*vec4(position,1.0)).xyz;');
  s.fragmentShader=`varying vec3 vBioPos;
  float bioHash(vec3 p){p=fract(p*.3183099+vec3(.17,.43,.71));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float bioNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(bioHash(i),bioHash(i+vec3(1,0,0)),f.x),mix(bioHash(i+vec3(0,1,0)),bioHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(bioHash(i+vec3(0,0,1)),bioHash(i+vec3(1,0,1)),f.x),mix(bioHash(i+vec3(0,1,1)),bioHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float bioGrain(vec3 p){return .55*bioNoise(p)+.30*bioNoise(p*2.11)+.15*bioNoise(p*5.03);}
  `+s.fragmentShader;
  const coord=kind===1?'vBioPos*vec3(3.,3.,.22)':kind===2?'vBioPos*vec3(.65,1.7,1.)':'vBioPos';
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float bioDetail=bioGrain(${coord}*${scale.toFixed(1)});
   float bioMottle=bioNoise(vBioPos*3.8);
   diffuseColor.rgb*=max(.28,1.0+${strength.toFixed(2)}*(bioDetail-.5)*2.9+${(strength*.72).toFixed(2)}*(bioMottle-.5)*2.);
   `);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3(dFdx(bioDetail),dFdy(bioDetail),0.)*${(soil?1.5:leaf?.68:.34).toFixed(2)});
  `);
 };
 mat.customProgramCacheKey=()=> 'botanical-microrelief-v2-'+kind;
 mat.needsUpdate=true;
}

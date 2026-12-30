'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {EcologyState} from './ecologyModel';

export type EcoFocus='overview'|'surface'|'producers'|'consumers'|'decomposers';
type Props={oil:number;nutrients:number;state:EcologyState;running:boolean;focus:EcoFocus;focusVersion:number;onFocus:(f:EcoFocus)=>void};
const smooth=(n:number)=>n*n*(3-2*n);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const LEVEL=3.65;
const SCENES:Record<EcoFocus,{position:[number,number,number];target:[number,number,number]}>={
 overview:{position:[1.8,1.65,6.3],target:[-.25,1.35,-.65]},
 surface:{position:[2.8,10,7.4],target:[0,3.35,0]},
 producers:{position:[-3.4,1.8,3.2],target:[-5,1.0,-.7]},
 consumers:{position:[1.7,1.5,4.3],target:[0,1.2,1.8]},
 decomposers:{position:[2.4,.75,3.4],target:[2.8,.12,.2]}
};
function randomSeed(){let x=10931;return()=>((x=(x*1664525+1013904223)>>>0)/4294967296)}
async function loadAsset(url:string,signal:AbortSignal){
 const urls=url.endsWith('riverbed.glb.gz')?[".00",".01",".02",".03",".04"].map(suffix=>url+suffix):url.endsWith('perch.glb.gz')?[".00",".01"].map(suffix=>url+suffix):[url];
 const chunks=await Promise.all(urls.map(async u=>{const response=await fetch(u,{signal});if(!response.ok)throw Error('Asset indisponível');return new Uint8Array(await response.arrayBuffer())}));const packed=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let offset=0;for(const chunk of chunks){packed.set(chunk,offset);offset+=chunk.length}let bytes=packed.buffer;
 if(new Uint8Array(bytes)[0]===31){if(typeof DecompressionStream==='undefined')throw Error('Descompressão indisponível');bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
 return new GLTFLoader().parseAsync(bytes,'/lessons/');
}
// One continuous surface. The optical film uses thickness-dependent interference;
// it is a stylized optical approximation, not a fluid dynamics calculation.
const waterVert=`varying vec2 vWorld; varying vec3 vPos; uniform float uTime;
void main(){vec3 p=position; p.z+=.024*sin(p.x*3.2+p.y*1.8+uTime*.8)+.012*sin(p.y*5.1-p.x*2.2-uTime*.7);vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xz;vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const waterFrag=`varying vec2 vWorld;varying vec3 vPos;uniform float uTime,uOil,uAlgae;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise(p)+.27*noise(p*2.13)+.12*noise(p*4.2)+.04*noise(p*8.5);}
void main(){vec2 p=vWorld;float t=uTime*.11;vec2 warp=vec2(fbm(p*.75+vec2(t,2.1)),fbm(p*.63+vec2(8.,-t)));
float w=fbm(p*1.4+warp*2.+t);float a=sin(p.x*5.+p.y*3.+w*9.+uTime*.5),b=sin(p.y*7.-p.x*2.+w*6.-uTime*.35);
vec3 v=normalize(cameraPosition-vPos);float fres=pow(1.-abs(v.y),3.2);
vec3 n=normalize(vec3(.11*cos(p.x*3.2+p.y*1.8+uTime*.8)+.07*cos(p.x*7.1+p.y*2.4+uTime*.45),1.,.12*cos(p.y*5.1-p.x*2.2-uTime*.7)+.06*sin(p.y*9.1+p.x*4.3)));
vec3 key=normalize(vec3(-.45,.8,.25));vec3 reflected=reflect(-key,n);
float glint=pow(max(dot(reflected,v),0.),48.)*.8+pow(max(0.,1.-abs(a+b*.37)),19.)*.13;
float trans=pow(clamp(abs(dot(v,n)),0.,1.),.45);
vec3 clearColor=mix(vec3(.036,.12,.115),vec3(.48,.72,.74),fres)+vec3(.72,.81,.65)*glint;
if(cameraPosition.y<3.65)clearColor=mix(vec3(.025,.12,.125),vec3(.52,.76,.68),trans)*(.58+.42*w)+vec3(.68,.82,.64)*glint;
clearColor=mix(clearColor,vec3(.24,.39,.095),uAlgae*.6);
float radius=length((p-vec2(-.8,.4))*vec2(.83,1.1));float field=radius+(fbm(p*.45+warp*2.)-.5)*2.5;
float extent=uOil*7.7;float mask=uOil<.001?0.:1.-smoothstep(extent-.30,extent+.26,field);
float thick=clamp((extent-field)*.42+w*.32,0.,1.);float th=160.+w*690.+thick*410.;
vec3 spectrum=.5+.5*cos(6.2831853*(th/vec3(650.,530.,460.)+fres*.43));
vec3 thin=mix(vec3(.07,.065,.06),spectrum,.65);vec3 heavy=mix(vec3(.012,.009,.007),vec3(.10,.052,.018),w);
vec3 slick=mix(thin,heavy,smoothstep(.23,.72,thick))+glint*.12;
float opacity=mix(.19+fres*.53+uAlgae*.17,.92,mask);
float dist=length(cameraPosition-vPos);float fade=cameraPosition.y<3.65?1.-smoothstep(9.,30.,dist):1.;gl_FragColor=vec4(mix(clearColor,slick,mask),opacity*fade);}`;
export default function EcologyLiveViewer(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props);latest.current=props;
 const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading');
 useEffect(()=>{
  const el=host.current!;if(!el)return;let alive=true,visible=true,raf=0;const abort=new AbortController();
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{setStatus('failed');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';canvas.setAttribute('aria-label','Ecossistema aquático tridimensional, com peixes modelados e animados no Blender.');el.appendChild(canvas);
  const scene=new T.Scene();scene.background=new T.Color('#0e3437');scene.fog=new T.FogExp2('#164c4b',.115);
  const camera=new T.PerspectiveCamera(51,1,.05,65);const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=1.8;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.495;controls.enablePan=false;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.09);pmrem.dispose();room.dispose();scene.environment=env.texture;scene.environmentIntensity=.28;
  const sun=new T.DirectionalLight('#f2f3ca',3.3);sun.position.set(-4,9,-2);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.1,far:30});sun.shadow.normalBias=.045;scene.add(sun);
  scene.add(new T.HemisphereLight('#78b7bb','#232e28',.48));const fill=new T.DirectionalLight('#72c1ce',.70);fill.position.set(7,3,4);scene.add(fill);
  const rand=randomSeed(),root=new T.Group();scene.add(root);
  const uniforms={uTime:{value:0},uOil:{value:0},uAlgae:{value:0},uVeg:{value:1}};
  // soft, world-space projected shafts: intersect surfaces normally, fade with pollution and angle.
  const shafts=new T.Group();root.add(shafts);
  const shaftmat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms,vertexShader:`varying vec2 vUv; varying vec3 vW; void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float uTime,uOil,uAlgae;void main(){float band=pow(max(0.,sin(3.14159*vUv.x)),3.);float endfade=smoothstep(0.,.22,vUv.y)*(1.-smoothstep(.62,1.,vUv.y));float fluct=.65+.35*sin(vW.x*2.+vW.z*1.9+uTime*.3);float a=band*endfade*fluct*.09*(1.-uOil*.88)*(1.-uAlgae*.65);gl_FragColor=vec4(.41,.68,.60,a);}`});
  for(let i=0;i<8;i++){const x=-4.5+i*1.25,z=-4.5+(i%3)*2.1;const geom=new T.PlaneGeometry(1.1+(i%2)*.4,4.6);const ray=new T.Mesh(geom,shaftmat);ray.position.set(x,1.7,z);ray.rotation.z=-.26;ray.rotation.y=(i%3)*.45;ray.renderOrder=8;shafts.add(ray);}
  const surface=new T.Mesh(new T.PlaneGeometry(90,90,100,100),new T.ShaderMaterial({vertexShader:waterVert,fragmentShader:waterFrag,uniforms,side:T.DoubleSide,transparent:true,depthWrite:false}));surface.rotation.x=-Math.PI/2;surface.position.y=LEVEL;surface.renderOrder=10;surface.userData.ecoFocus='surface';root.add(surface);
  const clickable:T.Object3D[]=[surface];const fish:T.Group[]=[],mixers:T.AnimationMixer[]=[],lastPos:T.Vector3[]=[],deadAge:number[]=[],phases:number[]=[],speeds:number[]=[],depths:number[]=[],individualStress:number[]=[],wasLiving:boolean[]=[],colonies:T.Points<T.BufferGeometry,T.PointsMaterial>[]=[];
  const bedMats=new Set<T.Material>();let bedRoot:T.Object3D|undefined;
  // Depth-dependent caustics on the textured river bed, and gentle current on foliage.
  function decorateMesh(mesh:T.Mesh,plant:boolean,ground:boolean){
   const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>{
    if(bedMats.has(m))return;bedMats.add(m);
    m.onBeforeCompile=(shader)=>{
     shader.uniforms.uEcoTime=uniforms.uTime;shader.uniforms.uEcoOil=uniforms.uOil;shader.uniforms.uEcoAlgae=uniforms.uAlgae;shader.uniforms.uEcoVeg=uniforms.uVeg;
     shader.vertexShader='uniform float uEcoTime; varying vec3 vEcoPos;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${plant?'transformed.x+=sin(position.y*2.5+uEcoTime*.85+position.z)*.09*pow(clamp(position.y,0.,2.5)/2.5,2.);transformed.z+=cos(position.y*1.8+uEcoTime*.7+position.x)*.06*pow(clamp(position.y,0.,2.5)/2.5,2.);':''}\nvEcoPos=(modelMatrix*vec4(transformed,1.)).xyz;`);
     shader.fragmentShader='uniform float uEcoTime,uEcoOil,uEcoAlgae,uEcoVeg; varying vec3 vEcoPos;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec2 cp=vEcoPos.xz*3.2;float ca=sin(cp.x*1.7+cp.y*.8+sin(cp.y*.9-uEcoTime*.54)*1.7);float cb=sin(cp.y*2.1-cp.x*.65+sin(cp.x*.7+uEcoTime*.36)*1.6);float edge=pow(max(0.,1.-abs(ca+cb*.6)),10.);float e2=pow(max(0.,1.-abs(sin(cp.x*.81+cp.y*1.13+uEcoTime*.25)+sin(cp.y*1.15-cp.x*.52)*.55)),12.);float shadowBand=.68+.32*sin(vEcoPos.x*.73+vEcoPos.z*.32);${plant?'diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.82,.52,.27),diffuseColor.rgb,uEcoVeg);':''}diffuseColor.rgb*=shadowBand+(edge*.72+e2*.36)*(1.-uEcoOil*.88)*(1.-uEcoAlgae*.68);`);
    };m.customProgramCacheKey=()=>plant?'eco-foliage-v2':ground?'eco-bed-v1':'eco-stone-v1';m.needsUpdate=true;
   });
   mesh.receiveShadow=true;mesh.castShadow=!ground;
  }
  // Suspended particulate matter provides depth cues without heavy raymarched volumes.
  const positions=new Float32Array(350*3);for(let i=0;i<350;i++){positions[i*3]=-10+rand()*20;positions[i*3+1]=.1+rand()*3.4;positions[i*3+2]=-9+rand()*17;}
  const particlesGeo=new T.BufferGeometry();particlesGeo.setAttribute('position',new T.BufferAttribute(positions,3));const dot=document.createElement('canvas');dot.width=dot.height=32;const dc=dot.getContext('2d')!;const grad=dc.createRadialGradient(16,16,0,16,16,15);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.3,'rgba(255,255,255,.6)');grad.addColorStop(1,'rgba(255,255,255,0)');dc.fillStyle=grad;dc.fillRect(0,0,32,32);const dotTex=new T.CanvasTexture(dot);const particlemat=new T.PointsMaterial({map:dotTex,color:'#c7d4b1',size:.035,transparent:true,opacity:.42,depthWrite:false});const particles=new T.Points(particlesGeo,particlemat);root.add(particles);
  // Algal bloom: thousands of tiny soft patches rather than rigid discs.
  const algaPos=new Float32Array(1200*3);for(let i=0;i<1200;i++){algaPos[i*3]=-9+rand()*18;algaPos[i*3+1]=LEVEL+.028+rand()*.015;algaPos[i*3+2]=-6+rand()*12}
  const algaeGeo=new T.BufferGeometry();algaeGeo.setAttribute('position',new T.BufferAttribute(algaPos,3));algaeGeo.setDrawRange(0,0);
  const algaeMat=new T.PointsMaterial({map:dotTex,color:'#6d8831',size:.15,transparent:true,opacity:.78,depthWrite:false});const algae=new T.Points(algaeGeo,algaeMat);algae.renderOrder=11;root.add(algae);
  const litter=new T.Group();litter.position.set(2.8,.18,.2);root.add(litter);litter.userData.ecoFocus='decomposers';clickable.push(litter);
  const litterMat=new T.MeshStandardMaterial({color:'#665138',roughness:.92,side:T.DoubleSide});
  for(let i=0;i<12;i++){const g=new T.PlaneGeometry(.16+rand()*.18,.08+rand()*.13,3,2);const a=g.attributes.position;for(let k=0;k<a.count;k++)a.setZ(k,.02*Math.sin(a.getX(k)*28));g.computeVertexNormals();const o=new T.Mesh(g,litterMat);o.rotation.x=-Math.PI/2;o.rotation.z=rand()*6;o.position.set((rand()-.5)*1.4,rand()*.04,(rand()-.5)*.75);litter.add(o);}
  const microGeo=new T.BufferGeometry(),microPos=new Float32Array(70*3);for(let i=0;i<70;i++){microPos[i*3]=(rand()-.5)*1.2;microPos[i*3+1]=.05+rand()*.16;microPos[i*3+2]=(rand()-.5)*.7}microGeo.setAttribute('position',new T.BufferAttribute(microPos,3));const microMat=new T.PointsMaterial({color:'#d7b875',size:.026,transparent:true,opacity:.8});const micro=new T.Points(microGeo,microMat);litter.add(micro);
  let version=-1,last=performance.now(),time=0,previousStep=0,loaded=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let tween:{start:number;pos:T.Vector3;aim:T.Vector3;destination:T.Vector3;target:T.Vector3}|null=null;
  function moveCamera(f:EcoFocus,animate:boolean){const v=SCENES[f];const aim=new T.Vector3(...v.target),dest=new T.Vector3(...v.position);
   if(camera.aspect<1.15&&f==='overview')dest.sub(aim).multiplyScalar(1.23).add(aim);
   if(!animate||reduced.matches){camera.position.copy(dest);controls.target.copy(aim);controls.update();tween=null}else tween={start:performance.now(),pos:camera.position.clone(),aim:controls.target.clone(),destination:dest,target:aim};
  }
  const resize=()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false);moveCamera(latest.current.focus,false)};
  const ro=new ResizeObserver(resize);ro.observe(el);resize();const io=new IntersectionObserver(([e])=>{visible=!!e?.isIntersecting});io.observe(el);
  const cancel=()=>{tween=null};controls.addEventListener('start',cancel);
  const ray=new T.Raycaster();let down=[0,0];const onDown=(e:PointerEvent)=>{down=[e.clientX,e.clientY]};
  const onUp=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
   const hits=ray.intersectObjects(clickable,true);for(const hit of hits){let o:T.Object3D|null=hit.object;while(o){if(o.userData.ecoFocus){if(o===surface&&camera.position.y<LEVEL)break;latest.current.onFocus(o.userData.ecoFocus);return}o=o.parent}}
  };canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointerup',onUp);
  const lost=(e:Event)=>{e.preventDefault();setStatus('failed');loaded=false};canvas.addEventListener('webglcontextlost',lost);
  function disposeObject(o:T.Object3D){const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>(),ts=new Set<T.Texture>();o.traverse(n=>{if(n instanceof T.Mesh||n instanceof T.Points){gs.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){ms.add(m);for(const val of Object.values(m))if(val instanceof T.Texture)ts.add(val)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
  Promise.all([loadAsset('/lessons/cinematic-perch.glb.gz',abort.signal),loadAsset('/lessons/cinematic-riverbed.glb.gz',abort.signal)]).then(([model,bed])=>{
   if(!alive){disposeObject(model.scene);disposeObject(bed.scene);return}
   bedRoot=bed.scene;root.add(bed.scene);bed.scene.traverse(o=>{if(o instanceof T.Mesh){const plant=/foliage/i.test(o.name),ground=/riverbed/i.test(o.name);decorateMesh(o,plant,ground);if(plant){o.userData.ecoFocus='producers';clickable.push(o)}}});
   for(let i=0;i<12;i++){const g=new T.Group(),clone=model.scene.clone(true);clone.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;decorateMesh(o,false,false)}});g.add(clone);const size=i===0?1.02:i<4?.72:.37+(i%4)*.06;g.scale.setScalar(size);root.add(g);g.userData.ecoFocus='consumers';clickable.push(g);const mixer=new T.AnimationMixer(clone);for(const clip of model.animations){const action=mixer.clipAction(clip);action.play();action.time=i*.11%clip.duration;}const cpos=new Float32Array(25*3);for(let k=0;k<25;k++){cpos[k*3]=(rand()-.5)*.8;cpos[k*3+1]=(rand()-.5)*.25;cpos[k*3+2]=(rand()-.5)*.16;}
   const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(cpos,3));const cm=new T.PointsMaterial({map:dotTex,color:'#d7b875',size:.018,transparent:true,opacity:0,depthWrite:false});const colony=new T.Points(cg,cm);g.add(colony);colonies.push(colony);fish.push(g);mixers.push(mixer);lastPos.push(new T.Vector3());deadAge.push(0);phases.push(i===0?-.22:i*2.399);speeds.push(.19+rand()*.13);depths.push(.75+rand()*1.6);individualStress.push(0);wasLiving.push(true)}
   loaded=true;setStatus('ready');el.dataset.fish=String(fish.length);el.dataset.model='blender-cinematic';el.dataset.animationClips=String(model.animations.length);
  }).catch(()=>{if(alive)setStatus('failed')});
  function frame(now:number){if(!alive)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(!visible||document.hidden||!loaded)return;const c=latest.current;
   if(c.focusVersion!==version){moveCamera(c.focus,version!==-1);version=c.focusVersion}if(tween){const u=smooth(Math.min(1,(now-tween.start)/760));camera.position.lerpVectors(tween.pos,tween.destination,u);controls.target.lerpVectors(tween.aim,tween.target,u);if(u===1)tween=null}
   if(c.state.step<previousStep){deadAge.fill(0);wasLiving.fill(true);individualStress.fill(0);time=0;phases.forEach((_,i)=>phases[i]=i===0?-.22:i*2.399)}previousStep=c.state.step;
   const active=c.running&&!reduced.matches;if(active)time+=dt;uniforms.uTime.value=time;uniforms.uOil.value=c.oil/100;uniforms.uAlgae.value=lerp(uniforms.uAlgae.value,c.state.algae/100,reduced.matches?1:Math.min(1,dt*2.2));uniforms.uVeg.value=lerp(uniforms.uVeg.value,c.state.vegetation/100,reduced.matches?1:Math.min(1,dt*1.6));
   algaeGeo.setDrawRange(0,Math.floor(1200*Math.max(0,c.state.algae-8)/92));particlemat.opacity=.25+c.state.algae*.004;particles.position.x=.11*Math.sin(time*.14);microMat.size=.023;microMat.opacity=.15+c.state.decomposerActivity*.006;
   const stress=1-c.state.oxygen/100,underwater=camera.position.y<LEVEL;scene.background instanceof T.Color&&scene.background.set(underwater?'#0d3437':'#8ba9a9');if(scene.fog instanceof T.FogExp2){scene.fog.color.set(underwater?'#1a5050':'#8ba9a9');scene.fog.density=underwater?.10+stress*.029+c.state.algae*.00053:.019;}
   shafts.visible=underwater;sun.intensity=3.3*(1-c.oil/100*.68)*(1-c.state.algae/100*.42);fill.intensity=.70*(1-c.oil/100*.46);fish.forEach((g,i)=>{const living=c.state.fishAlive[i];const targetStress=Math.max(c.state.fishStress[i]/100,(1-c.state.oxygen/100)*.62);
    individualStress[i]=lerp(individualStress[i],targetStress,reduced.matches?1:Math.min(1,dt*1.8));const distress=individualStress[i];
    if(living){if(active)phases[i]+=dt*speeds[i]*(1-distress*.73);const phase=phases[i];const rx=3.1+(i%3)*.67,rz=2.6+(i%4)*.38;
     const x=rx*Math.sin(phase)+.2*Math.sin(phase*2+i),z=rz*Math.cos(phase)-.5,y=depths[i]+.20*Math.sin(phase*1.7+i*.72)+distress*(.26+.48*Math.sin(i*1.7)**2);
     g.position.set(x,y,z);const vx=rx*Math.cos(phase)+.4*Math.cos(phase*2+i),vz=-rz*Math.sin(phase);g.rotation.set(.035*Math.sin(phase),Math.atan2(-vz,vx),(.09+.1*distress)*Math.sin(phase*2+i));if(active)mixers[i].update(dt*(1-distress*.68));lastPos[i].copy(g.position);deadAge[i]=0;colonies[i].material.opacity=0;
    }else{if(wasLiving[i])lastPos[i].copy(g.position);deadAge[i]=reduced.matches?12:deadAge[i]+dt;const r=smooth(Math.min(1,deadAge[i]/(3.6+(i%5)*.36)));
     g.position.set(lerp(lastPos[i].x,lastPos[i].x+.4*Math.sin(i),r),lerp(lastPos[i].y,LEVEL+.06,r),lerp(lastPos[i].z,lastPos[i].z+.35*Math.cos(i),r));g.rotation.x=r*Math.PI*.93;g.rotation.z=r*.11;
     colonies[i].material.opacity=Math.min(.62,Math.max(0,deadAge[i]-4)*.10)*(.25+.75*c.state.decomposerActivity/100);
    }wasLiving[i]=living;
   });el.dataset.alive=String(c.state.alive);el.dataset.oil=String(c.oil);el.dataset.vegetation=String(Math.round(c.state.vegetation));el.dataset.decomposers=String(Math.round(c.state.decomposerActivity));controls.update();renderer.render(scene,camera)
  }raf=requestAnimationFrame(frame);
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);ro.disconnect();io.disconnect();controls.dispose();canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('webglcontextlost',lost);mixers.forEach(m=>m.stopAllAction());disposeObject(scene);env.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()};
 },[]);
 return <div style={{height:'var(--eco-scene-height, clamp(320px, 48vw, 590px))',width:'100%',position:'relative',overflow:'hidden',background:'#183e40'}}><div ref={host} data-testid="ecology-canvas" data-status={status} style={{position:'absolute',inset:0}}/>{status!=='ready'&&<div className="absolute inset-0 flex flex-col items-center justify-end"><img src="/lessons/cinematic-ecology-render.webp" alt="Render de referência do ecossistema no Blender" className="absolute inset-0 w-full h-full object-cover"/><p role="status" className="relative bg-black/75 text-white px-4 py-3 mb-4 rounded-lg text-sm">{status==='loading'?'Carregando ecossistema 3D…':'Modelo 3D indisponível. Render de referência; métricas e pirâmide continuam funcionais.'}</p></div>}</div>
}

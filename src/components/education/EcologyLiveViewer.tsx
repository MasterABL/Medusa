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
 overview:{position:[2.4,2.05,8.5],target:[0,1.65,-.9]},
 surface:{position:[2.8,10,7.4],target:[0,3.35,0]},
 producers:{position:[-3.4,1.8,3.2],target:[-5,1.0,-.7]},
 consumers:{position:[1.8,1.7,5.0],target:[0,1.55,0]},
 decomposers:{position:[2.4,.75,3.4],target:[2.8,.12,.2]}
};
function randomSeed(){let x=10931;return()=>((x=(x*1664525+1013904223)>>>0)/4294967296)}
async function loadAsset(url:string,signal:AbortSignal){
 const urls=url.endsWith('riverbed.glb.gz')?[url+'.00',url+'.01',url+'.02']: [url];
 const chunks=await Promise.all(urls.map(async u=>{const response=await fetch(u,{signal});if(!response.ok)throw Error('Asset indisponível');return new Uint8Array(await response.arrayBuffer())}));const packed=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let offset=0;for(const chunk of chunks){packed.set(chunk,offset);offset+=chunk.length}let bytes=packed.buffer;
 if(new Uint8Array(bytes)[0]===31){if(typeof DecompressionStream==='undefined')throw Error('Descompressão indisponível');bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
 return new GLTFLoader().parseAsync(bytes,'/lessons/');
}
// One continuous surface. The optical film uses thickness-dependent interference;
// it is a stylized optical approximation, not a fluid dynamics calculation.
const waterVert=`varying vec2 vWorld; varying vec3 vPos; uniform float uTime;
void main(){vec3 p=position; p.z+=.012*sin(p.x*4.1+uTime*.8)+.008*sin(p.y*6.3-uTime*.7);vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xz;vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const waterFrag=`varying vec2 vWorld;varying vec3 vPos;uniform float uTime,uOil,uAlgae;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise(p)+.27*noise(p*2.13)+.12*noise(p*4.2)+.04*noise(p*8.5);}
void main(){vec2 p=vWorld;float t=uTime*.11;vec2 warp=vec2(fbm(p*.75+vec2(t,2.1)),fbm(p*.63+vec2(8.,-t)));
float w=fbm(p*1.4+warp*2.+t);float a=sin(p.x*5.+p.y*3.+w*9.+uTime*.5),b=sin(p.y*7.-p.x*2.+w*6.-uTime*.35);
vec3 v=normalize(cameraPosition-vPos);float fres=pow(1.-abs(v.y),3.2);
float glint=pow(max(0.,1.-abs(a+b*.37)),15.)*.17;
vec3 clearColor=mix(vec3(.10,.27,.25),vec3(.42,.63,.62),fres)+vec3(.56,.72,.65)*glint;
clearColor=mix(clearColor,vec3(.24,.39,.095),uAlgae*.6);
float radius=length((p-vec2(-.8,.4))*vec2(.83,1.1));float field=radius+(fbm(p*.45+warp*2.)-.5)*2.5;
float extent=uOil*7.7;float mask=uOil<.001?0.:1.-smoothstep(extent-.30,extent+.26,field);
float thick=clamp((extent-field)*.42+w*.32,0.,1.);float th=160.+w*690.+thick*410.;
vec3 spectrum=.5+.5*cos(6.2831853*(th/vec3(650.,530.,460.)+fres*.43));
vec3 thin=mix(vec3(.12,.105,.10),spectrum,.53);vec3 heavy=mix(vec3(.021,.016,.012),vec3(.13,.079,.032),w);
vec3 slick=mix(thin,heavy,smoothstep(.23,.72,thick))+glint*.12;
float opacity=mix(.23+fres*.44+uAlgae*.17,.86,mask);
float dist=length(cameraPosition-vPos);float fade=cameraPosition.y<3.65?1.-smoothstep(9.,30.,dist):1.;gl_FragColor=vec4(mix(clearColor,slick,mask),opacity*fade);}`;
export default function EcologyLiveViewer(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props);latest.current=props;
 const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading');
 useEffect(()=>{
  const el=host.current!;if(!el)return;let alive=true,visible=true,raf=0;const abort=new AbortController();
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{setStatus('failed');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';canvas.setAttribute('aria-label','Ecossistema aquático tridimensional, com peixes modelados e animados no Blender.');el.appendChild(canvas);
  const scene=new T.Scene();scene.background=new T.Color('#1c4748');scene.fog=new T.FogExp2('#245653',.075);
  const camera=new T.PerspectiveCamera(49,1,.05,65);const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=1.8;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.495;controls.enablePan=false;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.09);pmrem.dispose();room.dispose();scene.environment=env.texture;scene.environmentIntensity=.46;
  const sun=new T.DirectionalLight('#e6efd0',2.2);sun.position.set(-4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.1,far:30});sun.shadow.normalBias=.045;scene.add(sun);
  scene.add(new T.HemisphereLight('#8ec4bc','#34473b',1.15));const fill=new T.DirectionalLight('#7ebfbe',.72);fill.position.set(7,3,-6);scene.add(fill);
  const rand=randomSeed(),root=new T.Group();scene.add(root);
  const uniforms={uTime:{value:0},uOil:{value:0},uAlgae:{value:0}};
  const surface=new T.Mesh(new T.PlaneGeometry(90,90,100,100),new T.ShaderMaterial({vertexShader:waterVert,fragmentShader:waterFrag,uniforms,side:T.DoubleSide,transparent:true,depthWrite:false}));surface.rotation.x=-Math.PI/2;surface.position.y=LEVEL;surface.renderOrder=10;surface.userData.ecoFocus='surface';root.add(surface);
  const clickable:T.Object3D[]=[surface];const fish:T.Group[]=[],mixers:T.AnimationMixer[]=[],lastPos:T.Vector3[]=[],deadAge:number[]=[],phases:number[]=[],speeds:number[]=[];
  const bedMats=new Set<T.Material>();let bedRoot:T.Object3D|undefined;
  // Depth-dependent caustics on the textured river bed, and gentle current on foliage.
  function decorateMesh(mesh:T.Mesh,plant:boolean,ground:boolean){
   const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>{
    if(bedMats.has(m))return;bedMats.add(m);
    m.onBeforeCompile=(shader)=>{
     shader.uniforms.uEcoTime=uniforms.uTime;shader.uniforms.uEcoOil=uniforms.uOil;shader.uniforms.uEcoAlgae=uniforms.uAlgae;
     shader.vertexShader='uniform float uEcoTime; varying vec3 vEcoPos;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${plant?'transformed.x+=sin(position.y*2.5+uEcoTime*.85+position.z)*.09*pow(clamp(position.y,0.,2.5)/2.5,2.);transformed.z+=cos(position.y*1.8+uEcoTime*.7+position.x)*.06*pow(clamp(position.y,0.,2.5)/2.5,2.);':''}\nvEcoPos=(modelMatrix*vec4(transformed,1.)).xyz;`);
     shader.fragmentShader='uniform float uEcoTime,uEcoOil,uEcoAlgae; varying vec3 vEcoPos;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec2 cp=vEcoPos.xz*3.2;float ca=sin(cp.x*1.7+cp.y*.8+sin(cp.y*.9-uEcoTime*.54)*1.7);float cb=sin(cp.y*2.1-cp.x*.65+sin(cp.x*.7+uEcoTime*.36)*1.6);float edge=pow(max(0.,1.-abs(ca+cb*.6)),9.);diffuseColor.rgb*=1.+edge*.66*(1.-uEcoOil*.82)*(1.-uEcoAlgae*.59);`);
    };m.customProgramCacheKey=()=>plant?'eco-foliage-v1':ground?'eco-bed-v1':'eco-stone-v1';m.needsUpdate=true;
   });
   mesh.receiveShadow=true;mesh.castShadow=!ground;
  }
  // Suspended particulate matter provides depth cues without heavy raymarched volumes.
  const positions=new Float32Array(350*3);for(let i=0;i<350;i++){positions[i*3]=-10+rand()*20;positions[i*3+1]=.1+rand()*3.4;positions[i*3+2]=-9+rand()*17;}
  const particlesGeo=new T.BufferGeometry();particlesGeo.setAttribute('position',new T.BufferAttribute(positions,3));const particlemat=new T.PointsMaterial({color:'#b6c8a4',size:.022,transparent:true,opacity:.42,depthWrite:false});const particles=new T.Points(particlesGeo,particlemat);root.add(particles);
  // Algal bloom: thousands of tiny soft patches rather than rigid discs.
  const algaPos=new Float32Array(1200*3);for(let i=0;i<1200;i++){algaPos[i*3]=-9+rand()*18;algaPos[i*3+1]=LEVEL+.028+rand()*.015;algaPos[i*3+2]=-6+rand()*12}
  const algaeGeo=new T.BufferGeometry();algaeGeo.setAttribute('position',new T.BufferAttribute(algaPos,3));algaeGeo.setDrawRange(0,0);
  const algaeMat=new T.PointsMaterial({color:'#687b2d',size:.095,transparent:true,opacity:.78,depthWrite:false});const algae=new T.Points(algaeGeo,algaeMat);algae.renderOrder=11;root.add(algae);
  const litter=new T.Group();litter.position.set(2.8,.18,.2);root.add(litter);litter.userData.ecoFocus='decomposers';clickable.push(litter);
  const litterMat=new T.MeshStandardMaterial({color:'#665138',roughness:.92,side:T.DoubleSide});
  for(let i=0;i<12;i++){const g=new T.PlaneGeometry(.16+rand()*.18,.08+rand()*.13,3,2);const a=g.attributes.position;for(let k=0;k<a.count;k++)a.setZ(k,.02*Math.sin(a.getX(k)*28));g.computeVertexNormals();const o=new T.Mesh(g,litterMat);o.rotation.x=-Math.PI/2;o.rotation.z=rand()*6;o.position.set((rand()-.5)*1.4,rand()*.04,(rand()-.5)*.75);litter.add(o);}
  const microGeo=new T.BufferGeometry(),microPos=new Float32Array(70*3);for(let i=0;i<70;i++){microPos[i*3]=(rand()-.5)*1.2;microPos[i*3+1]=.05+rand()*.16;microPos[i*3+2]=(rand()-.5)*.7}microGeo.setAttribute('position',new T.BufferAttribute(microPos,3));const microMat=new T.PointsMaterial({color:'#d7b875',size:.026,transparent:true,opacity:.8});const micro=new T.Points(microGeo,microMat);litter.add(micro);
  let version=-1,last=performance.now(),time=0,previousStep=0,wasAlive=12,loaded=false;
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
  Promise.all([loadAsset('/lessons/real-perch.glb.gz',abort.signal),loadAsset('/lessons/real-riverbed.glb.gz',abort.signal)]).then(([model,bed])=>{
   if(!alive){disposeObject(model.scene);disposeObject(bed.scene);return}
   bedRoot=bed.scene;root.add(bed.scene);bed.scene.traverse(o=>{if(o instanceof T.Mesh){const plant=/foliage/i.test(o.name),ground=/riverbed/i.test(o.name);decorateMesh(o,plant,ground);if(plant){o.userData.ecoFocus='producers';clickable.push(o)}}});
   for(let i=0;i<12;i++){const g=new T.Group(),clone=model.scene.clone(true);clone.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}});g.add(clone);const size=i===0?.83:i<4?.64:.35+(i%4)*.055;g.scale.setScalar(size);root.add(g);g.userData.ecoFocus='consumers';clickable.push(g);const mixer=new T.AnimationMixer(clone);for(const clip of model.animations){const action=mixer.clipAction(clip);action.play();action.time=i*.11%clip.duration;}fish.push(g);mixers.push(mixer);lastPos.push(new T.Vector3());deadAge.push(0);phases.push(i*2.399);speeds.push(.22+(i%4)*.025)}
   loaded=true;setStatus('ready');el.dataset.fish=String(fish.length);el.dataset.model='blender-phototexture';el.dataset.animationClips=String(model.animations.length);
  }).catch(()=>{if(alive)setStatus('failed')});
  function frame(now:number){if(!alive)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(!visible||document.hidden||!loaded)return;const c=latest.current;
   if(c.focusVersion!==version){moveCamera(c.focus,version!==-1);version=c.focusVersion}if(tween){const u=smooth(Math.min(1,(now-tween.start)/760));camera.position.lerpVectors(tween.pos,tween.destination,u);controls.target.lerpVectors(tween.aim,tween.target,u);if(u===1)tween=null}
   if(c.state.step<previousStep){deadAge.fill(0);wasAlive=12;time=0;phases.forEach((_,i)=>phases[i]=i*2.399)}previousStep=c.state.step;
   const active=c.running&&!reduced.matches;if(active)time+=dt;uniforms.uTime.value=time;uniforms.uOil.value=c.oil/100;uniforms.uAlgae.value=c.state.algae/100;
   algaeGeo.setDrawRange(0,Math.floor(1200*Math.max(0,c.state.algae-8)/92));particlemat.opacity=.25+c.state.algae*.004;particles.position.x=.11*Math.sin(time*.14);microMat.size=.025+c.state.algae*.0004;
   const stress=1-c.state.oxygen/100,underwater=camera.position.y<LEVEL;scene.background instanceof T.Color&&scene.background.set(underwater?'#1c4748':'#91afaf');if(scene.fog instanceof T.FogExp2){scene.fog.color.set(underwater?'#245653':'#91afaf');scene.fog.density=underwater?.055+stress*.018+c.state.algae*.00045:.019;}
   fish.forEach((g,i)=>{const living=i<c.state.alive;if(living){if(active)phases[i]+=dt*speeds[i]*(1-stress*.6);const phase=phases[i];const rx=3.0+(i%3)*.62,rz=2.6+(i%4)*.38;
    const x=rx*Math.sin(phase)+.2*Math.sin(phase*2+i),z=rz*Math.cos(phase)-.5,y=.77+(i%4)*.37+.16*Math.sin(phase*2)+stress*.33;
    g.position.set(x,y,z);const vx=rx*Math.cos(phase)+.4*Math.cos(phase*2+i),vz=-rz*Math.sin(phase);g.rotation.set(.02*Math.sin(phase),Math.atan2(-vz,vx),.05*Math.sin(phase*2));if(active)mixers[i].update(dt*(1-stress*.55));lastPos[i].copy(g.position);deadAge[i]=0;
   }else{if(i<wasAlive)lastPos[i].copy(g.position);if(active)deadAge[i]+=dt;else deadAge[i]=5;const r=smooth(Math.min(1,deadAge[i]/4));g.position.set(lerp(lastPos[i].x,lastPos[i].x+.4*Math.sin(i),r),lerp(lastPos[i].y,LEVEL+.06,r),lerp(lastPos[i].z,lastPos[i].z+.35*Math.cos(i),r));g.rotation.x=r*Math.PI*.93;g.rotation.z=r*.11;}}
   );wasAlive=c.state.alive;el.dataset.alive=String(c.state.alive);el.dataset.oil=String(c.oil);controls.update();renderer.render(scene,camera)
  }raf=requestAnimationFrame(frame);
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);ro.disconnect();io.disconnect();controls.dispose();canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('webglcontextlost',lost);mixers.forEach(m=>m.stopAllAction());disposeObject(scene);env.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()};
 },[]);
 return <div style={{height:'clamp(320px, 48vw, 590px)',width:'100%',position:'relative',overflow:'hidden',background:'#183e40'}}><div ref={host} data-testid="ecology-canvas" data-status={status} style={{position:'absolute',inset:0}}/>{status!=='ready'&&<div className="absolute inset-0 flex flex-col items-center justify-end"><img src="/lessons/real-ecology-render.webp" alt="Render de referência do ecossistema no Blender" className="absolute inset-0 w-full h-full object-cover"/><p role="status" className="relative bg-black/75 text-white px-4 py-3 mb-4 rounded-lg text-sm">{status==='loading'?'Carregando ecossistema 3D…':'Modelo 3D indisponível. Render de referência; métricas e pirâmide continuam funcionais.'}</p></div>}</div>
}

'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const colors=['#b66a56','#3a86a0','#448773','#638a47'];
const topWidths=[.12,.95,1.75,2.55], bottomWidths=[.9,1.7,2.5,3.3];
type Props={tier:number;onTier:(i:number)=>void;energy:number[]};
export default function EcologyEnergyPyramid(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props);latest.current=props;const [fallback,setFallback]=useState(false);
 useEffect(()=>{const el=host.current;if(!el)return;let renderer:T.WebGLRenderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})}catch{setFallback(true);return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene();scene.background=new T.Color('#142e35');scene.add(new T.HemisphereLight('#d8faf5','#18383c',2.1));const light=new T.DirectionalLight('#ffe4ad',2.5);light.position.set(-4,7,5);scene.add(light);
 const camera=new T.PerspectiveCamera(32,1,.1,40);camera.position.set(5.3,4.5,12);const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';canvas.setAttribute('aria-label','Pirâmide ecológica 3D, quatro níveis selecionáveis');el.appendChild(canvas);const controls=new OrbitControls(camera,canvas);controls.target.set(0,1.55,0);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=6;controls.maxDistance=19;controls.maxPolarAngle=Math.PI*.48;controls.update();
 const tiers:T.Mesh<T.CylinderGeometry,T.MeshStandardMaterial>[]=[];
 for(let i=0;i<4;i++){const g=new T.CylinderGeometry(topWidths[i]/Math.sqrt(2),bottomWidths[i]/Math.sqrt(2),.73,4,1);g.rotateY(Math.PI/4);const m=new T.MeshStandardMaterial({color:colors[i],roughness:.36,metalness:.12});const o=new T.Mesh(g,m);o.position.y=.5+(3-i)*.84;scene.add(o);tiers.push(o);const edge=new T.LineSegments(new T.EdgesGeometry(g),new T.LineBasicMaterial({color:'#d8f0df',transparent:true,opacity:.36}));o.add(edge)}
 // Visual specimens in front of the corresponding tiers. Relative sizes are schematic.
 const samples:T.Group[]=[];
 for(let i=0;i<4;i++){const group=new T.Group();group.position.set(0,.5+(3-i)*.84,bottomWidths[i]*.52+.18);scene.add(group);samples.push(group)}
 const sphere=new T.SphereGeometry(1,16,12);
 const phytoMat=new T.MeshStandardMaterial({color:'#c2df78',emissive:'#3d5f28',emissiveIntensity:.18,roughness:.56});
 for(let i=0;i<9;i++){const cell=new T.Mesh(sphere,phytoMat);const x=(i%3-1)*.20,y=(Math.floor(i/3)-1)*.14;cell.scale.set(.067,.105,.045);cell.position.set(x,y,.04*Math.sin(i));cell.rotation.z=i*.9;samples[3].add(cell)}
 const zooMat=new T.MeshStandardMaterial({color:'#eacb99',roughness:.42,transparent:true,opacity:.91});
 const zooplankton=new T.Group();samples[2].add(zooplankton);
 for(let i=0;i<6;i++){const segment=new T.Mesh(sphere,zooMat);const width=.115-i*.013;segment.scale.set(width,.075,width*.72);segment.position.y=.19-i*.066;zooplankton.add(segment)}
 for(const side of [-1,1]){const curve=new T.QuadraticBezierCurve3(new T.Vector3(side*.06,.21,0),new T.Vector3(side*.19,.42,.04),new T.Vector3(side*.32,.38,0));zooplankton.add(new T.Mesh(new T.TubeGeometry(curve,12,.009,5,false),zooMat));for(let i=0;i<3;i++){const leg=new T.QuadraticBezierCurve3(new T.Vector3(side*.045,.06-i*.08,0),new T.Vector3(side*.18,.04-i*.08,.04),new T.Vector3(side*.23,-.05-i*.08,0));zooplankton.add(new T.Mesh(new T.TubeGeometry(leg,8,.007,5,false),zooMat))}}
 zooplankton.rotation.z=-.65;
 // Reuse the detailed, already approved Blender fish rather than substitute primitive fish.
 const abort=new AbortController();let disposed=false;
 Promise.all(['.00','.01'].map(async suffix=>{const r=await fetch('/lessons/cinematic-perch.glb.gz'+suffix,{signal:abort.signal});if(!r.ok)throw Error('asset');return r.arrayBuffer()})).then(async parts=>{
  const decoded=await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const model=await new GLTFLoader().parseAsync(decoded,'/lessons/');
  if(disposed){model.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
  const bounds=new T.Box3().setFromObject(model.scene),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()).length();
  for(let i=0;i<2;i++){const specimen=model.scene.clone(true);specimen.position.sub(center);const group=new T.Group();group.add(specimen);group.scale.setScalar((i===0?.9:.62)/Math.max(.001,size));group.rotation.y=-.35;samples[i].add(group)}
 }).catch(()=>{});
 const base=new T.Mesh(new T.CylinderGeometry(2.65,2.8,.17,4),new T.MeshStandardMaterial({color:'#24494d',roughness:.72}));base.rotation.y=Math.PI/4;scene.add(base);
 const ray=new T.Raycaster();let down=[0,0];
 const start=(e:PointerEvent)=>{down=[e.clientX,e.clientY]};
 const end=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObjects(tiers,false)[0];if(hit)latest.current.onTier(tiers.indexOf(hit.object as typeof tiers[number]))};
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointerup',end);
 const resize=()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.fov=camera.aspect<1.1?39:32;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false)};const ro=new ResizeObserver(resize);ro.observe(el);resize();
 let visible=true;const io=new IntersectionObserver(([e])=>{visible=!!e?.isIntersecting});io.observe(el);let raf=0,alive=true;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const frame=()=>{if(!alive)return;raf=requestAnimationFrame(frame);if(!visible||document.hidden)return;tiers.forEach((o,i)=>{const selected=i===latest.current.tier,target=selected?1.08:1;o.scale.setScalar(reduced.matches?target:T.MathUtils.lerp(o.scale.x,target,.14));o.material.emissive.set(colors[i]);o.material.emissiveIntensity=selected?.23:0;samples[i].scale.setScalar(selected?1.10:1);});controls.update();renderer.render(scene,camera)};frame();
 return()=>{disposed=true;abort.abort();alive=false;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();controls.dispose();canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointerup',end);scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();m.dispose()}}});renderer.dispose();renderer.forceContextLoss();canvas.remove()};
 },[]);
 return <div ref={host} className="relative overflow-hidden rounded-2xl" style={{height:'clamp(245px,32vw,340px)',background:'#142e35'}}>{fallback&&<p className="p-5 text-white">Visualização 3D indisponível. Selecione os níveis pelos controles ao lado.</p>}</div>
}

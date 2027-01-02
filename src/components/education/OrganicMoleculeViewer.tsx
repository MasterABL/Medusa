'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {parsePart,partStage,inspectPart,type Part,type Inspection,type Side,type Element} from './organicInspection';
type Props={asset:string;focus:'all'|Side;stage:number;onInspect:(i:Inspection|null)=>void;request:{kind:Element|'bond';serial:number}|null};
type Item={mesh:T.Mesh;part:Part;scale:T.Vector3;progress:number};
export default function OrganicMoleculeViewer({asset,focus,stage,onInspect,request}:Props){
 const host=useRef<HTMLDivElement>(null),current=useRef({focus,stage,onInspect,request});current.current={focus,stage,onInspect,request};
 const api=useRef<{fit:()=>void;inspect:()=>void;reset:()=>void}>({fit:()=>{},inspect:()=>{},reset:()=>{}});
 const [ready,setReady]=useState<'loading'|'ready'|'error'>('loading');const [rotate,setRotate]=useState(false);const rotating=useRef(false);rotating.current=rotate;
 useEffect(()=>{api.current.fit()},[focus,stage]);useEffect(()=>{api.current.inspect()},[request]);
 useEffect(()=>{
  const root=host.current;if(!root)return;setReady('loading');
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true})}catch{setReady('error');return}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene=new T.Scene();scene.background=new T.Color('#192c35');
  const cam=new T.PerspectiveCamera(35,1,.02,100);const orbit=new OrbitControls(cam,renderer.domElement);
  orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=.55;orbit.maxDistance=38;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);
  scene.environment=env.texture;scene.environmentIntensity=.65;scene.add(new T.HemisphereLight(0xe5f4ff,0x35535a,1.2));
  const key=new T.DirectionalLight(0xfff5dc,2.5);key.position.set(-3,7,3);scene.add(key);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';renderer.domElement.setAttribute('aria-label','Moléculas 3D. Clique em um átomo ou ligação para inspecionar.');root.appendChild(renderer.domElement);
  const direction=new T.Vector3(.04,1,.25).normalize(),ray=new T.Raycaster(),pointer=new T.Vector2();
  let items:Item[]=[],model:T.Group|undefined,selected:Item|null=null,alive=true,frame=0,last=0,goal:T.Vector3|null=null,target:T.Vector3|null=null;
  const available=()=>items.filter(i=>partStage(i.part)<=current.current.stage&&(current.current.focus==='all'||i.part.side===current.current.focus));
  const fitBounds=(box:T.Box3,instant=false,margin=1.2)=>{
   if(box.isEmpty())return;const center=box.getCenter(new T.Vector3()),h=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize(),v=new T.Vector3().crossVectors(direction,h).normalize();
   const tanV=Math.tan(T.MathUtils.degToRad(cam.fov)/2),tanH=tanV*cam.aspect;let distance=.8;
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const d=new T.Vector3(x,y,z).sub(center);distance=Math.max(distance,d.dot(direction)+Math.max(Math.abs(d.dot(h))/tanH,Math.abs(d.dot(v))/tanV)*margin)}
   goal=center.clone().addScaledVector(direction,distance);target=center;
   if(instant||reduced){cam.position.copy(goal);orbit.target.copy(center);goal=null;target=null;orbit.update()}
  };
  const bounds=(list:Item[])=>{const box=new T.Box3();list.forEach(({mesh,scale})=>{const prev=mesh.scale.clone();mesh.scale.copy(scale);mesh.updateWorldMatrix(true,false);box.expandByObject(mesh);mesh.scale.copy(prev);mesh.updateWorldMatrix(true,false)});return box};
  const fit=(instant=false)=>{if(!model)return;selected=null;current.current.onInspect(null);fitBounds(bounds(items.filter(i=>current.current.focus==='all'||i.part.side===current.current.focus)),instant)};
  const inspect=(item:Item)=>{selected=item;rotating.current=false;setRotate(false);current.current.onInspect(inspectPart(item.part,items.map(i=>i.part)));const b=bounds([item]);b.expandByScalar(item.part.kind==='atom'?.60:.43);fitBounds(b,false,1.4)};
  api.current={fit:()=>fit(),reset:()=>fit(),inspect:()=>{const req=current.current.request;if(!req)return;const match=available().find(i=>req.kind==='bond'?i.part.kind==='bond':i.part.kind==='atom'&&i.part.element===req.kind);if(match)inspect(match)}};
  let down={x:0,y:0};const pointerDown=(e:PointerEvent)=>{down={x:e.clientX,y:e.clientY}};const pointerUp=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,cam);const hit=ray.intersectObjects(available().filter(i=>i.mesh.visible).map(i=>i.mesh),false)[0];const i=items.find(v=>v.mesh===hit?.object);if(i)inspect(i)};
  renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',pointerUp);
  const resize=new ResizeObserver(()=>{if(!root.clientWidth||!root.clientHeight)return;cam.aspect=root.clientWidth/root.clientHeight;cam.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight,false);if(model)fit(true)});resize.observe(root);
  const abort=new AbortController();const load=async()=>{try{
   const res=await fetch(asset,{signal:abort.signal});if(!res.ok)throw Error('asset');const raw=await res.arrayBuffer();const data=new Uint8Array(raw)[0]===0x1f?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw;const gltf=await new GLTFLoader().parseAsync(data,'');if(!alive)return;model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);
   model.traverse(o=>{if(!(o instanceof T.Mesh))return;const p=parsePart(o.name);if(!p)return;o.material=(o.material as T.MeshStandardMaterial).clone();items.push({mesh:o,part:p,scale:o.scale.clone(),progress:1})});
   if(!items.length)throw Error('No named atoms');fit(true);setReady('ready');
  }catch{if(alive&&!abort.signal.aborted)setReady('error')}};void load();
  const tick=(t:number)=>{if(!alive)return;const dt=Math.min((t-last)/1000,.05);last=t;
   for(const i of items){const enabled=partStage(i.part)<=current.current.stage&&(current.current.focus==='all'||i.part.side===current.current.focus);i.progress=reduced?Number(enabled):T.MathUtils.lerp(i.progress,Number(enabled),Math.min(1,dt*9));i.mesh.visible=i.progress>.025;i.mesh.scale.copy(i.scale).multiplyScalar(Math.max(.015,i.progress));const mat=i.mesh.material as T.MeshStandardMaterial;const same=selected?.mesh===i.mesh||selected?.part.kind==='bond'&&i.part.kind==='bond'&&selected.part.side===i.part.side&&selected.part.a===i.part.a&&selected.part.b===i.part.b;mat.emissive.setHex(0xffba52);mat.emissiveIntensity=same?.7:i.part.kind==='atom'&&i.part.functional?.13:0}
   if(goal&&target){cam.position.lerp(goal,.11);orbit.target.lerp(target,.11);if(cam.position.distanceTo(goal)<.025){cam.position.copy(goal);orbit.target.copy(target);goal=null;target=null}}
   orbit.autoRotate=rotating.current&&!goal;orbit.autoRotateSpeed=.7;orbit.update(dt);renderer.render(scene,cam);frame=requestAnimationFrame(tick)
  };frame=requestAnimationFrame(tick);
  return()=>{alive=false;abort.abort();resize.disconnect();cancelAnimationFrame(frame);orbit.dispose();renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointerup',pointerUp);model?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});room.dispose();env.dispose();pmrem.dispose();renderer.dispose();renderer.domElement.remove();api.current={fit:()=>{},inspect:()=>{},reset:()=>{}}}
 },[asset]);
 return <div className="relative isolate overflow-hidden rounded-2xl bg-[#192c35] text-white" style={{height:'clamp(360px,39vw,530px)'}} data-model-ready={ready==='ready'}><div ref={host} className="absolute inset-0"/>{ready!=='ready'&&<div role="status" className="absolute inset-0 grid place-items-center bg-[#192c35] p-5 text-center text-sm">{ready==='loading'?'Carregando moléculas…':'Não foi possível abrir o modelo 3D.'}</div>}<div className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/45 px-3 py-2 text-xs">Clique em um átomo ou ligação</div><div className="absolute bottom-3 right-3 flex gap-2"><button type="button" disabled={ready!=='ready'} aria-pressed={rotate} onClick={()=>setRotate(v=>!v)} className="rounded-full border border-white/25 bg-black/55 px-3 py-2 text-xs">{rotate?'Pausar rotação':'Girar modelo'}</button><button type="button" disabled={ready!=='ready'} onClick={()=>{setRotate(false);api.current.reset()}} className="rounded-full border border-white/25 bg-black/55 px-3 py-2 text-xs">Recentrar</button></div></div>
}

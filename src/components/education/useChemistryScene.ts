'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export type SceneState={scene:T.Scene;camera:T.PerspectiveCamera;controls:OrbitControls;renderer:T.WebGLRenderer;reduced:boolean};
export function useChemistryScene(setup:(s:SceneState)=>{tick:(dt:number,t:number)=>void;dispose?:()=>void;select?:(hit:T.Object3D)=>void},deps:unknown[],position:[number,number,number]=[0,1.2,13]){
 const host=useRef<HTMLDivElement>(null);const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');const api=useRef<SceneState|null>(null);
 useEffect(()=>{const el=host.current;if(!el)return;setStatus('loading');let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true})}catch{setStatus('error');return}
 const scene=new T.Scene();scene.background=new T.Color('#122832');const camera=new T.PerspectiveCamera(36,1,.1,100);camera.position.set(...position);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=28;controls.target.set(0,0,0);controls.update();controls.saveState();
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pm.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.66;
 scene.add(new T.HemisphereLight(0xeaf9ff,0x53656b,1.5));const key=new T.DirectionalLight(0xfff1d9,2.4);key.position.set(-4,8,5);scene.add(key);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none';el.appendChild(renderer.domElement);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;const state={scene,camera,controls,renderer,reduced};api.current=state;
 const result=setup(state);const resize=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(camera.aspect<1.25){camera.position.copy(new T.Vector3(...position).multiplyScalar(1.25/camera.aspect));controls.update();}else{camera.position.set(...position);controls.update()}controls.saveState()}});resize.observe(el);setStatus('ready');
 const ray=new T.Raycaster(),p=new T.Vector2();let startX=0,startY=0;const down=(e:PointerEvent)=>{startX=e.clientX;startY=e.clientY};const up=(e:PointerEvent)=>{if(!result.select||Math.hypot(e.clientX-startX,e.clientY-startY)>7)return;const b=renderer.domElement.getBoundingClientRect();p.set((e.clientX-b.x)/b.width*2-1,-(e.clientY-b.y)/b.height*2+1);ray.setFromCamera(p,camera);const hit=ray.intersectObjects(scene.children,true).find(i=>i.object.userData.inspect&&i.object.visible);if(hit)result.select(hit.object)};renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 let raf=0,last=0,alive=true;const frame=(t:number)=>{if(!alive)return;const dt=Math.min((t-last)/1000,.05);last=t;result.tick(dt,t/1000);controls.update();renderer.render(scene,camera);raf=requestAnimationFrame(frame)};raf=requestAnimationFrame(frame);
 return()=>{alive=false;cancelAnimationFrame(raf);resize.disconnect();result.dispose?.();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up);controls.dispose();scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});room.dispose();env.dispose();pm.dispose();renderer.dispose();renderer.domElement.remove();api.current=null};
 // Dependencies identify the scene's topology, not frame-by-frame state.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },deps);
 return {host,status,api};
}

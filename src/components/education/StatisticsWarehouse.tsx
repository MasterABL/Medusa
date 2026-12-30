'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';

const days=['Seg','Ter','Qua','Qui','Sex','Sáb'];
function cartonTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d')!;
 x.fillStyle='#b98e63';x.fillRect(0,0,256,256);
 // Procedural cardboard grain, packing tape and printed shipping label.
 let seed=7;for(let i=0;i<8500;i++){seed=(seed*16807)%2147483647;const a=seed%256;seed=(seed*16807)%2147483647;const b=seed%256;x.fillStyle=i%2?'#76502a20':'#fff2cc20';x.fillRect(a,b,2,1);}
 x.fillStyle='#d7bc8a';x.fillRect(110,0,36,256);x.fillStyle='#e9ddc1';x.fillRect(20,25,68,44);x.fillStyle='#3b3b34';for(let i=0;i<12;i++)x.fillRect(24+i*4,30,2+(i%2),26);x.strokeStyle='#725239';x.strokeRect(2,2,252,252);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function textTexture(text:string){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d')!;x.fillStyle='#142e36';x.fillRect(0,0,256,96);x.fillStyle='#c3e5de';x.font='bold 47px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,49);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export default function StatisticsWarehouse({values,selected,onSelect,inspect=false}:{values:readonly number[];selected:number;onSelect:(i:number)=>void;inspect?:boolean}){
 const container=useRef<HTMLDivElement>(null),latest=useRef({values,selected,onSelect,inspect}),[ready,R]=useState(false),[fallback,F]=useState(false);
 latest.current={values,selected,onSelect,inspect};
 useEffect(()=>{
  const host=container.current;if(!host)return;
  let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch{F(true);return;}
  const scene=new THREE.Scene();scene.background=new THREE.Color('#182e37');scene.fog=new THREE.Fog('#182e37',35,65);
  renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;host.appendChild(renderer.domElement);
  renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.setAttribute('aria-label','Modelo tridimensional de seis paletes com caixas de vendas');
  const cam=new THREE.OrthographicCamera(-11,11,6,-6,.1,100);cam.position.set(3.7,12,25);cam.lookAt(0,1.7,0);
  const hemi=new THREE.HemisphereLight('#d5f3ff','#6e5942',2.0);scene.add(hemi);const key=new THREE.DirectionalLight('#fff6dc',3.5);key.position.set(-8,14,11);key.castShadow=true;key.shadow.mapSize.set(2048,1024);key.shadow.camera.left=-14;key.shadow.camera.right=14;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;key.shadow.normalBias=.035;key.shadow.bias=-.00015;scene.add(key);const fill=new THREE.DirectionalLight('#7fcbd8',1.25);fill.position.set(8,5,-8);scene.add(fill);
  const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>(),textures=new Set<THREE.Texture>();
  const mat=(color:string,roughness=.8,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m;};
  const floor=mat('#c0c9c7'),steel=mat('#364951',.45,.6),wood=mat('#9f8054'),wall=mat('#344d56'),stripe=mat('#d2b062'),pallet=mat('#7a674b'),door=mat('#75878c',.45,.35);
  const tex=cartonTexture();textures.add(tex);const cardboard=new THREE.MeshStandardMaterial({map:tex,roughness:.92});materials.add(cardboard);
  const fc=document.createElement('canvas');fc.width=512;fc.height=256;const fctx=fc.getContext('2d')!;fctx.fillStyle='#899396';fctx.fillRect(0,0,512,256);let grain=13;for(let i=0;i<21000;i++){grain=(grain*16807)%2147483647;let x=grain%512;grain=(grain*16807)%2147483647;let y=grain%256;fctx.fillStyle=i%2?'#162e3610':'#ffffff12';fctx.fillRect(x,y,2,1);}for(let i=0;i<5;i++){fctx.strokeStyle='#45575a55';fctx.beginPath();fctx.moveTo(i*128,0);fctx.lineTo(i*128,256);fctx.stroke();}const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;textures.add(ft);floor.map=ft;
  const unit=new THREE.BoxGeometry(1,1,1);geometries.add(unit);
  const box=(p:THREE.Object3D,m:THREE.Material,s:number[],v:number[],shadow=true)=>{const b=new THREE.Mesh(unit,m);b.scale.set(s[0],s[1],s[2]);b.position.set(v[0],v[1],v[2]);b.castShadow=shadow;b.receiveShadow=true;p.add(b);return b;};
  box(scene,floor,[23,.22,10],[0,-.19,0]);box(scene,wall,[23,5,.25],[0,2.4,-4.65]);box(scene,steel,[23,.22,.35],[0,4.95,-4.38]);
  for(let i=0;i<7;i++){const x=(i-3)*3.25;box(scene,steel,[.17,4.8,.23],[x,2.4,-4.35]);}
  // Receiving doors, horizontal metal seams and floor lane markings.
  for(let i=0;i<6;i++){const x=(i-2.5)*3.25;box(scene,steel,[2.48,3.35,.14],[x,1.76,-4.42]);box(scene,door,[2.25,3.1,.11],[x,1.73,-4.30]);for(let j=0;j<9;j++)box(scene,steel,[2.2,.025,.09],[x,.3+j*.34,-4.2],false);box(scene,steel,[.34,.10,.09],[x,.52,-4.13]);for(const side of [-1,1]){const bx=x+side*1.24;box(scene,stripe,[.16,.66,.16],[bx,.33,-3.75]);for(let z=0;z<2;z++)box(scene,steel,[.161,.10,.161],[bx,.16+z*.28,-3.75]);}box(scene,stripe,[2.6,.018,.055],[x,.005,2.6],false);box(scene,stripe,[.055,.018,3.7],[x-1.3,.005,.75],false);box(scene,stripe,[.055,.018,3.7],[x+1.3,.005,.75],false);}
  box(scene,steel,[23,.12,.28],[0,.12,4.7]);box(scene,stripe,[23,.012,.06],[0,.03,3.55],false);
  const laneGroups:THREE.Group[]=[],cartons:THREE.Mesh[][]=[],markers:THREE.Mesh[]=[];
  const baseColor=new THREE.Color('#6aa9a0'),selectedColor=new THREE.Color('#f2ca7a');
  for(let i=0;i<6;i++){const g=new THREE.Group();g.position.x=(i-2.5)*3.25;scene.add(g);laneGroups.push(g);
   const ring=mat('#6aa9a0',.63,.15);const marker=box(g,ring,[2.45,.035,2.32],[0,.025,.15],false);markers.push(marker);
   for(let k=0;k<3;k++)box(g,pallet,[2.08,.16,.18],[0,.14,-.64+k*.64]);for(let k=0;k<5;k++)box(g,wood,[.35,.10,1.74],[-.81+k*.405,.27,0]);
   const arr:THREE.Mesh[]=[];for(let j=0;j<60;j++){const y=.46+Math.floor(j/4)*.265;const b=box(g,cardboard,[.82,.25,.76],[(j%2-.5)*.86,y,(Math.floor(j/2)%2-.5)*.80]);b.visible=false;arr.push(b);}cartons.push(arr);
   const label=textTexture(days[i]);textures.add(label);const lm=new THREE.MeshBasicMaterial({map:label});materials.add(lm);const geo=new THREE.PlaneGeometry(1.6,.6);geometries.add(geo);const board=new THREE.Mesh(geo,lm);board.position.set(0,.55,1.62);board.rotation.x=-.35;g.add(board);
  }
  const pointer=new THREE.Vector2(),ray=new THREE.Raycaster();const click=(e:PointerEvent)=>{const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,cam);const hits=ray.intersectObjects(markers.concat(...cartons),false);if(hits.length){const i=laneGroups.indexOf(hits[0].object.parent as THREE.Group);if(i>=0)latest.current.onSelect(i);}};
  renderer.domElement.addEventListener('pointerdown',click);
  let needsRender=true;const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const aspect=w/h;const half=Math.max(6.1,12.3/aspect);cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();needsRender=true;};const observer=new ResizeObserver(resize);observer.observe(host);resize();
  let animation=0,last=-1,prev='',focusX=0,focusY=1.7,zoom=1;const shown=Array.from({length:6},()=>0);const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw=()=>{animation=requestAnimationFrame(draw);const {values,selected,inspect}=latest.current;const fingerprint=values.join(',')+':'+selected+':'+inspect;let dirty=needsRender||prev!==fingerprint||last<0;needsRender=false;prev=fingerprint;
    for(let i=0;i<6;i++){const target=values[i];if(shown[i]!==target){shown[i]=reduced?target:shown[i]+Math.sign(target-shown[i])*Math.min(3,Math.abs(target-shown[i]));dirty=true;}for(let j=0;j<60;j++){cartons[i][j].visible=j<shown[i];}const m=markers[i].material as THREE.MeshStandardMaterial;m.color.copy(i===selected?selectedColor:baseColor);}
    const tx=inspect?(selected-2.5)*3.25:0,ty=inspect?Math.max(1.25,values[selected]/40):1.7,tz=inspect?1.85:1;const motion=Math.abs(tx-focusX)+Math.abs(ty-focusY)+Math.abs(tz-zoom);
    if(motion>.006){const a=reduced?1:.13;focusX+=(tx-focusX)*a;focusY+=(ty-focusY)*a;zoom+=(tz-zoom)*a;cam.position.set(3.7+focusX,12,25);cam.lookAt(focusX,focusY,0);cam.zoom=zoom;cam.updateProjectionMatrix();dirty=true;}
    if(dirty||last!==host.clientWidth){renderer.render(scene,cam);host.dataset.renderWidth=String(host.clientWidth);host.dataset.renderHeight=String(host.clientHeight);last=host.clientWidth;R(true);}
  };draw();
  const lost=(e:Event)=>{e.preventDefault();F(true);};renderer.domElement.addEventListener('webglcontextlost',lost);
  return()=>{cancelAnimationFrame(animation);observer.disconnect();renderer.domElement.removeEventListener('pointerdown',click);renderer.domElement.removeEventListener('webglcontextlost',lost);materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div className="stats-warehouse" data-testid="stats-warehouse" data-ready={ready} ref={container}>{fallback&&<div className="stats-fallback">Visualização 3D indisponível. Use as colunas e os dados interativos abaixo.</div>}{!ready&&!fallback&&<div className="stats-fallback">Preparando a central de expedição…</div>}</div>;
}

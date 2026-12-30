'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {EcologyState} from './ecologyModel';

export type EcoFocus='overview'|'surface'|'producers'|'consumers'|'decomposers';
type Props={oil:number;nutrients:number;state:EcologyState;running:boolean;focus:EcoFocus;focusVersion:number;onFocus:(f:EcoFocus)=>void};
const smooth=(n:number)=>n*n*(3-2*n);
const mix=(a:number,b:number,v:number)=>a+(b-a)*v;
function seeded(){let n=782334;return ()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}}
const target:Record<EcoFocus,[number,number,number]>={overview:[0,1.35,0],surface:[0,2.9,0],producers:[-3.4,1.05,1.1],consumers:[.6,1.7,.6],decomposers:[2.7,.25,2]};
export default function EcologyLiveViewer(props:Props){
 const host=useRef<HTMLDivElement>(null), latest=useRef(props);latest.current=props;
 const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading');
 useEffect(()=>{
  const el=host.current!;if(!el)return;let alive=true,raf=0,visible=true;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'})}catch{setStatus('failed');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.84;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';canvas.setAttribute('aria-label','Diorama tridimensional de lago. Arraste para girar, use os controles para explorar.');el.appendChild(canvas);
  const scene=new T.Scene();scene.background=new T.Color('#274e52');
  const camera=new T.PerspectiveCamera(34,1,.1,100);const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.minDistance=4;controls.maxDistance=34;controls.maxPolarAngle=Math.PI*.48;
  const pmrem=new T.PMREMGenerator(renderer);const room=new RoomEnvironment();const env=pmrem.fromScene(room,.06);room.dispose();pmrem.dispose();scene.environment=env.texture;scene.environmentIntensity=.65;
  const sun=new T.DirectionalLight('#fff1c0',2.3);sun.position.set(-7,12,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:35});sun.shadow.normalBias=.04;scene.add(sun,new T.HemisphereLight('#d7fff4','#3b5356',.85));const fill=new T.DirectionalLight('#7bd8ee',.95);fill.position.set(5,4,-7);scene.add(fill);
  const root=new T.Group();scene.add(root);const rand=seeded();
  const mat=(color:string,roughness=.84,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const stone=[mat('#5f8279'),mat('#809a8c'),mat('#a7b4a0'),mat('#536e67')], sand=mat('#c4b58b'), dirt=mat('#78664b'), dark=mat('#24413e'),grass=mat('#547e40'),leaf=[mat('#3d7f48'),mat('#78a64f'),mat('#adc268')],reed=mat('#5b9c58'),twig=mat('#674a35'),silt=mat('#9c865c'),debris=mat('#b18d62');
  const sph=new T.SphereGeometry(1,18,12),ico=new T.IcosahedronGeometry(1,1),cyl=new T.CylinderGeometry(1,1,1,12),box=new T.BoxGeometry(1,1,1);
  const clickable:T.Object3D[]=[];
  function mesh(g:T.BufferGeometry,m:T.Material,position:[number,number,number],scale:[number,number,number],parent:T.Object3D=root){const o=new T.Mesh(g,m);o.position.set(...position);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
  function focusable(o:T.Object3D,f:EcoFocus){o.userData.ecoFocus=f;clickable.push(o)}
  const base=mesh(box,dark,[0,-.55,0],[12.3,.6,8.5]);base.castShadow=false;
  mesh(box,dirt,[0,-.15,0],[11.8,.35,8]);mesh(box,sand,[0,.03,0],[11.7,.15,7.9]);
  // Shaped sediment and bank: raised natural-looking shoreline at the back.
  const terrain=new T.PlaneGeometry(11.6,7.8,58,39);terrain.rotateX(-Math.PI/2);const p=terrain.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const bank=Math.max(0,(-z-1.4)/2.45);p.setY(i,.09+Math.sin(x*.9+z*.3)*.12+Math.sin(z*1.8+x*.4)*.09+bank*bank*1.2)}
  terrain.computeVertexNormals();mesh(terrain,sand,[0,0,0],[1,1,1]);
  for(let i=0;i<38;i++){const x=-5.65+rand()*11.3,z=-3.1+rand()*6.9;const y=.15+(z<-1.4?Math.pow((-z-1.4)/2.45,2)*1.2:0);const sc=.12+rand()*.4;const rock=mesh(ico,stone[i%4],[x,y,z],[sc,sc*(.5+rand()*.45),sc*(.8+rand()*.7)]);rock.rotation.set(rand(),rand()*6,rand());}
  for(let i=0;i<10;i++){const x=-5.1+i*1.12,z=-3.38+rand()*.22;mesh(ico,grass,[x,1.1,z],[.75,.3,.75]);}
  // Stylized trees and rushes along the bank, with differentiated canopies and stems.
  for(let i=0;i<5;i++){const x=-4.8+i*2.35,z=-3.5, h=1.45+rand()*.8;mesh(cyl,twig,[x,1.25+h*.5,z],[.09,h,.09]);for(let j=0;j<5;j++){const a=j*2.4;mesh(ico,leaf[(i+j)%3],[x+Math.cos(a)*.36,1.2+h+rand()*.55,z+Math.sin(a)*.33],[.57,.63,.57]);}}
  const weeds:T.Group[]=[];
  const ribbon=new T.PlaneGeometry(.17,1,1,8);ribbon.translate(0,.5,0);const v=ribbon.attributes.position;for(let i=0;i<v.count;i++){const y=v.getY(i);v.setX(i,v.getX(i)*(1-y*.65)+.13*Math.sin(y*4));v.setZ(i,.15*Math.sin(y*3.1))}ribbon.computeVertexNormals();
  const weedM=[mat('#2d875d'),mat('#68a151'),mat('#3e8b60')];weedM.forEach(m=>m.side=T.DoubleSide);
  for(let i=0;i<23;i++){const x=-5.2+rand()*10.4,z=-2.55+rand()*5.6; if(Math.abs(x)<1.6&&z>0)continue;const g=new T.Group();g.position.set(x,.11+(z<-1.4?.2:0),z);root.add(g);for(let j=0;j<5;j++){const w=mesh(ribbon,weedM[j%3],[.07*Math.cos(j),0,.09*Math.sin(j)],[.8,.42+rand()*1.05,1],g);w.rotation.y=j*1.7;w.rotation.z=(rand()-.5)*.38;}weeds.push(g);focusable(g,'producers')}
  for(let i=0;i<25;i++){const x=-5.6+rand()*11.1,z=-3.45+rand()*.45;const h=.7+rand()*.95;const stalk=mesh(cyl,reed,[x,1.2+h*.5,z],[.018,h,.018]);stalk.rotation.z=(rand()-.5)*.12;mesh(sph,twig,[x,1.2+h,z],[.055,.18,.055]);}
  const waterGe=new T.PlaneGeometry(11.55,7.75,60,40);waterGe.rotateX(-Math.PI/2);
  const waterMat=new T.MeshPhysicalMaterial({color:'#41bacc',roughness:.16,metalness:.08,transparent:true,opacity:.25,side:T.DoubleSide,depthWrite:false,clearcoat:1,clearcoatRoughness:.12});
  const water=mesh(waterGe,waterMat,[0,2.92,0],[1,1,1]);water.castShadow=false;water.renderOrder=4;
  const sideMat=new T.MeshStandardMaterial({color:'#3cabc5',transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide,roughness:.5});
  const front=mesh(new T.PlaneGeometry(11.58,2.8),sideMat,[0,1.48,3.91],[1,1,1]);front.castShadow=false;front.renderOrder=3;
  for(const x of [-5.78,5.78]){const side=mesh(new T.PlaneGeometry(7.8,2.8),sideMat,[x,1.48,0],[1,1,1]);side.rotation.y=Math.PI/2;side.castShadow=false;side.renderOrder=3;}
  // Submerged caustic-like highlights on the floor: authored illustration, not fluid physics.
  const caustics:T.Mesh[]=[];const causticMat=new T.MeshBasicMaterial({color:'#b5f3ce',transparent:true,opacity:.17,depthWrite:false});
  for(let i=0;i<28;i++){const c=mesh(new T.TorusGeometry(.18+rand()*.14,.018,5,18),causticMat,[-5+rand()*10,.22,-2+rand()*5],[1,1,.8]);c.rotation.x=-Math.PI/2;c.castShadow=false;caustics.push(c)}
  const pads:T.Mesh[]=[];const padMat=mat('#75b34c');
  for(let i=0;i<9;i++){const x=-4.6+rand()*2.8,z=-1.9+rand()*2.8;const pad=mesh(cyl,padMat,[x,2.95,z],[.22+rand()*.18,.035,.22+rand()*.15]);pad.castShadow=false;pads.push(pad);focusable(pad,'producers');if(i%3===0){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;mesh(sph,mat('#ecd2d6'),[x+Math.cos(a)*.08,3.01,z+Math.sin(a)*.08],[.09,.045,.045]);}}}
  const bloom=new T.InstancedMesh(new T.CircleGeometry(1,10),new T.MeshStandardMaterial({color:'#72a43b',roughness:1,transparent:true,opacity:.66,side:T.DoubleSide,depthWrite:false}),130);bloom.rotation.x=0;bloom.renderOrder=5;root.add(bloom); const tmp=new T.Object3D(), bloomSpots=Array.from({length:130},()=>({x:-5.4+rand()*10.8,z:-3.4+rand()*6.8,r:.07+rand()*.23}));
  // Oil film uses irregular overlapping lobes on the actual water surface.
  const oils:T.Mesh[]=[];const oilMat=new T.MeshPhysicalMaterial({color:'#302e2a',metalness:.55,roughness:.26,clearcoat:1,iridescence:.72,iridescenceIOR:1.4,transparent:true,opacity:.89,depthWrite:false,side:T.DoubleSide});
  for(let i=0;i<12;i++){const shape=new T.Shape();for(let k=0;k<=48;k++){const a=k/48* Math.PI*2,r=1+.13*Math.sin(a*5+i)+.07*Math.cos(a*9);const x=Math.cos(a)*r,z=Math.sin(a)*r;k?shape.lineTo(x,z):shape.moveTo(x,z)}const o=mesh(new T.ShapeGeometry(shape,12),oilMat,[-4.6+(i%4)*2.8,2.98,-2.6+Math.floor(i/4)*2.3],[1,1,1]);o.rotation.x=-Math.PI/2;o.visible=false;o.castShadow=false;o.renderOrder=6;oils.push(o);focusable(o,'surface')}
  // Real 3D fish bodies, fins, eyes, gills, and articulated tail pivots.
  const finShape=new T.Shape();finShape.moveTo(0,0);finShape.quadraticCurveTo(-.27,.44,-.63,.40);finShape.quadraticCurveTo(-.43,0,-.63,-.40);finShape.quadraticCurveTo(-.24,-.37,0,0);
  const finGeo=new T.ShapeGeometry(finShape,14), fishM=[mat('#e4a257',.45),mat('#5ab9c2',.39),mat('#c19bc3',.52),mat('#e2bd77',.5)],belly=mat('#f8e1be',.52),eyeBlack=mat('#162a30',.27),eyeWhite=mat('#f7f1d8',.36);
  const fins=[mat('#ce7549',.6),mat('#397b9a',.58),mat('#8c5f9c',.6),mat('#b58d45',.6)];fins.forEach(m=>m.side=T.DoubleSide);
  const fish:T.Group[]=[],tails:T.Group[]=[], lastPos:T.Vector3[]=[],deadAge:number[]=[], fishSize:number[]=[];
  for(let i=0;i<12;i++){const g=new T.Group(),s=i<9?.55+rand()*.16:.86+rand()*.18;g.scale.setScalar(s);root.add(g);
   mesh(sph,fishM[i%4],[0,0,0],[.49,.25,.19],g);mesh(sph,belly,[.12,-.093,0],[.32,.13,.155],g);
   const tail=new T.Group();tail.position.x=-.43;g.add(tail);mesh(finGeo,fins[i%4],[0,0,0],[.68,.62,.68],tail);
   const dorsal=mesh(finGeo,fins[i%4],[.12,.15,0],[.7,.45,.7],g);dorsal.rotation.z=-1.3;
   for(const side of [-1,1]){mesh(sph,eyeWhite,[.31,.065,side*.152],[.075,.074,.038],g);mesh(sph,eyeBlack,[.33,.067,side*.177],[.039,.041,.025],g);const f=mesh(finGeo,fins[i%4],[.03,-.04,side*.16],[.44,.25,.48],g);f.rotation.x=side*.5;f.rotation.z=.32;
    // Fine scaled texture geometry as short curved gill and flank accents.
    for(let j=0;j<3;j++){const a=mesh(sph,fins[i%4],[.16-j*.14,.055,side*(.178-j*.008)],[.022,.11,.012],g);a.rotation.z=-.24;}}
   fish.push(g);tails.push(tail);lastPos.push(new T.Vector3());deadAge.push(0);fishSize.push(s);focusable(g,'consumers');
  }
  // Leaf litter, detritus and visually enlarged microbial activity markers.
  const decomposers=new T.Group();decomposers.position.set(2.8,.23,2.0);root.add(decomposers);focusable(decomposers,'decomposers');
  for(let i=0;i<9;i++){const a=mesh(ico,debris,[(rand()-.5)*1.25,.03,(rand()-.5)*.9],[.2,.055,.13],decomposers);a.rotation.y=rand()*6;}
  const microbes:T.Mesh[]=[];const microMat=new T.MeshStandardMaterial({color:'#d9bc69',emissive:'#766131',emissiveIntensity:.35,roughness:.45});
  for(let i=0;i<15;i++)microbes.push(mesh(sph,microMat,[(rand()-.5)*1.35,.12+rand()*.1,(rand()-.5)*1.05],[.035,.025,.035],decomposers));
  const floor=mesh(new T.PlaneGeometry(100,100),mat('#274e52'),[0,-.88,0],[1,1,1]);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const ray=new T.Raycaster();let down=[0,0];
  const pointerDown=(e:PointerEvent)=>{down=[e.clientX,e.clientY]};
  const pointerUp=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);for(const hit of ray.intersectObjects(clickable,true)){let o:T.Object3D|null=hit.object;while(o){if(o.userData.ecoFocus&&o.visible){latest.current.onFocus(o.userData.ecoFocus);return}o=o.parent}}};
  canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointerup',pointerUp);
  let version=-1,time=0,last=performance.now(),lastStep=0,oldAlive=12;let tween:{p:T.Vector3;t:T.Vector3;dest:T.Vector3;aim:T.Vector3;start:number}|null=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function moveCamera(f:EcoFocus,animate:boolean){const aim=new T.Vector3(...target[f]);const aspect=Math.max(camera.aspect,.5);const d=(f==='overview'?21:8)*Math.max(1,1.7/aspect);const dest=aim.clone().add(new T.Vector3(.50,.64,1).normalize().multiplyScalar(d));if(!animate||reduced.matches){camera.position.copy(dest);controls.target.copy(aim);controls.update();tween=null}else tween={p:camera.position.clone(),t:controls.target.clone(),dest,aim,start:performance.now()};}
  const resize=()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false);moveCamera(latest.current.focus,false)};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const io=new IntersectionObserver(([e])=>{visible=!!e?.isIntersecting});io.observe(el); const cancel=()=>{tween=null};controls.addEventListener('start',cancel);
  const contextLost=(e:Event)=>{e.preventDefault();setStatus('failed');visible=false};canvas.addEventListener('webglcontextlost',contextLost);
  function frame(now:number){if(!alive)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(!visible||document.hidden)return;const c=latest.current;
   if(c.focusVersion!==version){moveCamera(c.focus,version>=0);version=c.focusVersion}if(tween){const u=smooth(Math.min(1,(now-tween.start)/650));camera.position.lerpVectors(tween.p,tween.dest,u);controls.target.lerpVectors(tween.t,tween.aim,u);if(u===1)tween=null}
   if(c.state.step<lastStep){deadAge.fill(0);time=0;oldAlive=12}lastStep=c.state.step;
   if(c.running&&!reduced.matches)time+=dt;
   const stress=1-c.state.oxygen/100;const oil=c.oil/100;
   waterMat.color.set('#41bacc').lerp(new T.Color('#688d48'),Math.min(.8,c.state.algae/115)).lerp(new T.Color('#51483f'),oil*.45);waterMat.opacity=.23+oil*.09+c.state.algae*.0015;
   const wp=waterGe.attributes.position;for(let i=0;i<wp.count;i++)wp.setY(i,.014*Math.sin(wp.getX(i)*2.1+time*1.4)+.013*Math.cos(wp.getZ(i)*2.3-time));wp.needsUpdate=true;waterGe.computeVertexNormals();
   for(let i=0;i<oils.length;i++){const a=Math.max(0,Math.min(1,oil*1.9-i*.072));oils[i].visible=a>.01;oils[i].scale.set(a*1.65,a*1.12,1);oils[i].position.y=2.984+.002*i;}
   bloomSpots.forEach((b,i)=>{const amount=Math.max(0,Math.min(1,c.state.algae/100*1.3-i/130));tmp.position.set(b.x,2.962+i*.00004,b.z);tmp.rotation.set(-Math.PI/2,0,0);tmp.scale.setScalar(Math.max(.0001,b.r*amount));tmp.updateMatrix();bloom.setMatrixAt(i,tmp.matrix)});bloom.instanceMatrix.needsUpdate=true;
   causticMat.opacity=(1-oil*.82)*(1-c.state.algae/150)*.19;caustics.forEach((a,i)=>{a.scale.setScalar(.85+.18*Math.sin(time*.7+i))});weeds.forEach((w,i)=>{w.rotation.z=.07*Math.sin(time*1.1+i);w.rotation.x=.05*Math.cos(time*.8+i)});
   fish.forEach((g,i)=>{const living=i<c.state.alive;const phase=time*(.35+(i%3)*.04)*(1-stress*.45)+i*2.399;const x=3.95*Math.sin(phase),z=2.55*Math.cos(phase),y=.85+(i%4)*.39+.11*Math.sin(phase*2);if(living){g.position.set(x,y,z);g.rotation.set(0,Math.atan2(2.55*Math.sin(phase),3.95*Math.cos(phase)),.035*Math.sin(phase*2));tails[i].rotation.y=.36*Math.sin(time*5+i);lastPos[i].copy(g.position);deadAge[i]=0;}else{if(i<oldAlive)lastPos[i].copy(g.position);if(c.running&&!reduced.matches)deadAge[i]+=dt;else if(reduced.matches||!c.running)deadAge[i]=4;const d=smooth(Math.min(1,deadAge[i]/3));g.position.set(mix(lastPos[i].x,-3.8+(i%6)*1.45,d),mix(lastPos[i].y,2.76,d),mix(lastPos[i].z,-.3+Math.floor(i/6)*1.5,d));g.rotation.z=d*Math.PI;tails[i].rotation.y=0;}})
   oldAlive=c.state.alive;microbes.forEach((m,i)=>m.scale.setScalar(.025+(c.state.algae/100)*.055+Math.sin(time*2+i)*.005));el.dataset.alive=String(c.state.alive);el.dataset.oil=String(c.oil);el.dataset.fish=String(fish.length);
   controls.update();renderer.render(scene,camera)
  }
  setStatus('ready');raf=requestAnimationFrame(frame);
  return()=>{alive=false;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('webglcontextlost',contextLost);controls.dispose();const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){gs.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m))}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());env.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();};
 },[]);
 return <div style={{height:'clamp(270px, 39vw, 480px)',width:'100%',position:'relative',overflow:'hidden',background:'#274e52'}}><div ref={host} data-testid="ecology-canvas" data-status={status} style={{position:'absolute',inset:0}}/>{status!=='ready'&&<div role="status" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',color:'white',padding:24,textAlign:'center'}}>{status==='loading'?'Construindo o ecossistema…':'O 3D está indisponível neste navegador. Os dados da simulação e a pirâmide continuam funcionais.'}</div>}</div>
}

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type FactoryMode = 'artesanal' | 'massa' | 'enxuta';
export type FactoryFocus = 'overview' | 'preparation' | 'press' | 'finishing';
type MotionProps = { mode: FactoryMode; focus: FactoryFocus; running: boolean; incoming: number; press: number; queue: number; speed?: number; focusVersion?: number; craftStage?: number; stopped?: boolean };

async function readModel(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Modelo indisponível');
  const data = await response.arrayBuffer();
  // Static gzip reduces network transfer without external decoder or CDN.
  if (new Uint8Array(data, 0, Math.min(2, data.byteLength))[0] === 0x1f) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Navegador sem descompressão GLB');
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return data;
}

const factoryFocus: Record<FactoryFocus, [number, number, number]> = {
  overview: [0, .95, 0], preparation: [-4.0, 1.55, 0], press: [0, 1.45, 0], finishing: [4, 1.55, 0],
};
const workshopFocus: Record<FactoryFocus, [number, number, number]> = {
  overview: [0, 1.05, 0], preparation: [-3.6, 1.1, -1.9], press: [0, 1.4, 0], finishing: [3.3, 1.15, .45],
};
const frac = (v: number) => v - Math.floor(v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function FactoryLiveViewer(props: MotionProps) {
  const { mode } = props;
  const workshop = mode === 'artesanal';
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(q.matches);
    sync(); q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, []);
  const reducedRef = useRef(reduced); reducedRef.current = reduced;
  useEffect(() => {
    const surface = host.current;
    if (!surface) return;
    setStatus('loading');
    let alive = true, raf = 0, visible = true, loaded = false;
    const abort = new AbortController();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      setStatus('failed'); return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .86;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;
    canvas.style.display = 'block'; canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.touchAction = 'none';
    canvas.setAttribute('aria-label', workshop ? 'Oficina artesanal em 3D. Arraste para girar e use os botões para aproximar.' : 'Linha industrial em 3D. Arraste para girar, use os botões para aproximar.');
    canvas.setAttribute('role', 'img');
    surface.appendChild(canvas);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#344b53');
    scene.fog = new THREE.Fog('#344b53', 45, 95);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, .04);
    scene.environment = environment.texture; scene.environmentIntensity = .65;
    room.dispose(); pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 120);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = .09;
    controls.minDistance = 3; controls.maxDistance = 65;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.enablePan = true; controls.autoRotate = false;
    const light = new THREE.DirectionalLight('#fff0d8', 2.2);
    light.position.set(-7, 12, 9); light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left:-10, right:10, top:8, bottom:-8, near:1, far:40 });
    light.shadow.normalBias = .035; scene.add(light);
    const fill = new THREE.DirectionalLight('#a8d9ff', .85); fill.position.set(6, 7, -7); scene.add(fill);
    scene.add(new THREE.HemisphereLight('#e9f4f4', '#27363b', .85));
    const groundGeo = new THREE.PlaneGeometry(180, 180);
    const groundMat = new THREE.MeshStandardMaterial({ color:'#344b53', roughness:.8 });
    const ground = new THREE.Mesh(groundGeo, groundMat); ground.rotation.x = -Math.PI/2; ground.position.y = -.44; ground.receiveShadow = true; scene.add(ground);

    let root: THREE.Object3D | undefined;
    let pressHead: THREE.Object3D | undefined, pressBaseY = 0, pressTravel = 0;
    let workpiece: THREE.Object3D | undefined; const tools: {node:THREE.Object3D; origin:THREE.Vector3}[]=[]; const chair:THREE.Object3D[]=[];
    let signal:THREE.MeshStandardMaterial|undefined;
    const rollers: THREE.Object3D[] = [];
    const inputBoxes: THREE.Object3D[] = [], outputBoxes: THREE.Object3D[] = [], waitingBoxes: THREE.Object3D[] = [];
    let previousFocus: FactoryFocus | null = null; let previousVersion = -1;
    let tween: { fromPos:THREE.Vector3; toPos:THREE.Vector3; fromTarget:THREE.Vector3; toTarget:THREE.Vector3; start:number } | null = null;
    let time = 0, last = performance.now();
    const fitCamera = (focus: FactoryFocus, animate: boolean) => {
      const target = new THREE.Vector3(...(workshop ? workshopFocus : factoryFocus)[focus]);
      const aspect = Math.max(camera.aspect, .35);
      const distance = focus === 'overview' ? (workshop ? 13 : 19) * Math.max(1, 1.65 / aspect) : 6.0 * Math.max(1, .9 / aspect);
      const destination = target.clone().add(new THREE.Vector3(workshop ? .35 : .22, .59, 1).normalize().multiplyScalar(distance));
      if (!animate || reducedRef.current) {
        camera.position.copy(destination); controls.target.copy(target); controls.update(); tween = null;
      } else tween = { fromPos:camera.position.clone(), toPos:destination, fromTarget:controls.target.clone(), toTarget:target, start:performance.now() };
    };
    const resize = () => {
      if (!alive) return;
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
      fitCamera(latest.current.focus, false);
    };
    const ro = new ResizeObserver(resize); ro.observe(surface); resize();
    const io = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; }, { threshold: .02 }); io.observe(surface);
    const contextLost = (event: Event) => { event.preventDefault(); if (alive) setStatus('failed'); loaded = false; };
    canvas.addEventListener('webglcontextlost', contextLost);
    const cancelTween = () => { tween = null; };
    controls.addEventListener('start', cancelTween);
    const render = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(render);
      const dt = Math.min((now-last)/1000, .05); last = now;
      if (!visible || document.hidden || !loaded) return;
      const current = latest.current;
      if (current.focus !== previousFocus || (current.focusVersion ?? 0) !== previousVersion) { fitCamera(current.focus, previousFocus !== null); previousFocus = current.focus; previousVersion = current.focusVersion ?? 0; }
      if (tween) {
        const t = Math.min(1, (now-tween.start)/600), ease = 1-Math.pow(1-t,3);
        camera.position.lerpVectors(tween.fromPos, tween.toPos, ease);
        controls.target.lerpVectors(tween.fromTarget, tween.toTarget, ease);
        if (t === 1) tween = null;
      }
      const running = current.running && !reducedRef.current;
      if (running) {
        const speed = current.speed ?? 1;
        time += dt*speed;
        for (const roller of rollers) roller.rotateY(dt*speed*4.5);
      }
      if (!workshop) {
        const waiting = Math.min(current.queue, 5);
        waitingBoxes.forEach((box,i) => { box.visible = i < waiting; box.position.set(-1.02-i*.71,1.25,0); });
        const phase=frac(time * Math.max(1,current.press)/5);
        const hasWork=current.incoming>0||current.queue>0;
        const x=phase<.32?lerp(-6.85,-.1,phase/.32):phase<.63?-.1:lerp(-.1,6.85,(phase-.63)/.37);
        inputBoxes.forEach((box,i)=>{box.visible=false;});
        outputBoxes.forEach((box,i)=>{box.visible=i===0&&hasWork&&(x>-.65||x<-(1.02+waiting*.71));box.position.set(x,1.25,0);});
        if (pressHead) pressHead.position.y=pressBaseY-(hasWork&&phase>=.32&&phase<=.63?pressTravel*Math.sin((phase-.32)/.31*Math.PI):0);
        if(signal) signal.emissive.set(current.stopped?'#ff2900':'#22a85a');
        surface.dataset.phase=phase<.32?'preparation':phase<.63?'press':'finishing';
      } else {
        const stage=current.craftStage??0;
        if(workpiece){workpiece.visible=stage<3; workpiece.position.set(stage===0?-3.55:.02,stage===0?1.92:1.48,stage===0?-1.9:-.02);}
        for(const {node,origin} of tools){node.position.copy(origin);if(stage===1&&running)node.position.x+=Math.sin(time*12)*.17;}
        chair.forEach(o=>o.visible=stage===3);
        surface.dataset.craftStage=String(stage);
      }
      controls.update(); renderer.render(scene,camera);
    };
    raf = requestAnimationFrame(render);
    const url = workshop ? '/lessons/medusa-artesanal.glb.gz' : '/lessons/medusa-fabrica-gargalo.glb.gz';
    void readModel(url,abort.signal).then(data => new GLTFLoader().parseAsync(data, '/lessons/')).then(gltf => {
      if (!alive) { gltf.scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); return; }
      root = gltf.scene;
      root.traverse(o => {
        if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; }
        if (/^Roller(?:[._]?\d+)?$/.test(o.name)) rollers.push(o);
        if (/^Press[ _]head$/.test(o.name)) { pressHead = o; pressBaseY = o.position.y; }
        if (/^Workpiece$/.test(o.name)) workpiece=o;
        if (/^Saw[ _](blade|handle)$/.test(o.name)) tools.push({node:o,origin:o.position.clone()});
        if (/^Chair[ _]/.test(o.name)) chair.push(o);
      });
      if (!workshop) {
        const originals: THREE.Object3D[] = []; root.traverse(o => { if (/^(Queue[ _]piece|Incoming[ _]piece|Finished[ _]piece)[ _]/.test(o.name)) originals.push(o); });
        const template = originals[0];
        if (template) {
          originals.forEach(o => { o.visible = false; });
          const spawn = (count:number, dest:THREE.Object3D[]) => {
            for (let i=0;i<count;i++) { const clone=template.clone(true); clone.name='Flow piece'; clone.visible=true; root!.add(clone); dest.push(clone); }
          };
          spawn(5,waitingBoxes); spawn(1,outputBoxes);
          outputBoxes[0].position.set(-.1,1.25,0);
          root.updateMatrixWorld(true);
          if(pressHead)pressTravel=Math.max(0,Math.min(.27,new THREE.Box3().setFromObject(pressHead).min.y-new THREE.Box3().setFromObject(outputBoxes[0]).max.y-.035));
          if(mode==='enxuta'){
            const rackMat=new THREE.MeshStandardMaterial({color:'#357967',roughness:.5});
            const cardMat=new THREE.MeshStandardMaterial({color:'#f7e1a1',roughness:.8});
            const add=(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;root!.add(o);return o;};
            add(-3.5,1.35,-1.35,2.1,1.65,.16,rackMat);
            for(let i=0;i<3;i++)add(-4.15+i*.65,1.6,-1.23,.45,.58,.08,cardMat);
            add(.8,2.55,-.7,.07,1.1,.07,rackMat);
            signal=new THREE.MeshStandardMaterial({color:'#69bb93',emissive:'#22a85a',emissiveIntensity:.7});
            const lamp=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),signal);lamp.name='AndonLight';lamp.position.set(.8,3.15,-.7);root.add(lamp);
          }
        }
      }
      // Batch static geometry by material and vertex layout; retain movable parts as distinct objects.
      // This sharply reduces WebGL draw calls without changing the GLB's visual geometry.
      root.updateMatrixWorld(true);
      const groups = new Map<string,{ material:THREE.Material; meshes:THREE.Mesh[]; geometries:THREE.BufferGeometry[] }>();
      const worldToRoot = root.matrixWorld.clone().invert();
      const movable = (o:THREE.Object3D) => {
        for(let n:THREE.Object3D|null=o;n&&n!==root;n=n.parent){
          if (/^(Queue[ _]piece|Incoming[ _]piece|Finished[ _]piece)[ _]/.test(n.name) || n.name==='Flow piece' || rollers.includes(n) || n===pressHead || n===workpiece || tools.some(t=>t.node===n) || chair.includes(n) || n.name==='AndonLight') return true;
        }
        return false;
      };
      root.traverse(o=>{
        if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||movable(o))return;
        const g=o.geometry, signature=Object.keys(g.attributes).sort().map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].normalized).join(',');
        const key=o.material.uuid+'|'+signature+'|'+!!g.index;
        let group=groups.get(key);if(!group){group={material:o.material,meshes:[],geometries:[]};groups.set(key,group);}
        group.meshes.push(o);
        group.geometries.push(g.clone().applyMatrix4(worldToRoot.clone().multiply(o.matrixWorld)));
      });
      let batches=0,removed=0; const detachedGeos = new Set<THREE.BufferGeometry>();
      groups.forEach(group=>{
        if(group.meshes.length>1){
          const merged=mergeGeometries(group.geometries,false);
          if(merged){
            const mesh=new THREE.Mesh(merged,group.material);mesh.castShadow=true;mesh.receiveShadow=true;
            root!.add(mesh);group.meshes.forEach(o=>{detachedGeos.add(o.geometry);o.removeFromParent();});batches++;removed+=group.meshes.length;
          }
        }
        group.geometries.forEach(g=>g.dispose());
      });
      const retained = new Set<THREE.BufferGeometry>(); root.traverse(o=>{if(o instanceof THREE.Mesh)retained.add(o.geometry)}); detachedGeos.forEach(g=>{if(!retained.has(g))g.dispose()});
      surface.dataset.staticBatches=String(batches);surface.dataset.staticMeshesBatched=String(removed);
      surface.dataset.flowPieces = String(inputBoxes.length + outputBoxes.length + waitingBoxes.length); surface.dataset.rollers = String(rollers.length); surface.dataset.press = String(!!pressHead); scene.add(root); loaded=true; fitCamera(latest.current.focus,false); setStatus('ready');
    }).catch(() => { if (alive) setStatus('failed'); });
    return () => {
      alive=false;abort.abort();cancelAnimationFrame(raf);io.disconnect();ro.disconnect();controls.dispose();
      canvas.removeEventListener('webglcontextlost',contextLost);
      const geos=new Set<THREE.BufferGeometry>(), mats=new Set<THREE.Material>();
      root?.traverse(o => { if (o instanceof THREE.Mesh) { geos.add(o.geometry); (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m)); } });
      geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());groundGeo.dispose();groundMat.dispose();environment.dispose();
      renderer.dispose();renderer.forceContextLoss();canvas.remove();
    };
  }, [mode,workshop]);

  const poster = workshop ? '/lessons/medusa-artesanal.webp' : '/lessons/medusa-fabrica-gargalo.webp';
  return (
    <div className="relative overflow-hidden bg-[#344b53]" style={{ width:'100%', maxWidth:'100%', minWidth:0, aspectRatio:'2/1', minHeight:220 }}>
      <div ref={host} className="absolute inset-0" data-testid="factory-canvas" data-status={status} />
      {status !== 'ready' && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="absolute inset-0 h-full w-full object-contain" src={poster} alt={workshop?'Oficina de produção artesanal':'Linha de produção industrial'} />
        <p role="status" className="relative mt-auto mb-4 rounded-full bg-[#142b33]/95 px-3 py-2 text-xs text-white">{status==='loading'?'Carregando modelo 3D…':'3D indisponível. Imagem de referência exibida.'}</p>
      </div>}
    </div>
  );
}

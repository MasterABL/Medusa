'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type HawthorneFocusId = 'overview' | 'lamps' | 'bench' | 'observer' | 'board';

type Props = {
  lightPct: number; // 10..100 — controla o brilho físico real das 3 luminárias na sala 3D!
  focus: HawthorneFocusId;
  focusVersion: number;
  onSelectFocus: (next: HawthorneFocusId) => void;
};

async function readGzippedGlb(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Modelo 3D Hawthorne indisponível');
  const data = await res.arrayBuffer();
  const h = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (h[0] === 0x1f && h[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Sem suporte a gzip');
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return data;
}

// Coordenadas Y-up (glTF): three.x = blender.x, three.y = blender.z, three.z = -blender.y
const CAM_PRESETS: Record<HawthorneFocusId, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [2.85, 1.72, 2.7], target: [-0.25, 1.15, -0.35] },
  lamps: { pos: [1.9, 2.15, 2.1], target: [0.0, 2.32, -0.15] },
  bench: { pos: [1.35, 1.48, 1.65], target: [0.0, 0.92, -0.12] },
  observer: { pos: [1.45, 1.38, 1.95], target: [2.32, 0.82, 0.85] },
  board: { pos: [0.35, 1.95, 0.95], target: [0.0, 2.05, -2.45] },
};

function resolveFocusFromObj(obj: THREE.Object3D | null): HawthorneFocusId | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const n = cur.name || '';
    if (n.startsWith('Lamp_') || n.startsWith('Luminarias_')) return 'lamps';
    if (n.startsWith('Obs_') || n.startsWith('Prancheta_')) return 'observer';
    if (n.startsWith('Board_') || n.startsWith('Chalk_') || n.startsWith('Quadro_')) return 'board';
    if (n.startsWith('Bench_') || n.startsWith('Relay_') || n.startsWith('Tray_') || n.startsWith('Stool_') || n.startsWith('Bancada_')) return 'bench';
    cur = cur.parent;
  }
  return null;
}

export default function PsicHawthorneViewer(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    const surface = host.current;
    if (!surface) return;
    setStatus('loading');

    let alive = true;
    let raf = 0;
    const abort = new AbortController();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      setStatus('failed');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Sala de montagem de relés de Hawthorne (1927) em 3D. Arraste para olhar ao redor ou clique nas luminárias, bancada, quadro ou prancheta.',
    );
    surface.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d2428');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.28;
    room.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(...CAM_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.1;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI / 1.95;
    controls.target.set(...CAM_PRESETS.overview.target);
    controls.update();

    // Luz natural fria entrando pelas janelas industriais da esquerda (-X)
    const windowLight = new THREE.DirectionalLight('#b9d6f4', 1.15);
    windowLight.position.set(-3.4, 2.6, 0.6);
    windowLight.castShadow = true;
    windowLight.shadow.mapSize.set(1024, 1024);
    windowLight.shadow.bias = -0.0002;
    windowLight.shadow.normalBias = 0.02;
    Object.assign(windowLight.shadow.camera, { left: -4.5, right: 4.5, top: 4, bottom: -4, near: 0.5, far: 12 });
    scene.add(windowLight);

    // 3 luzes físicas reais sob as luminárias pendentes (controladas em tempo real por lightPct!)
    const lampLights: THREE.PointLight[] = [];
    for (const lx of [-1.5, 0.0, 1.5]) {
      const pl = new THREE.PointLight('#ffca7a', 4.5, 7.5, 1.6);
      pl.position.set(lx, 2.18, -0.15);
      scene.add(pl);
      lampLights.push(pl);
    }

    const bulbMeshes: THREE.Mesh[] = [];
    let pickRoot: THREE.Object3D | null = null;

    let lastFocusKey = '';
    const desiredPos = new THREE.Vector3(...CAM_PRESETS.overview.pos);
    const desiredTarget = new THREE.Vector3(...CAM_PRESETS.overview.target);
    let animCam = false;

    const onStart = () => {
      animCam = false;
      canvas.style.cursor = 'grabbing';
    };
    const onEnd = () => {
      canvas.style.cursor = 'grab';
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    const raycaster = new THREE.Raycaster();
    const down = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      down.x = e.clientX;
      down.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!pickRoot) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(pickRoot, true);
      for (const hit of hits) {
        const f = resolveFocusFromObj(hit.object);
        if (f) {
          latest.current.onSelectFocus(f);
          return;
        }
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      if (!surface) return;
      const w = Math.max(surface.clientWidth, 1);
      const h = Math.max(surface.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(surface);

    const loader = new GLTFLoader();
    readGzippedGlb('/lessons/hawthorne-1927.glb.gz', abort.signal)
      .then((buf) => {
        if (!alive) return;
        loader.parse(
          buf,
          '',
          (gltf) => {
            if (!alive) return;
            const root = gltf.scene;
            root.traverse((node) => {
              if ((node as THREE.Mesh).isMesh) {
                const mesh = node as THREE.Mesh;
                mesh.castShadow = !mesh.name.startsWith('Wall_') && !mesh.name.startsWith('Floor_');
                mesh.receiveShadow = true;
                if (mesh.name.startsWith('Lamp_Bulb_')) {
                  bulbMeshes.push(mesh);
                }
              }
            });
            pickRoot = root;
            scene.add(root);
            setStatus('ready');
          },
          () => {
            if (alive) setStatus('failed');
          },
        );
      })
      .catch(() => {
        if (alive && !abort.signal.aborted) setStatus('failed');
      });

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);

      const cur = latest.current;
      // Atualiza intensidade REAL das luminárias de Hawthorne conforme o slider (10%..100%)
      const norm = Math.max(0.08, Math.min(1, cur.lightPct / 100));
      for (const pl of lampLights) {
        pl.intensity = 0.35 + norm * 6.8;
      }
      scene.environmentIntensity = 0.14 + norm * 0.24;
      for (const b of bulbMeshes) {
        const mat = b.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = 0.4 + norm * 5.0;
        }
      }

      const key = `${cur.focus}:${cur.focusVersion}`;
      if (key !== lastFocusKey) {
        lastFocusKey = key;
        const p = CAM_PRESETS[cur.focus] ?? CAM_PRESETS.overview;
        desiredPos.set(...p.pos);
        desiredTarget.set(...p.target);
        animCam = true;
      }
      if (animCam) {
        camera.position.lerp(desiredPos, 0.12);
        controls.target.lerp(desiredTarget, 0.12);
        if (camera.position.distanceTo(desiredPos) < 0.04 && controls.target.distanceTo(desiredTarget) < 0.04) {
          animCam = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      abort.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      env.dispose();
      renderer.dispose();
      if (canvas.parentNode === surface) surface.removeChild(canvas);
    };
  }, []);

  if (status === 'failed') {
    return (
      <div className="relative w-full overflow-hidden rounded-2xl bg-[#1d2428]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/lessons/hawthorne-1927-ref.webp"
          alt="Sala de montagem de relés de Hawthorne (1927)"
          className="block h-auto w-full"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[1400/720] min-h-[220px] w-full overflow-hidden rounded-2xl bg-[#1d2428]">
      <div ref={host} className="h-full w-full" />
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1d2428]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lessons/hawthorne-1927-ref.webp"
            alt="Carregando Sala de Hawthorne 1927 em 3D"
            className="h-full w-full object-cover opacity-85"
          />
          <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">
            Carregando sala 3D Hawthorne 1927...
          </span>
        </div>
      )}
    </div>
  );
}

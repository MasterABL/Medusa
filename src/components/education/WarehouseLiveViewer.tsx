'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { evaluateForkliftPose, type WarehouseZoneId } from './warehouseModel';

type WarehouseViewerProps = {
  focus: WarehouseZoneId;
  focusVersion: number;
  progress: number;
  highlightedZone: WarehouseZoneId | null;
  onSelectZone: (zone: WarehouseZoneId) => void;
};

async function readGzippedGlb(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Modelo 3D indisponível');
  const data = await response.arrayBuffer();
  const header = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (header[0] === 0x1f && header[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Navegador sem suporte a DecompressionStream');
    }
    return new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
  }
  return data;
}

/** Câmera imersiva DENTRO do galpão logístico (espaço Y-up Three.js / glTF) */
const CAMERA_PRESETS: Record<
  WarehouseZoneId,
  { target: [number, number, number]; pos: [number, number, number] }
> = {
  overview: { target: [-0.15, 1.55, -1.4], pos: [0.6, 2.65, 9.2] },
  doca: { target: [-5.85, 1.4, -0.8], pos: [-4.2, 2.5, 5.4] },
  zonaA: { target: [-1.6, 1.7, -1.55], pos: [-0.8, 2.4, 4.9] },
  zonaB: { target: [1.9, 1.7, -1.55], pos: [2.6, 2.4, 4.9] },
  zonaC: { target: [5.4, 1.7, -1.55], pos: [4.8, 2.4, 4.9] },
  empilhadeira: { target: [-2.15, 0.95, 0.68], pos: [-0.9, 2.1, 4.6] },
};

function resolveZoneFromObject(obj: THREE.Object3D | null): WarehouseZoneId | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const n = cur.name || '';
    if (n.startsWith('Empilhadeira') || n.startsWith('Palete_A_Movel')) return 'empilhadeira';
    if (n.startsWith('Doca_') || n.startsWith('Totem_') || n.startsWith('Plate_Doca')) return 'doca';
    if (n.startsWith('ZonaA') || n.startsWith('Plate_ZonaA')) return 'zonaA';
    if (n.startsWith('ZonaB') || n.startsWith('Plate_ZonaB')) return 'zonaB';
    if (n.startsWith('ZonaC') || n.startsWith('Plate_ZonaC')) return 'zonaC';
    cur = cur.parent;
  }
  return null;
}

export default function WarehouseLiveViewer(props: WarehouseViewerProps) {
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
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      setStatus('failed');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.setAttribute(
      'aria-label',
      'Depósito 3D organizado por Curva ABC. Arraste para girar, role para aproximar ou clique na Doca, Zona A, Zona B, Zona C ou Empilhadeira.',
    );
    canvas.setAttribute('role', 'img');
    surface.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d2428');
    scene.fog = new THREE.Fog('#1d2428', 22, 48);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.68;
    room.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    const initPreset = CAMERA_PRESETS.overview;
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.minDistance = 2.4;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.enablePan = true;
    controls.target.set(...initPreset.target);
    controls.update();

    const keyLight = new THREE.DirectionalLight('#fff0d8', 2.25);
    keyLight.position.set(-6, 13, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, {
      left: -11,
      right: 11,
      top: 8,
      bottom: -8,
      near: 1,
      far: 42,
    });
    keyLight.shadow.normalBias = 0.035;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#a8d9ff', 0.9);
    fillLight.position.set(7, 8, 7);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#c9ebff', 0.55);
    rimLight.position.set(2, 9, -10);
    scene.add(rimLight);

    let forkliftRoot: THREE.Object3D | null = null;
    let forkliftForks: THREE.Object3D | null = null;
    let baseForkY = 0;
    let pickableRoot: THREE.Object3D | null = null;

    // Anel discreto no piso para destacar a zona selecionada/em foco
    const highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.72, 48),
      new THREE.MeshBasicMaterial({
        color: '#94dfc8',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    highlightRing.rotation.x = -Math.PI / 2;
    highlightRing.position.y = 0.14;
    highlightRing.visible = false;
    scene.add(highlightRing);

    // Controle de transição suave de câmera somente quando o usuário troca de foco
    let lastFocusKey = '';
    const desiredTarget = new THREE.Vector3(...initPreset.target);
    const desiredPos = new THREE.Vector3(...initPreset.pos);
    let animatingCamera = false;

    const onControlStart = () => {
      animatingCamera = false;
      canvas.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      canvas.style.cursor = 'grab';
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // Raycaster para clique direto nas peças/zonas 3D (sem interferir no arraste de órbita)
    const raycaster = new THREE.Raycaster();
    const pointerDown = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDown.x = e.clientX;
      pointerDown.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!pickableRoot) return;
      const dist = Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y);
      if (dist > 6) return; // foi arraste de câmera, não clique
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(pickableRoot, true);
      for (const hit of hits) {
        const zone = resolveZoneFromObject(hit.object);
        if (zone) {
          latest.current.onSelectZone(zone);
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
    readGzippedGlb('/lessons/medusa-deposito-abc.glb.gz', abort.signal)
      .then((buffer) => {
        if (!alive) return;
        loader.parse(
          buffer,
          '',
          (gltf) => {
            if (!alive) return;
            const root = gltf.scene;
            root.traverse((node) => {
              if ((node as THREE.Mesh).isMesh) {
                const mesh = node as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
              }
            });
            pickableRoot = root;
            forkliftRoot = root.getObjectByName('Empilhadeira_Root') ?? null;
            forkliftForks = root.getObjectByName('Empilhadeira_Garfos_Root') ?? null;
            if (forkliftForks) {
              baseForkY = forkliftForks.position.y;
            }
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

    const renderLoop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(renderLoop);

      const cur = latest.current;
      const pose = evaluateForkliftPose(cur.progress);

      // Estado único dirige 100% da posição da empilhadeira e dos garfos (sem loops independentes!)
      if (forkliftRoot) {
        forkliftRoot.position.x = pose.x;
      }
      if (forkliftForks) {
        forkliftForks.position.y = baseForkY + pose.forkLiftZ;
      }

      // Atualiza alvo de câmera quando o foco muda
      const focusKey = `${cur.focus}:${cur.focusVersion}`;
      if (focusKey !== lastFocusKey) {
        lastFocusKey = focusKey;
        if (cur.focus === 'empilhadeira') {
          desiredTarget.set(pose.x - 0.35, 0.95, 0.68);
          desiredPos.set(pose.x + 1.1, 3.6, 6.2);
        } else {
          const preset = CAMERA_PRESETS[cur.focus] ?? CAMERA_PRESETS.overview;
          desiredTarget.set(...preset.target);
          desiredPos.set(...preset.pos);
        }
        animatingCamera = true;
      }

      if (animatingCamera) {
        controls.target.lerp(desiredTarget, 0.12);
        camera.position.lerp(desiredPos, 0.12);
        if (
          controls.target.distanceTo(desiredTarget) < 0.04 &&
          camera.position.distanceTo(desiredPos) < 0.06
        ) {
          animatingCamera = false;
        }
      }

      // Destaque discreto na zona ativa ou auditada
      const zoneMark = cur.highlightedZone ?? (cur.focus !== 'overview' ? cur.focus : null);
      if (zoneMark && zoneMark !== 'overview') {
        highlightRing.visible = true;
        if (zoneMark === 'empilhadeira') {
          highlightRing.position.set(pose.x - 0.35, 0.14, 0.68);
        } else {
          const p = CAMERA_PRESETS[zoneMark].target;
          highlightRing.position.set(p[0], 0.14, p[2]);
        }
      } else {
        highlightRing.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(renderLoop);

    return () => {
      alive = false;
      abort.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      environment.dispose();
      renderer.dispose();
      if (canvas.parentNode === surface) surface.removeChild(canvas);
    };
  }, []);

  if (status === 'failed') {
    return (
      <div className="relative w-full overflow-hidden bg-[#102a34]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/lessons/medusa-deposito-abc.webp"
          alt="Miniatura 3D de depósito organizado por Curva ABC: doca de expedição, empilhadeira e zonas A, B e C."
          className="block h-auto w-full"
        />
        <p className="bg-[#102a34]/90 px-4 py-2 text-xs text-white/85">
          Modo imagem estática ativo (WebGL indisponível neste dispositivo). Todos os controles pedagógicos continuam funcionando abaixo.
        </p>
      </div>
    );
  }

  return (
    <div className="relative aspect-[1400/680] min-h-[220px] w-full overflow-hidden bg-[#344b53]">
      <div ref={host} className="h-full w-full" />
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#344b53]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lessons/medusa-deposito-abc.webp"
            alt="Carregando depósito 3D interativo"
            className="h-full w-full object-contain opacity-85"
          />
          <span className="absolute bottom-3 left-3 rounded-full bg-[#102a34]/90 px-3 py-1 text-xs font-medium text-white">
            Carregando cena 3D...
          </span>
        </div>
      )}
    </div>
  );
}

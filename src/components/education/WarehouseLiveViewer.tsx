'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  evaluateWarehouseChoreography,
  type WarehouseZoneId,
} from './warehouseModel';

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

/** Câmera cinematográfica em escala humana DENTRO do galpão logístico (espaço Y-up Three.js / glTF) */
const CAMERA_PRESETS: Record<
  WarehouseZoneId,
  { target: [number, number, number]; pos: [number, number, number] }
> = {
  overview: { target: [-0.2, 1.45, -1.5], pos: [0.45, 2.25, 8.6] },
  doca: { target: [-5.7, 1.35, -0.7], pos: [-3.9, 2.15, 4.9] },
  zonaA: { target: [-1.6, 1.55, -1.55], pos: [-0.75, 2.15, 4.4] },
  zonaB: { target: [1.9, 1.55, -1.55], pos: [2.5, 2.15, 4.4] },
  zonaC: { target: [5.35, 1.55, -1.55], pos: [4.65, 2.15, 4.4] },
  empilhadeira: { target: [-2.15, 0.95, 0.68], pos: [-0.85, 1.9, 4.2] },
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
    renderer.toneMappingExposure = 0.86;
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
    scene.background = new THREE.Color('#1f282e');
    scene.fog = new THREE.FogExp2('#1f282e', 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.5;
    room.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    const initPreset = CAMERA_PRESETS.overview;
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.minDistance = 2.2;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.enablePan = true;
    controls.target.set(...initPreset.target);
    controls.update();

    // Iluminação arquitetônica realista de galpão com contraste cinematográfico (sem estourar brancos)
    const hemiLight = new THREE.HemisphereLight('#c8e2ff', '#3a3027', 0.34);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffebd0', 1.85);
    keyLight.position.set(-7.5, 11.5, 8.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -12,
      right: 12,
      top: 9,
      bottom: -9,
      near: 1,
      far: 42,
    });
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#9ecbff', 0.45);
    fillLight.position.set(8, 7.5, 7);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#c9e4ff', 0.42);
    rimLight.position.set(1.5, 8.5, -10);
    scene.add(rimLight);

    // 3 Pools suaves de luz High-Bay sobre Zonas A, B e C (realçando volume e sombra de contato)
    for (const bx of [-2.2, 1.8, 5.4]) {
      const bayLight = new THREE.PointLight('#ffebc4', 4.2, 12, 2);
      bayLight.position.set(bx, 5.1, -0.8);
      scene.add(bayLight);
    }

    let forkliftRoot: THREE.Object3D | null = null;
    let forkliftForks: THREE.Object3D | null = null;
    let forkliftPallet: THREE.Object3D | null = null;
    let rackASlotPallet: THREE.Object3D | null = null;
    let dockDoor: THREE.Object3D | null = null;
    let dockPallet: THREE.Object3D | null = null;
    let totemLightMesh: THREE.Mesh | null = null;
    let baseForkY = 0;
    let baseDoorY = 0;
    let baseDoorScaleY = 1;
    let baseDockPalletZ = 0;
    let pickableRoot: THREE.Object3D | null = null;

    // 1) Caminhão Baú + Rampa Niveladora na abertura da Doca (x ~ -5.85, z ~ -2.35)
    const truckGroup = new THREE.Group();
    truckGroup.name = 'Doca_Caminhao_Bau';
    // Interior do baú aberto (visível quando a porta corrugada sobe!)
    const bayMat = new THREE.MeshStandardMaterial({ color: '#1b2329', roughness: 0.85, metalness: 0.15 });
    const truckBodyMat = new THREE.MeshStandardMaterial({ color: '#e6ebf0', roughness: 0.45, metalness: 0.35 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#4c5b66', roughness: 0.42, metalness: 0.65 });
    const crateMat = new THREE.MeshStandardMaterial({ color: '#c89d6c', roughness: 0.82, metalness: 0.05 });

    const truckInterior = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.35, 2.2), bayMat);
    truckInterior.position.set(0, 1.35, -1.1);
    truckGroup.add(truckInterior);

    const truckRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.4), truckBodyMat);
    truckRoof.position.set(0, 2.58, -1.1);
    truckGroup.add(truckRoof);

    const truckFloor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.4), steelMat);
    truckFloor.position.set(0, 0.2, -1.1);
    truckGroup.add(truckFloor);

    // Caixas extras no fundo do baú do caminhão para dar profundidade real
    for (const [bx, by, bz] of [
      [-0.65, 0.58, -1.65],
      [0.1, 0.58, -1.65],
      [0.75, 0.58, -1.65],
      [-0.3, 1.18, -1.65],
      [0.45, 1.18, -1.65],
    ] as const) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), crateMat);
      box.position.set(bx, by, bz);
      truckGroup.add(box);
    }

    // Luz interna quente do baú + lanternas traseiras vermelhas/âmbar
    const truckLamp = new THREE.PointLight('#ffe8b5', 3.5, 5.5, 2);
    truckLamp.position.set(0, 2.25, -0.8);
    truckGroup.add(truckLamp);

    const tailLightMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    for (const lx of [-1.18, 1.18]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.08), tailLightMat);
      tl.position.set(lx, 0.45, 0.08);
      truckGroup.add(tl);
    }

    // Rampa niveladora de aço ligando o caminhão ao piso da doca
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.72), steelMat);
    ramp.position.set(0, 0.16, 0.28);
    ramp.rotation.x = 0.08;
    truckGroup.add(ramp);

    truckGroup.position.set(-5.85, 0, -2.28);
    scene.add(truckGroup);

    // 2) Estação de Separação (Picking & Conferência) no corredor frontal (x = 0.35, z = 2.45)
    const pickingStation = new THREE.Group();
    pickingStation.name = 'ZonaA_Estacao_Picking';
    const benchTopMat = new THREE.MeshStandardMaterial({ color: '#b5895a', roughness: 0.78, metalness: 0.05 });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.78), benchTopMat);
    benchTop.position.set(0, 0.92, 0);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    pickingStation.add(benchTop);

    for (const [lx, lz] of [[-0.78, -0.32], [0.78, -0.32], [-0.78, 0.32], [0.78, 0.32]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.07), steelMat);
      leg.position.set(lx, 0.45, lz);
      pickingStation.add(leg);
    }

    // Monitor/Scanner de conferência de picking na bancada
    const scannerScreenMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.05), scannerScreenMat);
    monitor.position.set(0.52, 1.18, -0.18);
    monitor.rotation.y = -0.35;
    pickingStation.add(monitor);

    // Caixas do pedido fechado na bancada + feixe laser verde do leitor de código de barras
    const benchOrderGroup = new THREE.Group();
    const benchBox1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.32),
      new THREE.MeshStandardMaterial({ color: '#e08a3c', roughness: 0.72 }),
    );
    benchBox1.position.set(-0.32, 1.1, 0.04);
    benchBox1.castShadow = true;
    const benchBox2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.32),
      new THREE.MeshStandardMaterial({ color: '#2a9d8f', roughness: 0.72 }),
    );
    benchBox2.position.set(0.06, 1.1, -0.02);
    benchBox2.castShadow = true;
    benchOrderGroup.add(benchBox1, benchBox2);
    benchOrderGroup.visible = false;
    pickingStation.add(benchOrderGroup);

    const laserBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
      }),
    );
    laserBeam.position.set(-0.08, 1.24, -0.02);
    laserBeam.rotation.z = 0.5;
    laserBeam.visible = false;
    pickingStation.add(laserBeam);

    pickingStation.position.set(0.35, 0, 2.38);
    scene.add(pickingStation);

    // 3) Operador Humano 3D + Carrinho de Picking animado (estica os braços e retira caixas da prateleira!)
    const operatorUnit = new THREE.Group();
    operatorUnit.name = 'ZonaA_Operador_Picking';

    const pickingCart = new THREE.Group();
    const cartMat = new THREE.MeshStandardMaterial({ color: '#1f7a8c', roughness: 0.4, metalness: 0.55 });
    const cartDeck = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.54), cartMat);
    cartDeck.position.set(0, 0.22, 0);
    cartDeck.castShadow = true;
    pickingCart.add(cartDeck);

    const cartHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.5), cartMat);
    cartHandle.position.set(0.42, 0.56, 0);
    pickingCart.add(cartHandle);

    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1c1f24', roughness: 0.85 });
    for (const [wx, wz] of [[-0.35, -0.22], [0.35, -0.22], [-0.35, 0.22], [0.35, 0.22]] as const) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 14), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.085, wz);
      pickingCart.add(wheel);
    }

    const pickedBoxColors = ['#e08a3c', '#2a9d8f'];
    const pickedBoxes: THREE.Mesh[] = pickedBoxColors.map((hex, i) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.27, 0.3),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0.05 }),
      );
      m.position.set(-0.18 + i * 0.34, 0.39, 0);
      m.castShadow = true;
      m.visible = false;
      pickingCart.add(m);
      return m;
    });
    operatorUnit.add(pickingCart);

    // Operador humano (capacete amarelo, colete refletivo verde-limão, calça escura, braços articulados)
    const worker = new THREE.Group();
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#27323a', roughness: 0.85 });
    const vestMat = new THREE.MeshStandardMaterial({ color: '#a3e635', roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e6b894', roughness: 0.75 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.76, 10), pantsMat);
      leg.position.set(lx, 0.38, 0);
      leg.castShadow = true;
      worker.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.22), vestMat);
    torso.position.set(0, 1.04, 0);
    torso.castShadow = true;
    worker.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skinMat);
    head.position.set(0, 1.46, 0);
    worker.add(head);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat);
    helmet.position.set(0, 1.49, 0);
    worker.add(helmet);

    // Braços articulados em grupo para esticar na direção do rack e segurar a caixa!
    const armsPivot = new THREE.Group();
    armsPivot.position.set(0, 1.24, 0);
    for (const ax of [-0.22, 0.22]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.5, 10), skinMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(ax, 0, -0.24);
      armsPivot.add(arm);
    }
    const handBoxMat = new THREE.MeshStandardMaterial({ color: '#e08a3c', roughness: 0.72 });
    const handBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.28), handBoxMat);
    handBox.position.set(0, 0, -0.52);
    handBox.visible = false;
    armsPivot.add(handBox);
    worker.add(armsPivot);

    worker.position.set(0.75, 0, 0);
    operatorUnit.add(worker);
    operatorUnit.position.set(0.35, 0, 1.65);
    scene.add(operatorUnit);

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
            const maxAniso = renderer.capabilities.getMaxAnisotropy();
            root.traverse((node) => {
              if ((node as THREE.Mesh).isMesh) {
                const mesh = node as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                for (const m of mats) {
                  if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                    const std = m as THREE.MeshStandardMaterial;
                    if (std.map) std.map.anisotropy = maxAniso;
                    if (std.normalMap) std.normalMap.anisotropy = maxAniso;
                    if (std.roughnessMap) std.roughnessMap.anisotropy = maxAniso;
                    std.envMapIntensity = 0.9;
                    // Calibração física: concreto/madeira foscos sem brilho plástico; metal industrial nítido
                    if (std.metalness < 0.25) {
                      std.roughness = Math.max(std.roughness, 0.72);
                    } else if (std.metalness > 0.5) {
                      std.roughness = Math.min(std.roughness, 0.42);
                    }
                    if (/HighBay|Lamp|Luz|Bulb/i.test(mesh.name || std.name || '')) {
                      std.emissive = new THREE.Color('#ffebc2');
                      std.emissiveIntensity = 1.5;
                    }
                    std.needsUpdate = true;
                  }
                }
              }
            });
            pickableRoot = root;
            forkliftRoot = root.getObjectByName('Empilhadeira_Root') ?? null;
            forkliftForks = root.getObjectByName('Empilhadeira_Garfos_Root') ?? null;
            forkliftPallet = root.getObjectByName('Palete_A_Movel_Root') ?? null;
            rackASlotPallet = root.getObjectByName('ZonaA_Palete_L1_L_Root') ?? null;
            dockDoor = root.getObjectByName('Doca_Corrugated_Door') ?? null;
            dockPallet = root.getObjectByName('Doca_Palete_Pronto_Root') ?? null;
            totemLightMesh = (root.getObjectByName('Totem_Light') as THREE.Mesh | null) ?? null;
            if (forkliftForks) {
              baseForkY = forkliftForks.position.y;
            }
            if (dockDoor) {
              baseDoorY = dockDoor.position.y;
              baseDoorScaleY = dockDoor.scale.y || 1;
            }
            if (dockPallet) {
              baseDockPalletZ = dockPallet.position.z;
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
      const choreo = evaluateWarehouseChoreography(cur.progress);

      // 1) Empilhadeira com posição X/Z, rotação 90° de frente para a prateleira e elevação real até o 2º nível
      if (forkliftRoot) {
        forkliftRoot.position.x = choreo.forkliftX;
        forkliftRoot.position.z = choreo.forkliftZ;
        forkliftRoot.rotation.y = choreo.forkliftRotY;
      }
      if (forkliftForks) {
        forkliftForks.position.y = baseForkY + choreo.forkliftLiftY;
      }
      if (forkliftPallet) {
        forkliftPallet.visible = choreo.forkliftCarrying;
      }
      if (rackASlotPallet) {
        rackASlotPallet.visible = choreo.storedInRackA;
      }

      // 2) Porta da Doca abrindo + Caminhão Baú encostando + Palete saindo/entrando no baú
      if (dockDoor) {
        dockDoor.position.y = baseDoorY + choreo.doorOpen * 1.45;
        dockDoor.scale.y = Math.max(0.08, baseDoorScaleY * (1 - choreo.doorOpen * 0.88));
      }
      truckGroup.visible = choreo.truckDocked > 0.02;
      truckGroup.position.z = -2.28 - (1 - choreo.truckDocked) * 1.8;

      if (dockPallet) {
        dockPallet.visible = choreo.dockPalletVisible;
        dockPallet.position.z = baseDockPalletZ + choreo.dockPalletZOffset;
      }

      if (totemLightMesh && (totemLightMesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const tm = totemLightMesh.material as THREE.MeshStandardMaterial;
        tm.emissive = new THREE.Color(choreo.totemActive ? '#34d399' : '#1b3a34');
        tm.emissiveIntensity = choreo.totemActive ? 2.2 : 0.25;
      }

      // 3) Operador Humano + Carrinho de Picking pegando fisicamente da prateleira + Feixe Laser na Bancada
      operatorUnit.position.x = choreo.operatorX;
      operatorUnit.position.z = choreo.operatorZ;
      worker.rotation.y = choreo.operatorFacingRack ? 0 : Math.PI / 2;
      armsPivot.rotation.x = choreo.operatorReach * 0.45;
      handBox.visible = choreo.activeHandBox !== 'none';
      if (choreo.activeHandBox === 'zonaA') handBoxMat.color.set('#e08a3c');
      else if (choreo.activeHandBox === 'zonaB') handBoxMat.color.set('#2a9d8f');

      pickedBoxes.forEach((b, idx) => {
        b.visible = idx < choreo.cartBoxCount;
      });
      benchOrderGroup.visible = choreo.benchOrderReady;
      laserBeam.visible = choreo.pickingScannerActive;
      scannerScreenMat.emissiveIntensity = choreo.pickingScannerActive ? 2.3 : 0.3;

      // Atualiza alvo de câmera quando o foco muda
      const focusKey = `${cur.focus}:${cur.focusVersion}`;
      if (focusKey !== lastFocusKey) {
        lastFocusKey = focusKey;
        if (cur.focus === 'empilhadeira') {
          desiredTarget.set(choreo.forkliftX - 0.35, 0.95, choreo.forkliftZ);
          desiredPos.set(choreo.forkliftX + 1.1, 3.2, 5.8);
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
          highlightRing.position.set(choreo.forkliftX - 0.35, 0.14, choreo.forkliftZ);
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
    <div className="relative aspect-[16/10] sm:aspect-[16/9] min-h-[240px] lg:min-h-[440px] w-full flex-1 overflow-hidden bg-[#1f282e]">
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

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
import {
  createBrushedMetalPbr,
  createCardboardPbr,
  createSafetyVestPbr,
  createWmsScreenTexture,
  createWoodBenchPbr,
  disposePbrSet,
} from './warehouseTextures';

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
  const [retryKey, setRetryKey] = useState(0);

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
        powerPreference: 'high-performance',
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

    // 3 Pools suaves de luz High-Bay + cones volumétricos sutis descendo do teto
    const lightConeMat = new THREE.MeshBasicMaterial({
      color: '#ffefc8',
      transparent: true,
      opacity: 0.045,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const bx of [-2.2, 1.8, 5.4]) {
      const bayLight = new THREE.PointLight('#ffebc4', 4.6, 13, 2);
      bayLight.position.set(bx, 5.1, -0.8);
      scene.add(bayLight);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.9, 20, 1, true), lightConeMat);
      cone.position.set(bx, 2.55, -0.8);
      scene.add(cone);
    }

    // Partículas atmosféricas leves de poeira industrial nos fachos High-Bay (60fps garantido)
    const dustCount = 110;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = ((i * 73) % 140) / 10 - 6.5;
      dustPositions[i * 3 + 1] = 0.6 + ((i * 37) % 40) / 10;
      dustPositions[i * 3 + 2] = ((i * 53) % 80) / 10 - 3.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#fff4d6',
      size: 0.032,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Luminária LED pendente realista com cabos de aço até o teto (sem barra flutuando no ar)
    const benchSpot = new THREE.PointLight('#fff6e5', 3.1, 5.2, 2);
    benchSpot.position.set(0.25, 2.38, 2.38);
    scene.add(benchSpot);
    const benchLampHousing = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.05, 0.14),
      new THREE.MeshStandardMaterial({ color: '#263238', roughness: 0.48, metalness: 0.65 }),
    );
    benchLampHousing.position.set(0.25, 2.49, 2.38);
    scene.add(benchLampHousing);
    const benchLampBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.025, 0.09),
      new THREE.MeshStandardMaterial({ color: '#fffdf7', emissive: '#ffefd0', emissiveIntensity: 1.35 }),
    );
    benchLampBar.position.set(0.25, 2.46, 2.38);
    scene.add(benchLampBar);
    const cableMat = new THREE.MeshStandardMaterial({ color: '#1f2930', roughness: 0.5, metalness: 0.7 });
    for (const cx of [-0.28, 0.78]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.0, 8), cableMat);
      cable.position.set(cx, 3.99, 2.38);
      scene.add(cable);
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

    // Conjuntos PBR procedurais completos (difuso + normalMap tangente + roughnessMap)
    const cardboardPbrA = createCardboardPbr('SKU-A1 · FILME');
    const cardboardPbrB = createCardboardPbr('SKU-B1 · TINTA UV');
    const cardboardPbrOrder = createCardboardPbr('PEDIDO #4821');
    const woodBenchPbr = createWoodBenchPbr();
    const brushedSteelPbr = createBrushedMetalPbr('#4b5d69');
    const cartMetalPbr = createBrushedMetalPbr('#216c7d');
    const safetyVestPbr = createSafetyVestPbr();
    const wmsIdleTex = createWmsScreenTexture('idle');
    const wmsScanTex = createWmsScreenTexture('scanning');
    const wmsDoneTex = createWmsScreenTexture('done');

    const disposablePbrSets = [
      cardboardPbrA,
      cardboardPbrB,
      cardboardPbrOrder,
      woodBenchPbr,
      brushedSteelPbr,
      cartMetalPbr,
      safetyVestPbr,
    ];
    const disposableTextures = [wmsIdleTex, wmsScanTex, wmsDoneTex];

    // Helper: constrói uma caixa de papelão aberta com 2 abas superiores articuladas e relevo PBR real
    const makeArticulatedCardboardBox = (
      w: number,
      h: number,
      d: number,
      pbr: ReturnType<typeof createCardboardPbr>,
    ) => {
      const g = new THREE.Group();
      const outerMat = new THREE.MeshStandardMaterial({
        map: pbr.map,
        normalMap: pbr.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pbr.roughnessMap,
        roughness: 1,
        metalness: 0.03,
      });
      const innerMat = new THREE.MeshStandardMaterial({
        color: '#7a5836',
        normalMap: pbr.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.92,
        metalness: 0.02,
      });
      const wall = 0.02;

      const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d), outerMat);
      bottom.position.set(0, wall / 2, 0);
      bottom.castShadow = true;
      g.add(bottom);

      const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), outerMat);
      front.position.set(0, h / 2, d / 2 - wall / 2);
      front.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), outerMat);
      back.position.set(0, h / 2, -d / 2 + wall / 2);
      const left = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), outerMat);
      left.position.set(-w / 2 + wall / 2, h / 2, 0);
      const right = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), outerMat);
      right.position.set(w / 2 - wall / 2, h / 2, 0);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(w - wall * 2.2, h * 0.88, d - wall * 2.2), innerMat);
      inner.position.set(0, h * 0.44, 0);
      g.add(front, back, left, right, inner);

      // Aba esquerda e aba direita com pivô nas bordas superiores
      const flapLeftPivot = new THREE.Group();
      flapLeftPivot.position.set(-w / 2 + wall / 2, h, 0);
      const flapLeft = new THREE.Mesh(new THREE.BoxGeometry(w / 2, wall, d), outerMat);
      flapLeft.position.set(w / 4, 0, 0);
      flapLeftPivot.add(flapLeft);
      g.add(flapLeftPivot);

      const flapRightPivot = new THREE.Group();
      flapRightPivot.position.set(w / 2 - wall / 2, h, 0);
      const flapRight = new THREE.Mesh(new THREE.BoxGeometry(w / 2, wall, d), outerMat);
      flapRight.position.set(-w / 4, 0, 0);
      flapRightPivot.add(flapRight);
      g.add(flapRightPivot);

      return { group: g, flapLeftPivot, flapRightPivot };
    };

    // Materiais dos produtos individuais reais (Bobina de Filme dourada/metálica + Lata de Tinta UV azul metálica)
    const bobinaMat = new THREE.MeshStandardMaterial({ color: '#e5a94c', roughness: 0.28, metalness: 0.65 });
    const tintaMat = new THREE.MeshStandardMaterial({ color: '#2b8cbe', roughness: 0.3, metalness: 0.55 });
    const makeProductMesh = (kind: 'bobina' | 'tinta') => {
      if (kind === 'bobina') {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 16), bobinaMat);
        m.castShadow = true;
        return m;
      }
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 16), tintaMat);
      m.castShadow = true;
      return m;
    };

    // Caixas Master articuladas sobre os paletes da Zona A e Zona B (abrem para o operador retirar produtos DE DENTRO!)
    const masterBoxA = makeArticulatedCardboardBox(0.56, 0.42, 0.48, cardboardPbrA);
    masterBoxA.group.position.set(-1.25, 0.22, -0.92);
    const masterAProd = makeProductMesh('bobina');
    masterAProd.position.set(0, 0.22, 0);
    masterBoxA.group.add(masterAProd);
    scene.add(masterBoxA.group);

    const masterBoxB = makeArticulatedCardboardBox(0.56, 0.42, 0.48, cardboardPbrB);
    masterBoxB.group.position.set(1.85, 0.22, -0.92);
    const masterBProd = makeProductMesh('tinta');
    masterBProd.position.set(0, 0.22, 0);
    masterBoxB.group.add(masterBProd);
    scene.add(masterBoxB.group);

    // 1) Caminhão Baú + Rampa Niveladora em aço escovado PBR na abertura da Doca
    const truckGroup = new THREE.Group();
    truckGroup.name = 'Doca_Caminhao_Bau';
    const bayMat = new THREE.MeshStandardMaterial({ color: '#1b2329', roughness: 0.85, metalness: 0.15 });
    const truckBodyMat = new THREE.MeshStandardMaterial({
      map: brushedSteelPbr.map,
      normalMap: brushedSteelPbr.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: brushedSteelPbr.roughnessMap,
      color: '#dce3e8',
      roughness: 1,
      metalness: 0.48,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: brushedSteelPbr.map,
      normalMap: brushedSteelPbr.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: brushedSteelPbr.roughnessMap,
      roughness: 1,
      metalness: 0.68,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      map: cardboardPbrA.map,
      normalMap: cardboardPbrA.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: cardboardPbrA.roughnessMap,
      roughness: 1,
      metalness: 0.03,
    });

    const truckInterior = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.35, 2.2), bayMat);
    truckInterior.position.set(0, 1.35, -1.1);
    truckGroup.add(truckInterior);

    const truckRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.4), truckBodyMat);
    truckRoof.position.set(0, 2.58, -1.1);
    truckGroup.add(truckRoof);

    const truckFloor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.4), steelMat);
    truckFloor.position.set(0, 0.2, -1.1);
    truckGroup.add(truckFloor);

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

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.72), steelMat);
    ramp.position.set(0, 0.16, 0.28);
    ramp.rotation.x = 0.08;
    truckGroup.add(ramp);

    truckGroup.position.set(-5.85, 0, -2.28);
    scene.add(truckGroup);

    // 2) Estação de Separação (Bancada madeira butcher-block PBR + Monitor WMS + Caixa de Pedido articulada + Laser!)
    const pickingStation = new THREE.Group();
    pickingStation.name = 'ZonaA_Estacao_Picking';
    const benchTopMat = new THREE.MeshStandardMaterial({
      map: woodBenchPbr.map,
      normalMap: woodBenchPbr.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: woodBenchPbr.roughnessMap,
      roughness: 1,
      metalness: 0.04,
    });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.84), benchTopMat);
    benchTop.position.set(0, 0.92, 0);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    pickingStation.add(benchTop);

    // Prateleira inferior da bancada + pés metálicos
    const benchShelf = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.05, 0.68), steelMat);
    benchShelf.position.set(0, 0.24, 0);
    pickingStation.add(benchShelf);

    for (const [lx, lz] of [[-0.84, -0.34], [0.84, -0.34], [-0.84, 0.34], [0.84, 0.34]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.07), steelMat);
      leg.position.set(lx, 0.45, lz);
      pickingStation.add(leg);
    }

    // Monitor WMS real com tela desenhada em alta resolução
    const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.05), steelMat);
    monitorFrame.position.set(0.56, 1.24, -0.18);
    monitorFrame.rotation.y = -0.32;
    pickingStation.add(monitorFrame);

    const wmsScreenMat = new THREE.MeshStandardMaterial({
      map: wmsIdleTex,
      emissive: '#ffffff',
      emissiveMap: wmsIdleTex,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const wmsScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), wmsScreenMat);
    wmsScreen.position.set(0, 0, 0.028);
    monitorFrame.add(wmsScreen);

    // Caixa-Mãe articulada apoiada no lado ESQUERDO da bancada (abre as abas NA MESA revelando bobina + tinta dentro!)
    const benchMasterBox = makeArticulatedCardboardBox(0.5, 0.34, 0.42, cardboardPbrA);
    benchMasterBox.group.position.set(-0.62, 0.965, 0.02);
    const benchMasterProdA = makeProductMesh('bobina');
    benchMasterProdA.position.set(-0.09, 0.15, 0);
    const benchMasterProdB = makeProductMesh('tinta');
    benchMasterProdB.position.set(0.09, 0.15, 0);
    benchMasterBox.group.add(benchMasterProdA, benchMasterProdB);
    benchMasterBox.group.visible = false;
    pickingStation.add(benchMasterBox.group);

    // Produtos voando em arco parabólico suave DE DENTRO da caixa-mãe para dentro da Caixa de Pedido NA MESA!
    const flyingBobina = makeProductMesh('bobina');
    flyingBobina.visible = false;
    const flyingTinta = makeProductMesh('tinta');
    flyingTinta.visible = false;
    pickingStation.add(flyingBobina, flyingTinta);

    // Caixa de Pedido articulada no lado DIREITO da bancada (recebe os produtos -> bipa -> FECHA e lacra com fita + etiqueta!)
    const benchOrderBox = makeArticulatedCardboardBox(0.52, 0.34, 0.42, cardboardPbrOrder);
    benchOrderBox.group.position.set(0.02, 0.965, 0.02);
    const benchProdA = makeProductMesh('bobina');
    benchProdA.position.set(-0.1, 0.15, 0);
    benchProdA.visible = false;
    const benchProdB = makeProductMesh('tinta');
    benchProdB.position.set(0.1, 0.15, 0);
    benchProdB.visible = false;
    benchOrderBox.group.add(benchProdA, benchProdB);

    // Fita adesiva + etiqueta branca de expedição que aparece quando a caixa fecha na bancada!
    const sealTape = new THREE.Mesh(
      new THREE.BoxGeometry(0.53, 0.015, 0.08),
      new THREE.MeshStandardMaterial({ color: '#9e6b35', roughness: 0.35 }),
    );
    sealTape.position.set(0, 0.35, 0);
    const shippingLabel = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.016, 0.11),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }),
    );
    shippingLabel.position.set(0.14, 0.351, 0.11);
    sealTape.add(shippingLabel);
    sealTape.visible = false;
    benchOrderBox.group.add(sealTape);

    benchOrderBox.group.visible = false;
    pickingStation.add(benchOrderBox.group);

    // Feixe laser verde do leitor de código de barras
    const laserBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.54, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    laserBeam.position.set(-0.12, 1.38, 0.02);
    laserBeam.rotation.z = 0.35;
    laserBeam.visible = false;
    pickingStation.add(laserBeam);

    pickingStation.position.set(0.35, 0, 2.38);
    scene.add(pickingStation);

    // 3) Operador Humano 3D bem-acabado (colete refletivo real, botas, pernas caminhando, braços articulados) + Carrinho
    const operatorUnit = new THREE.Group();
    operatorUnit.name = 'ZonaA_Operador_Picking';

    const pickingCart = new THREE.Group();
    const cartMat = new THREE.MeshStandardMaterial({
      map: cartMetalPbr.map,
      normalMap: cartMetalPbr.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: cartMetalPbr.roughnessMap,
      roughness: 1,
      metalness: 0.62,
    });
    const cartDeck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.56), cartMat);
    cartDeck.position.set(0, 0.22, 0);
    cartDeck.castShadow = true;
    pickingCart.add(cartDeck);

    const cartHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.52), cartMat);
    cartHandle.position.set(0.43, 0.57, 0);
    pickingCart.add(cartHandle);

    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1a1e22', roughness: 0.88 });
    for (const [wx, wz] of [[-0.36, -0.22], [0.36, -0.22], [-0.36, 0.22], [0.36, 0.22]] as const) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 16), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.085, wz);
      pickingCart.add(wheel);
    }

    // Caixa de pedido aberta em cima do carrinho recebendo os produtos individuais reais!
    const cartOrderBox = makeArticulatedCardboardBox(0.5, 0.3, 0.42, cardboardPbrOrder);
    cartOrderBox.group.position.set(-0.04, 0.25, 0);
    cartOrderBox.flapLeftPivot.rotation.z = 2.1;
    cartOrderBox.flapRightPivot.rotation.z = -2.1;
    const cartProdA = makeProductMesh('bobina');
    cartProdA.position.set(-0.1, 0.14, 0);
    cartProdA.visible = false;
    const cartProdB = makeProductMesh('tinta');
    cartProdB.position.set(0.1, 0.14, 0);
    cartProdB.visible = false;
    cartOrderBox.group.add(cartProdA, cartProdB);
    pickingCart.add(cartOrderBox.group);
    operatorUnit.add(pickingCart);

    // Operador humano esculpido com proporções anatômicas realistas (~1,76 m em escala real)
    const worker = new THREE.Group();
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#22303c', roughness: 0.88, metalness: 0.04 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.72, metalness: 0.08 });
    const bootSoleMat = new THREE.MeshStandardMaterial({ color: '#0f1215', roughness: 0.94, metalness: 0.02 });
    const vestMat = new THREE.MeshStandardMaterial({
      map: safetyVestPbr.map,
      normalMap: safetyVestPbr.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: safetyVestPbr.roughnessMap,
      roughness: 1,
      metalness: 0.08,
    });
    const reflectiveMat = new THREE.MeshStandardMaterial({
      color: '#dce8ee',
      roughness: 0.24,
      metalness: 0.52,
    });
    const beltMat = new THREE.MeshStandardMaterial({ color: '#1d2227', roughness: 0.68, metalness: 0.14 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: '#2c3d4a', roughness: 0.84, metalness: 0.04 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#d8a37c', roughness: 0.66, metalness: 0.02 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: '#2b333a', roughness: 0.82, metalness: 0.06 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: '#f2b72b', roughness: 0.28, metalness: 0.1 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
      metalness: 0.25,
    });

    const buildLeg = (hipX: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(hipX, 0.86, 0);

      // Coxa esculpida (CapsuleGeometry)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.28, 8, 16), pantsMat);
      thigh.position.set(0, -0.2, 0);
      thigh.castShadow = true;

      // Joelho articulado discreto
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), pantsMat);
      knee.position.set(0, -0.39, -0.01);

      // Panturrilha mais estreita
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.24, 8, 16), pantsMat);
      calf.position.set(0, -0.58, 0.01);
      calf.castShadow = true;

      // Bota de segurança com cano, biqueira reforçada e solado tratorado
      const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 8, 14), bootMat);
      bootUpper.rotation.x = Math.PI / 2;
      bootUpper.position.set(0, -0.78, -0.055);
      bootUpper.castShadow = true;
      const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.032, 0.25), bootSoleMat);
      bootSole.position.set(0, -0.835, -0.055);
      const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), bootMat);
      bootToe.scale.set(1, 0.72, 1.05);
      bootToe.position.set(0, -0.785, -0.145);

      legPivot.add(thigh, knee, calf, bootUpper, bootSole, bootToe);
      return legPivot;
    };

    const leftLegPivot = buildLeg(-0.105);
    const rightLegPivot = buildLeg(0.105);
    worker.add(leftLegPivot, rightLegPivot);

    // Quadril anatômico + cinto utilitário + rádio comunicador
    const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.12, 8, 18), pantsMat);
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1, 0.88, 0.82);
    pelvis.position.set(0, 0.88, 0);
    pelvis.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.168, 0.055, 22), beltMat);
    belt.scale.set(1.08, 1, 0.74);
    belt.position.set(0, 0.94, 0);
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.04), beltMat);
    radio.position.set(0.19, 0.97, 0.02);
    worker.add(pelvis, belt, radio);

    // Tórax afilado com colete de segurança PBR e faixas refletivas 3D
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.162, 0.48, 24), vestMat);
    chest.scale.set(1.08, 1, 0.72);
    chest.position.set(0, 1.18, 0);
    chest.castShadow = true;
    worker.add(chest);

    for (const sy of [1.07, 1.2]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.188, 0.036, 24), reflectiveMat);
      band.scale.set(1.09, 1, 0.74);
      band.position.set(0, sy, 0);
      worker.add(band);
    }

    // Ombros arredondados para transição natural com os braços
    for (const sx of [-0.215, 0.215]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), sleeveMat);
      shoulder.scale.set(0.92, 0.96, 0.96);
      shoulder.position.set(sx, 1.37, 0);
      shoulder.castShadow = true;
      worker.add(shoulder);
    }

    // Pescoço + cabeça proporcionada + óculos de proteção
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 16), skinMat);
    neck.position.set(0, 1.445, 0);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.055, 10, 20), skinMat);
    head.position.set(0, 1.565, 0);
    head.castShadow = true;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.052, 0.048), visorMat);
    goggles.position.set(0, 1.575, -0.095);
    const gogglesStrap = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.011, 8, 22), beltMat);
    gogglesStrap.rotation.x = Math.PI / 2;
    gogglesStrap.position.set(0, 1.575, 0.002);
    worker.add(neck, head, goggles, gogglesStrap);

    // Capacete industrial contornado via LatheGeometry + aba frontal + crista estrutural
    const helmetProfile = [
      new THREE.Vector2(0.148, 0),
      new THREE.Vector2(0.146, 0.025),
      new THREE.Vector2(0.136, 0.082),
      new THREE.Vector2(0.102, 0.136),
      new THREE.Vector2(0.048, 0.168),
      new THREE.Vector2(0, 0.175),
    ];
    const helmetShell = new THREE.Mesh(new THREE.LatheGeometry(helmetProfile, 24), helmetMat);
    helmetShell.position.set(0, 1.595, 0.005);
    helmetShell.castShadow = true;
    const helmetCrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 12), helmetMat);
    helmetCrest.rotation.x = Math.PI / 2;
    helmetCrest.position.set(0, 1.752, 0.008);
    const helmetVisorBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.155, 0.02, 22, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      helmetMat,
    );
    helmetVisorBrim.position.set(0, 1.602, -0.03);
    worker.add(helmetShell, helmetCrest, helmetVisorBrim);

    // Braços articulados (braço superior, cotovelo, antebraço e luva esculpida)
    const armsPivot = new THREE.Group();
    armsPivot.position.set(0, 1.35, 0);
    for (const ax of [-0.235, 0.235]) {
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 8, 14), sleeveMat);
      upperArm.rotation.x = Math.PI / 2 - 0.18;
      upperArm.position.set(ax, -0.025, -0.11);
      upperArm.castShadow = true;

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), sleeveMat);
      elbow.position.set(ax, -0.048, -0.23);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.15, 8, 14), sleeveMat);
      forearm.rotation.x = Math.PI / 2 + 0.08;
      forearm.position.set(ax, -0.035, -0.345);
      forearm.castShadow = true;

      const glove = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.035, 6, 12), gloveMat);
      glove.rotation.x = Math.PI / 2;
      glove.position.set(ax, -0.025, -0.47);
      armsPivot.add(upperArm, elbow, forearm, glove);
    }
    const handProdBobina = makeProductMesh('bobina');
    handProdBobina.position.set(0, -0.02, -0.53);
    handProdBobina.visible = false;
    const handProdTinta = makeProductMesh('tinta');
    handProdTinta.position.set(0, -0.02, -0.53);
    handProdTinta.visible = false;
    const carriedMasterBox = makeArticulatedCardboardBox(0.46, 0.32, 0.38, cardboardPbrA);
    carriedMasterBox.group.position.set(0, -0.15, -0.58);
    carriedMasterBox.group.visible = false;
    armsPivot.add(handProdBobina, handProdTinta, carriedMasterBox.group);
    worker.add(armsPivot);

    worker.position.set(0.76, 0, 0);
    operatorUnit.add(worker);
    operatorUnit.position.set(0.35, 0, 1.65);
    scene.add(operatorUnit);

    let lastWmsMode: 'idle' | 'scanning' | 'done' = 'idle';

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

    let isVisible = true;
    const io = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
    });
    io.observe(surface);

    let lastStageForCam = '';
    let dustTime = 0;

    const renderLoop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(renderLoop);
      if (!isVisible || document.hidden) return;

      dustTime += 0.004;
      dustPoints.position.y = Math.sin(dustTime) * 0.12;
      dustPoints.position.x = Math.cos(dustTime * 0.7) * 0.14;

      const cur = latest.current;
      const choreo = evaluateWarehouseChoreography(cur.progress);

      // Se o fluxo automático entrou na Etapa 3, aproxima suavemente da mesa
      if (choreo.stage !== lastStageForCam) {
        lastStageForCam = choreo.stage;
        if (choreo.stage === 'separacao') {
          desiredTarget.set(-0.08, 1.16, 2.25);
          desiredPos.set(0.28, 2.05, 4.45);
          animatingCamera = true;
        }
      }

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

      // 3) Operador pega a caixa-mãe no palete -> leva e apoia NA MESA -> abre as abas -> tira produtos DE DENTRO p/ caixa do pedido -> bipa e lacra!
      operatorUnit.position.x = choreo.operatorX;
      operatorUnit.position.z = choreo.operatorZ;
      worker.rotation.y = choreo.operatorFacingBench
        ? Math.PI
        : choreo.operatorFacingRack
          ? 0
          : Math.PI / 2;
      leftLegPivot.rotation.x = Math.sin(choreo.operatorWalkCycle) * 0.35;
      rightLegPivot.rotation.x = -Math.sin(choreo.operatorWalkCycle) * 0.35;
      armsPivot.rotation.x = choreo.operatorReach * 0.48;

      // Visibilidade da caixa-mãe sem teleporte (Palete -> Mãos do operador -> Em cima da Mesa!)
      masterBoxA.group.visible = choreo.masterBoxLocation === 'pallet';
      carriedMasterBox.group.visible = choreo.masterBoxLocation === 'carried';
      benchMasterBox.group.visible = choreo.masterBoxLocation === 'bench';

      // Abas da caixa-mãe abrem fisicamente em cima da mesa!
      benchMasterBox.flapLeftPivot.rotation.z = choreo.benchMasterOpen * 2.15;
      benchMasterBox.flapRightPivot.rotation.z = -choreo.benchMasterOpen * 2.15;
      masterBoxA.flapLeftPivot.rotation.z = choreo.rackAMasterOpen * 2.15;
      masterBoxA.flapRightPivot.rotation.z = -choreo.rackAMasterOpen * 2.15;
      masterBoxB.flapLeftPivot.rotation.z = choreo.rackBMasterOpen * 2.15;
      masterBoxB.flapRightPivot.rotation.z = -choreo.rackBMasterOpen * 2.15;

      // Produtos dentro da caixa-mãe somem assim que começam a ser retirados pelo operador
      benchMasterProdA.visible =
        choreo.masterBoxLocation === 'bench' &&
        choreo.benchItemCount < 1 &&
        choreo.activeHandProduct !== 'bobina';
      benchMasterProdB.visible =
        choreo.masterBoxLocation === 'bench' &&
        choreo.benchItemCount < 2 &&
        choreo.activeHandProduct !== 'tinta';

      // Arco parabólico suave do produto saindo de dentro da caixa-mãe (-0.62) até a Caixa de Pedido (0.02)!
      const arcT = choreo.extractArcT;
      const arcX = -0.62 + (0.02 - -0.62) * arcT;
      const arcY = 1.12 + Math.sin(arcT * Math.PI) * 0.46;
      flyingBobina.visible = choreo.activeHandProduct === 'bobina' && arcT > 0.02 && arcT < 0.94;
      flyingBobina.position.set(arcX, arcY, 0.02);
      flyingBobina.rotation.z = Math.sin(arcT * Math.PI) * 0.4;

      flyingTinta.visible = choreo.activeHandProduct === 'tinta' && arcT > 0.02 && arcT < 0.94;
      flyingTinta.position.set(arcX, arcY, 0.02);
      flyingTinta.rotation.z = Math.sin(arcT * Math.PI) * 0.4;

      handProdBobina.visible = false;
      handProdTinta.visible = false;

      // Produtos já transferidos para dentro da Caixa de Pedido na mesa!
      benchProdA.visible = choreo.benchItemCount >= 1;
      benchProdB.visible = choreo.benchItemCount >= 2;
      cartProdA.visible = false;
      cartProdB.visible = false;

      // Caixa de pedido na bancada: aberta recebendo produtos -> bipa no laser -> abas FECHAM e lacram com fita + etiqueta!
      benchOrderBox.group.visible = choreo.benchOrderReady;
      benchOrderBox.flapLeftPivot.rotation.z = choreo.benchFlapsOpen * 2.1;
      benchOrderBox.flapRightPivot.rotation.z = -choreo.benchFlapsOpen * 2.1;
      sealTape.visible = choreo.benchSealed;
      laserBeam.visible = choreo.pickingScannerActive;

      if (choreo.wmsMode !== lastWmsMode) {
        lastWmsMode = choreo.wmsMode;
        const nextTex =
          choreo.wmsMode === 'scanning'
            ? wmsScanTex
            : choreo.wmsMode === 'done'
              ? wmsDoneTex
              : wmsIdleTex;
        wmsScreenMat.map = nextTex;
        wmsScreenMat.emissiveMap = nextTex;
        wmsScreenMat.needsUpdate = true;
      }

      // Atualiza alvo de câmera quando o foco muda (durante a Etapa 3, 'zonaA' foca na bancada de separação!)
      const focusKey = `${cur.focus}:${cur.focusVersion}`;
      if (focusKey !== lastFocusKey) {
        lastFocusKey = focusKey;
        if (cur.focus === 'empilhadeira') {
          desiredTarget.set(choreo.forkliftX - 0.35, 0.95, choreo.forkliftZ);
          desiredPos.set(choreo.forkliftX + 1.1, 3.2, 5.8);
        } else if (choreo.stage === 'separacao' && cur.focus === 'zonaA') {
          desiredTarget.set(-0.08, 1.16, 2.25);
          desiredPos.set(0.28, 2.05, 4.45);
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
      io.disconnect();
      dustGeo.dispose();
      dustMat.dispose();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      environment.dispose();
      disposablePbrSets.forEach(disposePbrSet);
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (canvas.parentNode === surface) surface.removeChild(canvas);
    };
  }, [retryKey]);

  if (status === 'failed') {
    return (
      <div className="relative w-full overflow-hidden bg-[#102a34]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/lessons/medusa-deposito-abc.webp"
          alt="Miniatura 3D de depósito organizado por Curva ABC: doca de expedição, empilhadeira e zonas A, B e C."
          className="block h-auto w-full opacity-75"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#102a34]/95 px-4 py-3 text-xs text-white/90">
          <span>
            Não foi possível abrir o cenário 3D agora. Os controles e a operação de estoque continuam funcionando normalmente.
          </span>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="rounded-full bg-[#94DFC8] px-3 py-1.5 text-xs font-semibold text-[#102a34] hover:opacity-90"
          >
            Tentar carregar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-warehouse-status={status}
      className="relative aspect-[16/10] sm:aspect-[16/9] min-h-[240px] lg:min-h-[440px] w-full flex-1 overflow-hidden bg-[#1f282e]"
    >
      <div ref={host} className="h-full w-full" />
      {status === 'loading' && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#1f282e]/95 backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lessons/medusa-deposito-abc.webp"
            alt="Carregando depósito 3D interativo"
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute flex items-center gap-2.5 rounded-full border border-[#94DFC8]/40 bg-[#102a34]/90 px-4 py-2 text-xs font-medium text-[#e6faf3] shadow-lg">
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#94DFC8] border-t-transparent motion-safe:animate-spin"
              aria-hidden="true"
            />
            Preparando o galpão 3D...
          </div>
        </div>
      )}
    </div>
  );
}

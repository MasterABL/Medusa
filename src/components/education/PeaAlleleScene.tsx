'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const peaStages = [
  { label: 'Plantação', title: 'Da planta à semente', detail: 'As plantas formam vagens. Cada ervilha dentro de uma vagem é uma semente com seu próprio embrião.' },
  { label: 'Vagem', title: 'Uma semente, um novo indivíduo', detail: 'Aproxime-se de uma ervilha. A cor usada neste cruzamento é a cor dos cotilédones da semente.' },
  { label: 'Célula', title: 'O DNA fica no núcleo', detail: 'Dentro da semente há muitas células. Ampliamos uma célula do embrião e deixamos seu núcleo visível em corte.' },
  { label: 'Alelo', title: 'Mesmo gene, duas versões possíveis', detail: 'O destaque indica o mesmo trecho nos dois cromossomos homólogos. Cada trecho contém uma versão do gene, chamada alelo. A e a são símbolos, e o par forma o genótipo.' },
] as const;

export default function PeaAlleleScene({ stage, genotype }: { stage: number; genotype: string }) {
  const host = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { return; }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 70);
    camera.position.set(0, 2.4, 7.2);
    camera.lookAt(0, 0.1, 0);
    scene.add(new THREE.HemisphereLight(0xfff6df, 0x63734b, 2.2));
    const sun = new THREE.DirectionalLight(0xffe5a8, 3);
    sun.position.set(-4, 7, 4);
    scene.add(sun);
    const model = new THREE.Group();
    scene.add(model);
    const mesh = (geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, parent: THREE.Object3D = model, opacity = 1) => {
      const item = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.66, transparent: opacity < 1, depthWrite: opacity === 1, opacity }));
      item.position.set(x, y, z);
      parent.add(item);
      return item;
    };
    const sphere = (color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, parent = model, opacity = 1) => {
      const item = mesh(new THREE.SphereGeometry(1, 24, 16), color, x, y, z, parent, opacity);
      item.scale.set(sx, sy, sz);
      return item;
    };
    const tube = (points: THREE.Vector3[], radius: number, color: number, parent = model) =>
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, radius, 8, false), color, 0, 0, 0, parent);
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const seed = genotype === 'aa' ? 0x86b64b : 0xf2c950;
    if (stage === 0) {
      mesh(new THREE.BoxGeometry(5.5, 0.2, 3.9), 0x69462d, 0, -1.17, 0);
      for (const row of [-1.15, 0, 1.15]) {
        sphere(0x825637, 0, -1.03, row, 2.65, 0.19, 0.45);
        for (const x of [-1.9, -0.65, 0.65, 1.9]) {
          const plant = new THREE.Group();
          plant.position.set(x, -1, row);
          model.add(plant);
          tube([v(0, 0, 0), v(-0.07, 0.6, 0), v(0.12, 1.25, 0)], 0.035, 0x366b34, plant);
          for (let i = 0; i < 5; i++) {
            const side = i % 2 ? -1 : 1;
            sphere(i % 2 ? 0x4e853a : 0x739e46, side * 0.18, 0.32 + i * 0.16, 0, 0.24, 0.055, 0.12, plant).rotation.z = side * 0.5;
          }
          sphere(0xc7a3d8, 0.14, 1.22, 0, 0.12, 0.11, 0.09, plant);
          sphere(0x94b94c, -0.23, 0.67, 0.12, 0.095, 0.32, 0.08, plant).rotation.z = -0.55;
        }
      }
      model.scale.setScalar(0.87);
    } else if (stage === 1) {
      const pod = [v(-2, 0.35, 0), v(-1.1, -0.3, 0), v(0, -0.43, 0), v(1.1, -0.2, 0), v(1.95, 0.3, 0)];
      tube(pod, 0.26, 0x38733a);
      tube(pod.map(p => v(p.x, p.y + 0.55, -0.36)), 0.14, 0x67a643);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.65;
        sphere(i === 2 ? seed : 0xa7b969, x, -0.13 + Math.abs(i - 2) * 0.06, 0.16, 0.30, 0.29, 0.29);
      }
    } else if (stage === 2) {
      sphere(0x91bf66, 0, 0, 0, 1.85, 1.12, 0.9, model, 0.3);
      sphere(0x7856a1, 0.18, 0, 0.12, 0.68, 0.62, 0.55, model, 0.5);
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9;
        sphere(0x6b9f56, 1.27 * Math.cos(angle), 0.74 * Math.sin(angle), 0.24, 0.19, 0.09, 0.1).rotation.z = angle + 1.6;
      }
      for (const x of [-0.05, 0.40]) {
        tube([v(x - 0.13, -0.25, 0.47), v(x, 0, 0.58), v(x + 0.12, 0.29, 0.46)], 0.065, 0xf5bf60);
      }
    } else {
      for (const index of [0, 1]) {
        const x = index === 0 ? -0.86 : 0.86;
        const color = genotype[index] === 'A' ? 0xf3c35d : 0x99d485;
        for (const strand of [0, Math.PI]) {
          const points = Array.from({ length: 51 }, (_, i) => {
            const angle = i * Math.PI / 10 + strand;
            return v(x + 0.32 * Math.cos(angle), (i - 25) * 0.045, 0.32 * Math.sin(angle));
          });
          tube(points, 0.045, 0xbeb3f0);
        }
        for (let i = 0; i <= 50; i += 2) {
          const angle = i * Math.PI / 10;
          tube([v(x + 0.29 * Math.cos(angle), (i - 25) * 0.045, 0.29 * Math.sin(angle)), v(x - 0.29 * Math.cos(angle), (i - 25) * 0.045, -0.29 * Math.sin(angle))], 0.033, i >= 18 && i <= 30 ? color : 0x827ba7);
        }
      }
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.domElement.className = 'absolute inset-0 h-full w-full bg-[radial-gradient(ellipse_at_top,#375942,#142c25_60%,#0a1a18)]';
    renderer.domElement.setAttribute('role', 'img');
    element.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', 'Modelo 3D da plantação e da semente de ervilha. Arraste para girar e use a roda ou pinça para aproximar.');
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 14;
    controls.target.set(0, 0.1, 0);
    controls.update();
    controls.saveState();
    controlsRef.current = controls;
    let frame = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let distance = 7.2;
    let startedAt: number | undefined;
    const paint = () => renderer.render(scene, camera);
    controls.addEventListener('change', paint);
    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = element;
      if (!clientHeight || !clientWidth) return;
      camera.aspect = clientWidth / clientHeight;
      distance = camera.aspect < 1.4 ? 10 : 7.2;
      camera.position.z = distance;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      paint();
    });
    resize.observe(element);
    if (!reduce) {
      const tick = (time: number) => {
        startedAt ??= time;
        const zoom = Math.min((time - startedAt) / 550, 1);
        if (zoom < 1) camera.position.z = distance + 1.3 * (1 - zoom) ** 3;
        model.rotation.y = Math.sin(time / 2900) * 0.16;
        controls.update();
        paint();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      resize.disconnect();
      controls.removeEventListener('change', paint);
      controls.dispose();
      controlsRef.current = null;
      cancelAnimationFrame(frame);
      scene.traverse(item => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();
          item.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [stage, genotype]);
  return <div ref={host} className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_top,#375942,#142c25_60%,#0a1a18)] sm:aspect-[2/1]">
    <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-lg bg-black/55 px-2.5 py-1.5 text-[10px] text-emerald-50">Arraste para girar · roda/pinça para zoom</div>
    <button type="button" onClick={() => controlsRef.current?.reset()} className="absolute right-3 top-3 z-10 rounded-lg border border-white/20 bg-black/55 px-2.5 py-1.5 text-[10px] text-white hover:bg-black/75">Recentrar</button>
    <div className="absolute inset-0 grid place-content-center px-6 text-center text-emerald-50">
      <span className="text-2xl font-semibold">{stage === 3 ? genotype.split('').join(' · ') : peaStages[stage].label}</span>
      <span className="mt-2 text-sm">A representação 3D usa WebGL.</span>
    </div>
    {stage === 3 && <div className="pointer-events-none absolute inset-x-[30%] bottom-4 z-10 flex justify-around font-mono text-xl font-bold text-white">
      <span className="rounded-lg bg-black/70 px-3">{genotype[0]}</span><span className="rounded-lg bg-black/70 px-3">{genotype[1]}</span>
    </div>}
  </div>;
}

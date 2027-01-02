import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function disposePbrSet(set: PbrTextureSet): void {
  set.map.dispose();
  set.normalMap.dispose();
  set.roughnessMap.dispose();
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Gera normal map em espaço tangente (base RGB 128,128,255) a partir de um campo de altura 0..1 */
function buildNormalMapFromHeight(
  heightData: Float32Array,
  width: number,
  height: number,
  strength: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const d = img.data;

  const sample = (x: number, y: number) => {
    const cx = (x + width) % width;
    const cy = (y + height) % height;
    return heightData[cy * width + cx];
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nz = 1;
      const len = Math.hypot(dx, dy, nz) || 1;
      const i = (y * width + x) * 4;
      d[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, repeatX, repeatY, false);
}

/** Gera roughness map em escala de cinza (0 = espelhado, 255 = totalmente fosco) */
function buildRoughnessTexture(
  roughData: Float32Array,
  width: number,
  height: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const d = img.data;
  for (let i = 0; i < width * height; i += 1) {
    const v = Math.max(0, Math.min(255, Math.round(roughData[i] * 255)));
    const p = i * 4;
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, repeatX, repeatY, false);
}

/** Hash determinístico simples para ruído orgânico sem cintilar entre renders */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Papelão kraft ondulado PBR (estrias reais, fita adesiva mais lisa e etiqueta impressa) */
export function createCardboardPbr(accentLabel?: string): PbrTextureSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#b98d5c';
  ctx.fillRect(0, 0, size, size);

  // Fibras finas e estrias sutis de papelão kraft
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(92,58,26,0.09)' : 'rgba(255,235,205,0.06)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let i = 0; i < 1100; i += 1) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70,42,18,0.13)' : 'rgba(240,210,170,0.11)';
    ctx.fillRect(x, y, 3, 2);
  }

  // Fita adesiva marrom brilhante no centro
  ctx.fillStyle = 'rgba(138,94,46,0.76)';
  ctx.fillRect(0, 228, size, 56);
  ctx.fillStyle = 'rgba(255,245,225,0.22)';
  ctx.fillRect(0, 232, size, 8);

  // Etiqueta branca de logística + código de barras
  ctx.fillStyle = '#f5f4ef';
  ctx.fillRect(36, 48, 210, 134);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 48, 210, 134);

  ctx.fillStyle = '#143f37';
  ctx.font = 'bold 24px ui-monospace, Consolas, monospace';
  ctx.fillText(accentLabel || 'MEDUSA SKU', 50, 82);

  ctx.fillStyle = '#181818';
  for (let x = 50; x < 230; x += 7) {
    const w = (x * 13) % 5 === 0 ? 4 : 2;
    ctx.fillRect(x, 96, w, 58);
  }

  ctx.fillStyle = '#3d2814';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('↑ ↑ FRÁGIL', 340, 468);

  // Mapas de altura e rugosidade (256x256 para manter leve no navegador/mobile)
  const ms = 256;
  const hData = new Float32Array(ms * ms);
  const rData = new Float32Array(ms * ms);
  for (let y = 0; y < ms; y += 1) {
    const flute = Math.sin((y / ms) * Math.PI * 64) * 0.28 + 0.5;
    const isTape = y >= 114 && y <= 142;
    for (let x = 0; x < ms; x += 1) {
      const idx = y * ms + x;
      const isLabel = x >= 18 && x <= 123 && y >= 24 && y <= 91;
      const fiber = (hash2(x, y) - 0.5) * 0.16;
      if (isTape) {
        // Fita adesiva: mais lisa e com leve borda de relevo
        const edge = y === 114 || y === 142 ? 0.35 : 0;
        hData[idx] = 0.72 + edge + fiber * 0.2;
        rData[idx] = 0.28 + hash2(x * 0.7, y * 0.7) * 0.06;
      } else if (isLabel) {
        hData[idx] = 0.65 + fiber * 0.15;
        rData[idx] = 0.68 + hash2(x, y) * 0.06;
      } else {
        hData[idx] = flute + fiber;
        rData[idx] = 0.86 + (hash2(x, y) - 0.5) * 0.1;
      }
    }
  }

  return {
    map: finalizeTexture(c),
    normalMap: buildNormalMapFromHeight(hData, ms, ms, 2.2),
    roughnessMap: buildRoughnessTexture(rData, ms, ms),
  };
}

/** Compatibilidade com código legado que usa apenas o mapa difuso */
export function createCardboardTexture(accentLabel?: string): THREE.CanvasTexture {
  const set = createCardboardPbr(accentLabel);
  set.normalMap.dispose();
  set.roughnessMap.dispose();
  return set.map;
}

/** Tampo de bancada industrial em madeira laminada (butcher block) PBR */
export function createWoodBenchPbr(): PbrTextureSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const tones = ['#9c6f44', '#a87a4e', '#8e633b', '#b08256', '#95693f'];
  const stripH = 32;
  for (let row = 0; row < 16; row += 1) {
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, row * stripH, size, stripH);
    ctx.fillStyle = 'rgba(42,24,10,0.24)';
    ctx.fillRect(0, row * stripH, size, 2);
    for (let g = 0; g < 22; g += 1) {
      ctx.fillStyle = g % 2 === 0 ? 'rgba(60,34,12,0.09)' : 'rgba(255,230,190,0.07)';
      ctx.fillRect((g * 31 + row * 17) % size, row * stripH + 4 + (g % 22), 72, 2);
    }
  }

  const ms = 256;
  const hData = new Float32Array(ms * ms);
  const rData = new Float32Array(ms * ms);
  for (let y = 0; y < ms; y += 1) {
    const stripPos = y % 16;
    const isSeam = stripPos === 0 || stripPos === 15;
    for (let x = 0; x < ms; x += 1) {
      const idx = y * ms + x;
      const grain = Math.sin(y * 0.9 + Math.sin(x * 0.08 + y * 0.04) * 3.0) * 0.18;
      const micro = (hash2(x, y) - 0.5) * 0.08;
      hData[idx] = isSeam ? 0.15 : 0.62 + grain + micro;
      // Madeira selada: desgaste sutil no centro da bancada, sulcos bem foscos
      rData[idx] = isSeam ? 0.92 : 0.58 + grain * 0.16 + hash2(x * 0.5, y) * 0.08;
    }
  }

  return {
    map: finalizeTexture(c, 2, 1),
    normalMap: buildNormalMapFromHeight(hData, ms, ms, 2.8, 2, 1),
    roughnessMap: buildRoughnessTexture(rData, ms, ms, 2, 1),
  };
}

export function createWoodBenchTexture(): THREE.CanvasTexture {
  const set = createWoodBenchPbr();
  set.normalMap.dispose();
  set.roughnessMap.dispose();
  return set.map;
}

/** Aço industrial escovado PBR para estrutura da bancada, rampa, carrinho e baú */
export function createBrushedMetalPbr(baseHex = '#485966'): PbrTextureSet {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.085)';
    ctx.fillRect(0, y, size, 1);
  }

  const hData = new Float32Array(size * size);
  const rData = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const streak = hash2(0, y * 1.7) * 0.28;
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      const fine = (hash2(x * 0.15, y * 2.3) - 0.5) * 0.1;
      hData[idx] = 0.5 + streak + fine;
      rData[idx] = 0.34 + streak * 0.26 + fine * 0.2;
    }
  }

  return {
    map: finalizeTexture(c, 2, 2),
    normalMap: buildNormalMapFromHeight(hData, size, size, 1.8, 2, 2),
    roughnessMap: buildRoughnessTexture(rData, size, size, 2, 2),
  };
}

export function createBrushedMetalTexture(baseHex = '#485966'): THREE.CanvasTexture {
  const set = createBrushedMetalPbr(baseHex);
  set.normalMap.dispose();
  set.roughnessMap.dispose();
  return set.map;
}

/** Colete refletivo real de operador logístico PBR (malha respirável + faixas refletivas lisas) */
export function createSafetyVestPbr(): PbrTextureSet {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#96cf2b';
  ctx.fillRect(0, 0, size, size);
  // Textura de malha respirável
  ctx.fillStyle = 'rgba(20,40,10,0.14)';
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // 2 Faixas refletivas horizontais prateadas + 2 verticais nos ombros
  ctx.fillStyle = '#e5eef2';
  ctx.fillRect(0, 148, size, 22);
  ctx.fillRect(0, 198, size, 22);
  ctx.fillRect(58, 0, 24, 150);
  ctx.fillRect(174, 0, 24, 150);
  // Zíper central escuro
  ctx.fillStyle = '#1f2930';
  ctx.fillRect(124, 0, 8, size);

  const hData = new Float32Array(size * size);
  const rData = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const isHStripe = (y >= 148 && y <= 170) || (y >= 198 && y <= 220);
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      const isVStripe = y <= 150 && ((x >= 58 && x <= 82) || (x >= 174 && x <= 198));
      const isZip = x >= 124 && x <= 132;
      if (isZip) {
        hData[idx] = 0.85;
        rData[idx] = 0.4;
      } else if (isHStripe || isVStripe) {
        hData[idx] = 0.72 + (hash2(x, y) - 0.5) * 0.04;
        rData[idx] = 0.24; // Faixa refletiva mais lisa que o tecido
      } else {
        const weave = ((x % 6 < 3 ? 1 : -1) * (y % 6 < 3 ? 1 : -1)) * 0.14;
        hData[idx] = 0.45 + weave;
        rData[idx] = 0.82 + hash2(x, y) * 0.08; // Malha bem fosca
      }
    }
  }

  return {
    map: finalizeTexture(c),
    normalMap: buildNormalMapFromHeight(hData, size, size, 2.0),
    roughnessMap: buildRoughnessTexture(rData, size, size),
  };
}

export function createSafetyVestTexture(): THREE.CanvasTexture {
  const set = createSafetyVestPbr();
  set.normalMap.dispose();
  set.roughnessMap.dispose();
  return set.map;
}

/** Tela do terminal WMS na bancada de conferência */
export function createWmsScreenTexture(mode: 'idle' | 'scanning' | 'done'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#0d1b20';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#143f37';
  ctx.fillRect(0, 0, 512, 54);
  ctx.fillStyle = '#94dfc8';
  ctx.font = 'bold 22px ui-monospace, Consolas, monospace';
  ctx.fillText('WMS MEDUSA · BANCADA PICKING', 22, 35);

  ctx.font = 'bold 20px ui-monospace, Consolas, monospace';
  if (mode === 'idle') {
    ctx.fillStyle = '#9fb4bc';
    ctx.fillText('Aguardando carrinho de separação...', 24, 118);
    ctx.fillStyle = '#627d87';
    ctx.font = '18px ui-monospace, Consolas, monospace';
    ctx.fillText('Pedido #4821 · 2 itens (Zona A + Zona B)', 24, 162);
  } else if (mode === 'scanning') {
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('LENDO CÓDIGO DE BARRAS...', 24, 108);
    ctx.fillStyle = '#94dfc8';
    ctx.fillText('[✓] SKU-A1 · Bobina Filme (Zona A)', 24, 160);
    ctx.fillStyle = '#f2cfa0';
    ctx.fillText('[⋯] SKU-B1 · Tinta UV (Zona B)', 24, 206);
  } else {
    ctx.fillStyle = '#34d399';
    ctx.fillText('PEDIDO #4821 CONFERIDO ✓', 24, 108);
    ctx.fillStyle = '#e6faf3';
    ctx.fillText('[✓] SKU-A1 · Bobina Filme (Zona A)', 24, 160);
    ctx.fillText('[✓] SKU-B1 · Tinta UV (Zona B)', 24, 202);
    ctx.fillStyle = '#94dfc8';
    ctx.fillText('CAIXA LACRADA · LIBERADA P/ DOCA', 24, 260);
  }

  return finalizeTexture(c);
}

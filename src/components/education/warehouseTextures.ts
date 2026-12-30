import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Papelão kraft ondulado realista com fita adesiva, etiqueta branca e código de barras */
export function createCardboardTexture(accentLabel?: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#b98d5c';
  ctx.fillRect(0, 0, 512, 512);

  // Fibras finas e estrias sutis de papelão kraft
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(92,58,26,0.08)' : 'rgba(255,235,205,0.05)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 900; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70,42,18,0.12)' : 'rgba(240,210,170,0.1)';
    ctx.fillRect(x, y, 3, 2);
  }

  // Fita adesiva marrom brilhante no centro
  ctx.fillStyle = 'rgba(138,94,46,0.72)';
  ctx.fillRect(0, 228, 512, 56);
  ctx.fillStyle = 'rgba(255,245,225,0.18)';
  ctx.fillRect(0, 232, 512, 8);

  // Etiqueta branca de logística + código de barras
  ctx.fillStyle = '#f5f4ef';
  ctx.fillRect(36, 48, 210, 134);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 48, 210, 134);

  ctx.fillStyle = '#143f37';
  ctx.font = 'bold 24px ui-monospace, Consolas, monospace';
  ctx.fillText(accentLabel || 'MEDUSA SKU', 50, 82);

  // Barras do código de barras
  ctx.fillStyle = '#181818';
  for (let x = 50; x < 230; x += 7) {
    const w = (x * 13) % 5 === 0 ? 4 : 2;
    ctx.fillRect(x, 96, w, 58);
  }

  // Símbolo de manuseio ("Este lado para cima")
  ctx.fillStyle = '#3d2814';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('↑ ↑ FRÁGIL', 340, 468);

  return finalizeTexture(c);
}

/** Tampo de bancada industrial em madeira laminada (butcher block) */
export function createWoodBenchTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const tones = ['#9c6f44', '#a87a4e', '#8e633b', '#b08256', '#95693f'];
  const stripH = 32;
  for (let row = 0; row < 16; row += 1) {
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, row * stripH, 512, stripH);
    ctx.fillStyle = 'rgba(42,24,10,0.22)';
    ctx.fillRect(0, row * stripH, 512, 2);
    for (let g = 0; g < 18; g += 1) {
      ctx.fillStyle = g % 2 === 0 ? 'rgba(60,34,12,0.08)' : 'rgba(255,230,190,0.06)';
      ctx.fillRect((g * 31 + row * 17) % 512, row * stripH + 6 + (g % 18), 64, 2);
    }
  }
  return finalizeTexture(c, 2, 1);
}

/** Aço industrial escovado para carrinho, rampa e interior de baú */
export function createBrushedMetalTexture(baseHex = '#485966'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 256, 1);
  }
  return finalizeTexture(c, 2, 2);
}

/** Colete refletivo real de operador logístico (tecido neon suave + faixas prateadas refletivas) */
export function createSafetyVestTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9dd82e';
  ctx.fillRect(0, 0, 256, 256);
  // Textura de malha respirável
  ctx.fillStyle = 'rgba(20,40,10,0.12)';
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // 2 Faixas refletivas horizontais prateadas + 2 verticais nos ombros
  ctx.fillStyle = '#e5eef2';
  ctx.fillRect(0, 148, 256, 22);
  ctx.fillRect(0, 198, 256, 22);
  ctx.fillRect(58, 0, 24, 150);
  ctx.fillRect(174, 0, 24, 150);
  // Zíper central escuro
  ctx.fillStyle = '#1f2930';
  ctx.fillRect(125, 0, 6, 256);
  return finalizeTexture(c);
}

/** Tela do terminal WMS na bancada de conferência */
export function createWmsScreenTexture(mode: 'idle' | 'scanning' | 'done'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#0d1b20';
  ctx.fillRect(0, 0, 512, 320);

  // Cabeçalho WMS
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

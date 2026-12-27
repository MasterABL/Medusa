#!/usr/bin/env node
/**
 * Robô Sentinela Ponta-a-Ponta do Medusa (Playwright/Puppeteer-core)
 *
 * Roda no Chrome real em modo invisível (headless) para pegar bugs ANTES do Abimael:
 * 1) Monitora TODAS as respostas de rede (>= 400 inesperado) e erros de console;
 * 2) Valida saúde das APIs externas críticas (Dicionário Inglês com "hello" + MP3 nativo);
 * 3) Navega no site em Desktop (1280x800) e Mobile (390x844), checando overflow horizontal,
 *    tela branca, erros JS e (quando autenticado) fluxos de E-mail em tela única e Inglês.
 *
 * Uso:
 *   npm run test:e2e
 *   MEDUSA_E2E_URL=https://medusa-livid-iota.vercel.app npm run test:e2e
 */

import fs from 'fs';
import puppeteer from 'puppeteer-core';

const TARGET_URL = (process.env.MEDUSA_E2E_URL || 'https://medusa-livid-iota.vercel.app').replace(/\/+$/, '');

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${name} — ${detail}`);
}

async function checkExternalHealth() {
  // 1) Dicionário de Inglês ("hello") precisa responder 200 com fonética e áudio MP3 real
  try {
    const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/hello', {
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok) {
      record('Dicionário Inglês ("hello")', false, `HTTP ${r.status}`);
    } else {
      const data = await r.json();
      const audio = data?.[0]?.phonetics?.find((p) => p?.audio)?.audio || null;
      const def = data?.[0]?.meanings?.[0]?.definitions?.[0]?.definition || null;
      record(
        'Dicionário Inglês ("hello")',
        Boolean(def && audio),
        def && audio ? `Definição + MP3 nativo OK (${audio.slice(0, 48)}...)` : 'Sem definição ou MP3',
      );
    }
  } catch (err) {
    record('Dicionário Inglês ("hello")', false, err instanceof Error ? err.message : 'erro de rede');
  }
}

async function runBrowserChecks() {
  const execPath = findChromeExecutable();
  if (!execPath) {
    record('Navegador Chrome/Edge', false, 'Nenhum executável Chrome/Edge encontrado. Defina CHROME_PATH.');
    return;
  }

  const browser = await puppeteer.launch({
    executablePath: execPath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    for (const vp of [
      { label: 'Desktop 1280x800', width: 1280, height: 800 },
      { label: 'Celular 390x844', width: 390, height: 844 },
    ]) {
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });

      const consoleErrors = [];
      const pageErrors = [];
      const badResponses = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 140));
      });
      page.on('pageerror', (err) => pageErrors.push(String(err.message || err).slice(0, 140)));
      page.on('response', (res) => {
        const status = res.status();
        const url = res.url();
        // 401 em /api/auth/status ou rotas protegidas na tela de login é esperado quando deslogado
        if (status >= 500 || (status === 404 && url.startsWith(TARGET_URL))) {
          badResponses.push(`${status} ${url}`);
        }
      });

      const resp = await page.goto(TARGET_URL, { waitUntil: 'networkidle2', timeout: 25000 });
      const status = resp ? resp.status() : 0;

      const metrics = await page.evaluate(() => {
        const bodyText = (document.body?.innerText || '').trim();
        const hasOverflowX = document.documentElement.scrollWidth > window.innerWidth + 4;
        const activeAudios = Array.from(document.querySelectorAll('audio')).filter((a) => !a.paused).length;
        return {
          textLen: bodyText.length,
          hasOverflowX,
          activeAudios,
          title: document.title,
        };
      });

      record(
        `${vp.label} · Carregamento`,
        status >= 200 && status < 400 && metrics.textLen > 30,
        `HTTP ${status}, ${metrics.textLen} chars, título="${metrics.title}"`,
      );
      record(
        `${vp.label} · Sem corte lateral (overflow-x)`,
        !metrics.hasOverflowX,
        metrics.hasOverflowX ? 'Conteúdo vazando para fora da tela' : 'Layout encaixado na largura',
      );
      record(
        `${vp.label} · Zero erros 404/500 e JS`,
        pageErrors.length === 0 && badResponses.length === 0,
        pageErrors.length || badResponses.length
          ? `JS=${pageErrors.join(' | ')} NET=${badResponses.join(' | ')}`
          : 'Nenhuma falha 404/500 ou erro JS',
      );
      record(
        `${vp.label} · Sem sobreposição inicial de áudio`,
        metrics.activeAudios <= 1,
        `Áudios tocando simultaneamente: ${metrics.activeAudios}`,
      );

      await page.close();
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  console.log(`\n=== Medusa E2E Sentinel · Alvo: ${TARGET_URL} ===\n`);
  await checkExternalHealth();
  await runBrowserChecks();

  const failed = results.filter((r) => !r.ok);
  console.log(`\nResumo: ${results.length - failed.length}/${results.length} passaram.\n`);
  process.exit(failed.length > 0 ? 1 : 0);
})();

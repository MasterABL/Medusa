import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { signOwnerSessionToken, DEV_COOKIE_NAME } from '../src/lib/security/ownerSession.ts';

// Isolated browser checks only. No real integrations, account data or writes.
const base = process.env.MEDUSA_ORBITA_URL || 'http://127.0.0.1:3219';
assert.equal(new URL(base).hostname, '127.0.0.1');
const { token } = await signOwnerSessionToken(1);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const emails = [
  { message_id: 'qa-urgent', from_header: 'TOPPAN QA', subject: 'Prazo urgente para documento', snippet: 'Resumo sintético para verificar a linha compacta.', received_at: '2026-12-28T14:00:00Z' },
  { message_id: 'qa-fiscal', from_header: 'Fiscal QA', subject: 'Nota Fiscal Eletrônica NF-e', snippet: 'Documento fiscal de teste sem dados reais.', received_at: '2026-12-28T14:00:00Z' },
];
const routes = ['hoje', 'agenda', 'educacao', 'financas', 'corpo', 'guardian', 'espiritual', 'email', 'progresso'];
const results: Array<object> = [];
const errors: string[] = [];
await mkdir('orbita-evidence', { recursive: true });
try {
  for (const [width, height] of [[1280,800],[768,1024],[390,844]]) {
    const page = await browser.newPage();
    await page.setViewport({width, height});
    await page.setBypassServiceWorker(true);
    await page.setCookie({ name: DEV_COOKIE_NAME, value: token, url: base, httpOnly: true });
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== base) { void req.abort(); return; }
      if (!url.pathname.startsWith('/api/')) { void req.continue(); return; }
      const data = url.pathname === '/api/google/sync' ? { ok: true, connected: true, emails, events: [], lastSyncAt: '2026-12-28T14:00:00Z' } : { ok: false, error: 'QA: serviço indisponível' };
      void req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });
    page.on('pageerror', (error) => { errors.push(width + ': ' + String(error)); });
    page.on('console', (msg) => { if (msg.type() === 'error' && /hydration|Minified React error #(?:425|418|423)|AbortError/i.test(msg.text())) errors.push(width + ': ' + msg.text()); });
    for (const domain of routes) {
      try {
        await page.goto(base + '/#' + domain, {waitUntil:'domcontentloaded'});
        await page.waitForSelector('[data-identity="orbita"] [data-domain="' + domain + '"] main', {timeout: 15000});
        await page.evaluate(() => document.fonts.ready);
        // Wait for the visible shared-element and scroll animations to settle.
        await new Promise(resolve => setTimeout(resolve, 550));
        const measure = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, stageWidth: document.querySelector('.motion-stage')?.getBoundingClientRect().width, identity: document.querySelector('[data-identity]')?.getAttribute('data-identity') }));
        assert(measure.documentWidth <= width + 1, 'page overflow');
        if (domain === 'hoje') {
          const selector = width < 768 ? '#mobile-island-wrapper .motion-island-trigger' : '.motion-island-desktop .motion-island-trigger';
          await page.waitForSelector(selector, {visible:true});
          await page.click(selector);
          await page.waitForFunction(sel => document.querySelector(sel)?.getAttribute('aria-expanded') === 'true', {}, selector);
          await page.keyboard.press('Escape');
          await page.waitForFunction(sel => document.querySelector(sel)?.getAttribute('aria-expanded') === 'false', {}, selector);
          assert(await page.$eval('main', node => node.textContent?.includes('Tarefas indisponíveis')));
        }
        if (domain === 'email') {
          await page.waitForSelector('.orbita-email-row', {timeout: 10000});
          assert.equal(await page.$$eval('.orbita-email-priorities button', nodes => nodes.length), 4);
          assert.equal(await page.evaluate(() => document.body.innerText.includes('Importação manual')), false);
          assert.equal(await page.$$eval('#context-panel span', nodes => nodes.some(n => n.textContent?.trim() === 'Notas Fiscais')), false);
          assert.equal(await page.$eval('.orbita-email-row', node => (node as HTMLDetailsElement).open), false);
          await page.click('.orbita-email-summary');
          assert.equal(await page.$eval('.orbita-email-row', node => (node as HTMLDetailsElement).open), true);
          assert(await page.$eval('.orbita-email-row .orbita-email-detail', node => node.getBoundingClientRect().height > 0));
          await page.click('.orbita-email-summary');
        }
        if (domain === 'espiritual') assert.equal(await page.$$eval('main header button', nodes => nodes.some(n => n.textContent?.includes('Gratidão'))), false);
        await page.evaluate(() => window.scrollTo({top:0, behavior:'instant'}));
        await new Promise(resolve => setTimeout(resolve, 400));
        await page.screenshot({path: 'orbita-evidence/' + width + '-' + domain + '.png'});
        results.push({width, domain, ok:true, measure});
      } catch (e) { results.push({width, domain, ok:false, error:String(e)}); }
    }
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    const anim = await page.$eval('.motion-stage', node => getComputedStyle(node).animationName);
    assert.equal(anim, 'none');
    await page.close();
  }
} finally {
  await browser.close();
  await writeFile('orbita-evidence/report.json', JSON.stringify({results, errors}, null, 2));
  console.log(JSON.stringify({results, errors}));
}
assert.equal(results.filter(r => (r as {ok:boolean}).ok).length, routes.length * 3);
assert.deepEqual(errors, []);

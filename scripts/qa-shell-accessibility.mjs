import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

// Execute against a local server using an ephemeral, synthetic owner session.
const url = new URL(process.env.MEDUSA_QA_URL || 'http://127.0.0.1:3100');
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname), 'QA requires a local server');
assert.ok(process.env.MEDUSA_QA_SESSION, 'Provide a synthetic local session');
assert.ok(process.env.CHROME_PATH, 'Provide the Chrome or Edge executable path');

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true });
try {
  for (const width of [1280, 820, 390]) {
    const page = await browser.newPage();
    try {
      page.setDefaultTimeout(180000);
      page.setDefaultNavigationTimeout(240000);
      await page.setViewport({ width, height: 850 });
      await page.setCookie({ name: 'medusa_session_dev', value: process.env.MEDUSA_QA_SESSION, url: url.origin });
      await page.goto(url.href, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => { localStorage.setItem('medusa-shell-mode', 'foco'); });
      for (const motion of ['no-preference', 'reduce']) {
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.orbita-skip-content');
        await page.waitForSelector('#btn-focus-drawer-trigger');
        const hidden = await page.$eval('.orbita-skip-content', (element) => getComputedStyle(element).clipPath !== 'none');
        assert.ok(hidden, `Skip link is hidden before focus (${motion})`);
        await page.keyboard.press('Tab');
        const focused = await page.$eval('.orbita-skip-content', (element, preference) => {
          const style = getComputedStyle(element);
          return element.matches(':focus-visible') && style.clipPath === 'none'
            && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
            && matchMedia(`(prefers-reduced-motion: ${preference})`).matches
            && (preference !== 'reduce' || (style.animationName === 'none' && !style.transitionProperty.includes('transform')));
        }, motion);
        assert.ok(focused, `Skip link is visible on keyboard focus (${motion})`);
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.activeElement?.id === 'conteudo-medusa');
      }
      await page.evaluate(() => { localStorage.setItem('medusa-shell-mode', 'foco'); });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#btn-focus-drawer-trigger');
      await page.click('#btn-focus-drawer-trigger');
      await page.waitForFunction(() => document.querySelector('#focus-drawer')?.matches(':modal'));
      for (let i = 0; i < 15; i++) {
        await page.keyboard.press('Tab');
        assert.ok(await page.evaluate(() => document.querySelector('#focus-drawer')?.contains(document.activeElement) || document.activeElement === document.body), 'Drawer retains keyboard focus');
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#focus-drawer')?.matches(':modal'));
      if (width === 390) {
        await page.click('[aria-label="Alternar Painel de Contexto"]');
        await page.waitForFunction(() => document.querySelector('#context-panel-mobile-sheet')?.matches(':modal'));
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('#context-panel-mobile-sheet')?.matches(':modal'));
      } else {
        assert.ok(await page.evaluate(() => document.querySelector('#context-panel')?.inert), 'Closed panel is inert');
        await page.click('[aria-label="Alternar Painel de Contexto"]');
        await page.waitForFunction(() => !document.querySelector('#context-panel')?.inert);
        await page.click('[aria-label="Alternar Painel de Contexto"]');
        await page.waitForFunction(() => document.querySelector('#context-panel')?.inert);
      }
      console.log(`PASS shell accessibility ${width}px`);
    } finally { await page.close(); }
  }
} finally { await browser.close(); }

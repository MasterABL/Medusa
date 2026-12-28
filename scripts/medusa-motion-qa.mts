import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { signOwnerSessionToken, DEV_COOKIE_NAME } from '../src/lib/security/ownerSession.ts';

const evidence = 'motion-evidence';
const scenarios = [
  { name: 'notebook', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];
const base = process.env.MEDUSA_QA_BASE;
const candidate = process.env.MEDUSA_QA_MOTION;
const playwrightPath = process.env.MEDUSA_QA_PLAYWRIGHT;
assert(base && candidate && playwrightPath, 'Informe os dois servidores de teste locais e o caminho do Playwright.');
for (const origin of [base, candidate]) {
  assert.equal(new URL(origin).hostname, '127.0.0.1', 'A gravação exige servidor de teste local.');
}

const { chromium } = await import(pathToFileURL(playwrightPath).href);
const { token } = await signOwnerSessionToken(1);
const browser = await chromium.launch();
const results = [];
await mkdir(evidence, { recursive: true });

function installObservers() {
  const state = { longTasks: [] as number[], shifts: [] as number[], events: [] as number[] };
  Object.assign(window, { medusaMotionMetrics: state });
  for (const type of ['longtask', 'layout-shift', 'event']) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
    new PerformanceObserver((list) => {
      for (const item of list.getEntries()) {
        if (type === 'longtask') state.longTasks.push(item.duration);
        if (type === 'event' && (item as PerformanceEventTiming).interactionId) state.events.push(item.duration);
        if (type === 'layout-shift') {
          const shift = item as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) state.shifts.push(shift.value);
        }
      }
    }).observe({ type, buffered: true, durationThreshold: 16 });
  }
}

async function capture(origin: string, stage: 'antes' | 'depois', screen: typeof scenarios[number]) {
  const label = `${stage}-${screen.name}`;
  const context = await browser.newContext({
    viewport: { width: screen.width, height: screen.height },
    isMobile: screen.name === 'mobile',
    hasTouch: screen.name === 'mobile',
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    ...(['desktop', 'mobile'].includes(screen.name)
      ? { recordVideo: { dir: `${evidence}/videos`, size: screen.name === 'mobile' ? { width: 390, height: 844 } : { width: 1080, height: 675 } } }
      : {}),
  });
  await context.route((url: URL) => url.origin !== origin, (route: any) => route.abort());
  await context.addCookies([{ name: DEV_COOKIE_NAME, value: token, url: origin, httpOnly: true, sameSite: 'Lax' }]);
  await context.addInitScript(installObservers);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const trace = screen.name === 'desktop';
  // A gravação de rede e screenshots usa dados isolados gerados nesta execução.
  if (trace) await context.tracing.start({ screenshots: true, snapshots: false, sources: false });
  const errors: string[] = [];
  page.on('pageerror', (error: Error) => errors.push(error.message));
  page.on('console', (message: any) => {
    if (message.type() === 'error' && /hydration|AbortError|Minified React error/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (screen.name === 'mobile') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  try {
    await page.goto(`${origin}/#hoje`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-domain="hoje"] main').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${evidence}/${label}-hoje.png` });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: largura de Hoje`);
    const dock = page.getByRole('navigation', { name: 'Atalhos' });
    const openArea = async (id: string, name: string) => {
      if (screen.name === 'mobile') await dock.getByRole('button', { name, exact: true }).click();
      else await page.locator(`#nav-item-${id}`).filter({ visible: true }).click();
    };

    const frames = page.evaluate(async () => {
      const intervals: number[] = [];
      let previous = performance.now();
      const start = previous;
      await new Promise<void>((resolve) => {
        function sample(now: number) {
          if (now < previous) return requestAnimationFrame(sample);
          intervals.push(now - previous);
          previous = now;
          if (now - start >= 1800) resolve();
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      return intervals;
    }).catch((error: Error) => error);
    await openArea('agenda', 'Agenda');
    await page.locator('[data-domain="agenda"]').waitFor();
    for (const id of ['dia', 'mes', 'semana']) await page.locator(`#btn-view-${id}`).click();
    await openArea('hoje', 'Hoje');
    await openArea('agenda', 'Agenda');
    await page.locator('#btn-view-semana').waitFor();
    await page.screenshot({ path: `${evidence}/${label}-agenda.png` });

    const sampled = await frames;
    if (sampled instanceof Error) throw sampled;
    const intervals: number[] = sampled;
    const ordered = [...intervals].sort((a, b) => a - b);
    const perf = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }: { name: string; value: number }) => [name, value]));
    const observed = await page.evaluate(() => (window as typeof window & { medusaMotionMetrics: object }).medusaMotionMetrics);
    results.push({
      label,
      frames: intervals.length,
      meanFrameMs: intervals.reduce((total, value) => total + value, 0) / intervals.length,
      p95FrameMs: ordered[Math.floor(ordered.length * .95)],
      framesAbove33ms: intervals.filter((value) => value > 33.4).length,
      layoutCount: perf.LayoutCount,
      recalcStyleCount: perf.RecalcStyleCount,
      taskDurationSeconds: perf.TaskDuration,
      jsHeapUsedBytes: perf.JSHeapUsedSize,
      observed,
      errors,
    });

    if (stage === 'depois') {
      await page.locator('#btn-quick-command').click();
      await page.getByRole('dialog', { name: 'Central de Comandos' }).waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'command-input');
      await page.keyboard.press('Escape');
      await page.getByRole('dialog', { name: 'Central de Comandos' }).waitFor({ state: 'hidden' });

      const island = page.getByRole('button', { name: /^Island:/ });
      await island.focus();
      await page.keyboard.press('Enter');
      assert.equal(await island.getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Escape');
      assert.equal(await island.getAttribute('aria-expanded'), 'false');
      await context.setOffline(true);
      await page.getByRole('button', { name: 'Island: Sem conexão' }).waitFor();
      await context.setOffline(false);
      await page.goto(`${origin}/dev/motion`, { waitUntil: 'domcontentloaded' });
      await page.locator('main.motion-lab[data-ready="true"]').waitFor();
      await page.getByRole('button', { name: 'Executar demonstração de carregamento' }).click();
      await page.getByRole('button', { name: 'Island: Processamento' }).waitFor();
      await page.getByRole('button', { name: 'Falha', exact: true }).click();
      await page.getByRole('button', { name: 'Island: Falha' }).waitFor();
      await page.getByRole('button', { name: 'Estudo', exact: true }).first().click();
      await page.getByRole('button', { name: 'Abrir painel inferior' }).click();
      await page.getByRole('dialog').waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.locator('main.motion-lab[data-still="true"]').waitFor();
      assert(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
      await page.setViewportSize({ width: 390, height: 844 });
      await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.25 });
      await page.screenshot({ path: `${evidence}/${label}-lab.png` });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: largura do laboratório`);
    }
    assert.deepEqual(errors, [], `${label}: erros do cliente`);
  } finally {
    if (trace) await context.tracing.stop({ path: `${evidence}/${label}-trace.zip` });
    const video = page.video();
    await context.close();
    if (video) await video.saveAs(`${evidence}/${label}.webm`).then(() => video.delete());
  }
}

const failures: { scenario: string; detail: string }[] = [];
try {
  for (const scenario of scenarios) {
    for (const [origin, stage] of [[base, 'antes'], [candidate, 'depois']] as const) {
      try {
        await capture(origin, stage, scenario);
      } catch (error) {
        failures.push({ scenario: `${stage}-${scenario.name}`, detail: String(error) });
      }
    }
  }
} finally {
  await browser.close();
  const report = { samples: results, failures };
  await writeFile(`${evidence}/metricas.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}
assert.equal(failures.length, 0, 'Os cenários com falha estão em motion-evidence/metricas.json.');

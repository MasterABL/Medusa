import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { signOwnerSessionToken, DEV_COOKIE_NAME } from '../src/lib/security/ownerSession.ts';

const base = process.env.MEDUSA_STABILIZATION_URL!;
const playwrightPath = process.env.MEDUSA_QA_PLAYWRIGHT!;
assert(base && playwrightPath, 'missing local test app or Playwright module');
assert.equal(new URL(base).hostname, '127.0.0.1', 'tests require the local app');
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const { token } = await signOwnerSessionToken(1);
const browser = await chromium.launch();
const evidence = 'stabilization-evidence';
await mkdir(evidence, { recursive: true });
const failures: string[] = [];
const reports: unknown[] = [];

for (const screen of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  const context = await browser.newContext({ viewport: { width: screen.width, height: screen.height }, isMobile: screen.name === 'mobile', hasTouch: screen.name === 'mobile', recordVideo: { dir: evidence, size: screen } });
  await context.addCookies([{ name: DEV_COOKIE_NAME, value: token, url: base, httpOnly: true, sameSite: 'Lax' }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && /hydration|Minified React error #(?:425|418|423)|AbortError/i.test(message.text())) errors.push(message.text()); });
  try {
    await page.goto(base + '/#agenda', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
      const today = parts.year + '-' + parts.month + '-' + parts.day;
      const items = ['Aula âncora', 'Foco âncora', 'Prazo âncora', 'Revisão âncora'].map((title, i) => ({ id: 'stabilization-' + i, title, kind: 'event', domain: 'education', categoryId: 'cat-education', colorId: 'teal', date: today, startTime: '09:' + String(i * 10).padStart(2, '0'), endTime: '09:' + String(i * 10 + 5).padStart(2, '0'), durationMinutes: 5, allDay: false, status: i === 3 ? 'completed' : 'scheduled', source: { sourceType: 'task', sourceId: 'qa-' + i, sourceLabel: 'QA local' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
      localStorage.setItem('medusa-agenda-items', JSON.stringify(items));
      localStorage.setItem('medusa-agenda-view-mode-v3', 'mes');
      localStorage.setItem('medusa_education_track', 'faculdade');
      localStorage.setItem('medusa_last_opened_lesson_v1', JSON.stringify({ track: 'faculdade', moduleId: 'fac-mod-3', discipline: 'Gestão', topic: 'Fundamentos', viewMode: 'resumo' }));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Mostrar 2 mais compromissos/ }).waitFor();
    await page.getByRole('button', { name: /Mostrar 2 mais compromissos/ }).click();
    await page.getByRole('button', { name: 'Prazo âncora' }).waitFor();
    await page.locator('[data-status="completed"]').first().waitFor();
    await page.screenshot({ path: evidence + '/' + screen.name + '-month-expanded.png' });

    // Rapid view changes and mobile detail panel focus/scroll.
    await page.locator('#btn-view-semana').click();
    await page.locator('#btn-view-mes').click();
    await page.locator('#btn-view-semana').click();
    await page.locator('#btn-view-mes').click();
    const overflow = page.getByRole('button', { name: /Mostrar 2 mais compromissos/ });
    await overflow.waitFor();
    await overflow.click();
    const event = page.getByRole('button', { name: /Aula âncora/ }).first();
    await event.waitFor();
    await event.focus();
    await page.keyboard.press('Enter');
    if (screen.name === 'mobile') {
      const detail = page.getByRole('region', { name: /^Detalhes de/ });
      await detail.waitFor();
      await page.waitForFunction(() => (document.activeElement as HTMLElement)?.getAttribute('aria-label')?.startsWith('Detalhes de') === true);
      assert(await detail.evaluate((node) => node.getBoundingClientRect().top >= -1 && node.getBoundingClientRect().top < innerHeight));
    }

    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
    await page.screenshot({ path: evidence + '/' + screen.name + '-reduced-motion.png' });
    assert.deepEqual(errors, [], screen.name + ' client errors after reload/navigation');
    reports.push({ screen: screen.name, consoleErrors: errors, viewport: screen.width + 'x' + screen.height });
  } catch (error) {
    failures.push(screen.name + ': ' + String(error));
  } finally {
    const video = page.video();
    await context.close();
    if (video) await video.saveAs(evidence + '/' + screen.name + '.webm').then(() => video.delete());
  }
}
await browser.close();
await writeFile(evidence + '/report.json', JSON.stringify({ reports, failures }, null, 2));
console.log(JSON.stringify({ reports, failures }));
assert.deepEqual(failures, []);

import { randomBytes, createHmac } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Isolated local QA. No production credentials are passed to the server.
const secret = randomBytes(32).toString('hex');
const env = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'COMSPEC'].filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
Object.assign(env, { MEDUSA_SESSION_SECRET: secret, NEXT_TELEMETRY_DISABLED: '1' });
const port = process.env.MEDUSA_QA_PORT || '3191';
const url = `http://127.0.0.1:${port}`;
const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
const server = spawn(process.execPath, [next, 'dev', '-H', '127.0.0.1', '-p', port], { env, stdio: 'inherit', windowsHide: true });
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error('Local server exited');
    try { if ((await fetch(`${url}/login`)).ok) { ready = true; break; } } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!ready) throw new Error('Local server did not start');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ sid: 'synthetic-qa', ver: 1, iat: now, exp: now + 3600 })).toString('base64url');
  const session = `${payload}.${createHmac('sha256', secret).update(payload).digest('base64url')}`;
  const test = spawn(process.execPath, [fileURLToPath(new URL('./qa-shell-accessibility.mjs', import.meta.url))], {
    env: { ...env, CHROME_PATH: process.env.CHROME_PATH, MEDUSA_QA_URL: url, MEDUSA_QA_SESSION: session },
    stdio: 'inherit', windowsHide: true,
  });
  const code = await new Promise((resolve, reject) => { test.on('exit', resolve); test.on('error', reject); });
  if (code !== 0) process.exitCode = 1;
} finally {
  if (server.exitCode === null && server.pid) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { windowsHide: true });
    else server.kill();
  }
}

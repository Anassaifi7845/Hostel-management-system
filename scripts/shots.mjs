#!/usr/bin/env node
/**
 * Headless screenshot helper used to verify layout at multiple widths.
 * Talks to a Chrome/Edge instance started with --remote-debugging-port=9222.
 *
 *   node scripts/shots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const CDP = process.env.CDP_HTTP || 'http://127.0.0.1:9222';
const ORIGIN = process.env.APP_ORIGIN || 'http://localhost:5174';
const OUT_DIR = path.join(process.cwd(), 'screenshots');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Session {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
        return;
      }
      for (const handler of this.handlers.get(message.method) ?? []) handler(message.params);
    };
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, handler) {
    this.handlers.set(method, [...(this.handlers.get(method) ?? []), handler]);
  }

  off(method, handler) {
    this.handlers.set(
      method,
      (this.handlers.get(method) ?? []).filter((entry) => entry !== handler),
    );
  }

  once(method, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.off(method, handler);
        reject(new Error(`Timed out waiting for ${method}`));
      }, timeout);
      const handler = (params) => {
        clearTimeout(timer);
        this.off(method, handler);
        resolve(params);
      };
      this.on(method, handler);
    });
  }
}

const connect = () =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket(process.env.CDP_WS);
    ws.onopen = () => resolve(new Session(ws));
    ws.onerror = (error) => reject(error);
  });

async function goto(session, url) {
  const loaded = session.once('Page.loadEventFired').catch(() => null);
  await session.send('Page.navigate', { url });
  await loaded;
  await sleep(500);
}

async function capture(session, { name, url, width, height, full = false, token }) {
  await session.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 500,
  });

  await goto(session, `${ORIGIN}/`);
  await session.send('Runtime.evaluate', {
    expression: token
      ? `localStorage.setItem('lpu-hostel-care-token', ${JSON.stringify(token)})`
      : `localStorage.removeItem('lpu-hostel-care-token')`,
  });

  await goto(session, url);
  await sleep(900);

  let clip = { x: 0, y: 0, width, height, scale: 1 };
  if (full) {
    const metrics = await session.send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize ?? metrics.contentSize;
    clip = {
      x: 0,
      y: 0,
      width: Math.ceil(size.width),
      height: Math.min(Math.ceil(size.height), 7000),
      scale: 1,
    };
  }

  const { data } = await session.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: full,
    clip,
  });
  fs.writeFileSync(path.join(OUT_DIR, `${name}.png`), Buffer.from(data, 'base64'));

  const scroll = await session.send('Runtime.evaluate', {
    expression:
      'JSON.stringify({scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, scrollH: document.documentElement.scrollHeight})',
    returnByValue: true,
  });
  console.log(`  saved ${name}.png`, scroll.result.value ?? '');
}

async function login(email) {
  const response = await fetch(`${ORIGIN}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'demo1234' }),
  });
  if (!response.ok) throw new Error(`login failed for ${email}`);
  return (await response.json()).token;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const targets = await (await fetch(`${CDP}/json/list`)).json();
  const page = targets.find((target) => target.type === 'page');
  if (!page) throw new Error('No page target found in the browser');

  process.env.CDP_WS = page.webSocketDebuggerUrl;
  const session = await connect();

  await session.send('Page.enable');
  await session.send('Runtime.enable');
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  const samples = await (await fetch(`${ORIGIN}/api/track/samples`)).json();
  const sampleId = samples.ids?.[0] ?? 'HC-2026-0004';

  const [student, warden, technician] = await Promise.all([
    login('aisha.verma@lpu.in'),
    login('meera.nair@lpu.in'),
    login('rajesh.kumar@lpu.in'),
  ]);

  const shots = [
    { name: '01-home-desktop', url: `${ORIGIN}/`, width: 1440, height: 1000, full: true },
    { name: '02-how-desktop', url: `${ORIGIN}/how-it-works`, width: 1440, height: 1000, full: true },
    { name: '03-track-desktop', url: `${ORIGIN}/track/${sampleId}`, width: 1440, height: 1000, full: true },
    { name: '04-login-desktop', url: `${ORIGIN}/login`, width: 1440, height: 1000 },
    { name: '05-report-desktop', url: `${ORIGIN}/report`, width: 1440, height: 1100, token: student },
    { name: '06-dashboard-student', url: `${ORIGIN}/dashboard`, width: 1440, height: 1000, full: true, token: student },
    { name: '07-dashboard-warden', url: `${ORIGIN}/dashboard`, width: 1440, height: 1000, full: true, token: warden },
    { name: '08-detail-warden', url: `${ORIGIN}/dashboard/complaints/HC-2026-0004`, width: 1440, height: 1000, full: true, token: warden },
    { name: '09-dashboard-tech', url: `${ORIGIN}/dashboard`, width: 1440, height: 1000, full: true, token: technician },
    { name: '10-home-mobile', url: `${ORIGIN}/`, width: 390, height: 844 },
    { name: '11-dashboard-mobile', url: `${ORIGIN}/dashboard`, width: 390, height: 844, full: true, token: student },
    { name: '12-report-mobile', url: `${ORIGIN}/report`, width: 390, height: 844, token: student },
    { name: '13-tablet-dashboard', url: `${ORIGIN}/dashboard`, width: 768, height: 1024, full: true, token: warden },
    { name: '14-small-mobile-home', url: `${ORIGIN}/`, width: 360, height: 640 },
  ];

  for (const shot of shots) {
    try {
      await capture(session, shot);
    } catch (error) {
      console.error(`  failed ${shot.name}:`, error.message);
    }
  }

  console.log('\nScreenshots written to ./screenshots');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

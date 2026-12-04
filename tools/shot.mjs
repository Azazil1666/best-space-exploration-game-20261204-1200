// Development helper (not part of the entry): drive headless Chrome over CDP to open a page, wait
// for window.__shotReady, and save a full-window PNG screenshot. No npm dependencies — Node's
// built-in fetch and WebSocket do the work.

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const url = process.argv[2];
const out = process.argv[3];
const size = (process.argv[4] ?? '1280x720').split('x').map(Number);
const port = 9300 + Math.floor(Math.random() * 200);
const profile = new URL('../.tmp/chrome', import.meta.url).pathname;

mkdirSync(profile, { recursive: true });
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--mute-audio',
    '--force-device-scale-factor=1',
    `--window-size=${size[0]},${size[1]}`,
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function targets() {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  return response.json();
}

let page = null;
for (let attempt = 0; attempt < 80 && !page; attempt += 1) {
  try {
    const list = await targets();
    page = list.find((entry) => entry.type === 'page') ?? null;
  } catch {
    await delay(120);
  }
}
if (!page) {
  chrome.kill();
  throw new Error('chrome did not start');
}

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let nextId = 1;
const pending = new Map();
const errors = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    errors.push(details.exception?.description ?? details.text);
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
  }
});
function send(method, params = {}) {
  const id = nextId;
  nextId += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: size[0],
  height: size[1],
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url });

let ready = false;
for (let attempt = 0; attempt < 120 && !ready; attempt += 1) {
  try {
    const result = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    ready = result.result.value === true;
  } catch {
    // page still navigating
  }
  if (!ready) await delay(100);
}
await delay(250);

const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync(out, Buffer.from(shot.data, 'base64'));
const sizeCheck = await send('Runtime.evaluate', {
  expression: 'JSON.stringify({w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ready: window.__shotReady === true})',
  returnByValue: true,
});
console.log(sizeCheck.result.value);
if (errors.length > 0) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  socket.close();
  chrome.kill();
  process.exitCode = 1;
} else {
  console.log(`saved ${out}`);
}
socket.close();
chrome.kill();

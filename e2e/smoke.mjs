import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const origin = 'http://127.0.0.1:5173';
const server = spawn('npm', ['run', 'dev', '--workspace', 'apps/client', '--', '--host', '127.0.0.1'], { stdio: 'ignore' });
let browser;

async function waitForServer() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(origin);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error('Vite dev server did not start within 30 seconds');
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://bridge.playgama.com/**', route => route.abort());
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  const canvas = page.locator('canvas').first();
  await canvas.waitFor({ timeout: 20000 });
  await page.waitForTimeout(400);
  const bounds = await canvas.boundingBox();
  assert.ok(bounds && bounds.width > 0 && bounds.height > 0, 'Phaser canvas must be visible');

  const click = async (x, y) => {
    await page.mouse.click(bounds.x + x, bounds.y + y);
    await page.waitForTimeout(120);
  };

  await click(182, 109); // Merge
  await click(84, 313);  // first item
  await click(220, 313); // merge the matching item
  await click(298, 109); // Laboratory
  await click(414, 109); // Collection
  await click(172, 761); // next collection page
  await click(66, 151);  // Squad
  await click(182, 151); // Shop
  await click(298, 151); // Quests
  await click(66, 109);  // Battle
  await click(88, 524);  // normal PvE battle
  await page.waitForTimeout(350);
  await click(425, 35);  // switch to English
  await click(425, 35);  // switch back to Russian

  assert.deepEqual(pageErrors, [], 'No uncaught browser errors should occur while navigating and playing');
  console.log('Browser smoke passed: Phaser canvas, Merge interaction, all main screens, PvE battle and RU/EN switch.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}

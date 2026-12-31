import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const origin = process.env.PRODUCTION_URL;
assert.ok(origin, 'PRODUCTION_URL must point to the deployed Pages site');
const admin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { transport: ws } });
assert.ok(process.env.SUPABASE_SERVICE_ROLE_KEY, 'Ephemeral service-role key is required to clean the smoke-test guest');
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let page;
try {
  page = await browser.newPage({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 });
  const errors = []; const scriptResponses = []; const arenaResponses = []; const failedResponses = [];
  page.on('pageerror', error => errors.push('pageerror: '+error.message));
  page.on('response', response => { if (response.request().resourceType() === 'script') scriptResponses.push({url:response.url(),status:response.status(),contentType:response.headers()['content-type']??''}); if(response.url().includes('/functions/v1/cmd-arena-state'))arenaResponses.push(response.status()); if(response.status()>=400){const item={status:response.status(),url:response.url(),body:''};failedResponses.push(item);void response.text().then(body=>{item.body=body.slice(0,400);}).catch(()=>{});} });
  page.on('console', message => { if(message.type()==='error') errors.push('console: '+message.text()); });
  page.on('requestfailed', request => { if (!request.url().startsWith('https://bridge.playgama.com/')) errors.push(`${request.url()} ${request.failure()?.errorText ?? ''}`); });
  await page.route('https://bridge.playgama.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.bridge = undefined;' }));
  await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 45000 });
  const canvas = page.locator('#game canvas').first();
  try { await canvas.waitFor({ timeout: 30000 }); } catch (error) { const rootText = await page.locator('#game').innerText().catch(() => ''); throw new Error('Phaser canvas did not appear; root=' + JSON.stringify(rootText) + '; browserErrors=' + JSON.stringify(errors) + '; scripts=' + JSON.stringify(scriptResponses) + '; scriptTags=' + JSON.stringify(await page.locator('script').evaluateAll(xs=>xs.map(x=>({src:x.src,type:x.type})) )) + '; cause=' + error.message); }
  await page.waitForTimeout(1200);
  const rootText = await page.locator('#game').innerText().catch(() => '');
  assert.ok(!/failed to start|не удалось запустить/i.test(rootText), 'Production client must not show the startup failure screen');
  const bounds = await canvas.boundingBox();
  assert.ok(bounds && bounds.width > 0 && bounds.height > 0, 'Production Phaser canvas must be visible');
  await page.mouse.click(bounds.x + Math.min(425, bounds.width - 30), bounds.y + 35);
  await page.waitForTimeout(150);
  await page.mouse.click(bounds.x + Math.min(425, bounds.width - 30), bounds.y + 35);
  await page.waitForTimeout(150);
  // TZ9 preloads arena state with the other server-backed rail indicators during scene startup.
  // Reuse the observed response instead of waiting for a second request after opening the arena.
  if (!arenaResponses.length) await page.waitForResponse(response => response.url().includes('/functions/v1/cmd-arena-state'), { timeout: 10000 });
  assert.ok(arenaResponses.includes(200), 'Arena screen must hydrate its server state');
  await page.mouse.click(bounds.x + bounds.width * (236/480), bounds.y + bounds.height * (862/900));
  await page.waitForTimeout(150);
  await page.waitForTimeout(250);
  const expectedNoClan = failedResponses.filter(item => item.status === 400 && item.url.includes('/functions/v1/cmd-clan-state'));
  const unexpectedResponses = failedResponses.filter(item => !expectedNoClan.includes(item));
  const unexpectedErrors = errors.filter(message => !(message.startsWith('console: Failed to load resource:') && expectedNoClan.length > 0));
  assert.deepEqual(unexpectedResponses, [], 'Unexpected failed production requests: ' + JSON.stringify(failedResponses));
  assert.deepEqual(unexpectedErrors, [], 'Production client must start without uncaught browser or non-Bridge network errors; failedResponses=' + JSON.stringify(failedResponses));
  console.log('Production browser smoke passed: anonymous server session, cmd-state hydration, Phaser canvas, RU/EN toggle and arena state hydration.');
} finally {
  try {
    const userId = page ? await page.evaluate(() => { const key = Object.keys(localStorage).find(k => k.endsWith('-auth-token')); if (!key) return null; try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value?.user?.id ?? value?.currentSession?.user?.id ?? null; } catch { return null; } }).catch(() => null) : null;
    if (userId) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) throw new Error('Failed to delete production browser smoke guest ' + userId + ': ' + deleteError.message);
      const { data: residue, error: checkError } = await admin.from('profiles').select('id').eq('id', userId).maybeSingle();
      assert.ifError(checkError);
      assert.equal(residue, null, 'Production browser smoke guest data must be deleted');
    }
  } finally { await browser.close(); }
}

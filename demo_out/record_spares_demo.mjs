import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from '/Users/ajinkyamulay/.gemini/antigravity/brain/6c423656-c1fa-4525-ae93-e20b4845e94f/scratch/pw_rec/node_modules/playwright-core/index.mjs';

const BASE = 'https://www.ajinkyamulay.com/spares/';
const OUT = '/Users/ajinkyamulay/.gemini/antigravity/scratch/spares/demo_out';
const ROOM = `demo-${Date.now().toString(36).slice(-4)}`;
const PAD_MS = 380;

function getDurMs(file) {
  const sec = parseFloat(
    execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${OUT}/${file}"`, {
      encoding: 'utf8',
    }).trim()
  );
  return Math.round(sec * 1000) + PAD_MS;
}

const durs = [1, 2, 3, 4, 5, 6].map((i) => getDurMs(`beat${i}.mp3`));
const totalMs = durs.reduce((a, b) => a + b, 0);

const CAPTIONS = [
  'Old tech in your drawer still works — it just needs a new job.',
  'Pick a spare device + any surface: desk edge, IKEA Skadis, or mason jar.',
  'Generates a custom 1:1 mm 3D-printable connector (.STL) — nothing new to buy.',
  'Instant same-day revival apps: Kindle E-Ink dashboard & iPad Kitchen Timer.',
  'Turn a spare iPhone into a studio webcam & softbox ring-light.',
  'Synced live via Convex Cloud · Spares — Old things, new jobs.',
];

async function injectOverlay(page, totalDurationMs) {
  await page.evaluate((totalMsArg) => {
    if (document.getElementById('spares-demo-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'spares-demo-bar';
    bar.style.cssText =
      'position:fixed;top:0;left:0;height:3px;width:0%;background:#d96b43;z-index:99999;pointer-events:none;';
    document.body.appendChild(bar);

    const cap = document.createElement('div');
    cap.id = 'spares-demo-cap';
    cap.style.cssText =
      'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:rgba(26,29,33,0.92);color:#faf8f3;font-family:-apple-system,Inter,sans-serif;font-size:18px;font-weight:600;padding:10px 22px;border-radius:999px;z-index:99999;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,0.22);letter-spacing:-0.01em;white-space:nowrap;';
    document.body.appendChild(cap);

    const start = performance.now();
    const tick = () => {
      const pct = Math.min(100, ((performance.now() - start) / totalMsArg) * 100);
      bar.style.width = `${pct.toFixed(2)}%`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, totalDurationMs);
}

async function setCaption(page, text) {
  await page.evaluate((t) => {
    const el = document.getElementById('spares-demo-cap');
    if (el) el.textContent = t;
  }, text);
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
});

const page = await context.newPage();
const recStart = Date.now();

await page.goto(`${BASE}?drawer=${ROOM}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
await page.waitForTimeout(2400);

const trimSec = ((Date.now() - recStart) / 1000).toFixed(3);
await injectOverlay(page, totalMs);

// BEAT 1: Show house inventory & Kindle + Desk Edge landing
const b1Start = Date.now();
await setCaption(page, CAPTIONS[0]);
await page.waitForTimeout(Math.max(400, durs[0] - (Date.now() - b1Start)));

// BEAT 2: Switch to Mason Jar + IKEA Skadis, then back to Kindle + Desk Edge
const b2Start = Date.now();
await setCaption(page, CAPTIONS[1]);
const jarBtn = page.locator('button', { hasText: /Hanging Herb Planter/i }).first();
await jarBtn.click({ timeout: 2500 }).catch(() => {});
await page.waitForTimeout(Math.round(durs[1] * 0.52));
const kindleBtn = page.locator('button', { hasText: /Zero-Glare E-Ink Desk Dashboard/i }).first();
await kindleBtn.click({ timeout: 2500 }).catch(() => {});
await page.waitForTimeout(Math.max(200, durs[1] - (Date.now() - b2Start)));

// BEAT 3: Smooth Explode -> 220mm Bed -> Full Build
const b3Start = Date.now();
await setCaption(page, CAPTIONS[2]);
const explodeSlider = page.locator('input[aria-label="Explode assembly view"]');
await explodeSlider.fill('0.78', { timeout: 2500 }).catch(() => {});
await explodeSlider.dispatchEvent('input').catch(() => {});
await page.waitForTimeout(Math.round(durs[2] * 0.34));
const bedBtn = page.locator('button', { hasText: /Full Build/i }).first();
await bedBtn.click({ timeout: 2500 }).catch(() => {});
await page.waitForTimeout(Math.round(durs[2] * 0.36));
const partOnlyBtn = page.locator('button', { hasText: /220mm Bed/i }).first();
await partOnlyBtn.click({ timeout: 2500 }).catch(() => {});
await explodeSlider.fill('0', { timeout: 2500 }).catch(() => {});
await explodeSlider.dispatchEvent('input').catch(() => {});
await page.waitForTimeout(Math.max(200, durs[2] - (Date.now() - b3Start)));

// BEAT 4: Live ?eink= Kindle Dashboard -> Live ?hub= iPad Kitchen Timer
const b4Start = Date.now();
await page.goto(`${BASE}?eink=${ROOM}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
await injectOverlay(page, totalMs);
await setCaption(page, CAPTIONS[3]);
await page.waitForTimeout(Math.round(durs[3] * 0.48));
await page.goto(`${BASE}?hub=${ROOM}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
await injectOverlay(page, totalMs);
await setCaption(page, CAPTIONS[3]);
const startTimerBtn = page.locator('button', { hasText: /Start Timer/i }).first();
await startTimerBtn.click({ timeout: 2500 }).catch(() => {});
await page.waitForTimeout(Math.max(200, durs[3] - (Date.now() - b4Start)));

// BEAT 5: Live ?webcam= iPhone Studio Ring-Light
const b5Start = Date.now();
await page.goto(`${BASE}?webcam=${ROOM}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
await injectOverlay(page, totalMs);
await setCaption(page, CAPTIONS[4]);
await page.waitForTimeout(Math.round(durs[4] * 0.45));
const daylightBtn = page.locator('button', { hasText: /^daylight$/i }).first();
await daylightBtn.click({ timeout: 2500 }).catch(() => {});
await page.waitForTimeout(Math.max(200, durs[4] - (Date.now() - b5Start)));

// BEAT 6: Back to live Spares Studio synced via Convex + crisp end card
const b6Start = Date.now();
await page.goto(`${BASE}?drawer=${ROOM}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
await injectOverlay(page, totalMs);
await setCaption(page, CAPTIONS[5]);
await page.waitForTimeout(Math.round(durs[5] * 0.55));
await page.evaluate(() => {
  const card = document.createElement('div');
  card.style.cssText =
    'position:fixed;inset:0;background:#f5f2eb;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:100000;font-family:-apple-system,Inter,sans-serif;';
  card.innerHTML = `
    <div style="width:72px;height:72px;border-radius:18px;background:#d96b43;color:#faf8f3;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900;margin-bottom:20px;box-shadow:0 12px 32px rgba(217,107,67,0.28);">S</div>
    <div style="font-size:56px;font-weight:900;color:#1a1d21;letter-spacing:-0.03em;">Spares</div>
    <div style="font-size:24px;font-weight:500;color:#575249;margin-top:8px;">Old things, new jobs.</div>
    <div style="margin-top:26px;font-family:monospace;font-size:18px;color:#2f7d5c;font-weight:700;">ajinkyamulay.com/spares</div>
    <div style="margin-top:12px;font-size:14px;color:#8c8577;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;">Built with Convex · Firecrawl · Mastra</div>
  `;
  document.body.appendChild(card);
});
await page.waitForTimeout(Math.max(600, durs[5] - (Date.now() - b6Start) + 400));

const videoPath = await page.video().path();
await context.close();
await browser.close();

fs.writeFileSync(
  `${OUT}/recording_meta.json`,
  JSON.stringify({ videoPath, trimSec, durs, totalMs }, null, 2)
);
console.log('RECORDED_META:', JSON.stringify({ videoPath, trimSec, durs }));

// Smoke test the actual deployed renderer. Does not request live flight data.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const url = new URL('/airport/?flights=explore&welcome=0', process.argv[2] || 'http://127.0.0.1:8787/');
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  pipe: true,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1380, height: 820, deviceScaleFactor: 1 });
  await page.goto(url.href, {waitUntil: 'domcontentloaded', timeout: 90000});
  await page.waitForFunction(() => (window.__ready && window.__ready.pieces.horizon !== "loading") || !document.querySelector('#fail').hidden,
    {timeout: 90000});
  const report = await page.evaluate(() => ({
    ...window.__ready,
    graphics: document.querySelector('.ui-renderer')?.textContent,
    error: document.querySelector('#fail')?.textContent,
    lost: window.__debug?.renderer.getContext?.().isContextLost()
  }));
  console.log(report);
  assert.equal(report.lite, false, 'Desktop unexpectedly used lower detail');
  assert.equal(report.software, false);
  assert.equal(report.lost, false);
  assert.equal(report.ui, true);
  assert.ok(report.parked > 0);
  for (const name of ['ground', 'runway', 'markings', 'terminal', 'bridges', 'vehicles', 'context', 'airside', 'landside', 'horizon']) {
    assert.equal(report.pieces[name], 'ok', name);
  }
  await page.type('.ui-search input', 'Southwest');
  await page.click('.ui-results button');
  await page.waitForFunction(() => document.body.classList.contains('has-card') &&
    /Southwest/i.test(document.querySelector('.ui-card').textContent));
  console.log('Full airport and aircraft selection passed');
} finally {
  await browser.close();
}

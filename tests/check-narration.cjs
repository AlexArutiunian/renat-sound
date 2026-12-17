// Simulate a busy worker followed by a rolling GPU limit. No remote API calls.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  });
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' });
    let calls = 0;
    await p.route('**/sound-api/listen', (r) => {
      calls++;
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-expose-headers': 'Retry-After',
        'retry-after': calls === 1 ? '1' : '125',
      };
      return r.fulfill({ status: 429, headers, json: { detail: calls === 1 ? 'busy' : 'cooldown' } });
    });
    await p.goto((process.argv[2] || 'http://127.0.0.1:19891/') + '#02/ru/p0');
    await p.locator('#toggle').click();
    await p.waitForFunction(
      () => document.querySelector('#message').textContent.includes('3 минуты'),
      null,
      { timeout: 4500 },
    );
    assert.equal(calls, 2);
    calls = 0;
    await p.locator('#toggle').click();
    await p.waitForTimeout(125);
    await p.locator('#toggle').click();
    await p.waitForTimeout(1200);
    assert.equal(calls, 1);
    console.log('Retry, cooldown and cancellation OK');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

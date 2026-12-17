// Run against a local test server. This test generates its own short-lived key
// and fixtures. It never authenticates with the live service.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { join } = require('node:path');
const local = 'http://127.0.0.1:19891/';
const origin = 'https://renatsound.github.io/';
const key = crypto.randomBytes(32);
const read = (name) =>
  JSON.parse(fs.readFileSync(join(__dirname, '../dist/library', name + '.json'), 'utf8'));
const ids = Array.from({ length: 55 }, (_, i) => String(i + 1).padStart(2, '0')).filter(
  (n) => !['01', '26', '27', '50', '54', ...Object.keys(read('index'))].includes(n),
);
function packet(lang) {
  const doc = { items: {}, index: {} };
  for (const n of ids) {
    doc.items[n] = { title: 'Theme ' + n, lines: ['Example ' + lang + ' ' + n, 'Second phrase'] };
    doc.index[n] = { date: n === '25' ? '' : '2010', times: [0, 12] };
  }
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from('renat/v1/' + lang));
  return Buffer.concat([iv, c.update(JSON.stringify(doc)), c.final(), c.getAuthTag()]);
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 375, height: 790 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const $ = (s) => page.locator(s);
    const errors = [],
      media = [],
      loginModes = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.context().route('**/*', async (r) => {
      const req = r.request();
      const url = new URL(req.url());
      if (/\.mp3$|\/listen$|\/\d\d\.bin$/.test(url.pathname)) media.push(req.url());
      if (url.origin + '/' === origin) {
        const m = url.pathname.match(/^\/members\/v1\/([a-z]{2})\.bin$/);
        if (m) return r.fulfill({ body: packet(m[1]) });
        return r.fulfill({ response: await r.fetch({ url: req.url().replace(origin, local) }) });
      }
      if (!url.pathname.startsWith('/sound-api/')) return r.abort();
      const headers = {
        'access-control-allow-origin': origin.slice(0, -1),
        'access-control-allow-headers': '*',
      };
      if (url.pathname.endsWith('/login')) {
        const keep = req.postDataJSON().remember;
        loginModes.push(keep);
        return r.fulfill({
          headers,
          json: {
            login: 'test',
            token: 'fake',
            expires: Math.floor(Date.now() / 1000) + 86400 * (keep ? 30 : 1),
          },
        });
      }
      if (req.headers().authorization !== 'Bearer fake')
        return r.fulfill({ status: 401, headers, json: {} });
      return r.fulfill({
        headers,
        json: url.pathname.endsWith('/library') ? { key: key.toString('base64') } : {},
      });
    });
    await page.goto(origin + '#collection');
    assert.equal(await $('#tracks button').count(), 12);
    await $('.open-collection').click();
    await $('#rs-login').fill('test');
    await $('#rs-password').fill('test-only');
    await $('#rs-form .rs-primary').click();
    await $('#tracks.unlocked').waitFor();
    assert.equal(await $('#tracks button').count(), 52);
    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 790 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await $('.page-picker').selectOption('12');
    assert.equal(await $('.pages').textContent(), '13 / 13');
    await $('.lesson-search').fill('25');
    await $('#tracks button:visible').click();
    assert.equal(await $('#versions').getAttribute('data-recording'), '25');
    await $('#versions').selectOption('fr');
    await page.waitForFunction(() => document.querySelector('#lines').lang === 'fr');
    assert.match(await $('#lines').innerText(), /Example fr 25/);
    await $('#query').fill('Example fr');
    assert.equal(await $('#lines h4').count(), 40);
    await page.goto(origin + '#07/ru/p1');
    await page.waitForFunction(() => document.querySelector('#lines [aria-current]')?.value === '1');
    assert.equal(await $('#versions').getAttribute('data-recording'), '07');
    assert.deepEqual(loginModes, [true]);
    assert(
      await page.evaluate(
        () =>
          !sessionStorage.getItem('renatsound.sound') &&
          !!localStorage.getItem('renatsound.sound.remembered'),
      ),
    );
    const tab = await page.context().newPage();
    await tab.goto(origin + '#collection');
    await tab.locator('#tracks.unlocked').waitFor();
    assert.deepEqual(loginModes, [true]);
    await $('.rs-account').click();
    await $('#rs-auth').click();
    for (const p of [tab, page])
      await p.waitForFunction(() => document.querySelectorAll('#tracks button').length === 12);
    await $('.open-collection').click();
    await $('#rs-remember').uncheck();
    await $('#rs-login').fill('test');
    await $('#rs-password').fill('test-only');
    await $('#rs-form .rs-primary').click();
    await $('#tracks.unlocked').waitFor();
    assert.deepEqual(loginModes, [true, false]);
    assert(
      await page.evaluate(
        () =>
          !!sessionStorage.getItem('renatsound.sound') &&
          !localStorage.getItem('renatsound.sound.remembered'),
      ),
    );
    assert.equal(await tab.locator('#tracks button').count(), 12);
    assert.deepEqual(errors, []);
    assert.deepEqual(media, []);
    console.log('Verified login, 13 pages, member search, language, deep links, no audio downloads');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

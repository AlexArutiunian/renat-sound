const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const root = process.argv[2] || 'http://127.0.0.1:19897/';
const archive = root + 'en/lectures/';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  });
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 390, height: 820 } });
    const queries = [];
    p.on('pageerror', (err) => errors.push(err.message));
    p.on('request', (req) => {
      const url = req.url();
      if (url.includes('/words/')) queries.push(url);
      if (url.includes('.mp3') || url.includes('ngrok') || url.includes('tracks.js'))
        errors.push(url);
    });
    p.setDefaultTimeout(15000);
    await p.goto(archive);
    assert.equal(queries.length, 0);
    assert.equal(await p.locator('#entries li').count(), 139);
    const widths = async () => {
      for (const width of [320, 390, 768, 1366]) {
        await p.setViewportSize({ width, height: 820 });
        await p.evaluate(() => document.fonts.ready);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      }
    };
    await widths();
    await p.selectOption('#year', '2013');
    await p.selectOption('#kind', 'workshop');
    assert.equal(await p.locator('#entries li:visible').count(), 5);
    await p.fill('#term', 'cheese');
    await p.waitForFunction(
      () => !document.querySelector('#results').textContent.includes('Searching'),
    );
    assert.equal(queries.length, 1);
    await p.locator('#entries a:visible').first().click();
    await p.waitForSelector('p:target mark.active');
    assert(p.url().includes('2013-06-22/'));
    assert.equal(await p.locator('#phrase').inputValue(), 'cheese');
    await widths();
    await p.click('#next');
    assert.match(await p.locator('#hits').innerText(), /^2\//);
    await p.click('#size');
    assert.equal(await p.locator('article').getAttribute('data-size'), 'large');
    await p.selectOption('#jump', { index: 2 });
    assert.equal(await p.locator('p:target .stamp').count(), 1);
    await p.click('.return');
    await p.fill('#term', 'zzznosuchtext');
    await p.waitForFunction(() => document.querySelector('#results').textContent === 'No matches');
    await p.click('#reset');
    assert.equal(await p.locator('#entries li:visible').count(), 139);
    const nojs = await browser.newPage({ javaScriptEnabled: false });
    await nojs.goto(archive);
    await nojs.locator('a[href="./1998-06-27/"]').click();
    assert((await nojs.locator('article p').count()) > 100);
    assert.deepEqual(errors, []);
    console.log(
      'Search, filters, jump links, progress controls, no JS and responsive layout passed',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const root = process.argv[2] || 'http://127.0.0.1:19891/';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 790 },
      reducedMotion: 'reduce',
    });
    const $ = (s) => page.locator(s);
    const media = [],
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/\.mp3|\/sound-api\//.test(r.url())) media.push(r.url());
    });
    await page.goto(root + '#collection');
    const seen = new Set();
    for (let i = 0; i < 6; i++) {
      const shown = $('#tracks button:visible');
      assert.equal(await shown.count(), 2);
      for (const row of await shown.all()) {
        await row.click();
        const value = await row.getAttribute('value');
        assert.equal(await $('#versions').getAttribute('data-recording'), value);
        assert((await $('#lines button').count()) > 20);
        seen.add(value);
      }
      if (i < 5) await $('.pager button').last().click();
    }
    assert.equal(seen.size, 12);
    await $('.lesson-search').fill('клетк');
    assert.equal(await $('#tracks button:visible').getAttribute('value'), '49');
    await $('.lesson-search').fill('1999');
    assert((await $('#tracks button:visible').count()) >= 1);
    await $('.lesson-search').fill('2');
    await $('#tracks button:visible').click();
    const languages = await $('#versions option').evaluateAll((options) => options.map((o) => o.value));
    assert.equal(languages.length, 12);
    for (const l of [...languages, 'ru']) {
      await $('#versions').selectOption(l);
      await page.waitForFunction((lang) => document.querySelector('#lines').lang === lang, l);
      assert.equal(await $('#lines button').count(), 38);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    }
    await $('#query').fill('Вондерпланиц');
    assert((await $('#lines h4').count()) > 2);
    await $('#query').fill('');
    await page.evaluate(() => {
      const node = document.querySelector('#lines button span:last-child').firstChild;
      getSelection().setBaseAndExtent(node, 0, node, 10);
    });
    await $('.quote-add').waitFor();
    assert.deepEqual(media, []);
    assert.deepEqual(errors, []);
    console.log('12 workshops × 12 language options, search, selection, no audio or API traffic OK');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

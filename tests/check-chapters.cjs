const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const host = process.argv[2] || 'http://127.0.0.1:19891/';
    for (const enabled of [false, true]) {
      const page = await b.newPage({
        javaScriptEnabled: enabled,
        viewport: { width: 360, height: 800 },
        reducedMotion: 'reduce',
      });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      const $ = (s) => page.locator(s);
      await page.goto(host + 'aajonus-vonderplanitz/seminar-1/#01/ru/p17');
      if (!enabled) {
        assert.equal(await $('#lines p:target').getAttribute('id'), '01/ru/p17');
        continue;
      }
      assert.equal(await $('#lines [aria-current]').getAttribute('value'), '17');
      await $('#versions').selectOption('fr');
      await $('.chapters summary').click();
      if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/topics.png' });
      const target = $('.chapters a[data-index="7"]');
      assert.equal(await target.evaluate((el) => el.hash), '#01/fr/p7');
      await target.click();
      await page.waitForFunction(
        () =>
          document.querySelector('audio').currentTime > 1 && !document.querySelector('audio').paused,
      );
      await $('#toggle').click();
      assert.equal(await $('#lines [aria-current]').getAttribute('value'), '7');
      assert.equal(await $('#lines').getAttribute('lang'), 'fr');
      assert.deepEqual(errors, []);
    }
    console.log('Chapter, playback, language and no-JS anchors OK');
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

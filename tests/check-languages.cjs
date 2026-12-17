const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const site = process.argv[2] || 'http://127.0.0.1:19891/';
const shots = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  });
  try {
    const page = await browser.newPage({
      locale: 'de-AT',
      viewport: { width: 360, height: 800 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(45000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const $ = (s) => page.locator(s);
    await page.goto(site);
    assert.equal(await $('#suggest').getAttribute('lang'), 'de');
    assert.equal(await $('html').getAttribute('lang'), 'ru');
    await $('.language-menu summary').click();
    if (shots) await page.screenshot({ path: shots + '/menu.png' });
    const flags = $('.language-menu a img.flag');
    assert.equal(await flags.count(), await $('#versions option').count());
    await flags.evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
    await $('.language-menu [lang=es]').click();
    await page.waitForURL(site + 'es/');
    await page.waitForLoadState();
    assert.equal(await $('#versions').inputValue(), 'es');
    assert(await $('#suggest').isHidden());
    await page.goto(site + 'en/aajonus-vonderplanitz/workshop-1/');
    assert.equal(await $('#suggest').getAttribute('lang'), 'es');
    await $('#suggest').click();
    await page.waitForURL(site + 'es/aajonus-vonderplanitz/workshop-1/');
    await page.waitForLoadState();
    assert.equal(await $('#versions').inputValue(), 'es');
    if (await $('#versions.rich').count()) {
      await $('#versions').click();
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      assert.equal(await $('#versions').inputValue(), 'sk');
      await $('#versions').click();
      await $('#versions option[value=fr]').click();
      assert.equal(await $('#lines').getAttribute('lang'), 'fr');
      assert((await $('#versions selectedcontent img').getAttribute('src')).endsWith('/flags/fr.svg'));
    }
    await page.goto(site + '#54/es/24');
    assert.equal(await $('#versions').inputValue(), 'es');
    await page.waitForFunction(() => document.querySelector('#lines').lang === 'es');
    assert.equal(await $('#elapsed').innerText(), '0:24');
    const index = await $('#lines [aria-current]').getAttribute('value');
    const langs = await $('#versions option').evaluateAll((nodes) => nodes.map((el) => el.value));
    for (const lang of langs) {
      await $('#versions').selectOption(lang);
      await page.waitForFunction((l) => document.querySelector('#lines').lang === l, lang);
      assert.equal(await $('#lines [aria-current]').getAttribute('value'), index);
      assert.equal(await $('#lines').getAttribute('lang'), lang);
      await $('.preview-bar a').click();
      const request = await $('#draft').inputValue();
      assert(request.includes('54'));
      assert(!/undefined|\{lang\}|\{id\}/.test(request));
      await $('#dismiss').click();
    }
    await page.goto(site + '?test=phrase#01/fr/p8');
    assert.equal(await $('#versions').inputValue(), 'fr');
    await page.waitForFunction(() => document.querySelector('#lines').lang === 'fr');
    assert.equal(await $('#lines [aria-current]').getAttribute('value'), '8');
    await page.goto(site + '?test=invalid#54/xx/20');
    assert.equal(await $('#versions').inputValue(), 'ru');
    for (const lang of langs) {
      const prefix = lang === 'ru' ? '' : lang + '/';
      await page.goto(site + prefix + '#collection');
      await page.waitForFunction(() => document.querySelector('#lines button'));
      if (shots) await page.screenshot({ path: shots + '/view-' + lang + '.png' });
      await $('.preview-bar a').click();
      assert(!(await $('#draft').inputValue()).includes('undefined'));
      assert(
        await $('#draft')
          .inputValue()
          .then((v) => v.includes('54')),
      );
      assert(await $('#compose').evaluate((el) => el.scrollWidth <= el.clientWidth), lang);
      await $('#dismiss').click();
    }
    assert.deepEqual(errors, []);
    console.log('Language hints, deep links, switching, requests OK', langs);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const out = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const site = process.argv[2] || 'http://127.0.0.1:19891/';
    for (let [lang, width, id] of [
      ['ru', 390, ''],
      ['en', 320, ''],
      ['ru', 1366, ''],
      ['ru', 320, '01'],
      ['en', 390, '54'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(11000);
      page.setDefaultNavigationTimeout(45000);
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      const path =
        (lang === 'ru' ? '' : 'en/') +
        (id
          ? 'aajonus-vonderplanitz/' + (lang === 'ru' ? 'seminar-' : 'workshop-') + Number(id) + '/'
          : '');
      await page.goto(site + path, { waitUntil: 'load' });
      const $ = (selector) => page.locator(selector);
      assert.equal(await $('a[href^="mailto:"]').count(), 0);
      for (const link of await $('.gmail, #send-mail').all()) {
        const url = new URL(await link.getAttribute('href'));
        assert.equal(url.origin + url.pathname, 'https://mail.google.com/mail/');
        assert.equal(url.searchParams.get('view'), 'cm');
        assert.equal(url.searchParams.get('to'), 'renatur1ife@gmail.com');
        assert.equal(await link.getAttribute('target'), '_blank');
      }
      const snap = async (label) => {
        if (out) await page.screenshot({ path: out + '/' + lang + width + id + label + '.png' });
      };
      const check = async function (txt, track) {
        const tg = new URL(await $('#send-tg').getAttribute('href'));
        const mail = new URL(await $('#send-mail').getAttribute('href'));
        assert.equal(tg.origin + tg.pathname, 'https://t.me/alexrenat');
        assert.equal(mail.searchParams.get('to'), 'renatur1ife@gmail.com');
        const subject = track
          ? (lang === 'ru' ? 'Семинар №' : 'Workshop #') + track
          : lang === 'ru'
            ? 'Заявка на озвучку'
            : 'Narration request';
        assert.equal(mail.searchParams.get('su'), 'Renat Sound — ' + subject);
        assert.equal(await $('#compose .gmail').getAttribute('href'), mail.href);
        assert.equal(tg.searchParams.get('text'), txt);
        assert.equal(mail.searchParams.get('body'), txt);
        assert.equal(
          await page.evaluate(
            () =>
              document.querySelector('#compose').scrollWidth <=
              document.querySelector('#compose').clientWidth,
          ),
          true,
        );
      };
      const custom = 'Книга о музыке & ♫ — English?\nhttps://example.org/song?a=1&b=2#1';
      await $('.header-contact').click();
      await $('#draft').fill(custom);
      await check(custom);
      // Check the popup URL without sending any test data to Google.
      await page
        .context()
        .route('https://mail.google.com/**', (r) => r.fulfill({ status: 200, body: 'Gmail test' }));
      const [popup] = await Promise.all([page.waitForEvent('popup'), $('#send-mail').click()]);
      await popup.waitForLoadState();
      assert.equal(popup.url(), await $('#send-mail').getAttribute('href'));
      await popup.close();
      await snap('general');
      await page.keyboard.press('Escape');
      assert(!(await $('#compose').isVisible()));
      if (!id) {
        await snap('home');
        await $('footer summary').click();
        await snap('support');
        assert(await $('footer .support a').first().isVisible());
        await page.keyboard.press('Escape');
        assert(!(await $('footer .support a').first().isVisible()));
        await $('.description a').click();
        assert.equal(await $('#draft').inputValue(), custom);
        await $('#dismiss').click();
        await $('.explore').click();
        await $('#tracks button[value="01"]').click();
      }
      await $('#versions').selectOption('en');
      await $('.preview-bar a').click();
      const text = await $('#draft').inputValue();
      assert.match(text, lang === 'ru' ? /английском/ : /English/);
      assert(text.includes((lang === 'ru' ? '№' : '#') + Number(id || 1)));
      await check(text, Number(id || 1));
      await snap('request');
      await $('#dismiss').click();
      await $('#versions').selectOption('ru');
      await $('.preview-bar a').click();
      assert.match(await $('#draft').inputValue(), lang === 'ru' ? /русском/ : /Russian/);
      await $('#dismiss').click();
      await $('#contact summary').click();
      await snap('end');
      assert.deepEqual(
        await $('#contact .support a').evaluateAll((nodes) => nodes.map((el) => el.href)),
        [
          'https://dalink.to/alexrenat',
          'https://www.donationalerts.com/r/alexrenat',
          'https://boosty.to/alexrenat',
        ],
      );
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      assert.equal(
        await $('#contact a[href*="youtube.com"]').getAttribute('href'),
        'https://www.youtube.com/channel/UCX7TLVDiNS4wEXUE2rozZqA',
      );
      assert.deepEqual(errs, []);
      console.log('OK', lang, width, id);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

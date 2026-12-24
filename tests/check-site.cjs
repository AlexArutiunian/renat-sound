const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const origin = 'https://renatsound.github.io/';
const host = process.argv[2] || 'http://127.0.0.1:19891/';
const screenshot = process.env.SHOTS;
const paths = [
  ...fs.readFileSync(join(__dirname, '../dist/sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g),
].map((m) => m[1]).filter((url) => !url.includes("/en/lectures/"));
const local = (url) => url.replace(origin, host);
const toMain = (url) => url.replace(host, origin);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  try {
    const links = new Set(),
      titles = new Set(),
      descriptions = new Set(),
      errors = [];
    for (const enabled of [false, true]) {
      const p = await b.newPage({
        javaScriptEnabled: enabled,
        reducedMotion: 'reduce',
        locale: 'en-US',
        viewport: { width: 390, height: 844 },
      });
      p.on('pageerror', (e) => errors.push(String(e)));
      let loaded = [];
      p.on('request', (req) => {
        if (req.url().includes('.mp3')) loaded.push(req.url());
      });
      for (const path of paths) {
        const lang = path.slice(origin.length).match(/^([a-z]{2})\//)?.[1] || 'ru';
        const id = path.includes('-54/') ? '54' : path.includes('-1/') ? '01' : '';
        loaded = [];
        const res = await p.goto(local(path), { waitUntil: 'load' });
        assert.equal(res.status(), 200);
        const $ = (s) => p.locator(s);
        assert.equal(await $('html').getAttribute('lang'), lang);
        assert.equal(await $('h1').count(), 1);
        assert.equal(await $('link[rel=canonical]').getAttribute('href'), path);
        assert.equal(await $('meta[property="og:url"]').getAttribute('content'), path);
        assert.equal(await $('link[hreflang=' + lang + ']').getAttribute('href'), path);
        assert.equal(await $('link[hreflang]').count(), paths.length / 3 + 1);
        const data = JSON.parse(await $('script[type="application/ld+json"]').textContent());
        assert.equal(data['@graph'][1].url, path);
        if (!enabled) {
          const alternatives = await $('link[hreflang]').evaluateAll((nodes) =>
            Object.fromEntries(nodes.map((el) => [el.hreflang, el.href])),
          );
          const sameWorkshop = paths.filter(
            (candidate) =>
              (candidate.includes('-54/') ? '54' : candidate.includes('-1/') ? '01' : '') === id,
          );
          for (const candidate of sameWorkshop) {
            const code = candidate.slice(origin.length).match(/^([a-z]{2})\//)?.[1] || 'ru';
            assert.equal(alternatives[code], candidate);
            assert.equal(
              toMain(await $('nav a[hreflang=' + code + ']').evaluate((a) => a.href)),
              candidate,
            );
          }
          assert.equal(alternatives['x-default'], alternatives.ru);
          assert.equal(await $('#versions option').count(), sameWorkshop.length);
          const image = await $('meta[property="og:image"]').getAttribute('content');
          assert(fs.existsSync(join(__dirname, '../dist', image.slice(origin.length))), image);
          titles.add(await p.title());
          descriptions.add(await $('meta[name=description]').getAttribute('content'));
          for (const link of await $('a[href]').evaluateAll((els) =>
            els.map((el) => el.href.split('#')[0]),
          )) {
            if (!link.startsWith(host)) continue;
            if (/\.(mp3|md|xml)$/.test(link)) continue;
            if (link.includes('/en/lectures/')) {
              assert(fs.existsSync(join(__dirname, '../dist', new URL(link).pathname, 'index.html')));
              continue;
            }
            assert(paths.includes(toMain(link)), link);
            links.add(toMain(link));
          }
        }
        if (id) {
          assert.equal(await $(enabled ? '#lines button' : '#lines p').count(), id === '54' ? 44 : 36);
          const voice = data['@graph'][1].mainEntity.inLanguage;
          assert([lang, 'en'].includes(voice));
          assert(data['@graph'][1].mainEntity.contentUrl.endsWith(id + '-' + voice + '.mp3'));
        } else assert.equal(await $('#tracks a').count(), 2);
        assert.equal(loaded.length, 0);
        if (enabled) {
          for (const width of [320, 390, 1366]) {
            await p.setViewportSize({ width, height: 844 });
            await p.evaluate(() => document.fonts.ready);
            assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
            if (screenshot && width !== 320 && id !== '01') {
              await p.screenshot({ path: join(screenshot, lang + (id || 'home') + width + '.png') });
              if (!id) {
                await $('.explore').click();
                await p.screenshot({ path: join(screenshot, lang + 'collection' + width + '.png') });
                await p.evaluate(() => window.scrollTo(0, 0));
              }
            }
          }
          if (id) {
            await $('#single').check();
            await $('#lines button[value="8"]').click();
            await p.waitForFunction(
              () => {
                const a = document.querySelector('audio');
                return !a.paused && a.currentTime > 0.4;
              },
              null,
              { timeout: 21000 },
            );
            assert(
              loaded[0].includes(
                '/audio/' + id + '-' + data['@graph'][1].mainEntity.inLanguage + '.mp3',
              ),
              loaded[0],
            );
            await $('#toggle').click();
            await $('#versions').selectOption(lang === 'ru' ? 'en' : 'ru');
            assert.equal(await $('#lines [aria-current]').getAttribute('value'), '8');
            await $('#query').fill('zzzzzzzz');
            assert.equal(await $('#lines button').count(), 0);
          }
        }
        console.log(path, enabled ? 'player' : 'static', 'OK');
      }
      await p.close();
    }
    for (const group of [links, titles, descriptions]) assert.equal(group.size, paths.length);
    assert.deepEqual(errors, []);
    console.log('Passed', paths.length, 'unique pages');
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

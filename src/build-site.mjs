import {
  prepare,
  locales,
  root,
  names,
  regions,
  languages,
  ids,
  copy,
  lines,
  durations,
  recordings,
} from './content.mjs';
import { archivePath, lecturePath, buildLectures } from './lectures.mjs';
import { discovery } from './discovery.mjs';
import { guide } from './guide.mjs';
import { contact, curatorLinks } from './contact.mjs';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
prepare();
const origin = 'https://renatsound.github.io/';
const templates = Object.fromEntries(
  ['hero', 'player'].map((name) => [
    name,
    readFileSync(join(here, 'templates', name + '.html'), 'utf8'),
  ]),
);
const fill = (name, data) =>
  templates[name].replace(/{{(\w+)}}/g, (_, key) => {
    if (!(key in data)) throw new Error('Undefined template field ' + key);
    return data[key];
  });
const asset = (path) =>
  path +
  '?v=' +
  createHash('sha256')
    .update(readFileSync(join(root, path)))
    .digest('hex')
    .slice(0, 10);
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const stamp = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const dates = { 54: '2013-06-22', '01': '1998-06-27' };
const sources = {
  54: 'https://www.who.int/news/item/11-12-2025-statement-gacvs-vaccines-autism',
  '01': 'https://www.cancer.gov/about-cancer/treatment/cam/diets-supplements',
};
const route = (lang, id) =>
  (lang === 'ru' ? '' : lang + '/') +
  (id ? 'aajonus-vonderplanitz/' + (lang === 'ru' ? 'seminar-' : 'workshop-') + Number(id) + '/' : '');
const url = (lang, id) => origin + route(lang, id);
const locale = (lang) => lang + '_' + regions[lang];
const displayDate = (lang, id) =>
  new Date(dates[id]).toLocaleDateString(lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
const label = (lang, id) => copy[lang].prefix + Number(id);
const audio = (lang, id) => 'audio/' + id + '-' + recordings[id][lang] + '.mp3';
const curator = {
  '@type': 'Person',
  '@id': origin + '#alexrenat',
  name: 'Alexrenat',
  sameAs: curatorLinks,
};
const speaker = {
  '@type': 'Person',
  '@id': origin + '#aajonus',
  name: 'Aajonus Vonderplanitz',
  alternateName: copy.ru.author,
};
const publish = discovery({
  root,
  origin,
  languages,
  ids,
  route,
  url,
  copy,
  esc,
  stamp,
  lines,
  sources,
  curator,
});
const site = {
  publisher: { '@id': curator['@id'] },
  '@type': 'WebSite',
  '@id': origin + '#site',
  name: 'Renat Sound',
  url: origin,
  inLanguage: languages,
};
function metadata(lang, id, title, description, image, info) {
  const page = url(lang, id);
  const c = copy[lang];
  const base = {
    '@type': id ? 'WebPage' : 'CollectionPage',
    '@id': page + '#page',
    url: page,
    name: title,
    description,
    inLanguage: lang,
    publisher: { '@id': curator['@id'] },
    isPartOf: { '@id': site['@id'] },
    image,
  };
  if (!id) {
    base.about = { '@id': speaker['@id'] };
    base.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: ids.length,
      itemListElement: ids.map((n, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: url(lang, n),
        name: label(lang, n) + ' — ' + c[n].theme,
      })),
    };
  } else {
    const file = audio(lang, id),
      voice = recordings[id][lang];
    base.citation = sources[id];
    base.breadcrumb = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: site.name, item: url(lang) },
        { '@type': 'ListItem', position: 2, name: label(lang, id), item: page },
      ],
    };
    base.mainEntity = {
      '@type': 'AudioObject',
      '@id': page + '#recording',
      url: page,
      contentUrl: origin + file,
      name: c.author + ' — ' + label(lang, id) + ' (' + dates[id].slice(0, 4) + ')',
      description: c[id].summary + ' ' + (c.format || voiceLabel(c, id, lang)),
      inLanguage: voice,
      encodingFormat: 'audio/mpeg',
      duration: 'PT' + Math.round(durations[id][lang]) + 'S',
      contentSize: statSync(join(root, file)).size + ' bytes',
      temporalCoverage: dates[id],
      isAccessibleForFree: true,
      image,
      creator: { '@id': speaker['@id'] },
      publisher: { '@id': curator['@id'] },
      hasPart: info.chapters.map(({ index, ...section }) => ({ '@type': 'Clip', ...section })),
      ...(voice !== 'en' ? { translationOfWork: { '@id': url('en', id) + '#recording' } } : {}),
    };
  }
  return base;
}

function voiceLabel(c, id, l) {
  return l === 'en' ? c.original : recordings[id][l] === l ? c.ai : c.pending;
}
function build(lang, id) {
  const c = copy[lang];
  const page = url(lang, id),
    folder = join(root, route(lang, id));
  const prefix = relative(folder, root).replaceAll('\\', '/') || '.';
  const rel = prefix + '/';
  const href = (l, n) => rel + route(l, n);
  const title = id
    ? c.author +
      ' — ' +
      label(lang, id) +
      ' · ' +
      c[id].theme +
      ' (' +
      dates[id].slice(0, 4) +
      ') | Renat Sound'
    : c.title;
  const desc = id ? c[id].description : c.description;
  const image = origin + 'cards/' + lang + '-' + (id || 'home') + '.png';
  const active = id || ids[0],
    seconds = durations[active][lang];
  const sibling = ids.find((n) => n !== id);
  const links = contact(lang);
  const lectureLink = `<a class="read-archive" href="${rel}${id ? lecturePath(id) : archivePath}" hreflang="en">
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/></svg>
    ${esc(id ? c.originalText : c.archive)}${lang === 'en' ? '' : ' <small>EN</small>'}</a>`;
  const info = guide(lang, id, lines, durations, url);
  const meta = metadata(lang, id, title, desc, image, info);
  const graph = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [site, meta, curator, speaker],
  }).replaceAll('<', '\\u003c');
  const chapters = id
    ? `<details class="chapters">
        <summary>${info.topics}</summary>
        ${info.chapters.map((ch) => `<a data-index="${ch.index}" href="#${id}/${lang}/p${ch.index}"><bdi>${stamp(ch.startOffset)}</bdi> ${esc(ch.name)}</a>`).join('\n        ')}
      </details>`
    : '';
  const flag = (l) =>
    `<img class="flag" width="20" height="15" alt="" src="${rel}flags/${regions[l].toLowerCase()}.svg">`;
  const versions = languages
    .map(
      (l) =>
        `<option value="${l}" data-name="${names[l]}" data-region="${regions[l]}"${lang === l ? ' selected' : ''}>${names[l]} · ${voiceLabel(c, active, l)}</option>`,
    )
    .join('');
  const { player, contacts, library, voice } = locales[lang];
  const ui = { ...player, ...contacts, shelf: library, voice };
  for (const n of ids) ui[n] = c[n].context;
  if (!id) {
    const pack = (name) => JSON.parse(readFileSync(join(root, 'library', name + '.json'), 'utf8'));
    ui.library = { index: pack('index'), items: pack(lang) };
  }
  const header = `<header>
    <a class="brand" lang="en" href="${href(lang)}"><img src="${rel}mark.svg" alt="" width="34" height="34">Renat Sound</a>
    ${links.contactLink}
    <nav aria-label="${c.language}">
      <a id="suggest" hidden></a>
      <details class="language-menu">
        <summary aria-label="${c.language} · ${names[lang]}">
          ${flag(lang)}
          ${lang.toUpperCase()} <span class="chevron" aria-hidden="true"></span>
        </summary>
        <div>
        ${languages.map((l) => `<a lang="${l}" hreflang="${l}" href="${href(l, id)}"${lang === l ? ' aria-current="page"' : ''}>${flag(l)}<bdi>${names[l]}</bdi></a>`).join('\n        ')}
        </div>
      </details>
    </nav>
  </header>`;
  const cards = ids
    .map(
      (n) => `<div class="record">
          <button value="${n}" aria-pressed="${n === active}"><span><b>${label(lang, n)}</b><small>${displayDate(lang, n)}</small></span><i>${stamp(Math.round(durations[n][lang]))}</i></button>
          <a href="${href(lang, n)}"><span>${c[n].theme}</span><small>${c.read}${Number(n)} ↗</small></a>
        </div>`,
    )
    .join('\n        ');
  const home = `<div id="home">
  ${header}
${fill('hero', { ...c, ...links, lectureLink })}  </div>
  <section id="collection" aria-labelledby="artist" tabindex="-1">
    <div class="catalog">
      <div class="catalog-head">
        <span class="eyebrow">${c.selection}</span>
        <a class="back" href="#home">${c.back} ↑</a>
      </div>
      <h2 id="artist" lang="en">Aajonus <em>Vonderplanitz</em></h2>
      <p class="details">${ui.shelf.summary}</p>
      <div id="tracks">
        ${cards}
      </div>`;
  const article =
    id &&
    `${header}
  <main class="workshop" id="collection">
    <div class="catalog">
      <div class="catalog-head">
        <a class="back" href="${href(lang)}#collection">← ${c.selection}</a>
        <time datetime="${dates[id]}">${displayDate(lang, id)}</time>
      </div>
      <h1><span class="eyebrow">${c.author}</span> ${label(lang, id)} <span class="theme">${c[id].theme}</span></h1>
      <p class="abstract">${c[id].summary}</p>
      <p class="format">${c.format || c.preview + ' · ' + voiceLabel(c, id, lang)}${lang === 'en' ? '' : ` · <a href="${href('en', id)}" hreflang="en">${info.original}</a>`}</p>
      ${lectureLink}
      ${chapters}`;
  const foot = id
    ? `<div class="next-record">
        <a href="${href(lang)}#collection">← ${c.return}</a>
        <a href="${href(lang, sibling)}">${label(lang, sibling)} · ${c[sibling].theme} →</a>
      </div>`
    : `<a class="back" href="#collection">${c.return} ↑</a>`;
  const transcript = id
    ? lines[id]
        .map((row, i) => {
          const [t, text] = row[lang];
          return `<p id="${id}/${lang}/p${i}"><a href="#${id}/${lang}/p${i}"><time datetime="PT${t}S">${stamp(t)}</time></a> ${esc(text)}</p>`;
        })
        .join('\n        ')
    : '';
  const html = `<!doctype html>
<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#faf7ef">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${page}">
  <link rel="describedby" type="text/plain" href="${origin}llms.txt">
  <link rel="alternate" type="text/markdown" href="${page}index.md">
  <link rel="alternate" type="application/rss+xml" href="${url(lang)}feed.xml" title="${esc(c.title)}">
  <link rel="collection" type="application/json" href="${origin}catalog.json">
  ${languages.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l, id)}">`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${url('ru', id)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Renat Sound">
  <meta property="og:locale" content="${locale(lang)}">
  ${languages
    .filter((l) => l !== lang)
    .map((l) => `<meta property="og:locale:alternate" content="${locale(l)}">`)
    .join('\n  ')}
  <meta property="og:url" content="${page}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${image}">
  <script type="application/ld+json">${graph}</script>
  <script>
    if (location.hostname === 'renatsound.pages.dev') {
      const mirror = document.querySelector('link[rel="canonical"]').href;
      async function checkMirror(event) {
        if (!event.target.matches?.('link[rel="stylesheet"], script[src]')) return;
        window.removeEventListener('error', checkMirror, true);
        try {
          const result = await fetch(mirror, { credentials: 'omit', redirect: 'error' });
          if (result.ok && (await result.text()).includes('content="Renat Sound"')) {
            location.replace(mirror + location.hash);
          }
        } catch { /* The static text is still available. */ }
      }
      window.addEventListener('error', checkMirror, true);
    }
  </script>
  <link rel="icon" href="${rel}mark.svg" type="image/svg+xml">
  <link rel="preload" href="${rel}fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${rel}${asset('style.css')}">
  <link rel="stylesheet" href="${rel}${asset('archive-link.css')}">
  <link rel="stylesheet" href="${rel}${asset('voice.css')}">
  <link rel="stylesheet" href="${rel}${asset('shelf.css')}">
  <script type="application/json" id="ui">${JSON.stringify(ui).replaceAll('<', '\\u003c')}</script>
  <script defer src="${rel}${asset('languages.js')}"></script>
  <script defer src="${rel}${asset('tracks.js')}"></script>
  ${id ? '' : `<script defer src="${rel}${asset('page.js')}"></script>`}
  <script defer src="${rel}${asset('shelf.js')}"></script>
  <script defer src="${rel}${asset('player.js')}"></script>
  <script defer src="${rel}${asset('contact.js')}"></script>
  <script defer src="${rel}${asset('voice.js')}"></script>
  <noscript><style>.compose-main{display:none!important}body:not([data-track]) :is(.transcript-head,.note),.choice,.dock,.transcript-head label,.search,#tracks button{display:none}</style></noscript>
</head>
<body data-root="${rel}"${id ? ' data-track="' + id + '"' : ''}>
  ${article || home}
${fill('player', { ...c, ...links, versions, seconds, duration: stamp(Math.round(seconds)), heading: id ? 'h2' : 'h3' })}
      ${id ? `<noscript><audio controls preload="none" src="${rel}${audio(lang, id)}"><a href="${rel}${audio(lang, id)}">${c.listen}</a></audio></noscript>` : ''}
      <p class="note"><span data-label="notice">${c.notice}</span> ${info.caution} <a id="context" target="_blank" rel="noopener noreferrer" href="${sources[active]}">${c[active].context}</a></p>
      <div id="lines"${id ? '' : ' data-nosnippet'}>${transcript}</div>
      ${id ? '' : `<p class="about-library">${info.about}</p>`}
      ${links.footer}
      <div class="formats"><a href="${href(lang)}feed.xml" type="application/rss+xml">RSS</a><a href="./index.md" type="text/markdown">Markdown</a></div>
      ${foot}
    </div>
  </${id ? 'main' : 'section'}>
  ${links.dialog}
</body>
</html>
`;
  mkdirSync(folder, { recursive: true });
  publish.add({
    lang,
    id,
    info,
    title,
    meta,
    voiceLabel: voiceLabel(c, active, lang),
    html: html.replace(/^[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n'),
  });
  return page;
}
const pages = languages.flatMap((lang) => [null, ...ids].map((id) => build(lang, id)));
buildLectures({root,origin,esc,asset,record:publish.record,site,speaker,curator});
publish.finish();
console.log(pages.join('\n'));

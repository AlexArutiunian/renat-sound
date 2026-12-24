import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

export const archivePath = 'en/lectures/';
const labels = { workshop: 'Workshop', qa: 'Q&A', lecture: 'Conference' };
const folder = new URL('../content/lectures/en/', import.meta.url);
const items = readdirSync(folder)
  .filter((name) => /^\d{4}\.json$/.test(name))
  .flatMap((file) => JSON.parse(readFileSync(new URL(file, folder))))
  .sort((a, b) => b.date.localeCompare(a.date));
const dateText = (item) =>
  new Date(item.date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
const clock = (seconds) => new Date(seconds * 1000).toISOString().slice(11, 19);
const pathFor = (item) => archivePath + item.date + '/';
const formatLabel = (item) =>
  labels[item.kind] + (item.number && item.kind === 'workshop' ? ' №' + item.number : '');
const badge = (item) =>
  item.format ? ' · ' + (item.format === 'notes' ? 'Notes' : 'Excerpt') : '';
const count = (n) => n.toLocaleString('en-US');
const textLength = (item) => item.paragraphs.join(' ').split(/\s+/).length;
const src = (item) => 'https://aajonus.net/' + item.source;
const speakerName = 'Aajonus Vonderplanitz';
const section = 'Lecture archive';
const archiveTitle = speakerName + ' — lectures, workshops and Q&A transcripts';
const summary =
  'Read and search ' +
  items.length +
  ' English texts from 1997–2013. Browse by year or format, find words in the transcripts and share individual passages.';
const note =
  'These historical texts reflect the speakers’ views. They may contain transcription errors and are not medical guidance.';
const searchIcon =
  '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';

export function lecturePath(number) {
  const item = items.find((row) => row.number === Number(number));
  assert(item, 'Missing transcript for ' + number);
  return pathFor(item);
}

// One small JSON file per hash bucket. Only the first paragraph for each
// word and lecture is needed. The browser never downloads the whole corpus.
function indexWords(root) {
  const buckets = Array.from({ length: 128 }, () => Object.create(null));
  items.forEach((item) => {
    const seen = new Set();
    item.paragraphs.forEach((text, i) => {
      for (const token of text.toLowerCase().match(/[a-z0-9]{2,}/g) || []) {
        if (seen.has(token)) continue;
        seen.add(token);
        let hash = 0;
        for (const c of token) hash = (hash * 31 + c.charCodeAt(0)) & 127;
        (buckets[hash][token] ??= []).push(item.date, i + 1);
      }
    });
  });
  const json = buckets.map((b) => JSON.stringify(b));
  const version = createHash('sha256').update(json.join('')).digest('hex').slice(0, 12);
  const dir = join(root, archivePath, 'words', version);
  mkdirSync(dir, { recursive: true });
  json.forEach((s, i) => writeFileSync(join(dir, i + '.json'), s));
  return version;
}

export function buildLectures({ root, origin, esc, asset, record, site, speaker, curator }) {
  const version = indexWords(root);
  const base = origin + archivePath;
  const numbers = items.filter((item) => item.number).map((item) => item.number);
  assert.equal(new Set(numbers).size, numbers.length, 'Duplicate workshop number');
  const years = [...new Set(items.map((item) => item.date.slice(0, 4)))];
  const unique = new Set();
  const catalog = [];
  const card = (item) => {
    const date = item.date,
      title = formatLabel(item);
    const place = item.kind === 'lecture' ? 'Cancer Control Society' : item.place;
    const label =
      item.kind === 'workshop' && item.title.startsWith('Nutritional')
        ? 'Primal Diet crash course'
        : place;
    return `<li data-kind="${item.kind}" data-date="${date}" data-number="${item.number || ''}"><a href="./${date}/">
    <time datetime="${date}">${dateText(item)}</time>
    <span><b>${esc(title + badge(item))}</b>${label ? '<small>' + esc(label) + '</small>' : ''}</span>
    <span class="length">${count(item.words)} words</span><i aria-hidden="true">↗</i></a></li>`;
  };
  for (const item of items) {
    assert(!unique.has(item.date) && new Date(item.date).toISOString().startsWith(item.date));
    unique.add(item.date);
    assert(labels[item.kind] && /^[a-z0-9-]+$/.test(item.source));
    item.words = textLength(item);
    assert(
      item.words > 250 && item.paragraphs.every((p) => p.trim() && !/https?:\/\/|@|\d{10}/.test(p)),
      item.date,
    );
    let last = -1;
    for (const [p, sec] of Object.entries(item.anchors || {})) {
      assert(item.paragraphs[p - 1] && Number.isInteger(sec) && sec > last);
      last = sec;
    }
    const url = origin + pathFor(item);
    catalog.push({
      date: item.date,
      title: item.title,
      url,
      markdown: url + 'index.md',
      source: src(item),
      format: item.format || 'transcript',
      kind: item.kind,
      language: 'en',
      words: item.words,
    });
  }
  writeFileSync(join(root, archivePath, 'catalog.json'), JSON.stringify(catalog));
  const header = (
    back,
    name,
  ) => `<header><a href="/en/" class="brand" lang="en"><img width="30" height="30" src="/mark.svg" alt="">Renat Sound</a>
    <a class="return" href="${back}">← ${name}</a></header>`;
  const filters = `<div class="filters" hidden>
      <label class="find">${searchIcon}<input id="term" type="search" maxlength="96" aria-label="Search lectures" autocomplete="off" placeholder="Search words, dates or places"></label>
      <select id="year" aria-label="Year"><option value="">All years</option>${years.map((y) => '<option>' + y + '</option>').join('')}</select>
      <select id="kind" aria-label="Format"><option value="">All formats</option>${Object.entries(
        labels,
      )
        .map(([v, s]) => '<option value="' + v + '">' + esc(s) + '</option>')
        .join('')}</select>
    </div>`;
  const list = `${header('../', 'Audio library')}
    <main class="archive">
      <div class="cover">
        <div><p class="kicker">Renat Sound &nbsp; / &nbsp; 1997 – 2013</p>
        <h1>Lecture <em>archive</em></h1>
        <p class="byline">${speakerName} <span>·</span> English</p></div>
        <div class="volumes" aria-hidden="true">${years.map((y, i) => `<i style="--h:${[67, 75, 90, 84, 68, 85, 97, 96, 73, 81, 69, 76, 89, 80, 74, 89, 82][i] || 73}%">${y}</i>`).join('')}</div>
      </div>
      ${filters}
      <div class="count"><span id="results" role="status">${items.length} texts</span><button hidden id="reset">Clear filters</button><span>Newest first</span></div>
      <ol id="entries" data-index="${version}">${items.map(card).join('\n')}</ol>
      <aside>${note} Transcriptions from <a href="https://aajonus.net/">Aajonus.net</a> with approximate timing from matching recordings. <a href="catalog.json">JSON</a></aside>
    </main>`;
  const article = (item, i) => {
    const { date, place, paragraphs, anchors = {} } = item;
    const selections = Object.entries(anchors)
      .map(([p, sec]) => `<option value="p${p}">≈ ${clock(sec)}</option>`)
      .join('');
    const navigate = (other, dir) =>
      other ? `<a href="../${other.date}/">${dir} · ${dateText(other)}</a>` : '';
    return `${header('../', section)}
      <main class="reader">
        <p class="kicker">${esc(formatLabel(item) + badge(item))}</p>
        <h1>${dateText(item)}</h1>
        <p class="byline">${speakerName}${place ? ' · ' + esc(place) : ''}</p>
        <p class="source">${esc(item.title)} · ${count(item.words)} words · English</p>
        <aside>${note}</aside>
        <div class="toolbar" hidden>
          <label class="find">${searchIcon}<input type="search" placeholder="Find in text" aria-label="Find in text" id="phrase" maxlength="160"></label>
          <span id="hits" role="status"></span>
          <button id="prev" aria-label="Previous occurrence" disabled>↑</button><button id="next" aria-label="Next occurrence" disabled>↓</button>
          ${selections ? '<select id="jump" aria-label="Jump to approximate recording time"><option value="">Time</option>' + selections + '</select>' : ''}
          <button id="size" aria-label="Change text size">Aa</button>
          <progress aria-label="Reading progress" max="1" value="0"></progress>
        </div>
        <article>${paragraphs
          .map((text, j) => {
            const p = j + 1,
              marker = anchors[p];
            const speaker = text.match(/^(Q\d*|A|G|AV|Presenter):\s+/);
            const prefix = speaker ? '<b>' + esc(speaker[1]) + ':</b> ' : '';
            const time =
              marker === undefined ? '' : '<span class="stamp">≈ ' + clock(marker) + '</span>';
            return `<p id="p${p}">${time}<a class="anchor" aria-label="Link to paragraph ${p}" href="#p${p}">§</a>${prefix}<span class="speech">${esc(text.slice(speaker?.[0].length || 0))}</span></p>`;
          })
          .join('\n')}</article>
        <aside>Source · <a href="${src(item)}">${esc(item.title)}</a> at Aajonus.net<br>${item.format === 'notes' ? 'Notes' : 'Transcription'} by ${esc(item.credit)}. ${selections ? 'Times are approximate and refer to the original recording.' : ''} <a href="./index.md">Markdown</a></aside>
        <nav>${navigate(items[i + 1], 'Older')}${navigate(items[i - 1], 'Newer')}</nav>
      </main>`;
  };
  function render(item, i) {
    const route = item ? pathFor(item) : archivePath,
      url = origin + route;
    const title = (item ? speakerName + ' — ' + item.title : archiveTitle) + ' | Renat Sound';
    const description = item
      ? [
          formatLabel(item) + badge(item),
          dateText(item),
          item.place,
          'English ' + (item.format || 'transcript') + ' · ' + count(item.words) + ' words',
          item.anchors
            ? 'Search the text and jump to approximate recording times.'
            : 'Read and search the text.',
        ]
          .filter(Boolean)
          .join(' · ')
      : summary;
    const meta = {
      '@type': item ? 'Article' : 'CollectionPage',
      url,
      name: title,
      description,
      inLanguage: 'en',
      about: { '@id': speaker['@id'] },
      isPartOf: { '@id': site['@id'] },
      publisher: { '@id': curator['@id'] },
      ...(item
        ? {
            headline: item.title,
            wordCount: item.words,
            temporalCoverage: item.date,
            isBasedOn: src(item),
            creditText: item.credit,
          }
        : {
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: items.length,
              itemListElement: catalog.map((r, j) => ({
                '@type': 'ListItem',
                position: j + 1,
                url: r.url,
              })),
            },
          }),
    };
    const graph = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [site, meta, curator, speaker],
    }).replaceAll('<', '\\u003c');
    const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-snippet:-1">
<link rel="canonical" href="${url}">
<link rel="alternate" type="text/markdown" href="${url}index.md">
<meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:site_name" content="Renat Sound">
<meta property="og:type" content="${item ? 'article' : 'website'}">
<meta property="og:image" content="${origin}cards/en-home.png">
<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/${asset('lectures.css')}">
<script type="application/ld+json">${graph}</script>
<script defer src="/${asset('lectures.js')}"></script>
</head><body>
${item ? article(item, i) : list}
<footer><a href="#top">Back to top ↑</a><a href="${item ? '../' : '../#collection'}">${item ? section : 'Audio library'}</a></footer>
</body></html>`;
    const body = item
      ? [
          'Source: [' + item.title + '](' + src(item) + ') · ' + item.credit,
          note,
          ...item.paragraphs.map(
            (p, j) =>
              '[' +
              (item.anchors?.[j + 1] !== undefined
                ? '≈ ' + clock(item.anchors[j + 1])
                : '§ ' + (j + 1)) +
              '](' +
              url +
              '#p' +
              (j + 1) +
              ') ' +
              p.replace(/[\\`*_[\]<>|]/g, '\\$&'),
          ),
        ]
      : [summary, ...catalog.map((r) => '- [' + r.title + '](' + r.markdown + ')')];
    const md = ['# ' + title, '[Renat Sound](' + url + ')', ...body].join('\n\n');
    mkdirSync(join(root, route), { recursive: true });
    writeFileSync(join(root, route, 'index.html'), html + '\n');
    writeFileSync(join(root, route, 'index.md'), md + '\n');
    record(url, JSON.stringify(item || catalog));
  }
  render(null);
  items.forEach(render);
  console.log(items.length + ' English lecture texts at ' + base);
}

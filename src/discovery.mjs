import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { names } from './content.mjs';

const historyFile = new URL('./page-history.json', import.meta.url);
const digest = (value) => createHash('sha256').update(value).digest('hex');
const mdText = (s) => s.replace(/[\\`*_[\]<>|]/g, '\\$&').replace(/\s+/g, ' ');

export function discovery({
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
}) {
  const previous = existsSync(historyFile) ? JSON.parse(readFileSync(historyFile, 'utf8')) : {};
  const history = {};
  const records = [];
  const today = new Date().toISOString().slice(0, 10);
  const write = (file, text) => writeFileSync(join(root, file), text.trim() + '\n');
  function record(page, content) {
    const fingerprint = digest(content);
    const lastmod = previous[page]?.fingerprint === fingerprint ? previous[page].lastmod : today;
    history[page] = {lastmod, fingerprint};
  }
  const markdown = (l, n) => url(l, n) + 'index.md';
  const workshopTitle = (l, n) => copy[l].prefix + Number(n) + ' — ' + copy[l][n].theme;

  function add({ lang, id, html, title, info, meta, voiceLabel }) {
    const page = url(lang, id),
      c = copy[lang],
      audio = id && meta.mainEntity;
    // Changes to the stylesheet or player bundle alone do not mark a page as fresh.
    const fingerprint = digest(
      JSON.stringify([
        meta,
        info,
        id ? c.originalText : c.archive,
        c.details,
        c.notice,
        c.preview,
        c.request,
        c[id]?.context,
        sources[id],
        id && lines[id].map((row) => row[lang].slice(0, 2)),
        id && digest(readFileSync(join(root, audio.contentUrl.slice(origin.length)))),
      ]),
    );
    const lastmod = previous[page]?.fingerprint === fingerprint ? previous[page].lastmod : today;
    history[page] = { lastmod, fingerprint };
    let body;
    if (id) {
      records.push({
        url: page,
        markdown: markdown(lang, id),
        language: lang,
        workshop: Number(id),
        title,
        summary: c[id].summary,
        speaker: 'Aajonus Vonderplanitz',
        recordingDate: audio.temporalCoverage,
        source: url('en', id),
        originalLanguage: 'en',
        preview: true,
        sourceExcerptSeconds: 300,
        audio: {
          url: audio.contentUrl,
          language: audio.inLanguage,
          synthetic: audio.inLanguage !== 'en',
          duration: audio.duration,
        },
        notice: [c.notice, info.caution, c[id].context].join(' '),
        contextSource: sources[id],
        chapters: info.chapters.map(({ index, ...section }) => section),
      });
      body = [
        c[id].summary,
        [audio.temporalCoverage, names[lang], voiceLabel, c.preview].join(' · '),
        '[' +
          c.listen +
          '](' +
          page +
          ') · [MP3](' +
          audio.contentUrl +
          ') · [' +
          info.original +
          '](' +
          url('en', id) +
          ')',
        c.notice + ' ' + info.caution + ' [' + c[id].context + '](' + sources[id] + ')',
        '## ' + c.transcript,
      ];
      lines[id].forEach((row, i) => {
        const section = info.chapters.find((ch) => ch.index === i);
        if (section) body.push('### ' + section.name);
        body.push(
          '[' +
            stamp(row[lang][0]) +
            '](' +
            page +
            '#' +
            id +
            '/' +
            lang +
            '/p' +
            i +
            ') ' +
            mdText(row[lang][1]),
        );
      });
    } else {
      body = [
        info.about,
        id ? c.originalText : c.archive,
        c.details,
        '## Aajonus Vonderplanitz',
        ...ids.map(
          (n) =>
            '[' +
            workshopTitle(lang, n) +
            '](' +
            url(lang, n) +
            ')\n\n' +
            c[n].summary +
            ' [' +
            c.transcript +
            '](' +
            markdown(lang, n) +
            ')',
        ),
      ];
    }
    write(
      route(lang, id) + 'index.md',
      [
        '# ' + title,
        '[Renat Sound](' + page + ') · ' + c.selection,
        ...body,
        '[' +
          c.request +
          '](' +
          page +
          '#contact) · [Telegram](' +
          curator.sameAs[0] +
          ') · [YouTube](' +
          curator.sameAs[1] +
          ')',
      ].join('\n\n'),
    );
    write(route(lang, id) + 'index.html', html);
  }

  function finish() {
    write(
      'catalog.json',
      JSON.stringify(
        {
          name: 'Renat Sound',
          url: origin,
          curator: curator.name,
          contact: curator.sameAs[0],
          recordings: records,
        },
        null,
        2,
      ),
    );
    write(
      'llms.txt',
      [
        '# Renat Sound',
        '> Alexrenat’s multilingual audio library. Each free preview covers the first five minutes of a workshop by Aajonus Vonderplanitz. The original audio is English. Translated narration uses AI and varies in duration.',
        'These are archival personal accounts. Transcripts and translations may contain errors. The workshop pages include context and independent sources for health claims.',
        '## Collection',
        '- [English lecture archive](' + origin + 'en/lectures/index.md) · [machine-readable catalog](' + origin + 'en/lectures/catalog.json). Historical workshops, Q&A and talks with source credits and paragraph links.',
        '- [Recording catalog](' +
          origin +
          'catalog.json): Dates, languages, audio, transcript URLs and chapter offsets in seconds.',
        '- [English collection](' + markdown('en') + '): Original recordings and transcripts.',
        '- [Russian collection](' + markdown('ru') + '): Russian translations and narration.',
        '- [Contact Alexrenat](' + origin + 'en/#contact): Full recordings and language requests.',
        '- [Alexrenat on Telegram](' + curator.sameAs[0] + '): Direct chat with the curator.',
        ...ids.map(
          (n) =>
            '## ' +
            workshopTitle('en', n) +
            ' (' +
            records.find((r) => r.workshop === Number(n)).recordingDate +
            ')\n\n' +
            languages
              .map(
                (l) =>
                  '- [' +
                  names[l] +
                  ' — ' +
                  copy[l][n].theme +
                  '](' +
                  markdown(l, n) +
                  '): Timestamped transcript and links to the player.',
              )
              .join('\n'),
        ),
      ].join('\n\n'),
    );
    for (const l of languages) {
      const feed = url(l) + 'feed.xml';
      const items = records
        .filter((r) => r.language === l)
        .map((r) => {
          const file = join(root, r.audio.url.slice(origin.length));
          return `    <item>
      <title>${esc(r.title)}</title>
      <link>${r.url}</link>
      <guid isPermaLink="true">${r.url}</guid>
      <description>${esc([r.summary, copy[l].preview, r.audio.synthetic ? copy[l].ai : copy[l].original, r.notice].join(' '))}</description>
      <enclosure url="${r.audio.url}" length="${statSync(file).size}" type="audio/mpeg"/>
    </item>`;
        });
      write(
        route(l) + 'feed.xml',
        `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(copy[l].title)}</title>
    <link>${url(l)}</link>
    <atom:link href="${feed}" rel="self" type="application/rss+xml"/>
    <language>${l}</language>
    <description>${esc(copy[l].description)}</description>
${items.join('\n')}
  </channel>
</rss>`,
      );
    }
    write(
      'sitemap.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.entries(history)
  .map(([page, row]) => `  <url><loc>${page}</loc><lastmod>${row.lastmod}</lastmod></url>`)
  .join('\n')}
</urlset>`,
    );
    write(
      'robots.txt',
      `User-agent: *
Allow: /

Sitemap: ${origin}sitemap.xml`,
    );
    if (process.argv.includes('--update-dates'))
      writeFileSync(historyFile, JSON.stringify(history, null, 2) + '\n');
  }
  return { add, finish, record };
}

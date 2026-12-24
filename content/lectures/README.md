# English lecture archive

[Read the archive](https://renatsound.github.io/en/lectures/) · [Catalog](https://renatsound.github.io/en/lectures/catalog.json)

This reading edition groups 139 dated texts by year. The source collection is [Aajonus.net](https://aajonus.net/) and its [Markdown archive](https://github.com/aajonusnet/aajonusnet). Each entry preserves the original title, source link and transcription credit. The September 1997 item is a set of notes by Thomas E. Billings. The June 2011, May 2006 and May 2000 partial texts are marked as excerpts. This edition omits media references and redacts contact details. The speakers’ personal views are not medical guidance.

Dates identify the events. The optional workshop numbers correspond to recordings in the Renat Sound library. Approximate recording positions were matched against local speech recognition transcripts using sequences of seven consecutive words. These are navigation aids, not exact audio cuts. Multiple recordings of the same event share one reading page.

The build reads one JSON file per year under `en/`. Each record contains `date`, `kind`, `source`, `title`, `credit`, `place` and an array of plain text `paragraphs`. Optional `anchors` map one-based paragraph numbers to approximate seconds. Preserve paragraph order when correcting text so that shared links keep working. Update dates with `npm run dates` and run `npm test`. For browser checks, pass the site root with a trailing slash to `node tests/check-lectures.cjs`.

The static HTML, Markdown and partitioned search index are generated in `dist/en/lectures/`. A page can be read with scripting disabled. Word search loads only the required index partitions. There is no audio preload or account requirement.

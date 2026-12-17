import { locales } from './content.mjs';

// Phrase indices stay aligned across translations. Audio offsets vary by language.
const boundaries = { 54: [0, 14, 29, 34], '01': [0, 7, 17, 25] };

export function guide(lang, id, lines, durations, url) {
  const { guide, workshops } = locales[lang];
  const chapters = id
    ? boundaries[id].map((index, i, indices) => ({
        name: workshops[id].chapters[i],
        index,
        url: url(lang, id) + '#' + id + '/' + lang + '/p' + index,
        startOffset: lines[id][index][lang][0],
        endOffset: lines[id][indices[i + 1]]?.[lang][0] ?? durations[id][lang],
      }))
    : [];
  return { ...guide, chapters };
}

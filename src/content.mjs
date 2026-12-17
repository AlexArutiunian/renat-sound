import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const project = fileURLToPath(new URL('../', import.meta.url));
const json = (path) => JSON.parse(readFileSync(join(project, path + '.json'), 'utf8'));
export const root = join(project, 'dist');
export const languages = json('content/languages');
export const ids = ['54', '01'];
assert.equal(new Set(languages).size, languages.length);
for (const lang of languages) assert.match(lang, /^[a-z]{2}$/);
const perLanguage = (fn) => Object.fromEntries(languages.map((lang) => [lang, fn(lang)]));
export const locales = perLanguage((lang) => json('locales/' + lang));
export const names = perLanguage((lang) => locales[lang].name);
export const regions = perLanguage((lang) => locales[lang].region);
export const copy = perLanguage((lang) => {
  const { page, player, contacts, workshops } = locales[lang];
  return { ...page, ...player, ...contacts, ...workshops };
});

function checkFields(value, reference, path) {
  if (typeof reference === 'string') {
    assert.equal(typeof value, 'string', path);
    if (!path.endsWith('.format')) assert.ok(value.trim(), path);
    const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort();
    assert.deepEqual(placeholders(value), placeholders(reference), path);
    return;
  }
  assert.deepEqual(Object.keys(value).sort(), Object.keys(reference).sort(), path);
  for (const key of Object.keys(reference)) checkFields(value[key], reference[key], path + '.' + key);
}

export const lines = {},
  durations = {},
  recordings = {};
const libraryIndex = json('content/library/index');
const savePack = (name, data) =>
  writeFileSync(join(root, 'library', name + '.json'), JSON.stringify(data) + '\n');

export function prepare() {
  mkdirSync(root, { recursive: true });
  for (const file of readdirSync(root)) rmSync(join(root, file), { force: true, recursive: true });
  for (const folder of ['static', 'src/scripts', 'src/styles'])
    cpSync(join(project, folder), root, { recursive: true });
  mkdirSync(join(root, 'library'));
  savePack('index', libraryIndex);
  for (const lang of languages) {
    checkFields(locales[lang], locales.en, lang);
    const pack = json('content/library/' + lang);
    assert.deepEqual(Object.keys(pack).sort(), Object.keys(libraryIndex).sort(), lang);
    for (const [id, item] of Object.entries(pack)) {
      assert.equal(item.lines.length, libraryIndex[id].times.length, lang + '/' + id);
      assert.ok(item.title && item.lines.every((line) => line.trim()), lang + '/' + id);
    }
    savePack(lang, pack);
  }

  for (const id of ids) {
    const versions = json('content/workshop-' + id);
    const count = versions.en.phrases.length;
    lines[id] = Array.from({ length: count }, () => ({}));
    durations[id] = perLanguage((lang) => versions[lang].duration);
    recordings[id] = perLanguage((lang) => versions[lang].audio);
    for (const [lang, version] of Object.entries(versions)) {
      assert.ok(languages.includes(lang));
      const size = statSync(join(root, 'audio', id + '-' + version.audio + '.mp3')).size;
      assert.equal(version.phrases.length, count, id + '/' + lang);
      version.phrases.forEach(({ start, text, from, to, offset }, i) => {
        const path = id + '/' + lang + '/' + i;
        assert.ok(text.trim() && (i ? start > version.phrases[i - 1].start : start === 0), path);
        assert.ok(
          start < version.duration && from >= 0 && from < to && to <= size && Number.isFinite(offset),
          path,
        );
        lines[id][i][lang] = [start, text, from, to, offset];
      });
    }
  }
  const tracks = { transcripts: lines, durations, recordings };
  writeFileSync(
    join(root, 'tracks.js'),
    Object.entries(tracks)
      .map(([key, data]) => 'const ' + key + ' = ' + JSON.stringify(data) + ';\n')
      .join(''),
  );
}

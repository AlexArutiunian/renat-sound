(() => {
  const $ = (id) => document.getElementById(id);
  const entries = $('entries');
  if (entries) {
    const list = [...entries.children];
    const index = new Map();
    const search = $('term'),
      year = $('year'),
      kind = $('kind');
    const initial = new URLSearchParams(location.search);
    search.value = initial.get('q') || '';
    year.value = initial.get('year') || '';
    kind.value = initial.get('kind') || '';
    const words = async (word) => {
      let bucket = 0;
      for (const c of word) bucket = (bucket * 31 + c.charCodeAt(0)) & 127;
      if (!index.has(bucket)) {
        const path = './words/' + entries.dataset.index + '/' + bucket + '.json';
        index.set(
          bucket,
          fetch(path)
            .then((r) => {
              if (!r.ok) throw Error();
              return r.json();
            })
            .catch((e) => {
              index.delete(bucket);
              throw e;
            }),
        );
      }
      const data = await index.get(bucket);
      const hits = new Map();
      if (Object.hasOwn(data, word)) {
        const pairs = data[word];
        for (let i = 0; i < pairs.length; i += 2) hits.set(pairs[i], pairs[i + 1]);
      }
      return hits;
    };
    let revision = 0,
      timer;
    function filter() {
      const current = ++revision;
      clearTimeout(timer);
      const q = search.value.toLowerCase().trim();
      const tokens = [...new Set(q.match(/[a-z0-9]+/g) || [])].slice(0, 8);
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (year.value) params.set('year', year.value);
      if (kind.value) params.set('kind', kind.value);
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
      $('reset').hidden = !params.size;
      function show(maps, loading = false, error = false) {
        let n = 0;
        for (const row of list) {
          const { date, kind: format } = row.dataset;
          const link = row.firstElementChild;
          const title = (
            date +
            ' ' +
            link.firstElementChild.textContent +
            ' ' +
            link.children[1].textContent
          ).toLowerCase();
          const isNumber = /^(?:#|№)\s*\d+$/.test(q);
          let p, match;
          row.hidden =
            (year.value && !date.startsWith(year.value)) ||
            (kind.value && format !== kind.value) ||
            (isNumber && Number(row.dataset.number) !== Number(q.slice(1))) ||
            (q && !tokens.length && !title.includes(q)) ||
            !tokens.every((token, i) => {
              if (isNumber || title.includes(token)) return true;
              const hit = maps[i]?.get(date);
              if (!hit) return false;
              if (!p) {
                p = hit;
                match = token;
              }
              return true;
            });
          link.href = './' + date + '/' + (p ? '?find=' + match + '#p' + p : '');
          if (!row.hidden) n++;
        }
        $('results').textContent = loading
          ? 'Searching…'
          : error
            ? 'Offline · titles only'
            : n
              ? n + (n === 1 ? ' text' : ' texts')
              : 'No matches';
      }
      if (/^(?:#|№)\s*\d+$/.test(q) || !tokens.some((t) => t.length >= 2)) return show([]);
      show([], true);
      timer = setTimeout(async () => {
        try {
          const maps = await Promise.all(tokens.map((t) => (t.length > 1 ? words(t) : null)));
          if (revision === current) show(maps);
        } catch {
          if (revision === current) show([], false, true);
        }
      }, 280);
    }
    $('reset').onclick = () => {
      search.value = year.value = kind.value = '';
      filter();
      search.focus();
    };
    for (const input of [search, year, kind]) input.oninput = filter;
    document.querySelector('.filters').hidden = false;
    filter();
    return;
  }

  const article = document.querySelector('article');
  const bar = document.querySelector('.toolbar');
  const progress = bar.querySelector('progress');
  const phrase = $('phrase');
  const speeches = [...article.querySelectorAll('.speech')];
  let matches = [],
    cursor = -1,
    timeout;
  function showHit(i, scroll = true) {
    matches[cursor]?.classList.remove('active');
    cursor = matches.length ? (i + matches.length) % matches.length : -1;
    const mark = matches[cursor];
    $('hits').textContent = phrase.value.trim()
      ? mark
        ? cursor + 1 + '/' + matches.length
        : '0'
      : '';
    $('prev').disabled = $('next').disabled = !mark;
    if (mark) {
      mark.classList.add('active');
      if (scroll) mark.scrollIntoView({ block: 'center' });
    }
  }
  function find(initial = false) {
    for (const node of new Set(matches.map((m) => m.parentNode)))
      node.textContent = node.textContent;
    matches = [];
    const term = phrase.value.trim().toLowerCase();
    if (term.length >= 2)
      for (const node of speeches) {
        const text = node.textContent,
          normalized = text.toLowerCase();
        let pos = 0,
          at = normalized.indexOf(term);
        if (at < 0) continue;
        const frag = document.createDocumentFragment();
        while (at >= 0) {
          const mark = document.createElement('mark');
          mark.textContent = text.slice(at, at + term.length);
          matches.push(mark);
          frag.append(text.slice(pos, at), mark);
          pos = at + term.length;
          at = normalized.indexOf(term, pos);
        }
        frag.append(text.slice(pos));
        node.replaceChildren(frag);
      }
    const selected = initial
      ? matches.findIndex((m) => '#' + m.closest('p').id === location.hash)
      : -1;
    showHit(Math.max(0, selected), !initial);
  }
  phrase.oninput = () => {
    clearTimeout(timeout);
    timeout = setTimeout(find, 160);
  };
  phrase.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      showHit(cursor + (e.shiftKey ? -1 : 1));
    }
  };
  $('next').onclick = () => showHit(cursor + 1);
  $('prev').onclick = () => showHit(cursor - 1);
  if ($('jump'))
    $('jump').onchange = (e) => {
      if (e.target.value) location.hash = e.target.value;
    };
  $('size').onclick = () => {
    const focus = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('p');
    const y = focus?.getBoundingClientRect().top;
    article.dataset.size = { large: 'small', small: 'normal' }[article.dataset.size] || 'large';
    if (focus) scrollBy(0, focus.getBoundingClientRect().top - y);
  };
  bar.hidden = false;
  phrase.value = (new URLSearchParams(location.search).get('find') || '').slice(0, 160);
  if (phrase.value) find(true);
  function update() {
    progress.value = Math.min(
      1,
      Math.max(0, (innerHeight - article.getBoundingClientRect().top) / article.offsetHeight),
    );
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();

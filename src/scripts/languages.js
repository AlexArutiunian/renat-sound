const pageStrings = JSON.parse(document.getElementById('ui').textContent);
(() => {
  const menu = document.querySelector('.language-menu');
  const links = [...menu.querySelectorAll('a')];
  const suggestion = document.querySelector('#suggest');
  const current = document.documentElement.lang;
  const key = 'renatsound.language';
  const save = (lang) => {
    try {
      localStorage.setItem(key, lang);
    } catch {}
  };
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const candidates = [saved, ...(navigator.languages || [navigator.language])];
  const preferred = candidates
    .filter(Boolean)
    .map((tag) => {
      const base = tag.toLowerCase().split('-')[0];
      return base === 'nb' ? 'no' : base;
    })
    .map((code) => links.find((link) => link.lang === code))
    .find(Boolean);
  if (preferred && preferred.lang !== current && !/^#[0-9]{2}\//.test(location.hash)) {
    suggestion.hidden = false;
    suggestion.lang = preferred.lang;
    suggestion.href = preferred.href;
    suggestion.textContent = preferred.textContent + ' →';
  }
  for (const link of [...links, suggestion]) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      save(link.lang);
      menu.open = false;
      if (link.lang === current) {
        event.preventDefault();
        suggestion.hidden = true;
      } else if (location.hash === '#collection') {
        link.hash = 'collection';
      }
    });
  }
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });
})();

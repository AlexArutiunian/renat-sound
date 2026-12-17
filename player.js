(() => {
  const $ = selector => document.querySelector(selector);
  const audio = $('audio');
  const seek = $('#seek');
  const query = $('#query');
  const single = $('#single');
  const lines = $('#lines');
  const article = document.body.dataset.track;

  const versions = $('#versions');
  // Keep the native select's keyboard, touch and accessibility behavior.
  const richPicker = CSS.supports('appearance', 'base-select') && 'HTMLSelectedContentElement' in window;
  if (richPicker) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.append(document.createElement('selectedcontent'));
    versions.prepend(trigger);
    for (const option of versions.options) {
      const flag = document.createElement('img');
      flag.className = 'flag';
      flag.alt = '';
      flag.src = document.body.dataset.root + 'flags/' + option.dataset.region.toLowerCase() + '.svg';
      const name = document.createElement('bdi');
      name.lang = option.value;
      name.textContent = option.dataset.name;
      option.replaceChildren(flag, name, document.createElement('small'));
    }
    versions.classList.add('rich');
  }
  const dates = { '54': '2013-06-22', '01': '1998-06-27' };
  const labels = {
    ru: {
      open: 'Перейти к подборке', selection: 'Подборка Alexrenat', back: 'Наверх',
      workshop: 'Семинар №',
      audioLang: 'Язык лекции', ai: 'ИИ-озвучка', original: 'Оригинал',
      play: 'Слушать', pause: 'Пауза', rewind: 'Назад на 10 секунд', forward: 'Вперёд на 10 секунд',
      seek: 'Позиция в записи', speed: 'Скорость', share: 'Скопировать ссылку на этот момент',
      copied: 'Ссылка скопирована', failed: 'Не удалось загрузить звук. Попробуйте ещё раз.',
      loading: 'Загружаю аудио…', retry: 'Открываю резервную копию…',
      transcript: 'Расшифровка', single: 'Только одна фраза', return: 'К семинарам',
      searchOne: 'Найти фразу в семинаре', search: 'Найти фразу в двух семинарах', empty: 'Совпадений нет. Попробуйте другое слово.',
      notice: 'Архивная запись. В расшифровке и переводе возможны ошибки.',
      '54': 'ВОЗ не выявила причинной связи между прививками и аутизмом.',
      '01': 'Нет доказательств, что диета может вылечить рак.'
    },
    en: {
      open: 'Explore the collection', selection: 'Selected by Alexrenat', back: 'Back to top',
      workshop: 'Workshop #',
      audioLang: 'Lecture language', ai: 'AI voice', original: 'Original',
      play: 'Play', pause: 'Pause', rewind: 'Back 10 seconds', forward: 'Forward 10 seconds',
      seek: 'Playback position', speed: 'Playback speed', share: 'Copy link to this moment',
      copied: 'Link copied', failed: 'Could not load audio. Please try again.',
      loading: 'Loading audio…', retry: 'Trying the backup recording…',
      transcript: 'Transcript', single: 'Play one phrase', return: 'Back to workshops',
      searchOne: 'Find a phrase in this workshop', search: 'Find a phrase in both workshops', empty: 'No matches. Try another word.',
      notice: 'Archive recording. The transcript and translation may contain errors.',
      '54': 'WHO found no causal link between vaccines and autism.',
      '01': 'There is no evidence that diet can cure cancer.'
    }
  };
  const sources = {
    '54': 'https://www.who.int/news/item/11-12-2025-statement-gacvs-vaccines-autism',
    '01': 'https://www.cancer.gov/about-cancer/treatment/cam/diets-supplements'
  };
  let track = article || '54';
  let version = document.documentElement.lang;
  let ui, position = 0, current = 0, stopAt = null, stopTimer, feedback;
  const time = seconds => Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2, '0');
  const key = text => text.toLowerCase().replaceAll('ё', 'е');
  const length = () => durations[track][version];
  const start = index => transcripts[track][index]?.[version][0] ?? length();
  const title = id => ui.workshop + Number(id);

  shelf.init(dates,time,openLink,render);
  let switchId = 0;
  function label(element, text) {
    element.title = text;
    element.setAttribute('aria-label', text);
  }
  function message(text,timeout=3500) {
    clearTimeout(feedback);
    $('#message').textContent = text;
    if (text) feedback = setTimeout(() => $('#message').textContent = '', timeout);
  }
  function updateButton() {
    $('#toggle').classList.toggle('playing', running());
    label($('#toggle'), running() ? ui.pause : ui.play);
  }
  function updatePosition(seconds) {
    position = Math.min(length(), Math.max(0, seconds));
    seek.value = position;
    seek.style.setProperty('--played', position*100/length() + '%');
    $('#elapsed').textContent = time(position === length() ? Math.round(position) : position);
    seek.setAttribute('aria-valuetext', time(position));
    current = transcripts[track].findLastIndex(line => line[version][0] <= position);
    for (const row of lines.querySelectorAll('button')) {
      const active = row.dataset.id === track && +row.value === current;
      if (active && !row.hasAttribute('aria-current')) row.setAttribute('aria-current', 'true');
      if (!active) row.removeAttribute('aria-current');
    }
  }

  function showText() {
    const term = key(query.value.trim());
    lines.replaceChildren();
    lines.lang = version;
    lines.dir = version === 'ar' ? 'rtl' : 'ltr';
    for (const id of term && !article ? [track, ...Object.keys(dates).filter(id => id !== track)] : [track]) {
      let heading = false;
      transcripts[id].forEach((line, index) => {
        const [seconds, text] = line[version];
        const found = key(text).indexOf(term);
        if (found < 0) return;
        if (term && !heading) {
          const h = document.createElement('h4');
          h.textContent = title(id);
          lines.append(h);
          heading = true;
        }
        const row = document.createElement('button');
        row.dataset.id = id;
        row.id = id + '/' + version + '/p' + index;
        row.value = index;
        const stamp = document.createElement('span');
        stamp.textContent = time(seconds);
        const words = document.createElement('span');
        if (term) {
          const mark = document.createElement('mark');
          mark.textContent = text.slice(found, found + term.length);
          words.append(text.slice(0, found), mark, text.slice(found + term.length));
        } else words.textContent = text;
        row.append(stamp, words);
        lines.append(shelf.wrap(row));
      });
    }
    if (!lines.childElementCount) lines.textContent = ui.empty;
    updatePosition(position);
  }

  function render() {
    const lang = document.documentElement.lang;
    ui = {...labels[lang],...pageStrings};
    $('#versions').dataset.recording = track;
    seek.max = length();
    $('#duration').textContent = time(Math.round(length()));
    for (const item of document.querySelectorAll('[data-label]')) {
      item.textContent = ui[item.dataset.label];
      item.lang = lang;
    }
    for (const button of document.querySelectorAll('#tracks button')) {
      button.setAttribute('aria-pressed', button.value === track);
      button.querySelector('i').textContent = time(Math.round(durations[button.value][version]));
      button.querySelector('b').textContent = title(button.value);
      const date=dates[button.value];
      button.querySelector('small').textContent = date.length<10 ? date : new Date(date).toLocaleDateString(lang, {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
      });
    }
    for (const option of versions.options) {
      const l = option.value;
      const voice = l === 'en' ? ui.original : recordings[track][l] === l ? ui.ai : ui.pending;
      if (richPicker) {
        option.querySelector('small').textContent = voice;
      } else {
        const flag = [...option.dataset.region].map(c => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join('');
        option.textContent = flag + '  ' + option.dataset.name + ' · ' + voice;
      }
    }
    versions.value = version;
    for (const link of document.querySelectorAll('.chapters a')) {
      const index = Number(link.dataset.index);
      link.hash = track + '/' + version + '/p' + index;
      link.querySelector('bdi').textContent = time(start(index));
    }
    for (const id of ['seek','rewind','forward','speed','share']) label($('#' + id), ui[id]);
    shelf.render(track,version,ui,title);
    query.placeholder = article ? ui.searchOne : shelf.search;
    query.setAttribute('aria-label', query.placeholder);
    $('#context').hidden = !sources[track];
    $('#context').href = sources[track] || '';
    $('#context').textContent = ui[track];
    updateButton();
    showText();
  }

  // Only load the selected frames in phrase mode. Keep UI times relative to the workshop.
  let pending, objectUrl, stream, offset = 0;
  let attempt = 0, backup = false, watchdog, loadingTimer, wantsPlayback = false;
  const running = () => !!pending || !audio.paused;
  function audioUrl() {
    const path = 'audio/' + track + '-' + recordings[track][version] + '.mp3';
    const localPath = document.body.dataset.root + path;
    if (location.protocol === 'file:') return localPath;
    if (!backup) return localPath + '?v=3';
    // Both Pages sites publish identical MP3s and byte indexes. Keep LAN playback local.
    if (location.hostname === 'renatsound.github.io') {
      return 'https://alexarutiunian.github.io/renat-sound/' + path + '?v=3';
    }
    if (['alexarutiunian.github.io', 'renatsound.pages.dev'].includes(location.hostname)) {
      return 'https://renatsound.github.io/' + path + '?v=3';
    }
    return localPath + '?v=3&retry=1';
  }
  function stopWatching() {
    clearTimeout(watchdog);
    clearTimeout(loadingTimer);
    if ($('#message').hasAttribute('data-loading')) {
      $('#message').removeAttribute('data-loading');
      $('#message').textContent = '';
    }
  }
  function recover() {
    if (!wantsPlayback) return;
    const retry = !backup && location.protocol !== 'file:';
    unload();
    if (retry) {
      backup = true;
      play();
    } else message(ui.failed);
  }
  // An open-ended MP3 request can stall before the first byte. On the mirror,
  // start at the indexed frame and request a small, contiguous window at a time.
  function streamBackup(src) {
    const media = new MediaSource();
    const controller = new AbortController();
    const { signal } = controller;
    const records = transcripts[track];
    const last = records[records.length - 1][version][3];
    let next = records[current][version][2];
    offset = records[current][version][4];
    let buffer, fetching = false;
    async function fill() {
      if (signal.aborted || fetching || !buffer || buffer.updating || media.readyState !== 'open') return;
      try {
        if (next > last) {
          media.endOfStream();
          return;
        }
        if (audio.paused) return;
        const ranges = buffer.buffered;
        if (ranges.length && ranges.end(ranges.length - 1) - audio.currentTime > 18) return;
        fetching = true;
        const end = Math.min(next + 65535, last);
        const response = await fetch(src, { headers: { Range: 'bytes=' + next + '-' + end }, signal });
        if (!response.ok) throw new Error('Audio unavailable');
        const data = await response.arrayBuffer();
        if (signal.aborted) return;
        const chunk = response.status === 206 ? data : data.slice(next, last + 1);
        if (!chunk.byteLength) throw new Error('Empty audio response');
        next += chunk.byteLength;
        buffer.appendBuffer(chunk);
      } catch {
        if (!signal.aborted) recover();
      } finally {
        fetching = false;
      }
    }
    media.addEventListener('sourceopen', () => {
      try {
        buffer = media.addSourceBuffer('audio/mpeg');
        buffer.addEventListener('updateend', fill, { signal });
        fill();
      } catch { recover(); }
    }, { once: true, signal });
    audio.addEventListener('play', fill, { signal });
    audio.addEventListener('timeupdate', fill, { signal });
    stream = controller;
    objectUrl = URL.createObjectURL(media);
  }
  // A stalled media request may never emit an error. Only a moving clock counts
  // as progress, since metadata and "playing" can arrive before actual playback.
  function watchPlayback() {
    stopWatching();
    const id = attempt;
    const from = audio.hasAttribute('src') ? audio.currentTime : position - offset;
    loadingTimer = setTimeout(() => {
      if (id !== attempt || !running() || audio.currentTime > from) return;
      clearTimeout(feedback);
      $('#message').setAttribute('data-loading', '');
      $('#message').textContent = backup ? ui.retry : ui.loading;
    }, 750);
    watchdog = setTimeout(() => {
      if (id !== attempt || !running()) return;
      if (audio.currentTime > from) watchPlayback();
      else recover();
    }, backup ? 15000 : 3500);
  }
  function unload(keepSource = false) {
    wantsPlayback = false;
    attempt++;
    stopWatching();
    if (!keepSource) backup = false;
    pending?.abort();
    pending = null;
    stream?.abort();
    stream = null;
    clearTimeout(stopTimer);
    stopAt = null;
    offset = 0;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    updateButton();
  }
  function jump(seconds, resume = running()) {
    if (pending || (objectUrl && !(shelf.bundled(track,version)))) unload(true);
    clearTimeout(stopTimer);
    stopAt = null;
    updatePosition(seconds);
    if (audio.hasAttribute('src')) audio.currentTime = position;
    if (resume) play();
  }
  async function play() {
    if (versions.value!==version) return;
    if (position >= length()) jump(0, false);
    if (audio.error) unload();
    const dynamic = shelf.bundled(track,version);
    const src = dynamic ? null : audioUrl();
    const id = ++attempt;
    wantsPlayback = true;
    message('');
    if (dynamic && !audio.hasAttribute('src')) {
      const request = new AbortController();
      pending = request;
      updateButton();
      $('#message').setAttribute('data-loading','');
      $('#message').textContent = version==='en'?ui.loading:shelf.wait;
      const timer = setTimeout(()=>request.abort(),210000);
      try {
        const {blob,times} = await shelf.dub(track,version,request.signal);
        if (id!==attempt) return;
        const ratio = (position-start(current))/(start(current+1)-start(current));
        durations[track][version] = times.at(-1);
        transcripts[track].forEach((line,i)=>line[version][0]=times[i]);
        position = start(current)+ratio*(start(current+1)-start(current));
        objectUrl = URL.createObjectURL(blob);
        render();
      } catch (error) {
        if (id===attempt) {
          unload();
          message(version==='en'?ui.failed:shelf.playbackError(error),7500);
        }
        return;
      } finally {
        clearTimeout(timer);
        if (pending===request) pending=null;
        updateButton();
      }
    }
    watchPlayback();
    if (!dynamic && single.checked && !objectUrl && location.protocol !== 'file:') {
      const [, , first, last, base] = transcripts[track][current][version];
      const request = new AbortController();
      pending = request;
      updateButton();
      try {
        const response = await fetch(src, {
          headers: { Range: 'bytes=' + first + '-' + last }, signal: request.signal
        });
        if (!response.ok) throw new Error('Audio unavailable');
        const data = await response.blob();
        if (request.signal.aborted) return;
        // A static preview server may ignore Range and return the complete file.
        const clip = response.status === 206 ? data : data.slice(first, last + 1);
        objectUrl = URL.createObjectURL(new Blob([clip], {type: 'audio/mpeg'}));
        offset = base;
      } catch (error) {
        if (!request.signal.aborted && id === attempt) recover();
        return;
      } finally {
        if (pending === request) pending = null;
        updateButton();
      }
    }
    if (!audio.hasAttribute('src')) {
      if (!dynamic && backup && !single.checked && window.MediaSource?.isTypeSupported('audio/mpeg')) {
        streamBackup(src);
      }
      audio.src = objectUrl || src;
      if (position > offset) audio.currentTime = position - offset;
    }
    audio.playbackRate = Number($('#speed').value);
    stopAt = single.checked ? start(current + 1) : null;
    audio.play().catch(error => {
      if (id !== attempt || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        wantsPlayback = false;
        stopWatching();
        message(ui.play + ' ▶');
      } else recover();
    });
  }
  function change(id, language, seconds, resume) {
    unload();
    switchId++;
    lines.removeAttribute('aria-busy');
    track = id;
    version = language;
    position = seconds;
    render();
    if (resume) play();
  }
  async function prepare(language) {
    const n = ++switchId;
    unload();
    versions.value = language;
    lines.setAttribute('aria-busy','true');
    try {
      await shelf.load(language);
      return n===switchId;
    } catch {
      if(n===switchId){versions.value=version;message(window.rsOffline)}
      return false;
    } finally {if(n===switchId)lines.removeAttribute('aria-busy')}
  }
  async function switchVersion(language) {
    switchId++;
    lines.removeAttribute('aria-busy');
    if (language === version) return;
    const resume = running() && !shelf.extra(track);
    if (!shelf.ready(language) && !await prepare(language)) return;
    query.value = '';
    // A translated sentence can be longer or shorter. Restart the corresponding sentence.
    change(track, language, transcripts[track][current][language][0], resume);
  }
  function tick() {
    clearTimeout(stopTimer);
    if (audio.paused || audio.seeking || !audio.readyState) return;
    if (stopAt !== null) {
      const remaining = stopAt - (offset + audio.currentTime);
      if (remaining <= .035) {
        wantsPlayback = false;
        audio.pause();
        jump(stopAt);
        return;
      }
      stopTimer = setTimeout(tick, Math.max(20, (remaining - .025) * 1000 / audio.playbackRate));
    }
    if (offset + audio.currentTime !== position) watchPlayback();
    updatePosition(offset + audio.currentTime);
  }

  audio.ontimeupdate = audio.onplaying = audio.onseeked = audio.onratechange = tick;
  audio.onplay = updateButton;
  audio.onpause = () => {
    if (!running()) stopWatching();
    updateButton();
  };
  audio.onended = () => {
    wantsPlayback = false;
    stopWatching();
    const end = stopAt ?? length();
    if (objectUrl) unload();
    updatePosition(end);
  };
  audio.onerror = () => { if (audio.error && audio.hasAttribute('src')) recover(); };
  $('#toggle').onclick = () => {
    if (!running()) return play();
    wantsPlayback = false;
    if (pending) unload();
    else audio.pause();
  };
  $('#rewind').onclick = () => jump(position - 10);
  $('#forward').onclick = () => jump(position + 10);
  seek.oninput = () => jump(+seek.value);
  $('#speed').onchange = event => audio.playbackRate = +event.target.value;
  single.onchange = () => {
    const resume = running();
    unload();
    if (resume) play();
  };
  query.oninput = showText;
  lines.onclick = event => {
    const row = event.target.closest('button');
    if (!row || !getSelection().isCollapsed) return;
    const id = row.dataset.id;
    const seconds = transcripts[id][row.value][version][0];
    if (id !== track) {change(id, version, seconds, false);shelf.browse(id)}
    else jump(seconds, false);
    play();
  };
  if (!article) $('#tracks').onclick = event => {
    const button=event.target.closest('button');
    if (!button || button.value===track) return;
    query.value = '';
    change(button.value, version, 0, false);
  };
  versions.onchange = () => switchVersion(versions.value);
  $('#share').onclick = async () => {
    const url = new URL(location.href);
    url.search = '';
    // A translated transcript may receive its own narration after this link is shared.
    const marker = !shelf.extra(track) && recordings[track][version] === version ? Number(position.toFixed(2)) : 'p' + current;
    url.hash = [track, version, marker].join('/');
    try {
      await navigator.clipboard.writeText(url.href);
      message(ui.copied);
    } catch { window.prompt(ui.share, url.href); }
  };
  async function openLink() {
    const match = location.hash.match(/^#([0-9]{2})\/([a-z]{2})\/(p\d{1,2}|\d{1,3}(?:\.\d{1,2})?)$/);
    if (!match || !recordings[match[1]]?.[match[2]] || (article && match[1] !== article)) return;
    const [,id,lang,marker] = match;
    if (!shelf.ready(lang) && !await prepare(lang)) return;
    const seconds = marker.startsWith('p') ? transcripts[id][+marker.slice(1)]?.[lang][0] : +marker;
    if (!Number.isFinite(seconds) || seconds > durations[id][lang]) return;
    query.value = '';
    change(id, lang, seconds, false);
    shelf.browse(id);
    lines.querySelector('[aria-current]')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  for (const link of document.querySelectorAll('.chapters a')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      openLink();
      lines.querySelector('[aria-current]')?.focus({preventScroll:true});
      play();
    });
  }
  window.addEventListener('hashchange', openLink);
  render();
  openLink();
})();

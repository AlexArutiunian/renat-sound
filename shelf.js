const shelf = (() => {
  const $ = sel => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const button = (text,label,handler) => {
    const node = el('button','shelf-button',text);
    node.title = label;
    node.setAttribute('aria-label',label);
    node.onclick = handler;
    return node;
  };
  const lang = document.documentElement.lang;
  const [,find,search,top,save,saved,hint,pin,remove,wait,busy,limit,close,prev,next] = pageStrings.shelf;
  const library = pageStrings.library;
  const packs = new Map();
  const extra = id => !!library?.index[id];
  const root = document.body.dataset.root;
  const ids = library ? Object.keys(library.index).sort((a,b)=>b-a) : [];
  const cards = new Map();
  let ui, title, time, openLink, dates, page = 0;
  const field = el('input','lesson-search');
  const pages = el('bdi','pages');
  const left = button('‹',prev,()=>{page--;browse()});
  const right = button('›',next,()=>{page++;browse()});
  const empty = el('p','no-lessons');
  const normalize = s => s.toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function browse(reveal) {
    if (!library) return;
    if (reveal) field.value = '';
    const term = normalize(field.value.trim().replace(/^#|^№/,''));
    const matches = [...cards.keys()].filter(id => !term || (/^\d{1,2}$/.test(term)
      ? Number(term)===Number(id) : normalize(cards.get(id).textContent+' '+dates[id]).includes(term)));
    const count = Math.ceil(matches.length/2);
    page = Math.max(0,Math.min(count-1,reveal ? Math.floor(matches.indexOf(reveal)/2) : page));
    for (const [id,card] of cards) card.hidden = !matches.slice(page*2,page*2+2).includes(id);
    pages.textContent = (count ? page+1 : 0)+' / '+count;
    left.disabled = !page;
    right.disabled = page>=count-1;
    empty.hidden = !!count;
  }
  function fill(language,pack) {
    for (const id of ids) {
      const times = library.index[id].times;
      if (pack[id].lines.length!==times.length) throw Error();
      pack[id].lines.forEach((text,i)=>{
        const first = Math.max(0,Math.floor(times[i]/.024)-7);
        const last = Math.min(12502,Math.ceil((times[i+1]??300)/.024)+3);
        transcripts[id][i][language] = [times[i],text,45+first*120,44+last*120,first*.024];
      });
    }
    packs.set(language,pack);
  }
  function init(schedule,format,link) {
    dates = schedule;
    time = format;
    openLink = link;
    if (!library) return;
    const tracks = $('#tracks');
    for (const card of tracks.children) cards.set(card.querySelector('button').value,card);
    for (const id of ids) {
      dates[id] = library.index[id].date;
      transcripts[id] = library.index[id].times.map(()=>({}));
      durations[id] = {}; recordings[id] = {};
      for (const opt of $('#versions').options) {
        durations[id][opt.value] = 300;
        recordings[id][opt.value] = opt.value;
      }
      const card = el('div','record');
      card.innerHTML = '<button><span><b></b><small></small></span><i></i></button><span class="topic"></span>';
      card.firstChild.value = id;
      tracks.append(card);
      cards.set(id,card);
    }
    fill(lang,library.items);
    const bar = el('div','lesson-bar');
    const pager = el('div','pager');
    pager.dir = 'ltr';
    pages.setAttribute('aria-live','polite');
    pager.append(left,pages,right);
    field.placeholder = find;
    field.setAttribute('aria-label',find);
    field.type = 'search';
    field.oninput = () => {page=0;browse()};
    bar.append(field,pager);
    tracks.before(bar,empty);
  }
  function render(track,version,strings,name) {
    ui = strings; title = name;
    if (!library) return;
    empty.textContent = ui.empty;
    $('.choice label').textContent = title(track)+' · '+ui.audioLang;
    for (const id of ids) {
      const node = cards.get(id).lastChild;
      node.lang = version;
      node.dir = 'auto';
      node.textContent = packs.get(version)[id].title;
    }
    browse();
  }
  async function load(language) {
    const response = await fetch(root+'library/'+language+'.json?v=1',{signal:AbortSignal.timeout(16000)});
    if (!response.ok) throw Error();
    fill(language,await response.json());
  }
  // The key identifies a fixed public recording. No login or private data in Cache Storage.
  async function dub(track,language,signal) {
    const key = new URL(root+'library/'+track+'-'+language+'.mp3',location.href).href;
    let cache, response;
    try {
      cache = await caches.open('renat-lessons-v1');
      response = await cache.match(key);
    } catch {}
    const hit = !!response;
    if (!hit) response = await fetch('https://endeared-railroad-scored.ngrok-free.dev/sound-api/listen',{
      signal, method:'POST', credentials:'omit', redirect:'error',
      headers:{'ngrok-skip-browser-warning':'1','Content-Type':'application/json'},
      body:JSON.stringify({track,lang:language})
    });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/mpeg')) throw Error();
    const times = JSON.parse(response.headers.get('X-Phrase-Times'));
    if (!Array.isArray(times) || times.length!==transcripts[track].length+1 ||
        times.some((t,i)=>!Number.isFinite(t) || (i?t<=times[i-1]:t!==0))) throw Error();
    const blob = await response.blob();
    if (!hit && cache) cache.put(key,new Response(blob,{headers:{
      'Content-Type':'audio/mpeg','X-Phrase-Times':JSON.stringify(times)
    }})).catch(()=>{});
    return {blob,times};
  }

  const modal = el('dialog','my-quotes');
  const heading = el('div','shelf-heading');
  const list = el('div','quote-list');
  const toast = el('div','quote-toast');
  toast.setAttribute('role','status');
  heading.append(el('h3','',top),button('×',close,()=>modal.close()));
  modal.setAttribute('aria-label',top);
  modal.append(heading,list);
  modal.onclose = () => list.replaceChildren();
  modal.onclick = e => {if(e.target===modal)modal.close()};
  const mark = '<svg aria-hidden="true" width="18" height="20" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 3 Q4 2 5 2 H15 Q16 2 16 3 V20 L10 16 L4 20Z"/></svg>';
  const main = button(top,top,()=>send('list'));
  main.classList.add('top-open');
  main.insertAdjacentHTML('afterbegin',mark);
  $('.catalog-head').append(main);
  let timer, sending = false;
  function notify(text) {
    clearTimeout(timer);
    (modal.open?modal:document.body).append(toast);
    toast.textContent = text;
    timer = setTimeout(()=>toast.remove(),3000);
  }
  async function send(action,value) {
    if (sending) return;
    if (action==='save' && Array.from(value.text).length>1500) return notify(limit);
    sending = true;
    const editing = modal.open;
    main.setAttribute('aria-busy','true');
    try {
      const result = await window.rsQuotes(action,value);
      if (editing && !modal.open) return;
      if (action==='list') {
        list.replaceChildren(...result.map(entry));
        if (!result.length) list.append(el('p','',hint));
        modal.showModal();
      } else if (editing) {
        list.querySelector('[data-id="'+(value.id||value)+'"]')?.remove();
        if (action==='save') {list.prepend(entry(result));modal.scrollTop=0}
        if (!list.childElementCount) list.append(el('p','',hint));
      } else {
        notify(saved);
        window.getSelection()?.removeAllRanges();
      }
    } catch(e) {
      if(e) notify([409,422].includes(e.status)?limit:window.rsOffline);
    } finally {sending=false;main.removeAttribute('aria-busy')}
  }
  function entry(q) {
    const box = el('div','saved-quote');
    box.dataset.id = q.id;
    const marker = !['54','01'].includes(q.track) && q.lang!=='en' ? '¶ '+(q.phrase+1) : time(q.seconds);
    const link = el('a','',title(q.track)+' · '+q.lang.toUpperCase()+' · '+marker);
    const hash = '#'+q.track+'/'+q.lang+'/p'+q.phrase;
    link.href = library ? hash : root+(lang==='ru'?'':lang+'/')+hash;
    link.onclick = e => {
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;
      modal.close();
      if(library && location.hash===hash){e.preventDefault();openLink()}
    };
    const words = el('p','',q.text);
    words.lang = q.lang; words.dir = 'auto';
    box.append(link,words,button('↑ '+pin,pin,()=>send('save',q)),button(remove,remove,()=>send('remove',q.id)));
    return box;
  }
  const lines = $('#lines');
  const quote = (row,text) => ({
    track:row.dataset.id,lang:lines.lang,phrase:+row.value,
    seconds:transcripts[row.dataset.id][row.value][lines.lang][0], text
  });
  function wrap(row) {
    const box = el('div','quote-row');
    const icon = el('span','bookmark');
    icon.innerHTML = mark;
    icon.setAttribute('role','button');
    icon.tabIndex = 0;
    icon.title = save;
    icon.setAttribute('aria-label',save+' · '+row.firstChild.textContent);
    icon.onclick=()=>send('save',quote(row,row.lastChild.textContent));
    icon.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();icon.click()}};
    box.append(row,icon);
    return box;
  }
  let selection;
  const add = button(save,save,()=>{if(selection)send('save',selection)});
  add.classList.add('quote-add');
  add.onmousedown=e=>e.preventDefault();
  document.body.append(modal,add);
  add.hidden=true;
  document.addEventListener('selectionchange',()=>{
    const s = getSelection();
    add.hidden=true;
    if(!s?.rangeCount || s.isCollapsed || !lines.contains(s.anchorNode) || !lines.contains(s.focusNode))return;
    const range=s.getRangeAt(0);
    const parts=[];
    let first;
    for(const node of lines.querySelectorAll('button span:last-child')){
      if(!range.intersectsNode(node))continue;
      const r=document.createRange();
      r.selectNodeContents(node);
      if(node.contains(range.startContainer))r.setStart(range.startContainer,range.startOffset);
      if(node.contains(range.endContainer))r.setEnd(range.endContainer,range.endOffset);
      const text=r.toString().trim();
      if(!text)continue;
      first ||= node.parentNode;
      if(first.dataset.id!==node.parentNode.dataset.id)return;
      parts.push(text);
    }
    if(!first)return;
    selection=quote(first,parts.join(' '));
    add.hidden=false;
  });
  return {init,render,extra,browse,wrap,load,ready:l=>!library||packs.has(l),dub,wait,busy,search};
})();

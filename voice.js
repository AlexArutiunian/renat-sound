(() => {
  const lang = document.documentElement.lang;
  const words = {
    ru:'Озвучить текст|Войти|Выйти|Вставьте или напишите текст…|Озвучить|Озвучиваю…|Скачать MP3|Логин|Пароль|Без входа|Тот же логин и пароль, что в Abassu Chat.|знаков|Осталось|Закрыть|Голос|Проверьте логин и пароль.|Лимит исчерпан. Попробуйте позже.|Сервис занят. Повторите через минуту.|Сократите текст или упростите запись чисел.|Не удалось подключиться. Попробуйте ещё раз.',
    en:'Text to speech|Sign in|Sign out|Type or paste text…|Read aloud|Generating…|Download MP3|Username|Password|Continue as guest|Use your Abassu Chat username and password.|characters|Remaining|Close|Voice|Check your username and password.|Limit reached. Try again later.|Busy. Try again in a minute.|Shorten your text or simplify numbers.|Connection failed. Please try again.',
    de:'Text vorlesen|Anmelden|Abmelden|Text eingeben oder einfügen…|Vorlesen|Lädt…|MP3 herunterladen|Benutzername|Passwort|Als Gast|Mit den Zugangsdaten von Abassu Chat anmelden.|Zeichen|Übrig|Schließen|Stimme|Zugangsdaten prüfen.|Limit erreicht. Später versuchen.|Belegt. In einer Minute erneut versuchen.|Text kürzen.|Verbindung fehlgeschlagen. Erneut versuchen.',
    fr:'Lire un texte|Connexion|Déconnexion|Écrivez ou collez du texte…|Écouter|Création…|Télécharger le MP3|Identifiant|Mot de passe|Continuer sans compte|Utilisez vos identifiants Abassu Chat.|caractères|Restant|Fermer|Voix|Vérifiez vos identifiants.|Limite atteinte. Réessayez plus tard.|Service occupé. Réessayez dans une minute.|Raccourcissez le texte.|Connexion impossible. Réessayez.',
    es:'Leer texto|Entrar|Salir|Escribe o pega el texto…|Escuchar|Generando…|Descargar MP3|Usuario|Contraseña|Sin cuenta|Usa tu usuario y contraseña de Abassu Chat.|caracteres|Disponibles|Cerrar|Voz|Comprueba tus datos.|Límite alcanzado. Inténtalo más tarde.|Ocupado. Vuelve en un minuto.|Acorta el texto.|Error de conexión. Inténtalo de nuevo.',
    pt:'Ler texto|Entrar|Sair|Digite ou cole o texto…|Ouvir|Gerando…|Baixar MP3|Usuário|Senha|Sem conta|Use seu usuário e senha do Abassu Chat.|caracteres|Restam|Fechar|Voz|Verifique seus dados.|Limite atingido. Tente mais tarde.|Ocupado. Tente em um minuto.|Encurte o texto.|Falha na conexão. Tente novamente.',
    no:'Les opp tekst|Logg inn|Logg ut|Skriv eller lim inn tekst…|Les opp|Lager lyd…|Last ned MP3|Brukernavn|Passord|Som gjest|Bruk ditt brukernavn og passord fra Abassu Chat.|tegn|Igjen|Lukk|Stemme|Sjekk brukernavn og passord.|Grensen er nådd. Prøv senere.|Opptatt. Prøv om et minutt.|Forkort teksten.|Tilkobling mislyktes. Prøv igjen.',
    hr:'Čitanje teksta|Prijava|Odjava|Unesite ili zalijepite tekst…|Čitaj|Obrada…|Preuzmi MP3|Korisničko ime|Lozinka|Kao gost|Upotrijebite podatke za prijavu iz Abassu Chata.|znakova|Preostalo|Zatvori|Glas|Provjerite podatke za prijavu.|Dosegnut limit. Pokušajte kasnije.|Zauzeto. Pokušajte za minutu.|Skratite tekst.|Pokušajte ponovno.',
    sk:'Čítať text|Prihlásiť sa|Odhlásiť sa|Napíšte alebo vložte text…|Prečítať|Spracovanie…|Stiahnuť MP3|Meno|Heslo|Ako hosť|Použite meno a heslo z Abassu Chat.|znakov|Zostáva|Zavrieť|Hlas|Skontrolujte prihlasovacie údaje.|Limit dosiahnutý. Skúste neskôr.|Obsadené. Skúste o minútu.|Skráťte text.|Skúste znova.',
    zh:'文字转语音|登录|退出|输入或粘贴文本…|朗读|生成中…|下载 MP3|用户名|密码|游客模式|使用 Abassu Chat 的用户名和密码。|字符|剩余|关闭|声音|请检查用户名和密码。|已达上限，请稍后再试。|服务繁忙，请稍后再试。|请缩短文本。|连接失败，请重试。',
    ar:'قراءة النص|دخول|خروج|اكتب النص أو الصقه…|استمع|جارٍ التحضير…|تحميل MP3|اسم المستخدم|كلمة المرور|المتابعة كضيف|استخدم اسم المستخدم وكلمة المرور لحساب Abassu Chat.|حرف|المتبقي|إغلاق|الصوت|تحقق من بيانات الدخول.|تم بلوغ الحد. حاول لاحقًا.|الخدمة مشغولة. حاول بعد دقيقة.|اختصر النص.|تعذر الاتصال. حاول مرة أخرى.',
    hi:'पाठ सुनें|लॉग इन|लॉग आउट|पाठ लिखें या पेस्ट करें…|सुनें|बन रहा है…|MP3 डाउनलोड करें|यूज़रनेम|पासवर्ड|अतिथि के रूप में|Abassu Chat का यूज़रनेम और पासवर्ड इस्तेमाल करें।|अक्षर|शेष|बंद करें|आवाज़|लॉगिन विवरण जाँचें।|सीमा पूरी हुई। बाद में कोशिश करें।|एक मिनट बाद कोशिश करें।|पाठ छोटा करें।|फिर से कोशिश करें।'
  };
  const [title,signIn,signOut,placeholder,read,working,download,login,password,guest,info,chars,left,close,voice,wrong,quota,busy,shorter,offline]=(words[lang]||words.en).split('|');
  const rememberLabel={
    ru:'Запомнить на этом устройстве на 30 дней', en:'Remember this device for 30 days',
    de:'Auf diesem Gerät 30 Tage angemeldet bleiben', fr:'Rester connecté sur cet appareil pendant 30 jours',
    es:'Recordarme en este dispositivo durante 30 días', pt:'Lembrar neste dispositivo por 30 dias',
    zh:'在此设备上保持登录 30 天', ar:'تذكّرني على هذا الجهاز لمدة ٣٠ يومًا',
    hi:'इस डिवाइस पर 30 दिनों तक साइन इन रहें', no:'Husk meg på denne enheten i 30 dager',
    hr:'Zapamti me na ovom uređaju 30 dana', sk:'Zapamätať si ma na tomto zariadení na 30 dní'
  }[lang];
  const $ = sel => document.querySelector(sel);
  const api = 'https://endeared-railroad-scored.ngrok-free.dev/sound-api';
  const allowed = ['https://renatsound.github.io','https://renatsound.pages.dev'];
  const canonical = document.querySelector('link[rel=canonical]').href;
  const wave = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-10v6"/></svg>';
  const account = document.createElement('button');
  account.className='rs-account';
  account.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg><span></span>';
  $('header nav').before(account);
  const launch = document.createElement('button');
  launch.className='rs-open';
  launch.innerHTML=wave+title;
  const explore=$('.explore');
  if(explore){
    const row=document.createElement('div');
    row.className='rs-actions';
    explore.before(row);row.append(explore,launch);
  } else $('.workshop .format').after(launch);
  const synthetic={
    ru:'Голос Ааджонуса воссоздан с помощью ИИ',en:'AI recreation of Aajonus’s voice',
    de:'KI-Nachbildung der Stimme von Aajonus',fr:'Voix d’Aajonus recréée par IA',
    es:'Voz de Aajonus recreada con IA',pt:'Voz de Aajonus recriada por IA',
    no:'Stemmen til Aajonus er gjenskapt med KI',hr:'Glas Aajonusa rekonstruiran je pomoću AI-ja',
    sk:'Hlas Aajonusa vytvorený pomocou AI',zh:'AI 还原的 Aajonus 声音',
    ar:'صوت أجونوس مُعاد إنشاؤه بالذكاء الاصطناعي',hi:'एआई से बनाई गई Aajonus की आवाज़'
  };
  const panel=document.createElement('dialog');
  panel.className='rs-panel';
  panel.setAttribute('aria-labelledby','rs-title');
  const upgrade=lang==='ru'?'Войти · до 5 000 знаков':signIn+' · 5 000 '+chars;
  const period=lang==='ru'?'24 ч':'24 h';
  panel.innerHTML=`
    <div class="rs-top"><span>${wave} Renat Sound</span><button aria-label="${close}" id="rs-close">×</button></div>
    <h2 id="rs-title"></h2>
    <div id="rs-studio">
      <p id="rs-synthetic">${synthetic[lang]||synthetic.en}</p>
      <div class="rs-editor"><textarea dir="auto" aria-label="${title}" id="rs-text" placeholder="${placeholder}"></textarea>
      <div class="rs-meta"><button id="rs-auth"></button><span id="rs-count" dir="ltr"></span></div></div>
      <div class="rs-controls">
        <select id="rs-voice" aria-label="${voice}"><option value="aajonus-ru">Ааджонус · RU</option><option value="aajonus-en">Aajonus · EN</option><option value="ru">Дмитрий · RU</option><option value="en">LJ · EN</option></select>
        <button id="rs-read" class="rs-primary">${wave}<span>${read}</span></button>
      </div>
      <p id="rs-plan"></p>
      <div id="rs-result" hidden><audio controls preload="metadata"></audio><a download="Renat-Sound.mp3">${download} ↓</a></div>
    </div>
    <form id="rs-form" hidden>
      <p>${info}</p><p>100 × 5 000 ${chars} / ${period}</p>
      <label>${login}<input id="rs-login" name="username" autocomplete="username" required maxlength="32" autocapitalize="off" spellcheck="false"></label>
      <label>${password}<input id="rs-password" name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
      <label class="rs-remember"><input id="rs-remember" type="checkbox" checked>${rememberLabel}</label>
      <button class="rs-primary">${signIn}</button><button type="button" id="rs-back">${guest}</button>
    </form>
    <p id="rs-error" role="alert"></p>`;
  document.body.append(panel);
  const text=$('#rs-text'),form=$('#rs-form'),select=$('#rs-voice'),go=$('#rs-read'),error=$('#rs-error'),result=$('#rs-result'),audio=result.querySelector('audio');
  // Only ciphertext persists across browser restarts. Store the non-exportable
  // wrapping key in IndexedDB and use the storage event to invalidate other tabs.
  const key='renatsound.sound',deviceKey=key+'.remembered';
  const remember=$('#rs-remember');
  let session=null,remaining=null,pending=false,url='',manual=false,revision=0;
  let remembered=null,expiryTimer;
  let storageAvailable=false;
  try{storageAvailable=!!(window.indexedDB&&crypto.subtle&&crypto.randomUUID&&window.localStorage)}catch{}
  remember.defaultChecked=storageAvailable;
  function vault(op,id,value){
    return new Promise((resolve,reject)=>{
      const dbRequest=indexedDB.open('renatsound.auth',1);
      dbRequest.onupgradeneeded=()=>dbRequest.result.createObjectStore('keys');
      dbRequest.onerror=dbRequest.onblocked=()=>reject(Error());
      dbRequest.onsuccess=()=>{
        const db=dbRequest.result;
        try{
          const tx=db.transaction('keys',op==='get'?'readonly':'readwrite');
          const store=tx.objectStore('keys');
          const request=op==='put'?store.put(value,id):op==='get'?store.get(id):store.delete(id);
          tx.oncomplete=()=>resolve(request.result);
          tx.onabort=()=>reject(tx.error);
        }catch(e){reject(e)}
        finally{db.close()}
      };
    });
  }
  async function persist(data){
    const secret=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const raw=new TextEncoder().encode(JSON.stringify(data));
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,raw);
    const id=crypto.randomUUID();
    const record=JSON.stringify({id,iv:[...iv],sealed:[...new Uint8Array(encrypted)]});
    await vault('put',id,secret);
    try{localStorage.setItem(deviceKey,record)}
    catch(e){vault('delete',id).catch(()=>{});throw e}
    return record;
  }
  function forget(record){
    if(!record)return;
    try{
      if(localStorage.getItem(deviceKey)===record)localStorage.removeItem(deviceKey);
      vault('delete',JSON.parse(record).id).catch(()=>{});
    }catch{}
  }
  function checkExpiry(){
    clearTimeout(expiryTimer);
    if(!session?.expires)return;
    const remainingMs=session.expires*1000-Date.now();
    if(remainingMs<=0){save(null);render();return}
    expiryTimer=setTimeout(checkExpiry,Math.min(remainingMs,2147483647));
  }
  async function restore(){
    try{session=JSON.parse(sessionStorage.getItem(key))}catch{}
    if(session?.token)return;
    session=null;
    let record;
    try{
      record=localStorage.getItem(deviceKey);
      if(!record)return;
      const {id,iv,sealed}=JSON.parse(record);
      const secret=await vault('get',id);
      const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},secret,new Uint8Array(sealed));
      const data=JSON.parse(new TextDecoder().decode(bytes));
      if(!data.token||!data.login||!Number.isFinite(data.expires))throw Error();
      if(localStorage.getItem(deviceKey)!==record||revision)return;
      remembered=record;
      session=data;
    }catch{forget(record)}
  }
  function save(value,record=null){
    if(remembered!==record)forget(remembered);
    remembered=record;
    session=value;remaining=null;revision++;
    try{
      if(value&&!record)sessionStorage.setItem(key,JSON.stringify(value));
      else sessionStorage.removeItem(key);
    }catch{}
    checkExpiry();
    updateLibrary();
  }
  function syncTabs(){
    if(session&&!remembered)return;
    try{
      if((remembered||null)!==localStorage.getItem(deviceKey))location.reload();
    }catch{}
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key===deviceKey)syncTabs()});
  window.addEventListener('pageshow',e=>{if(e.persisted)syncTabs()});
  function render(){
    const isLecture=select.value.startsWith('aajonus-');
    $('#rs-synthetic').hidden=!isLecture;
    result.querySelector('a').download=isLecture?'Renat-Sound-Aajonus-AI.mp3':'Renat-Sound.mp3';
    const n=Array.from(text.value.trim()).length,max=session?5000:180,daily=session?100:3;
    account.lastChild.textContent=session?.login||signIn;
    account.setAttribute('aria-label',account.lastChild.textContent);
    account.title=account.lastChild.textContent;
    $('#rs-count').textContent=n+' / '+max;
    $('#rs-count').classList.toggle('over',n>max);
    $('#rs-auth').textContent=session?session.login+' · '+signOut:upgrade;
    $('#rs-plan').textContent=lang==='ru'
      ? (remaining==null?daily+(session?' озвучек':' озвучки')+' за 24 часа':'Осталось '+remaining+' из '+daily+' за 24 часа')
      : (remaining==null?daily:left+' '+remaining+' / '+daily)+' · '+period;
    go.disabled=pending||!n||n>max||remaining===0;
    go.lastChild.textContent=pending&&form.hidden?working:read;
    remember.disabled=pending||!storageAvailable;
    select.disabled=text.readOnly=$('#rs-auth').disabled=form.querySelector('button').disabled=$('#rs-back').disabled=pending;
  }
  function mode(auth){
    $('#rs-title').textContent=auth?signIn:title;
    form.hidden=!auth;$('#rs-studio').hidden=auth;error.textContent='';
    if(!auth)form.reset();
    if(auth)audio.pause();
    render();
  }
  async function request(path,body,method=body?'POST':'GET'){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),path==='read'?(session?280000:85000):16000);
    try{
      const response=await fetch(api+'/'+path,{method,signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error',
        headers:{'ngrok-skip-browser-warning':'1',...(body?{'Content-Type':'application/json'}:{}),...(session?{Authorization:'Bearer '+session.token}:{})},
        body:body?JSON.stringify(body):undefined});
      if(!response.ok){
        const detail=(await response.json().catch(()=>({}))).detail;
        throw Object.assign(new Error(),{status:response.status,detail});
      }
      if(path==='read'){
        if(!response.headers.get('content-type')?.startsWith('audio/mpeg'))throw Error();
        const blob=await response.blob();
        remaining=Number(response.headers.get('X-Readings-Left')??NaN);
        if(!Number.isFinite(remaining))remaining=null;
        return blob;
      }
      return await response.json();
    } finally {clearTimeout(timer)}
  }
  async function refresh(){
    const id=++revision;
    try{
      const state=await request('session');
      if(id===revision){remaining=state.left;render()}
    }catch(e){if(id===revision&&e.status===401){save(null);render()}}
  }
  function open(auth=false){
    if(!allowed.includes(location.origin)){
      location.assign(canonical+(auth?'#login':'#voice'));return;
    }
    $('audio').pause();
    if(panel.open)return;
    if(!pending)mode(auth);
    panel.showModal();
    if(!pending&&!auth)refresh();
  }
  function clearAudio(){
    if(!url)return;
    audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url='';result.hidden=true;
  }
  window.rsOffline = offline;
  let collectionLogin=false;
  function updateLibrary(){
    shelf.session(session ? async()=>{
      const active=session;
      try{return await request('library')}
      catch(e){
        if(e.status===401 && active===session){save(null);render()}
        throw e;
      }
    }:null);
  }
  window.rsUnlock=()=>{
    if(session)return updateLibrary();
    if(!pending){
      collectionLogin=true;
      open(true);
    }
  };
  window.rsListen=async(track,lang,signal)=>{
    if(!session)throw Error();
    const active=session;
    const r=await fetch(api+'/listen',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal,
      headers:{'ngrok-skip-browser-warning':'1','Content-Type':'application/json',Authorization:'Bearer '+session.token},
      body:JSON.stringify({track,lang})});
    if(r.status===401 && active===session){save(null);render()}
    return r;
  };
  let afterLogin;
  window.rsQuotes = async (action,value) => {
    const authorize = () => {
      if(pending) throw new Error();
      open(true);
      return new Promise((resolve,reject)=>{afterLogin={resolve,reject}});
    };
    if(!session) await authorize();
    const send = () => action==='list' ? request('quotes') :
      action==='save' ? request('quotes',value) : request('quotes/'+encodeURIComponent(value),null,'DELETE');
    try{return await send()}catch(e){
      if(e.status!==401)throw e;
      save(null);render();await authorize();return send();
    }
  };
  launch.onclick=()=>open();account.onclick=()=>open(!session);
  $('#rs-close').onclick=()=>panel.close();
  panel.onclose=()=>{collectionLogin=false;afterLogin?.reject(null);afterLogin=null;audio.pause();form.reset();if(['#voice','#login'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)};
  $('#rs-back').onclick=()=>{if(afterLogin||collectionLogin)return panel.close();mode(false);refresh()};
  $('#rs-auth').onclick=async()=>{
    if(!session){mode(true);$('#rs-login').focus();return}
    pending=true;revision++;render();
    try{await request('session',null,'DELETE')}catch(e){if(e.status!==401)error.textContent=offline}
    finally{pending=false;render()}
    clearAudio();text.value='';save(null);panel.close();render();
  };
  form.onsubmit=async e=>{
    e.preventDefault();if(pending)return;
    pending=true;revision++;render();error.textContent='';
    try{
      const keep=storageAvailable&&remember.checked;
      const data=await request('login',{login:$('#rs-login').value.trim(),password:$('#rs-password').value,remember:keep});
      let record=null;
      if(keep&&data.expires){
        try{record=await persist(data)}
        catch{storageAvailable=false;remember.checked=remember.defaultChecked=false}
      }
      save(data,record);mode(false);if(afterLogin){panel.close();afterLogin.resolve();afterLogin=null}else if(collectionLogin)panel.close();else refresh();
    }catch(e){error.textContent=[401,422].includes(e.status)?wrong:e.status===429?busy:offline}
    finally{pending=false;$('#rs-password').value='';render()}
  };
  select.value=lang==='ru'?'aajonus-ru':'aajonus-en';
  select.onchange=()=>{manual=true;clearAudio();error.textContent='';render()};
  text.oninput=()=>{
    if(!manual)select.value=/[а-яё]/i.test(text.value)?'aajonus-ru':/[a-z]/i.test(text.value)?'aajonus-en':lang==='ru'?'aajonus-ru':'aajonus-en';
    clearAudio();error.textContent='';render();
  };
  go.onclick=async()=>{
    if(go.disabled)return;
    pending=true;revision++;clearAudio();error.textContent='';render();
    try{
      const file=await request('read',{text:text.value.trim(),voice:select.value});
      url=URL.createObjectURL(file);audio.src=result.querySelector('a').href=url;result.hidden=false;
      if(panel.open){audio.play().catch(()=>{});result.scrollIntoView({block:'nearest'})}
    }catch(e){
      if(e.status===401){save(null);mode(true)}
      else if(e.detail==='voice_busy')error.textContent=lang==='ru'?'Голос Ааджонуса сейчас недоступен. Попробуйте позже или выберите другой голос.':lang==='en'?'Aajonus’s voice is unavailable. Try later or choose another voice.':busy;
      else error.textContent=e.status===422?shorter:e.detail==='busy'?busy:e.status===429?quota:offline;
    }finally{pending=false;render()}
  };
  render();
  function deepLink(){if(['#voice','#login'].includes(location.hash))open(location.hash==='#login'&&!session)}
  window.addEventListener('hashchange',deepLink);
  restore().then(()=>{
    checkExpiry();
    render();
    if(session)updateLibrary();
    deepLink();
  });
})();

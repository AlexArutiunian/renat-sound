(() => {
  const panel = document.getElementById('compose');
  if (!panel?.showModal) return;
  const ru = document.documentElement.lang === 'ru';
  const draft = panel.querySelector('#draft');
  const tg = panel.querySelector('#send-tg');
  const mail = panel.querySelector('#send-mail');
  const hint = panel.querySelector('#draft-hint');
  const explanation = hint.textContent;
  const telegram = tg.href;
  const gmail = mail.href;
  const emailAddress = panel.querySelector('.gmail');
  const drafts = new Map();
  let activeKey, subject;

  function updateLinks() {
    const message = draft.value.trim();
    const text = encodeURIComponent(message.toWellFormed ? message.toWellFormed() : message);
    tg.href = text ? telegram + '?text=' + text : telegram;
    mail.href = gmail + '&su=' + encodeURIComponent(subject) + '&body=' + text;
    emailAddress.href = mail.href;
    hint.textContent = explanation;
    panel.querySelector('#copy-draft').disabled = !text;
  }

  function compose(mode) {
    const versions = document.getElementById('versions');
    const id = Number(versions.dataset.recording);
    const code = versions.value;
    const full = mode === 'full' && id;
    const language =
      (ru && { en: 'английском', ru: 'русском' }[code]) ||
      new Intl.DisplayNames([document.documentElement.lang], { type: 'language' }).of(code);
    activeKey = full ? id + ':' + code : 'general';
    subject = 'Renat Sound — ' + (full ? pageStrings.workshop + id : pageStrings.subject);
    const request = pageStrings.template.replace('{id}', id).replace('{lang}', language);
    draft.value = drafts.get(activeKey) ?? (full ? request : '');
    draft.placeholder = full ? pageStrings.message : pageStrings.pitch;
    updateLinks();
    panel.showModal();
    panel.scrollTop = 0;
    draft.scrollTop = 0;
  }
  for (const link of document.querySelectorAll('[data-compose]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      compose(link.dataset.compose);
    });
  }
  draft.oninput = () => {
    drafts.set(activeKey, draft.value);
    updateLinks();
  };
  panel.querySelector('#dismiss').onclick = () => panel.close();
  panel.onclick = (event) => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      panel.close();
  };
  panel.querySelector('#copy-draft').onclick = async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      hint.textContent = pageStrings.copiedText;
    } catch {
      draft.focus();
      draft.select();
      hint.textContent = pageStrings.selectText;
    }
  };
})();

for (const menu of document.querySelectorAll('details.support')) {
  document.addEventListener('click', (event) => {
    if (menu.open && !menu.querySelector('summary').contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('focusout', (event) => {
    if (!menu.contains(event.relatedTarget)) menu.open = false;
  });
}

import { copy } from './content.mjs';
const email = 'renatur1ife@gmail.com';
const gmail = 'https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=' + encodeURIComponent(email);
const telegram = 'https://t.me/alexrenat';
const youtube = 'https://www.youtube.com/channel/UCX7TLVDiNS4wEXUE2rozZqA';

export const curatorLinks = [telegram, youtube];
const paths = {
  telegram:
    '<path fill="currentColor" d="M21.5 2.8c.65-.24 1.2.13 1.03 1.1L19.1 20.1c-.2 1.03-.78 1.29-1.6.8l-5.3-3.9-2.55 2.47c-.28.28-.52.53-1.03.53l.38-5.4 9.84-8.88c.44-.38-.09-.6-.66-.22L6.03 13.16.8 11.52c-.96-.3-.98-.97.2-1.44z"/>',
  mail: '<g stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 9 7 9-7"/></g>',
  video:
    '<path fill="currentColor" fill-rule="evenodd" d="M1 12C1 4.5 1 4.5 12 4.5S23 4.5 23 12 23 19.5 12 19.5 1 19.5 1 12Zm9-3.8v7.6l6-3.8z"/>',
  heart:
    '<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 20.5 3.8 12.4C-1 6.7 6.3.2 12 6.4 17.7.2 25 6.7 20.2 12.4Z"/>',
  close:
    '<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="m6 6 12 12M6 18 18 6"/>',
};
const icon = (name) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">${paths[name]}</svg>`;
const external = 'target="_blank" rel="noopener noreferrer"';
export function contact(lang) {
  const c = copy[lang];
  const compose = (label, mode = 'general', css = '') =>
    `<a class="compose${css ? ' ' + css : ''}" href="#contact" data-compose="${mode}">${label}</a>`;
  const support = `<details class="support">
      <summary>${icon('heart')}${c.support}</summary>
      <div>
        <a href="https://dalink.to/alexrenat" ${external}>DALink <span>↗</span></a>
        <a href="https://www.donationalerts.com/r/alexrenat" ${external}>DonationAlerts <span>↗</span></a>
        <a href="https://boosty.to/alexrenat" ${external}>Boosty <span>↗</span></a>
      </div>
    </details>`;
  const socials = `<div class="socials">
      <a href="${telegram}" ${external}>${icon('telegram')}<span>@alexrenat</span></a>
      <a class="gmail" href="${gmail}" title="${c.email}" ${external}>${icon('mail')}<span>${email}</span></a>
      <a href="${youtube}" ${external}>${icon('video')}<span>YouTube</span></a>
    </div>`;
  return {
    contactLink: compose(c.contacts, 'general', 'header-contact'),
    intro: c.homeLine + ' ' + compose(c.request + ' ↗'),
    homeLinks: `<div class="home-links">${socials}${support}</div>`,
    previewBar: `<div class="preview-bar"><span>${c.preview}</span>${compose(c.full + ' ↗', 'full')}</div>`,
    footer: `<section class="contact-section" id="contact" aria-labelledby="contact-title">
        <div class="contact-row">
          <div><h2 id="contact-title">${c.project}</h2><p>${c.pitch}</p></div>
          ${compose(c.write + ' ↗', 'general', 'compose-main')}
        </div>
        <div class="contact-row">${socials}${support}</div>
      </section>`,
    dialog: `<dialog id="compose" aria-labelledby="compose-title">
    <div class="compose-head"><span class="eyebrow" lang="en">Renat Sound</span><button type="button" aria-label="${c.close}" id="dismiss">${icon('close')}</button></div>
    <h2 id="compose-title">${c.write}</h2>
    <p>${c.explain}</p>
    <div class="draft-label"><label for="draft">${c.message}</label><button type="button" id="copy-draft">${c.copy}</button></div>
    <textarea id="draft" rows="4" maxlength="600" placeholder="${c.hello}"></textarea>
    <div class="destinations">
      <a id="send-tg" href="${telegram}" ${external}>${icon('telegram')}Telegram</a>
      <a id="send-mail" href="${gmail}" ${external}>${icon('mail')}${c.email}</a>
    </div>
    <p id="draft-hint" role="status">${c.hint}</p>
    ${socials}
  </dialog>`,
  };
}

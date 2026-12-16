const languages = document.querySelector('nav');
const motion = document.querySelector('#motion');
const statusText = document.querySelector('.status');
const description = document.querySelector('.description');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;

const copy = {
  ru: {
    status: statusText.textContent,
    description: description.innerHTML,
    language: 'Язык',
    play: 'Запустить анимацию волны',
    pause: 'Остановить анимацию волны'
  },
  en: {
    status: 'Audio library',
    description: 'Alexrenat’s selection of books and lectures in any language.<br>Each voice is recreated by AI and checked by a human.',
    language: 'Language',
    play: 'Play wave animation',
    pause: 'Pause wave animation'
  }
};

function updateMotionButton() {
  const text = copy[document.documentElement.lang];
  motion.classList.toggle('paused', paused);
  motion.title = paused ? text.play : text.pause;
  motion.setAttribute('aria-label', motion.title);
}

function setLanguage(lang) {
  const text = copy[lang];
  document.documentElement.lang = lang;
  statusText.textContent = text.status;
  description.innerHTML = text.description;
  document.querySelector('meta[name="description"]').content = description.innerText.replaceAll('\n', ' ');
  document.title = document.querySelector('h1').textContent + ' — ' + text.status.toLowerCase();
  languages.setAttribute('aria-label', text.language);
  for (const button of languages.children) {
    button.setAttribute('aria-pressed', button.value === lang);
  }
  updateMotionButton();
  document.dispatchEvent(new Event('languagechange'));
}

for (const button of languages.children) {
  button.onclick = () => {
    setLanguage(button.value);
    try { localStorage.setItem('renat-sound-language', button.value); } catch {}
  };
}
let preferred = navigator.language.startsWith('en') ? 'en' : 'ru';
try {
  const saved = localStorage.getItem('renat-sound-language');
  if (saved === 'en' || saved === 'ru') preferred = saved;
} catch {}
setLanguage(preferred);
languages.hidden = false;

// A ribbon of continuous curves, drawn in normalized coordinates.
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
let phase = 0;
function draw() {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  const a = Math.sin(phase) * .045;
  const b = Math.cos(phase * .73) * .05;
  const lines = Math.min(94, Math.round(canvas.clientWidth / 13) + 32);
  ctx.lineWidth = width / canvas.clientWidth * .85;
  const color = ctx.createLinearGradient(0, 0, width, 0);
  color.addColorStop(0, '#d7752f');
  color.addColorStop(.24, '#bc3919');
  color.addColorStop(.50, '#e58a38');
  color.addColorStop(.78, '#bd3b18');
  color.addColorStop(1, '#e79948');
  ctx.strokeStyle = color;
  for (let i = 0; i <= lines; i++) {
    const t = i / lines;
    const curve = Math.sin(Math.PI * t);
    ctx.globalAlpha = .68 - .36 * t;
    ctx.beginPath();
    ctx.moveTo(-.06 * width, (.73 - .5*t + a) * height);
    ctx.bezierCurveTo(
      (.08 + a) * width, (.8 - .9*t) * height,
      (.12 + b + .2*t) * width, (-.44 + 1.96*t - .22*curve) * height,
      (.35 + .14*t + a) * width, (.44 + .18*t + b) * height
    );
    ctx.bezierCurveTo(
      (.57 + .08*t) * width, (1.39 - 1.55*t + b) * height,
      (.72 + b + .1*t) * width, (-.58 + 1.92*t + .15*curve) * height,
      1.06 * width, (.58 - .48*t - a) * height
    );
    ctx.stroke();
  }
}

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  draw();
}
let frame;
let previous = 0;
function animate(now) {
  if (now - previous >= 1000 / 30) {
    phase += Math.min(now - previous, 80) * .00048;
    previous = now;
    draw();
  }
  frame = requestAnimationFrame(animate);
}
function setPaused(value) {
  paused = value;
  cancelAnimationFrame(frame);
  if (!paused && visible) frame = requestAnimationFrame(animate);
  updateMotionButton();
}
let visible = true;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  setPaused(paused);
}).observe(canvas);
resize();
window.addEventListener('resize', resize);
reducedMotion.addEventListener('change', event => setPaused(event.matches));
motion.onclick = () => setPaused(!paused);
motion.hidden = false;
setPaused(paused);

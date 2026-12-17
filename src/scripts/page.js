const motion = document.querySelector('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;

function updateMotionButton() {
  const text = { play: pageStrings.wavePlay, pause: pageStrings.wavePause };
  motion.classList.toggle('paused', paused);
  motion.title = paused ? text.play : text.pause;
  motion.setAttribute('aria-label', motion.title);
}

// A ribbon of continuous curves, drawn in normalized coordinates.
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
let phase = 0;
function draw() {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  const a = Math.sin(phase) * 0.045;
  const b = Math.cos(phase * 0.73) * 0.05;
  const lines = Math.min(94, Math.round(canvas.clientWidth / 13) + 32);
  ctx.lineWidth = (width / canvas.clientWidth) * 0.85;
  const color = ctx.createLinearGradient(0, 0, width, 0);
  color.addColorStop(0, '#d7752f');
  color.addColorStop(0.24, '#bc3919');
  color.addColorStop(0.5, '#e58a38');
  color.addColorStop(0.78, '#bd3b18');
  color.addColorStop(1, '#e79948');
  ctx.strokeStyle = color;
  for (let i = 0; i <= lines; i++) {
    const t = i / lines;
    const curve = Math.sin(Math.PI * t);
    ctx.globalAlpha = 0.68 - 0.36 * t;
    ctx.beginPath();
    ctx.moveTo(-0.06 * width, (0.73 - 0.5 * t + a) * height);
    ctx.bezierCurveTo(
      (0.08 + a) * width,
      (0.8 - 0.9 * t) * height,
      (0.12 + b + 0.2 * t) * width,
      (-0.44 + 1.96 * t - 0.22 * curve) * height,
      (0.35 + 0.14 * t + a) * width,
      (0.44 + 0.18 * t + b) * height,
    );
    ctx.bezierCurveTo(
      (0.57 + 0.08 * t) * width,
      (1.39 - 1.55 * t + b) * height,
      (0.72 + b + 0.1 * t) * width,
      (-0.58 + 1.92 * t + 0.15 * curve) * height,
      1.06 * width,
      (0.58 - 0.48 * t - a) * height,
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
    phase += Math.min(now - previous, 80) * 0.00048;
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
reducedMotion.addEventListener('change', (event) => setPaused(event.matches));
motion.onclick = () => setPaused(!paused);
motion.hidden = false;
setPaused(paused);

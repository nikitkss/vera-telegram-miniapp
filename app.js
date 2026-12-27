const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const phrases = [
  'Я тебя люблю', 'I love you', 'Te amo', 'Je t’aime', 'Ich liebe dich',
  'Seni seviyorum', '愛してる', '사랑해', 'Ti amo', 'Eu te amo',
  'Я кохаю тебе', 'Kocham cię', 'Aşkım', 'Te quiero', 'Mahal kita',
  'Jeg elsker deg', 'Ik hou van jou', '愛してるよ', 'Szeretlek',
  'Обичам те', '我爱你', 'Volim te', 'Miluji tě'
];

// A parametric heart outline, filled row by row with the declarations.
function makeHeartPolygon() {
  const points = [];
  for (let i = 0; i <= 720; i++) {
    const t = (i / 720) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) / 17;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 17;
    points.push({ x, y });
  }
  return points;
}

function intersectionsAtY(poly, y) {
  const xs = [];
  for (let i = 0; i < poly.length - 1; i++) {
    const a = poly[i], b = poly[i + 1];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
    }
  }
  return xs.sort((a, b) => a - b);
}

function fillHeart(container) {
  const poly = makeHeartPolygon();
  let order = 0;
  for (let y = -0.82; y <= 0.88; y += 0.095) {
    const xs = intersectionsAtY(poly, y);
    for (let pair = 0; pair + 1 < xs.length; pair += 2) {
      const left = xs[pair], right = xs[pair + 1];
      const width = right - left;
      const count = Math.max(1, Math.floor(width / 0.235));
      for (let n = 0; n < count; n++) {
        const x = left + width * ((n + 0.5) / count);
        const el = document.createElement('span');
        el.className = 'word';
        el.textContent = phrases[order % phrases.length];
        el.style.left = `${50 + x * 44}%`;
        el.style.top = `${50 + y * 44}%`;
        el.style.animationDelay = `${order * 85}ms`;
        container.appendChild(el);
        order++;
      }
    }
  }
}

function startTerminalSequence() {
  const line = document.querySelector('.system-text');
  const status = document.getElementById('status');
  const prompt = document.getElementById('prompt');
  const button = document.getElementById('secret');
  const hint = document.getElementById('hint');
  const message = '[system] Initializing heart.PROTOCOL_v2.0...';
  let i = 0;
  status.style.opacity = '0';
  prompt.style.opacity = '0';
  button.style.opacity = '0';
  hint.style.opacity = '0';
  const timer = setInterval(() => {
    line.textContent += message[i] || '';
    i++;
    if (i >= message.length) {
      clearInterval(timer);
      document.querySelector('.cursor').classList.add('blink');
      setTimeout(() => status.classList.add('shown'), 250);
      setTimeout(() => prompt.classList.add('shown'), 650);
      setTimeout(() => button.classList.add('shown'), 950);
      setTimeout(() => hint.classList.add('shown'), 1150);
    }
  }, 34);
}

function revealHeart() {
  document.getElementById('terminal').style.display = 'none';
  const screen = document.getElementById('heartScreen');
  screen.classList.add('visible');
  const heart = document.getElementById('heart');
  if (!heart.childElementCount) fillHeart(heart);
}

document.getElementById('secret').addEventListener('click', revealHeart);
document.getElementById('terminal').addEventListener('click', (event) => {
  if (event.target.id !== 'secret' && document.getElementById('secret').classList.contains('shown')) revealHeart();
});

startTerminalSequence();

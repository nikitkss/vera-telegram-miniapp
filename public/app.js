const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const phrases = [
  'Я тебя люблю', 'I love you', 'Te amo', 'Je t’aime', 'Ich liebe dich',
  'Seni seviyorum', '愛してる', '사랑해', 'Ti amo', 'Eu te amo',
  'Я кохаю тебе', 'Kocham cię', 'Aşkım', 'Я тебя люблю', 'I love you',
  'Te quiero', 'Mahal kita', 'Jeg elsker deg', 'Ik hou van jou', '愛してるよ',
  'Szeretlek', 'Обичам те', 'Я тебя люблю', '我爱你', 'אני אוהב אותך',
  'Volim te', 'Miluji tě', 'Kocham cię', 'Я тебя люблю', 'I love you'
];

function heartPoints() {
  const pts = [];
  for (let y = -1.15; y <= 1.15; y += 0.075) {
    for (let x = -1.15; x <= 1.15; x += 0.075) {
      const a = x*x + y*y - 1;
      if (a*a*a - x*x*y*y*y <= 0) pts.push({x, y});
    }
  }
  return pts;
}

function revealHeart() {
  document.getElementById('terminal').style.display = 'none';
  const screen = document.getElementById('heartScreen');
  screen.classList.add('visible');
  const heart = document.getElementById('heart');
  if (heart.childElementCount) return;
  const pts = heartPoints();
  // Spread the phrases evenly through the heart silhouette.
  const step = Math.max(1, Math.floor(pts.length / 190));
  let index = 0;
  for (let i = 0; i < pts.length; i += step) {
    const p = pts[i];
    const el = document.createElement('span');
    el.className = 'word';
    el.textContent = phrases[index++ % phrases.length];
    el.style.left = `${50 + p.x * 22}%`;
    el.style.top = `${50 + p.y * 22}%`;
    el.style.animationDelay = `${Math.min(index * 9, 1700)}ms`;
    heart.appendChild(el);
  }
}

document.getElementById('secret').addEventListener('click', revealHeart);
document.getElementById('terminal').addEventListener('click', (event) => {
  if (event.target.id !== 'secret') revealHeart();
});

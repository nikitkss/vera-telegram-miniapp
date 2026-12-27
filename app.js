const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const phrases = [
  "Я тебя люблю", "I love you", "Te amo", "Je t’aime", "Ich liebe dich",
  "Seni seviyorum", "愛してる", "사랑해", "Ti amo", "Eu te amo",
  "Я кохаю тебе", "Kocham cię", "Te quiero", "Mahal kita",
  "Jeg elsker deg", "Ik hou van jou", "Szeretlek", "Обичам те",
  "我爱你", "Volim te", "Miluji tě"
];

function getHeartRows() {
  const outline = [];
  const samples = 1200;

  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    outline.push({
      x: (16 * Math.pow(Math.sin(t), 3)) / 17,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t)
        - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17
    });
  }

  const rows = [];
  for (let y = -0.78; y <= 0.88; y += 0.075) {
    const intersections = [];

    for (let i = 0; i < outline.length - 1; i++) {
      const a = outline[i];
      const b = outline[i + 1];

      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const ratio = (y - a.y) / (b.y - a.y);
        intersections.push(a.x + ratio * (b.x - a.x));
      }
    }

    intersections.sort((a, b) => a - b);
    if (intersections.length >= 2) {
      rows.push({ y, left: intersections[0], right: intersections[intersections.length - 1] });
    }
  }

  return rows;
}

function fillHeart(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const rows = getHeartRows();
  const scaleX = width * 0.47;
  const scaleY = height * 0.46;
  const estimatedPhraseWidth = Math.max(57, Math.min(72, width * 0.19));
  let order = 0;

  rows.forEach((row) => {
    const left = width / 2 + row.left * scaleX;
    const right = width / 2 + row.right * scaleX;
    const rowWidth = Math.max(0, right - left);
    const count = Math.max(1, Math.floor(rowWidth / (estimatedPhraseWidth + 7)));
    const gap = rowWidth / count;

    for (let col = 0; col < count; col++) {
      const word = document.createElement("span");
      word.className = "word";
      word.textContent = phrases[order % phrases.length];
      word.style.left = `${left + gap * (col + 0.5)}px`;
      word.style.top = `${height / 2 + row.y * scaleY}px`;

      // First 5 gaps: 2s; next 5: 1.5s; next 5: 1s; then 0.5s.
      let delay = 0;
      for (let i = 0; i < order; i++) {
        delay += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
      }
      word.style.animationDelay = `${delay}ms`;
      container.appendChild(word);
      order++;
    }
  });
}

function startTerminalSequence() {
  const line = document.querySelector(".system-text");
  const status = document.getElementById("status");
  const prompt = document.getElementById("prompt");
  const button = document.getElementById("secret");
  const hint = document.getElementById("hint");
  const message = "[system] Initializing heart.PROTOCOL_v2.0...";
  let index = 0;

  const timer = window.setInterval(() => {
    line.textContent += message[index] || "";
    index += 1;

    if (index >= message.length) {
      window.clearInterval(timer);
      document.querySelector(".cursor").classList.add("blink");
      window.setTimeout(() => status.classList.add("shown"), 250);
      window.setTimeout(() => prompt.classList.add("shown"), 650);
      window.setTimeout(() => button.classList.add("shown"), 950);
      window.setTimeout(() => hint.classList.add("shown"), 1150);
    }
  }, 42);
}

function revealHeart() {
  const terminal = document.getElementById("terminal");
  const screen = document.getElementById("heartScreen");
  const heart = document.getElementById("heart");

  terminal.style.display = "none";
  screen.classList.add("visible");

  if (!heart.childElementCount) {
    fillHeart(heart);
  }
}

document.getElementById("secret").addEventListener("click", revealHeart);
startTerminalSequence();

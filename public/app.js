const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const phrases = [
  "Я тебя люблю", "I love you", "Te amo", "Je t’aime", "Ich liebe dich",
  "Seni seviyorum", "愛してる", "사랑해", "Ti amo", "Eu te amo",
  "Я кохаю тебе", "Kocham cię", "Te quiero", "Mahal kita",
  "Jeg elsker deg", "Ik hou van jou", "Szeretlek", "Обичам те",
  "我爱你", "Volim te", "Miluji tě", "Te iubesc", "Aš tave myliu",
  "Es tevi mīlu", "Ma armastan sind", "Ljubim te", "Milujem ťa",
  "愛しています", "사랑합니다", "ฉันรักคุณ", "أحبك", "אני אוהב אותך",
  "دوستت دارم", "मैं तुमसे प्यार करता हूँ", "আমি তোমায় ভালোবাসি",
  "நான் உன்னை காதலிக்கிறேன்", "Ngiyakuthanda", "Ek is lief vir jou",
  "Mi amas vin", "T'estimo", "Eu amo-te", "Ես քեզ սիրում եմ",
  "მე შენ მიყვარხარ", "Мен сені сүйемін", "Би чамд хайртай",
  "Ninakupenda", "Aloha wau iā ʻoe", "Volim te puno", "Te iubesc mult",
  "愛してるよ", "사랑하고 있어", "Я тебе кохаю", "Ke a go rata",
  "A hụrụ m gị n'anya", "Mo ni fe", "Jeg elsker dig", "Jag älskar dig",
  "Rakastan sinua", "Ég elska þig", "Te quiero mucho", "Ti voglio bene",
  "Te amo mucho", "Kocham cię bardzo", "Ljubim te", "Szeretlek téged"
];

function heartPoint(t) {
  return {
    x: Math.sin(t) ** 3,
    y: (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17
  };
}

const outline = Array.from({ length: 900 }, (_, i) =>
  heartPoint(i * Math.PI * 2 / 900)
);

function getScanlineIntervals(y) {
  const crossings = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if ((a.y > y) !== (b.y > y)) {
      crossings.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
    }
  }
  crossings.sort((a, b) => a - b);
  const intervals = [];
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    if (crossings[i + 1] - crossings[i] > 0.045) {
      intervals.push([crossings[i], crossings[i + 1]]);
    }
  }
  return intervals;
}

function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (!width || !height) return;

  // Keep the entire heart at one fixed size; no camera/zoom animation.
  const scale = Math.min(width * 0.455, height * 0.405);
  const fontSize = Math.max(7, Math.min(10, width * 0.024));
  const measureCanvas = document.createElement("canvas");
  const ctx = measureCanvas.getContext("2d");
  if (!ctx) return;
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  const rowCount = Math.max(42, Math.min(64, Math.floor(height / 10)));
  const rowGap = Math.max(5, fontSize * 0.62);
  const placements = [];
  let phraseIndex = 0;

  for (let row = 0; row < rowCount; row++) {
    const y = 0.975 - row * (1.95 / (rowCount - 1));
    const intervals = getScanlineIntervals(y);

    for (const [left, right] of intervals) {
      const leftPx = width / 2 + left * scale;
      const rightPx = width / 2 + right * scale;
      const available = rightPx - leftPx;
      const items = [];
      let used = 0;

      while (phraseIndex < phrases.length * 3) {
        const phrase = phrases[phraseIndex % phrases.length];
        const measured = ctx.measureText(phrase).width;
        const spacing = items.length ? rowGap : 0;
        if (used + measured + spacing > available) break;
        items.push({ phrase, width: measured });
        used += measured + spacing;
        phraseIndex++;
      }

      if (!items.length) continue;

      // Small alternating offset prevents the heart from looking like a rigid grid.
      const offset = (row % 2 ? rowGap * 0.45 : 0);
      let x = (leftPx + rightPx - used) / 2 + offset;
      if (x + used > rightPx) x = rightPx - used;

      for (const item of items) {
        const nx = (x + item.width / 2 - width / 2) / scale;
        const edgeProgress = Math.min(
          (nx - left) / (right - left),
          (right - nx) / (right - left)
        );
        placements.push({ phrase: item.phrase, x: nx, y, row, edgeProgress });
        x += item.width + rowGap;
      }
    }
  }

  // Reveal the centre first, then trace the outer contour, then fill the inside.
  const centre = placements.slice()
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
    .slice(0, 4);
  const centreSet = new Set(centre);
  const rest = placements.filter(item => !centreSet.has(item));
  const contour = rest.slice().sort((a, b) =>
    a.row - b.row || a.edgeProgress - b.edgeProgress
  );
  const contourCount = Math.ceil(contour.length * 0.48);
  const contourSet = new Set(contour.slice(0, contourCount));
  const interior = rest.filter(item => !contourSet.has(item))
    .sort((a, b) => a.row - b.row || a.x - b.x);
  const ordered = [...centre, ...contour.slice(0, contourCount), ...interior];

  const fragment = document.createDocumentFragment();
  ordered.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    word.style.left = `${width / 2 + item.x * scale}px`;
    word.style.top = `${height / 2 - item.y * scale}px`;
    word.style.animationDelay = `${index * 52}ms`;
    fragment.appendChild(word);
  });
  container.replaceChildren(fragment);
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
    index++;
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

let heartRevealed = false;

function revealHeart() {
  if (heartRevealed) return;
  heartRevealed = true;

  const terminal = document.getElementById("terminal");
  const screen = document.getElementById("heartScreen");
  const heart = document.getElementById("heart");

  terminal.style.display = "none";
  screen.classList.add("visible");

  // Wait for layout once, then render exactly once. No scaling, panning or camera motion.
  requestAnimationFrame(() => makeHeartPositions(heart));
}

startTerminalSequence();

const secretButton = document.getElementById("secret");
const terminalScreen = document.getElementById("terminal");

secretButton.addEventListener("click", event => {
  event.stopPropagation();
  revealHeart();
});

terminalScreen.addEventListener("click", event => {
  if (!event.target.closest("#secret")) revealHeart();
});

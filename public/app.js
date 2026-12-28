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

// Smooth, recognizable heart outline with a deep cleft and rounded lobes.
function makeHeartPolygon(steps = 360) {
  const points = [];
  for (let i = 0; i < steps; i++) {
    const t = (Math.PI * 2 * i) / steps;
    const x = Math.sin(t) ** 3;
    const y = (
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    ) / 17;
    points.push({ x, y });
  }
  return points;
}

const heartPolygon = makeHeartPolygon();

function insideHeart(x, y) {
  let inside = false;
  for (let i = 0, j = heartPolygon.length - 1; i < heartPolygon.length; j = i++) {
    const a = heartPolygon[i];
    const b = heartPolygon[j];
    const crosses = ((a.y > y) !== (b.y > y)) &&
      (x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x);
    if (crosses) inside = !inside;
  }
  return inside;
}

function distanceToHeartEdge(x, y) {
  let best = Infinity;
  for (let i = 0; i < heartPolygon.length; i++) {
    const a = heartPolygon[i];
    const b = heartPolygon[(i + 1) % heartPolygon.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length2));
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
}

// Keep the requested acceleration: 2s, 1.5s, 1s, then 0.5s per phrase.
function revealDelay(order) {
  let delay = 0;
  for (let i = 0; i < order; i++) {
    delay += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
  }
  return delay;
}

// First four phrases are central. The perimeter appears next, then the
// interior fills in, matching the reference video's build-up.
function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const xScale = width * 0.46;
  const yScale = height * 0.31;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = Math.max(7, Math.min(10, width * 0.024));
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  const items = [];
  let phraseIndex = 0;

  // Four opening phrases begin at the center, one after another.
  const centerY = [0.105, 0.035, -0.035, -0.105];
  for (const y of centerY) {
    const phrase = phrases[phraseIndex++ % phrases.length];
    items.push({ phrase, x: 0, y, edgeDepth: 99, opening: true });
  }

  // Build horizontal rows inside the actual heart silhouette.
  const rows = 27;
  const samples = 720;
  for (let row = 0; row < rows; row++) {
    const y = 0.97 - row * (1.90 / (rows - 1));
    const intervals = [];
    let left = null;

    for (let i = 0; i <= samples; i++) {
      const x = -1.02 + (2.04 * i / samples);
      const inside = insideHeart(x, y);

      if (inside && left === null) left = x;
      if ((!inside || i === samples) && left !== null) {
        const right = inside ? x : -1.02 + (2.04 * (i - 1) / samples);
        if (right - left > 0.07) intervals.push([left, right]);
        left = null;
      }
    }

    for (const [leftX, rightX] of intervals) {
      const available = (rightX - leftX) * xScale;
      const rowItems = [];
      let used = 0;
      let guard = 0;

      while (guard++ < 18) {
        const phrase = phrases[phraseIndex % phrases.length];
        const phraseWidth = ctx.measureText(phrase).width;
        const gap = rowItems.length ? 5 : 0;
        if (used + gap + phraseWidth > available) break;
        rowItems.push({ phrase, width: phraseWidth });
        used += gap + phraseWidth;
        phraseIndex++;
      }

      if (!rowItems.length) continue;

      // Center the full row first, then reserve the central opening accurately.
      let cursor = (leftX + rightX) * xScale / 2 - used / 2;
      for (const item of rowItems) {
        const pixelX = cursor + item.width / 2;
        const x = pixelX / xScale;
        const overlapsOpening = Math.abs(x) < 0.29 && Math.abs(y) < 0.17;
        if (!overlapsOpening) {
          item.pixelX = pixelX;
          item.x = x;
          item.y = y;
          item.edgeDepth = distanceToHeartEdge(x, y);
          items.push(item);
        }
        cursor += item.width + 5;
      }
    }
  }

  // Show the outer contour first. The remaining phrases then fill inward.
  const opening = items.filter(item => item.opening);
  const rest = items.filter(item => !item.opening)
    .sort((a, b) => a.edgeDepth - b.edgeDepth);
  const ordered = [...opening, ...rest];

  ordered.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    const x = item.opening ? width / 2 : width / 2 + item.pixelX;
    word.style.left = `${x}px`;
    word.style.top = `${height / 2 - item.y * yScale}px`;
    word.style.animationDelay = `${revealDelay(index)}ms`;
    container.appendChild(word);
  });

  return ordered.length ? revealDelay(ordered.length - 1) + 1300 : 1300;
}

// The terminal intro below is intentionally unchanged.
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

function revealHeart() {
  document.getElementById("terminal").style.display = "none";
  const screen = document.getElementById("heartScreen");
  const heart = document.getElementById("heart");

  if (heart.childElementCount) return;

  screen.classList.add("visible");

  requestAnimationFrame(() => {
    const duration = makeHeartPositions(heart);
    heart.style.setProperty("--camera-duration", `${duration}ms`);
    requestAnimationFrame(() => heart.classList.add("camera-moving"));
  });
}

startTerminalSequence();

const secretButton = document.getElementById("secret");
const terminalScreen = document.getElementById("terminal");

secretButton.addEventListener("click", (event) => {
  event.stopPropagation();
  revealHeart();
});

terminalScreen.addEventListener("click", (event) => {
  if (!event.target.closest("#secret")) revealHeart();
});

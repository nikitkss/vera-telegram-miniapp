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

function makeHeartPolygon(steps = 500) {
  const points = [];
  for (let i = 0; i < steps; i++) {
    const t = (Math.PI * 2 * i) / steps;
    points.push({
      x: Math.sin(t) ** 3,
      y: (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 17
    });
  }
  return points;
}
const heartPolygon = makeHeartPolygon();

function insideHeart(x, y) {
  let inside = false;
  for (let i = 0, j = heartPolygon.length - 1; i < heartPolygon.length; j = i++) {
    const a = heartPolygon[i], b = heartPolygon[j];
    if (((a.y > y) !== (b.y > y)) &&
        x < ((b.x-a.x)*(y-a.y))/(b.y-a.y) + a.x) inside = !inside;
  }
  return inside;
}

function distanceToHeartEdge(x, y) {
  let best = Infinity;
  for (let i = 0; i < heartPolygon.length; i++) {
    const a = heartPolygon[i], b = heartPolygon[(i+1) % heartPolygon.length];
    const dx = b.x-a.x, dy = b.y-a.y;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (y-a.y)*dy)/(dx*dx+dy*dy || 1)));
    best = Math.min(best, Math.hypot(x-(a.x+t*dx), y-(a.y+t*dy)));
  }
  return best;
}

function revealDelay(order) {
  let delay = 0;
  for (let i = 0; i < order; i++) delay += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
  return delay;
}

function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const xScale = width * 0.455;
  const yScale = height * 0.405;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = Math.max(7, Math.min(10, width * 0.024));
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  const centerOpenings = [0.11, 0.035, -0.04, -0.115];
  const items = centerOpenings.map((y, i) => ({
    phrase: phrases[i], x: 0, y, depth: 99, opening: true
  }));

  const rows = 33;
  const samples = 1000;
  let phraseIndex = 4;
  const gap = 12;

  // Pack each scanline as a centered row. Do not remove a whole vertical
  // strip from the middle: that was creating the empty hole in the last build.
  for (let row = 0; row < rows; row++) {
    const y = 0.99 - row * (1.94 / (rows - 1));
    let left = null;
    const intervals = [];

    for (let i = 0; i <= samples; i++) {
      const x = -1.03 + 2.06 * i / samples;
      const inside = insideHeart(x, y);
      if (inside && left === null) left = x;
      if ((!inside || i === samples) && left !== null) {
        const right = inside ? x : -1.03 + 2.06 * (i - 1) / samples;
        if (right - left > 0.065) intervals.push([left, right]);
        left = null;
      }
    }

    for (const [leftX, rightX] of intervals) {
      const leftPx = width/2 + leftX*xScale;
      const rightPx = width/2 + rightX*xScale;
      const available = rightPx-leftPx;
      const rowItems = [];
      let total = 0;

      while (phraseIndex < phrases.length * 3) {
        const phrase = phrases[phraseIndex % phrases.length];
        const measured = ctx.measureText(phrase).width;
        const nextWidth = measured + (rowItems.length ? gap : 0);
        if (total + nextWidth > available) break;
        rowItems.push({ phrase, width: measured });
        total += nextWidth;
        phraseIndex++;
      }

      if (!rowItems.length) continue;

      // If this scanline passes through the opening words, leave only the
      // exact width occupied by those words, not a broad empty central band.
      const totalWidth = rowItems.reduce((sum, item) => sum + item.width, 0) +
        gap * Math.max(0, rowItems.length - 1);
      let cursor = (leftPx + rightPx - totalWidth) / 2;

      for (const item of rowItems) {
        const centerX = cursor + item.width/2;
        const normalizedX = (centerX - width/2)/xScale;
        const collidesWithOpening = centerOpenings.some(openY =>
          Math.abs(y-openY) < 0.035 && Math.abs(normalizedX) < 0.30
        );
        if (!collidesWithOpening) {
          items.push({
            phrase: item.phrase,
            x: normalizedX,
            y,
            depth: distanceToHeartEdge(normalizedX, y),
            opening: false
          });
        }
        cursor += item.width + gap;
      }
    }
  }

  // Center phrases first, then trace the outer contour from the shoulders
  // around both lobes and down to the tip, then fill progressively inward.
  const contourAndFill = items.filter(item => !item.opening)
    .sort((a, b) => a.depth - b.depth);
  const ordered = [...items.filter(item => item.opening), ...contourAndFill];

  ordered.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    word.style.left = `${width/2 + item.x*xScale}px`;
    word.style.top = `${height/2 - item.y*yScale}px`;
    word.style.animationDelay = `${revealDelay(index)}ms`;
    container.appendChild(word);
  });

  return ordered.length ? revealDelay(ordered.length - 1) + 1300 : 1300;
}

// Initial terminal sequence is intentionally unchanged.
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
secretButton.addEventListener("click", event => {
  event.stopPropagation();
  revealHeart();
});
terminalScreen.addEventListener("click", event => {
  if (!event.target.closest("#secret")) revealHeart();
});

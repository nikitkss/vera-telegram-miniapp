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
    y: (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 17
  };
}
const polygon = Array.from({length: 720}, (_, i) => heartPoint(i * Math.PI * 2 / 720));

function insideHeart(x, y) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > y) !== (b.y > y) &&
        x < (b.x-a.x) * (y-a.y) / (b.y-a.y) + a.x) inside = !inside;
  }
  return inside;
}

function edgeDistance(x, y) {
  let best = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i+1) % polygon.length];
    const dx = b.x-a.x, dy = b.y-a.y;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (y-a.y)*dy) / (dx*dx + dy*dy || 1)));
    best = Math.min(best, Math.hypot(x-a.x-t*dx, y-a.y-t*dy));
  }
  return best;
}

function delayFor(index) {
  let total = 0;
  for (let i = 0; i < index; i++) total += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
  return total;
}

function makeHeartPositions(container) {
  const width = container.clientWidth, height = container.clientHeight;
  const xScale = width * .455, yScale = height * .405;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = Math.max(7, Math.min(10, width * .024));
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  // Build horizontal rows from the actual heart silhouette. Each row is
  // centered independently, so the two upper lobes and center notch remain visible.
  const rows = 54, samples = 1400, gap = 9;
  const placements = [];
  let phraseIndex = 0;

  for (let row = 0; row < rows; row++) {
    const y = .985 - row * (1.97 / (rows - 1));
    const intervals = [];
    let start = null;

    for (let s = 0; s <= samples; s++) {
      const x = -1.04 + 2.08 * s / samples;
      const hit = insideHeart(x, y);
      if (hit && start === null) start = x;
      if ((!hit || s === samples) && start !== null) {
        const end = hit ? x : -1.04 + 2.08 * (s - 1) / samples;
        if (end - start > .055) intervals.push([start, end]);
        start = null;
      }
    }

    for (const [left, right] of intervals) {
      const leftPx = width/2 + left*xScale;
      const rightPx = width/2 + right*xScale;
      const available = rightPx - leftPx;
      const rowWords = [];
      let used = 0;

      while (phraseIndex < phrases.length * 3) {
        const phrase = phrases[phraseIndex % phrases.length];
        const w = ctx.measureText(phrase).width;
        const add = w + (rowWords.length ? gap : 0);
        if (used + add > available) break;
        rowWords.push({phrase, width:w});
        used += add;
        phraseIndex++;
      }
      if (!rowWords.length) continue;

      let x = (leftPx + rightPx - used) / 2;
      for (const item of rowWords) {
        const cx = x + item.width/2;
        const nx = (cx - width/2) / xScale;
        placements.push({
          phrase:item.phrase, x:nx, y,
          depth:edgeDistance(nx, y),
          row
        });
        x += item.width + gap;
      }
    }
  }

  // First draw a narrow continuous outline band, then fill inward row by row.
  const contour = placements.filter(p => p.depth < .145)
    .sort((a,b) => a.row - b.row || a.x - b.x);
  const contourSet = new Set(contour);
  const interior = placements.filter(p => !contourSet.has(p))
    .sort((a,b) => a.row - b.row || a.x - b.x);
  const ordered = [...contour, ...interior];

  ordered.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    word.style.left = `${width/2 + item.x*xScale}px`;
    word.style.top = `${height/2 - item.y*yScale}px`;
    word.style.animationDelay = `${delayFor(index)}ms`;
    container.appendChild(word);
  });

  return ordered.length ? delayFor(ordered.length - 1) + 1300 : 1300;
}

// Terminal intro intentionally preserved.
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
    const contourCount = heart.querySelectorAll(".word").length;
    const phase = Math.max(.18, Math.min(.82, delayFor(Math.min(15, contourCount)) / duration));
    requestAnimationFrame(() => {
      heart.animate([
        {transform:"scale(4.2)", offset:0},
        {transform:"scale(3.65)", offset:phase, easing:"linear"},
        {transform:"scale(1)", offset:1}
      ], {duration, easing:"linear", fill:"forwards"});
    });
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

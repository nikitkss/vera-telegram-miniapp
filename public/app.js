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

// Scanline intersections: O(rows × contour points), not millions of point-in-polygon tests.
function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const scale = Math.min(width * .455, height * .405);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = Math.max(7, Math.min(10, width * .024));
  ctx.font = "700 " + fontSize + "px ui-monospace, monospace";

  const rows = 60;
  const gap = 9;
  const placements = [];
  let phraseIndex = 0;

  for (let row = 0; row < rows; row++) {
    const y = .985 - row * (1.97 / (rows - 1));
    const crossings = [];

    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      if ((a.y > y) !== (b.y > y)) {
        crossings.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
      }
    }

    crossings.sort((a, b) => a - b);
    for (let k = 0; k + 1 < crossings.length; k += 2) {
      const left = crossings[k];
      const right = crossings[k + 1];
      if (right - left < .055) continue;

      const leftPx = width / 2 + left * scale;
      const rightPx = width / 2 + right * scale;
      const available = rightPx - leftPx;
      const rowWords = [];
      let used = 0;

      while (phraseIndex < phrases.length * 3) {
        const phrase = phrases[phraseIndex % phrases.length];
        const wordWidth = ctx.measureText(phrase).width;
        const add = wordWidth + (rowWords.length ? gap : 0);
        if (used + add > available) break;
        rowWords.push({phrase: phrase, width: wordWidth});
        used += add;
        phraseIndex++;
      }

      if (!rowWords.length) continue;
      let x = (leftPx + rightPx - used) / 2;
      for (const item of rowWords) {
        const nx = (x + item.width / 2 - width / 2) / scale;
        const edgeProgress = Math.min((nx - left) / (right - left), (right - nx) / (right - left));
        placements.push({
          phrase: item.phrase,
          x: nx,
          y: y,
          row: row,
          edgeProgress: edgeProgress
        });
        x += item.width + gap;
      }
    }
  }

  // First four words appear near the centre, then the outside contour, then the fill.
  const centre = placements.slice().sort((a, b) =>
    Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)
  ).slice(0, 4);
  const centreSet = new Set(centre);
  const rest = placements.filter(item => !centreSet.has(item));
  const contour = rest.slice().sort((a, b) =>
    a.row - b.row || a.edgeProgress - b.edgeProgress
  );
  const contourSet = new Set(contour.slice(0, Math.ceil(contour.length * .48)));
  const interior = rest.filter(item => !contourSet.has(item))
    .sort((a, b) => a.row - b.row || a.x - b.x);
  const ordered = [...centre, ...contour.filter(item => contourSet.has(item)), ...interior];

  ordered.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    word.style.left = (width / 2 + item.x * scale) + "px";
    word.style.top = (height / 2 - item.y * scale) + "px";
    word.style.animationDelay = (index * 145) + "ms";
    container.appendChild(word);
  });

  return Math.max(22000, (ordered.length - 1) * 145 + 1200);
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

function revealHeart() {
  const terminal = document.getElementById("terminal");
  const screen = document.getElementById("heartScreen");
  const heart = document.getElementById("heart");
  if (heart.childElementCount) return;

  terminal.style.display = "none";
  screen.classList.add("visible");
  requestAnimationFrame(() => {
    const duration = makeHeartPositions(heart);
    requestAnimationFrame(() => {
      heart.animate([
        {transform: "scale(4.2)", offset: 0, easing: "linear"},
        {transform: "scale(3.75)", offset: .24, easing: "linear"},
        {transform: "scale(2.15)", offset: .72, easing: "linear"},
        {transform: "scale(1)", offset: 1}
      ], {duration: duration, easing: "linear", fill: "forwards"});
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

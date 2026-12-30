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

function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (!width || !height) return false;

  // Row boundaries measured from the supplied reference video at 34 seconds.
  // Each row is [vertical position, left edge, right edge], normalized to the frame.
  const rows = [
    [0.104, 0.133, 0.850],
    [0.140, 0.095, 0.893],
    [0.178, 0.054, 0.922],
    [0.214, 0.032, 0.945],
    [0.253, 0.011, 0.961],
    [0.289, 0.019, 0.974],
    [0.326, 0.013, 0.974],
    [0.364, 0.008, 0.969],
    [0.400, 0.025, 0.956],
    [0.435, 0.046, 0.937],
    [0.472, 0.060, 0.917],
    [0.506, 0.093, 0.895],
    [0.544, 0.115, 0.869],
    [0.581, 0.153, 0.835],
    [0.619, 0.189, 0.799],
    [0.656, 0.225, 0.760],
    [0.692, 0.263, 0.720],
    [0.731, 0.300, 0.683],
    [0.767, 0.343, 0.644],
    [0.803, 0.381, 0.605],
    [0.840, 0.410, 0.571],
    [0.876, 0.465, 0.517],
    [0.911, 0.472, 0.512]
  ];

  const fontSize = Math.max(7, Math.min(10, width * 0.024));
  const gap = Math.max(4, fontSize * 0.52);
  const measureCanvas = document.createElement("canvas");
  const ctx = measureCanvas.getContext("2d");
  if (!ctx) return false;
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  const placements = [];
  let phraseIndex = 0;
  const maxPhrases = phrases.length * 3;

  rows.forEach(([yRatio, leftRatio, rightRatio], row) => {
    const left = leftRatio * width;
    const right = rightRatio * width;
    const available = right - left;
    if (available < fontSize * 2) return;

    const line = [];
    let used = 0;
    while (phraseIndex < maxPhrases) {
      const phrase = phrases[phraseIndex % phrases.length];
      const phraseWidth = ctx.measureText(phrase).width;
      const nextWidth = used + (line.length ? gap : 0) + phraseWidth;
      if (nextWidth > available) break;
      line.push({ phrase, width: phraseWidth });
      used = nextWidth;
      phraseIndex++;
    }
    if (!line.length) return;

    let x = left + (available - used) / 2;
    for (const item of line) {
      placements.push({
        phrase: item.phrase,
        x: x + item.width / 2,
        y: yRatio * height,
        row
      });
      x += item.width + gap;
    }
  });

  const fragment = document.createDocumentFragment();
  placements.forEach((item, index) => {
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = item.phrase;
    word.style.left = `${item.x}px`;
    word.style.top = `${item.y}px`;
    word.style.animationDelay = `${index * 105}ms`;
    fragment.appendChild(word);
  });

  // Replace once, before revealing. Nothing clears or replays the heart afterwards.
  container.replaceChildren(fragment);
  return true;
}

function startTerminalSequence() {
  const line = document.querySelector(".system-text");
  const status = document.getElementById("status");
  const prompt = document.getElementById("prompt");
  const button = document.getElementById("secret");
  const hint = document.getElementById("hint");
  const cursor = document.querySelector(".cursor");
  const message = "[system] Initializing heart.PROTOCOL_v2.0...";
  let index = 0;

  const timer = window.setInterval(() => {
    line.textContent += message[index] || "";
    index++;
    if (index >= message.length) {
      window.clearInterval(timer);
      cursor?.classList.add("blink");
      window.setTimeout(() => status?.classList.add("shown"), 250);
      window.setTimeout(() => prompt?.classList.add("shown"), 650);
      window.setTimeout(() => button?.classList.add("shown"), 950);
      window.setTimeout(() => hint?.classList.add("shown"), 1150);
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
  if (!terminal || !screen || !heart) return;

  // Reveal the stage first so its dimensions are measurable, then render once.
  terminal.style.display = "none";
  screen.classList.add("visible");
  requestAnimationFrame(() => {
    if (!makeHeartPositions(heart)) {
      requestAnimationFrame(() => makeHeartPositions(heart));
    }
  });
}

startTerminalSequence();

document.getElementById("secret")?.addEventListener("click", event => {
  event.stopPropagation();
  revealHeart();
});

document.getElementById("terminal")?.addEventListener("click", event => {
  if (!event.target.closest("#secret")) revealHeart();
});

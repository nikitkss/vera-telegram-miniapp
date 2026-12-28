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

// Standard implicit heart equation. Positive Y forms the two upper lobes.
function insideHeart(x, y) {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

function revealDelay(order) {
  let delay = 0;
  for (let i = 0; i < order; i++) {
    delay += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
  }
  return delay;
}

// The terminal intro is intentionally left unchanged.
function makeHeartPositions(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = Math.max(7, Math.min(10, width * 0.024));
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;

  let order = 0;
  const rows = 32;
  const xScale = width * 0.43;
  const yScale = height * 0.44;

  // Include y > 1: this is essential for the cleft between the two lobes.
  for (let row = 0; row < rows; row++) {
    const mathY = -1.02 + row * (2.16 / (rows - 1));
    const visualY = -mathY;
    const intervals = [];
    let start = null;
    const steps = 900;

    for (let i = 0; i <= steps; i++) {
      const x = -1.25 + (2.5 * i / steps);
      const inside = insideHeart(x, mathY);

      if (inside && start === null) start = x;

      if ((!inside || i === steps) && start !== null) {
        const end = inside ? x : -1.25 + (2.5 * (i - 1) / steps);
        if (end - start > 0.055) intervals.push([start, end]);
        start = null;
      }
    }

    for (const [leftN, rightN] of intervals) {
      const left = width / 2 + leftN * xScale;
      const right = width / 2 + rightN * xScale;
      const available = right - left;
      const chosen = [];
      let used = 0;
      let guard = 0;

      while (guard++ < 24) {
        const phrase = phrases[order % phrases.length];
        const phraseWidth = ctx.measureText(phrase).width;
        const gap = chosen.length ? 6 : 0;
        if (used + gap + phraseWidth > available) break;

        chosen.push({ phrase, phraseWidth, revealOrder: order });
        used += gap + phraseWidth;
        order++;
      }

      if (!chosen.length) continue;

      let cursor = (left + right - used) / 2;
      for (const item of chosen) {
        const word = document.createElement("span");
        word.className = "word";
        word.textContent = item.phrase;
        word.style.left = `${cursor + item.phraseWidth / 2}px`;
        word.style.top = `${height / 2 + visualY * yScale}px`;
        word.style.animationDelay = `${revealDelay(item.revealOrder)}ms`;
        container.appendChild(word);
        cursor += item.phraseWidth + 6;
      }
    }
  }

  // Camera movement lasts until the final phrase has appeared and glowed in.
  return order ? revealDelay(order - 1) + 1300 : 1300;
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
  document.getElementById("terminal").style.display = "none";
  const screen = document.getElementById("heartScreen");
  const heart = document.getElementById("heart");

  if (heart.childElementCount) return;

  // Make the hidden section measurable before calculating word positions.
  screen.classList.add("visible");

  requestAnimationFrame(() => {
    const duration = makeHeartPositions(heart);
    heart.style.setProperty("--camera-duration", `${duration}ms`);

    // Start the pullback only after all phrase positions are ready.
    requestAnimationFrame(() => heart.classList.add("camera-moving"));
  });
}

// Initial terminal sequence and its interactions.
startTerminalSequence();

const secretButton = document.getElementById("secret");
const terminalScreen = document.getElementById("terminal");

secretButton.addEventListener("click", (event) => {
  event.stopPropagation();
  revealHeart();
});

terminalScreen.addEventListener("click", (event) => {
  if (!event.target.closest("#secret")) {
    revealHeart();
  }
});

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
  "愛してるよ", "사랑하고 있어", "Miluji tě", "Я тебе кохаю",
  "ฉันฮักเจ้า", "Ke a go rata", "A hụrụ m gị n'anya", "Mo ni fe",
  "Jeg elsker dig", "Jag älskar dig", "Rakastan sinua", "Ég elska þig",
  "Ik hou van jou", "Te quiero mucho", "Ti voglio bene", "Te amo mucho",
  "Kocham cię bardzo", "Ljubim te", "Milujem ťa", "Szeretlek téged"
];

function getHeartRows() {
  const outline = [];
  const samples = 1800;

  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const rawY = -(13 * Math.cos(t) - 5 * Math.cos(2 * t)
      - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    outline.push({
      x: (16 * Math.pow(Math.sin(t), 3)) / 17,
      y: (rawY - 0.353) / 0.647
    });
  }

  const rows = [];
  for (let y = -0.96; y <= 0.96; y += 0.038) {
    const intersections = [];
    for (let i = 0; i < outline.length - 1; i++) {
      const a = outline[i], b = outline[i + 1];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const ratio = (y - a.y) / (b.y - a.y);
        intersections.push(a.x + ratio * (b.x - a.x));
      }
    }

    intersections.sort((a, b) => a - b);
    const segments = [];
    for (let i = 0; i + 1 < intersections.length; i += 2) {
      if (intersections[i + 1] - intersections[i] > 0.025) {
        segments.push({ left: intersections[i], right: intersections[i + 1] });
      }
    }
    if (segments.length) rows.push({ y, segments });
  }
  return rows;
}

function fillHeart(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const rows = getHeartRows();
  const scaleX = width * 0.47;
  const scaleY = height * 0.47;
  const estimatedPhraseWidth = Math.max(54, Math.min(78, width * 0.19));
  let order = 0;

  rows.forEach((row) => row.segments.forEach((segment) => {
    const left = width / 2 + segment.left * scaleX;
    const right = width / 2 + segment.right * scaleX;
    const rowWidth = Math.max(0, right - left);
    const count = Math.max(1, Math.floor(rowWidth / (estimatedPhraseWidth + 6)));
    const gap = rowWidth / count;

    for (let col = 0; col < count; col++) {
      const word = document.createElement("span");
      word.className = "word";
      word.textContent = phrases[order % phrases.length];
      word.style.left = `${left + gap * (col + 0.5)}px`;
      word.style.top = `${height / 2 + row.y * scaleY}px`;

      let delay = 0;
      for (let i = 0; i < order; i++) {
        delay += i < 5 ? 2000 : i < 10 ? 1500 : i < 15 ? 1000 : 500;
      }
      word.style.animationDelay = `${delay}ms`;
      container.appendChild(word);
      order++;
    }
  }));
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
  screen.classList.add("visible");
  if (!heart.childElementCount) fillHeart(heart);
}

document.getElementById("secret").addEventListener("click", revealHeart);
startTerminalSequence();

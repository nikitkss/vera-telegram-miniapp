const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

// Keep the original phrases exactly as they were in the user's uploaded version.
const phrases = [
  "Я тебя люблю", "I love you", "Te amo", "Je t’aime", "Ich liebe dich",
  "Seni seviyorum", "愛してる", "사랑해", "Ti amo", "Eu te amo",
  "Я кохаю тебе", "Kocham cię", "Te quiero", "Mahal kita",
  "Jeg elsker deg", "Ik hou van jou", "Szeretlek", "Обичам те",
  "我爱你", "Volim te", "Miluji tě", "Te iubesc", "Aš tave myliu",
  "Es tevi mīlu", "Ma armastan sind", "Ljubim te", "Milujem ťa",
  "愛しています", "사랑합니다", "ฉันรักคุณ", "أحبك", "אני אוהב אותך",
  "دوستت دارم", "Ngiyakuthanda", "Ek is lief vir jou", "Mi amas vin",
  "T'estimo", "Eu amo-te", "Ես քեզ սիրում եմ", "მე შენ მიყვარხარ",
  "Мен сені сүйемін", "Ninakupenda", "Aloha wau iā ʻoe", "Volim te puno",
  "Te iubesc mult", "愛してるよ", "사랑하고 있어", "Я тебе кохаю",
  "Ke a go rata", "Mo ni fe", "Jeg elsker dig", "Jag älskar dig",
  "Rakastan sinua", "Ég elska þig", "Te quiero mucho", "Ti voglio bene",
  "Te amo mucho", "Kocham cię bardzo", "Ljubim te", "Szeretlek téged"
];

// Split the original phrases into their original words, preserving order and spelling.
const words = phrases.join(" ").split(/\s+/).filter(Boolean);
const heartPath = Array.from({ length: 2401 }, (_, i) => {
  const t = 2 * Math.PI * i / 2400;
  return {
    x: 16 * Math.sin(t) ** 3,
    y: -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t))
  };
});

function renderHeart(canvas) {
  const rect = canvas.getBoundingClientRect();
  const width = rect.width, height = rect.height;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!width || !height) return false;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const minY = Math.min(...heartPath.map(p => p.y));
  const maxY = Math.max(...heartPath.map(p => p.y));
  const scale = Math.min(width * 0.455 / 16, height * 0.455 / 17.5);
  const cx = width / 2, cy = height / 2;
  const fontSize = Math.max(7, Math.min(10, scale * 0.54));
  const rowStep = fontSize * 1.17;
  const baseGap = fontSize * 0.20;
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const rows = [];
  let wordCursor = 0;
  for (let y = minY + rowStep * 0.52; y < maxY; y += rowStep) {
    const xs = [];
    for (let i = 0; i < heartPath.length - 1; i++) {
      const a = heartPath[i], b = heartPath[i + 1];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const t = (y - a.y) / (b.y - a.y);
        xs.push(a.x + (b.x - a.x) * t);
      }
    }
    xs.sort((a,b) => a-b);
    if (xs.length < 2) continue;
    const left = cx + xs[0] * scale + fontSize * 0.08;
    const right = cx + xs[xs.length - 1] * scale - fontSize * 0.08;
    const available = right - left;
    if (available < fontSize * 2.0) continue;

    // Keep word order intact. Pack as many consecutive words as fit, then
    // distribute only a small, even amount of extra spacing across the row.
    const rowWords = [];
    let used = 0;
    while (wordCursor < words.length * 3) {
      const word = words[wordCursor % words.length];
      const w = ctx.measureText(word).width;
      const next = used + (rowWords.length ? baseGap : 0) + w;
      if (next > available) break;
      rowWords.push({ text: word, width: w });
      used = next;
      wordCursor++;
    }
    if (!rowWords.length) {
      // A single long word can be placed centered if it fits this band.
      const word = words[wordCursor % words.length];
      const w = ctx.measureText(word).width;
      if (w <= available) {
        rowWords.push({ text: word, width: w });
        wordCursor++;
      }
    }
    if (!rowWords.length) continue;

    const textWidth = rowWords.reduce((s, item) => s + item.width, 0);
    const countGaps = rowWords.length - 1;
    const extraPerGap = countGaps ? (available - textWidth - baseGap * countGaps) / countGaps : 0;
    // Avoid exaggerated spacing. Any small remaining side margin is centered.
    const gap = baseGap + Math.max(0, Math.min(fontSize * 0.34, extraPerGap));
    const rowWidth = textWidth + gap * countGaps;
    let x = left + (available - rowWidth) / 2;
    const items = [];
    for (const item of rowWords) {
      items.push({ text: item.text, x, y: cy + y * scale });
      x += item.width + gap;
    }
    rows.push(items);
  }
  if (!rows.length) return false;

  // Draw from the outside toward the centre while preserving each horizontal row.
  const middle = (rows.length - 1) / 2;
  const ordered = rows.map((row, i) => ({ row, i }))
    .sort((a,b) => Math.abs(a.i-middle) - Math.abs(b.i-middle));
  const all = ordered.flatMap(entry => entry.row);
  const startedAt = performance.now();
  function animate(now) {
    ctx.clearRect(0, 0, width, height);
    const elapsed = now - startedAt;
    let drawn = 0;
    while (drawn < all.length && elapsed >= drawn * 25) {
      const item = all[drawn];
      ctx.save();
      ctx.fillStyle = drawn % 7 === 0 ? "#f5dce5" : drawn % 3 === 0 ? "#ff789e" : "#ed477b";
      ctx.shadowColor = "#f01859";
      ctx.shadowBlur = 4;
      ctx.fillText(item.text, item.x, item.y);
      ctx.restore();
      drawn++;
    }
    if (drawn < all.length) requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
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
    if (line) line.textContent += message[index] || "";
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
  const terminal = document.getElementById("terminal");
  const screen = document.getElementById("heartScreen");
  const canvas = document.getElementById("heartCanvas");
  if (!terminal || !screen || !canvas) return;
  heartRevealed = true;
  terminal.style.display = "none";
  screen.classList.add("visible");
  requestAnimationFrame(() => {
    if (!renderHeart(canvas)) requestAnimationFrame(() => renderHeart(canvas));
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

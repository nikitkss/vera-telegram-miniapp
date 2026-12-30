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
  "دوستت دارم", "Ngiyakuthanda", "Ek is lief vir jou", "Mi amas vin",
  "T'estimo", "Eu amo-te", "Ես քեզ սիրում եմ", "მე შენ მიყვარხარ",
  "Мен сені сүйемін", "Ninakupenda", "Aloha wau iā ʻoe", "Volim te puno",
  "Te iubesc mult", "愛してるよ", "사랑하고 있어", "Я тебе кохаю",
  "Ke a go rata", "Mo ni fe", "Jeg elsker dig", "Jag älskar dig",
  "Rakastan sinua", "Ég elska þig", "Te quiero mucho", "Ti voglio bene",
  "Te amo mucho", "Kocham cię bardzo", "Ljubim te", "Szeretlek téged"
];

// Parametric heart outline. The same geometry drives both the contour
// and the scan-converted interior, so their edges cannot drift apart.
const heartPath = Array.from({ length: 1801 }, (_, i) => {
  const t = 2 * Math.PI * i / 1800;
  return {
    x: 16 * Math.sin(t) ** 3,
    y: -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t))
  };
});

function renderHeart(canvas) {
  const rect = canvas.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!width || !height) return false;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const scale = Math.min(width * 0.455 / 16, height * 0.455 / 17);
  const cx = width / 2;
  const cy = height / 2 + scale * 0.25;
  const fontSize = Math.max(6.4, Math.min(8.5, scale * 0.48));
  const rowStep = fontSize * 1.24;
  const minGap = Math.max(1, fontSize * 0.14);

  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Build an arc-length lookup for evenly spaced text around the perimeter.
  const arc = [0];
  for (let i = 1; i < heartPath.length; i++) {
    const a = heartPath[i - 1], b = heartPath[i];
    arc[i] = arc[i - 1] + Math.hypot((b.x - a.x) * scale, (b.y - a.y) * scale);
  }

  const contour = [];
  const perimeter = arc[arc.length - 1];
  let distance = 0;
  let pointIndex = 0;
  let phraseIndex = 0;

  while (distance < perimeter && phraseIndex < 500) {
    const text = phrases[phraseIndex++ % phrases.length];
    const textWidth = ctx.measureText(text).width;
    const target = distance + textWidth / 2;

    while (pointIndex < heartPath.length - 2 && arc[pointIndex + 1] < target) {
      pointIndex++;
    }

    const a = heartPath[pointIndex];
    const b = heartPath[pointIndex + 1];
    const segmentLength = arc[pointIndex + 1] - arc[pointIndex] || 1;
    const t = Math.max(0, Math.min(1, (target - arc[pointIndex]) / segmentLength));
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const angle = Math.atan2((b.y - a.y) * scale, (b.x - a.x) * scale);

    contour.push({
      text,
      x: cx + x * scale,
      y: cy + y * scale,
      angle,
      phase: "contour"
    });
    distance += textWidth + minGap;
  }

  // Scan-convert the exact outline into horizontal bands. Each band is
  // justified edge-to-edge; the final gap is calculated, not guessed.
  const fill = [];
  let fillPhraseIndex = phraseIndex;

  for (let y = -16.5 + rowStep / 2; y < 17.2; y += rowStep) {
    const intersections = [];

    for (let i = 0; i < heartPath.length - 1; i++) {
      const a = heartPath[i], b = heartPath[i + 1];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const t = (y - a.y) / (b.y - a.y);
        intersections.push(a.x + (b.x - a.x) * t);
      }
    }

    intersections.sort((a, b) => a - b);
    if (intersections.length < 2) continue;

    const left = cx + intersections[0] * scale + fontSize * 0.1;
    const right = cx + intersections[intersections.length - 1] * scale - fontSize * 0.1;
    const available = right - left;
    if (available < fontSize * 2.5) continue;

    const row = [];
    let used = 0;
    let guard = 0;

    while (guard++ < phrases.length * 2) {
      const text = phrases[fillPhraseIndex % phrases.length];
      const textWidth = ctx.measureText(text).width;
      const proposed = used + (row.length ? minGap : 0) + textWidth;
      if (proposed > available) break;
      row.push({ text, width: textWidth });
      used = proposed;
      fillPhraseIndex++;
    }

    if (!row.length) continue;

    const totalTextWidth = row.reduce((sum, item) => sum + item.width, 0);
    const exactGap = row.length > 1
      ? (available - totalTextWidth) / (row.length - 1)
      : 0;

    let x = left;
    for (const item of row) {
      fill.push({
        text: item.text,
        x: x + item.width / 2,
        y: cy - y * scale,
        angle: 0,
        phase: "fill"
      });
      x += item.width + exactGap;
    }
  }

  // After the complete perimeter is drawn, fill from the centre outwards.
  fill.sort((a, b) =>
    Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)
  );

  const all = contour.concat(fill);
  all.forEach((item, index) => {
    item.delay = index < contour.length
      ? index * 42
      : contour.length * 42 + (index - contour.length) * 15;
  });

  const startedAt = performance.now();

  function animate(now) {
    ctx.clearRect(0, 0, width, height);
    const elapsed = now - startedAt;
    let drawn = 0;

    while (drawn < all.length && elapsed >= all[drawn].delay) {
      const item = all[drawn];

      ctx.save();
      ctx.translate(item.x, item.y);
      if (item.angle) ctx.rotate(item.angle);
      ctx.fillStyle = drawn % 7 === 0
        ? "#f5dce5"
        : drawn % 3 === 0 ? "#ff789e" : "#ed477b";
      ctx.shadowColor = "#f01859";
      ctx.shadowBlur = 5;
      ctx.fillText(item.text, 0, 0);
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

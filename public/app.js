const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

// Original phrases preserved verbatim. Each confession stays intact.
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

const heartPath = Array.from({ length: 3601 }, (_, i) => {
  const t = 2 * Math.PI * i / 3600;
  return {
    x: 16 * Math.sin(t) ** 3,
    y: -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t))
  };
});

function renderHeart(canvas, onFinale) {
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
  const halfY = (maxY - minY) / 2;
  const scaleX = Math.min(width * 0.48 / 16, height * 0.42 / halfY);
  const scaleY = scaleX * 0.86;
  const cx = width / 2;
  const cy = height / 2 - ((minY + maxY) / 2) * scaleY;
  const fontSize = Math.max(8, Math.min(15, scaleX * 0.65));
  const rowStep = fontSize * 1.42;
  const gap = Math.max(2.2, fontSize * 0.24);
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const phraseQueue = Array.from({ length: 12 }, () => phrases).flat();
  let phraseCursor = 0;
  const rows = [];
  for (let y = minY + rowStep / (2 * scaleY); y < maxY; y += rowStep / scaleY) {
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

    const bands = [];
    for (let i = 0; i + 1 < intersections.length; i += 2) {
      const left = cx + intersections[i] * scaleX;
      const right = cx + intersections[i + 1] * scaleX;
      if (right - left >= fontSize * 3.2) bands.push([left, right]);
    }

    for (const [left, right] of bands) {
      const available = right - left;
      const items = [];
      let used = 0;
      while (phraseCursor < phraseQueue.length) {
        let found = -1;
        let phraseWidth = 0;
        const limit = Math.min(phraseQueue.length, phraseCursor + phrases.length);
        for (let j = phraseCursor; j < limit; j++) {
          const measured = ctx.measureText(phraseQueue[j]).width;
          if (used + (items.length ? gap : 0) + measured <= available) {
            found = j;
            phraseWidth = measured;
            break;
          }
        }
        if (found < 0) break;
        const phrase = phraseQueue[found];
        phraseCursor = found + 1;
        if (items.length) used += gap;
        items.push({ text: phrase, width: phraseWidth });
        used += phraseWidth;
      }
      if (!items.length) continue;
      const extra = items.length > 1
        ? Math.min(fontSize * 0.18, Math.max(0, (available - used) / (items.length - 1)))
        : 0;
      const actualGap = gap + extra;
      const lineWidth = items.reduce((sum, item) => sum + item.width, 0) + actualGap * (items.length - 1);
      let x = left + Math.max(0, (available - lineWidth) / 2);
      const line = [];
      for (const item of items) {
        line.push({ text: item.text, x, y: cy + y * scaleY });
        x += item.width + actualGap;
      }
      rows.push(line);
    }
  }
  if (!rows.length) return false;

  // First draw the outer contour, then fill the inside from the middle outward.
  const outline = [];
  const interior = [];
  for (const row of rows) {
    if (row.length === 1) {
      outline.push(row[0]);
    } else {
      outline.push(row[0], row[row.length - 1]);
      interior.push(...row.slice(1, -1));
    }
  }
  outline.sort((a, b) => a.y - b.y || a.x - b.x);
  interior.sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy) || a.x - b.x);
  const sequence = [
    ...outline.map(item => ({ ...item, phase: "outline" })),
    ...interior.map(item => ({ ...item, phase: "fill" }))
  ];

  const startedAt = performance.now();
  // Reveal lasts approximately 10 seconds: 3.5s for the contour, 6.5s for the fill.
  const outlineDuration = 3500;
  const fillDuration = 6500;
  const finalGlowDuration = 10000;
  let finaleStarted = false;
  const outlineStep = outlineDuration / Math.max(1, outline.length);
  const fillStep = fillDuration / Math.max(1, interior.length);
  const revealedAt = new Array(sequence.length).fill(null);

  // Each phrase gets its own shimmer rhythm, so white glints move around the heart.
  const shimmer = sequence.map((item, index) => {
    const seed = Math.abs(Math.sin((index + 1) * 127.1 + item.x * 0.17 + item.y * 0.31) * 43758.5453);
    return {
      phase: (seed % 1) * Math.PI * 2,
      period: 2300 + (seed % 1) * 2600
    };
  });

  function animate(now) {
    ctx.clearRect(0, 0, width, height);
    const elapsed = now - startedAt;
    const outlineVisible = Math.min(outline.length, Math.floor(elapsed / outlineStep) + 1);
    const fillElapsed = Math.max(0, elapsed - outlineDuration);
    const fillVisible = elapsed < outlineDuration
      ? 0
      : Math.min(interior.length, Math.floor(fillElapsed / fillStep) + 1);
    const visible = outlineVisible + fillVisible;

    for (let i = 0; i < visible; i++) {
      const item = sequence[i];
      if (revealedAt[i] === null) {
        revealedAt[i] = startedAt + (i < outline.length
          ? i * outlineStep
          : outlineDuration + (i - outline.length) * fillStep);
      }

      const age = Math.max(0, now - revealedAt[i]);
      const appear = Math.min(1, age / 240);
      const pulse = (Math.sin((now / shimmer[i].period) * Math.PI * 2 + shimmer[i].phase) + 1) / 2;
      const white = Math.pow(Math.max(0, (pulse - 0.78) / 0.22), 2) * 0.92;
      const r = Math.round(237 + (255 - 237) * white);
      const g = Math.round(71 + (255 - 71) * white);
      const b = Math.round(123 + (255 - 123) * white);

      ctx.save();
      ctx.globalAlpha = appear;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.shadowColor = white > 0.2 ? `rgba(255,255,255,${0.35 + white * 0.55})` : "#f01859";
      ctx.shadowBlur = 5 + white * 12;
      ctx.fillText(item.text, item.x, item.y);
      ctx.restore();
    }

    // Keep the subtle shimmer moving for 10 seconds after the heart is fully assembled.
    if (!finaleStarted && elapsed >= outlineDuration + fillDuration + finalGlowDuration) {
      finaleStarted = true;
      onFinale?.();
    }
    requestAnimationFrame(animate);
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
let finaleTimers = [];
function playSelectedMusic() {
  const audio = document.getElementById("heartMusic");
  if (!audio) return;
  audio.pause();
  // The requested section is 2:20–2:35 of the supplied track.
  const startAt = 140;
  const stopAt = 165;
  audio.volume = 0.88;
  try { audio.currentTime = startAt; } catch (_) {}
  const onMetadata = () => {
    if (audio.currentTime < startAt || !Number.isFinite(audio.currentTime)) {
      try { audio.currentTime = startAt; } catch (_) {}
    }
  };
  audio.addEventListener("loadedmetadata", onMetadata, { once: true });
  audio.addEventListener("timeupdate", () => {
    if (audio.currentTime >= stopAt) {
      audio.pause();
      try { audio.currentTime = stopAt; } catch (_) {}
    }
  });
  const playback = audio.play();
  if (playback?.catch) playback.catch(error => console.warn("Music playback was blocked:", error));
}

function showFinale() {
  const greeting = document.getElementById("newYearGreeting");
  const pandora = document.getElementById("pandoraMark");
  greeting?.classList.add("shown");
  finaleTimers.push(window.setTimeout(() => pandora?.classList.add("lit"), 900));
  finaleTimers.push(window.setTimeout(() => pandora?.classList.remove("lit"), 2900));
}

function revealHeart() {
  if (heartRevealed) return;
  const terminal = document.getElementById("terminal");
  const screen = document.getElementById("heartScreen");
  const canvas = document.getElementById("heartCanvas");
  if (!terminal || !screen || !canvas) return;
  heartRevealed = true;
  playSelectedMusic();
  terminal.style.display = "none";
  screen.classList.add("visible");
  requestAnimationFrame(() => {
    if (!renderHeart(canvas, showFinale)) requestAnimationFrame(() => renderHeart(canvas, showFinale));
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

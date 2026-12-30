const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

// A deliberately varied word bank. The renderer uses individual words,
// not whole sentences, so every line can be fitted tightly to the heart.
const phrases = [
  "Я тебя люблю", "Ты моё счастье", "Ты самое дорогое", "Моё любимое чудо",
  "С тобой каждый день особенный", "Ты мой целый мир", "Я выбираю тебя",
  "Ты моя радость", "Моё сердце рядом", "Всегда только вместе",
  "Ты лучшее что случилось", "Я счастлив с тобой", "Моя нежность",
  "Ты мой дом", "Люблю каждую минуту", "Ты невероятная",
  "Моя любимая девочка", "Хочу быть рядом", "Ты делаешь мир светлее",
  "Мне повезло с тобой", "Ты моё вдохновение", "Обнимаю мысленно",
  "Ты в каждом моём дне", "Моя самая родная", "С тобой тепло",
  "Я дорожу тобой", "Ты моё настоящее", "Моё любимое счастье",
  "Ты прекрасна", "Я всегда за нас", "Ты моя вселенная",
  "Каждый миг с тобой", "Ты очень важна", "Любовь это мы",
  "Моё сердце твоё", "Рядом с тобой спокойно", "Ты мой человек",
  "С тобой всё лучше", "Мечтаю о встречах", "Ты бесконечно дорога"
];

const wordBank = phrases.join(" ").replace(/[.,!?;:—–]/g, " ").split(/\s+/).filter(Boolean);

// Classic parametric heart. Coordinates are used only to calculate each
// horizontal scanline's width; no word is rotated.
const heartPath = Array.from({ length: 2401 }, (_, i) => {
  const t = 2 * Math.PI * i / 2400;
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

  const minY = Math.min(...heartPath.map(p => p.y));
  const maxY = Math.max(...heartPath.map(p => p.y));
  const scale = Math.min(width * 0.455 / 16, height * 0.455 / 17.5);
  const cx = width / 2;
  const cy = height / 2;
  const fontSize = Math.max(7, Math.min(10, scale * 0.54));
  const rowStep = fontSize * 1.16;
  const wordGap = fontSize * 0.20;

  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const widths = wordBank.map(word => ctx.measureText(word).width);
  const rows = [];
  let cursor = 0;

  // For each scanline, pick a tight-fitting combination from a short rolling
  // window. A small subset-sum search avoids the large holes caused by a
  // simple "take next word until it no longer fits" loop.
  for (let y = minY + rowStep * 0.52; y < maxY; y += rowStep) {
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

    const inset = fontSize * 0.10;
    const left = cx + intersections[0] * scale + inset;
    const right = cx + intersections[intersections.length - 1] * scale - inset;
    const available = right - left;
    if (available < fontSize * 2.2) continue;

    const maxWords = Math.min(22, Math.max(3, Math.floor(available / (fontSize * 1.8))));
    const candidates = [];
    for (let k = 0; k < Math.min(wordBank.length, 70); k++) {
      const idx = (cursor + k) % wordBank.length;
      candidates.push({ word: wordBank[idx], width: widths[idx], idx, k });
    }

    // Dynamic programming over candidate words. Maximize used width while
    // keeping words separated by only a small, even gap.
    let states = [{ sum: 0, chosen: [] }];
    const target = available * 0.985;
    for (const candidate of candidates) {
      const additions = [];
      for (const state of states) {
        if (state.chosen.length >= maxWords) continue;
        const sum = state.sum + candidate.width + (state.chosen.length ? wordGap : 0);
        if (sum <= target) additions.push({ sum, chosen: state.chosen.concat(candidate) });
      }
      states = states.concat(additions);
      // Prune to a compact frontier, retaining high-fill and varied counts.
      if (states.length > 1800) {
        states.sort((a, b) => b.sum - a.sum);
        states = states.slice(0, 900);
      }
    }

    states.sort((a, b) => b.sum - a.sum);
    let best = states.find(s => s.chosen.length >= 2 && s.sum >= available * 0.87);
    if (!best) best = states.find(s => s.chosen.length >= 1);
    if (!best || !best.chosen.length) continue;

    // Advance the word stream past the furthest selected word. This preserves
    // a flowing sequence while allowing nearby short/long words to be paired.
    cursor = (cursor + Math.max(...best.chosen.map(c => c.k)) + 1) % wordBank.length;

    const chosen = best.chosen;
    const textWidth = chosen.reduce((sum, item) => sum + item.width, 0);
    const gap = chosen.length > 1
      ? Math.max(fontSize * 0.12, (available - textWidth) / (chosen.length - 1))
      : 0;
    const rowWidth = textWidth + gap * (chosen.length - 1);
    let x = left + (available - rowWidth) / 2;
    const items = [];
    for (const item of chosen) {
      items.push({ text: item.word, x, y: cy + y * scale });
      x += item.width + gap;
    }
    rows.push(items);
  }

  if (!rows.length) return false;

  // Reveal rows from the centre out, like the reference's gradual build-up.
  const middle = (rows.length - 1) / 2;
  const order = rows.map((row, i) => ({ row, i }))
    .sort((a, b) => Math.abs(a.i - middle) - Math.abs(b.i - middle));
  const all = order.flatMap(entry => entry.row);
  const startedAt = performance.now();

  function animate(now) {
    ctx.clearRect(0, 0, width, height);
    const elapsed = now - startedAt;
    let drawn = 0;
    while (drawn < all.length && elapsed >= drawn * 22) {
      const item = all[drawn];
      ctx.save();
      ctx.fillStyle = drawn % 9 === 0 ? "#f5dce5" : drawn % 3 === 0 ? "#ff789e" : "#ed477b";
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

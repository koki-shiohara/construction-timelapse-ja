// =============================================================================
// assistant.js — lightweight, local "ask the timeline" command box
// =============================================================================
//
// No sign-in, no network, no AI service. The user types a date or a phrase
// ("Nov 1 2025", "60%", "halfway", "completion") and we map it to a Date inside
// the authored construction window, then hand it to the scrubber's scrubTo().
//

import { PROJECT } from "./config.js?v=15";

/** A date inside the active project's build window, used in the hints. */
const EXAMPLE = PROJECT.assistantExample;

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
};

/**
 * Resolve "quarter / third / half" style phrases (plus Q1–Q4 and "a/b"
 * fractions) to a 0..1 progress fraction through the build. Returns null when
 * nothing matches. "first quarter" = end of the 1st quarter (25%), etc.
 */
function fractionOf(text) {
  // Q1–Q4 shorthand → end of that quarter
  const q = text.match(/\bq\s*([1-4])\b/);
  if (q) return Number(q[1]) / 4;

  // "<ordinal> quarter|third" → end of that segment
  const ord = { first: 1, second: 2, third: 3, fourth: 4, last: -1, final: -1 };
  const om = text.match(/\b(first|second|third|fourth|last|final)[\s-]+(quarter|third)s?\b/);
  if (om) {
    const unit = om[2] === "quarter" ? 4 : 3;
    const n = ord[om[1]] === -1 ? unit : ord[om[1]];
    return n / unit;
  }

  // "<count> quarters|thirds" → that many segments in
  const counts = { one: 1, two: 2, three: 3, a: 1, an: 1 };
  const cm = text.match(/\b(one|two|three|a|an)[\s-]+(quarters?|thirds?)\b/);
  if (cm) {
    const unit = cm[2].startsWith("quarter") ? 4 : 3;
    return Math.min(1, counts[cm[1]] / unit);
  }

  // Bare "quarter" / "third"
  if (/\bquarters?\b/.test(text)) return 0.25;
  if (/\bthirds?\b/.test(text)) return 1 / 3;

  // Numeric fraction "a/b" (skip when it's really an m/d/yyyy date)
  if (!/\d{1,2}\/\d{1,2}\/\d{4}/.test(text)) {
    const fm = text.match(/\b([1-9])\s*\/\s*([1-9])\b/);
    if (fm && Number(fm[1]) <= Number(fm[2])) return Number(fm[1]) / Number(fm[2]);
  }

  return null;
}

const fmtDate = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: PROJECT.timeZone
});

/**
 * Midnight on a calendar day in the project's time zone (local midnight when
 * the project doesn't set one), so a typed date lands on the same day the
 * dashboard shows, wherever the visitor is.
 */
function calendarDate(year, month, day) {
  const tz = PROJECT.timeZone;
  if (!tz) return new Date(year, month, day);
  const guess = Date.UTC(year, month, day);
  // The zone's offset at that instant: its wall-clock time read back as UTC.
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric"
    })
      .formatToParts(guess)
      .map((p) => [p.type, p.value])
  );
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess - (wall - guess));
}

// Charming-but-snarky replies for anything outside this tool's job description.
const QUIPS = [
  `ヘルメットはかぶっていますが、占いはできません。動かせるのは施工タイムラインだけです。日付か進捗率を入力してください（例:「${EXAMPLE}」「40%」）。`,
  "それは担当外です。こちらは一芸クレーンなので、施工日か進捗率をいただければすぐ動きます。",
  "惜しい！それは対応していません。動かせるのは施工タイムラインだけです。日付か「60%」のような進捗率をどうぞ。",
  "お役に立ちたいのですが、タイムラインの言葉しか話せません。施工日か進捗率を指定してください。",
  "ピピッ — 丁重にお断りします。できるのは施工を時間軸で動かすことだけです。日付か進捗率（例:「4分の1」）をどうぞ。",
  "日付と進捗率以外は全部赤点でした。どちらかをいただければ本領発揮します。",
  "得意分野はとても狭く、タイムラインの日付と進捗率だけです。どちらかを選んで施工を進めましょう。",
  "ヘルメットはあっても宿題はしません。施工日か「75%」のような進捗率をどうぞ。",
  "こちらはタイムライン窓口です。取り扱いは日付と進捗率のみで、それ以外は品切れです。",
  "実は、ちょっと高機能なスライダーにすぎません。欲しいのは日付か進捗率だけです。",
  "階が違います！このエレベーターは日付と進捗率の階にしか止まりません。",
  "検索して差し上げたいところですが、タイムライン専任のオペレーターです。日付か進捗率をお願いします。",
  "大胆なご依頼ですね。残念ながら特技は日付と進捗率だけです。どちらかをお試しください。",
  "現場の話に戻りましょう。施工日か「半分」のような語句をいただければすぐ対応します。"
];

/**
 * Wire up the assistant panel + FAB and translate typed phrases into dates.
 *
 * @param {Object} opts
 * @param {{ start: Date, end: Date }} opts.fullTimeExtent  authored bounds
 * @param {(date: Date) => void} opts.onDate  called with the resolved date
 */
export function createAssistant({ fullTimeExtent, onDate }) {
  const startMs = +fullTimeExtent.start;
  const endMs = +fullTimeExtent.end;

  const fab = document.getElementById("assistantFab");
  const panel = document.getElementById("assistant");
  const log = document.getElementById("assistantLog");
  const form = document.getElementById("assistantForm");
  const input = document.getElementById("assistantInput");
  const closeBtn = document.getElementById("assistantClose");

  if (!fab || !panel || !form || !input || !log) return { open() {}, close() {} };

  // --- Panel open / close ---------------------------------------------------
  function open() {
    panel.classList.add("is-open");
    fab.classList.add("is-hidden");
    input.focus();
  }
  function close() {
    panel.classList.remove("is-open");
    fab.classList.remove("is-hidden");
  }
  fab.addEventListener("click", open);
  closeBtn?.addEventListener("click", close);

  // --- Dragging: grab the header to float the panel anywhere -----------------
  const head = panel.querySelector(".asst__head");
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  function onPointerDown(e) {
    if (e.target.closest(".asst__close")) return; // let the close button work
    const rect = panel.getBoundingClientRect();
    // Anchor to left/top so we can move freely (overrides the CSS right/top).
    panel.style.left = `${rect.left}px`;
    panel.style.top = `${rect.top}px`;
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    dragging = true;
    panel.classList.add("is-dragging");
    head?.setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - offsetX));
    const y = Math.max(8, Math.min(window.innerHeight - h - 8, e.clientY - offsetY));
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
  }
  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    panel.classList.remove("is-dragging");
    head?.releasePointerCapture?.(e.pointerId);
  }
  head?.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  // --- Chat bubbles ---------------------------------------------------------
  function bubble(text, who) {
    const el = document.createElement("div");
    el.className = `asst-msg asst-msg--${who}`;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  input.placeholder = `例: ${EXAMPLE}、60%、半分…`;
  bubble(
    `日付や語句を入力すると、その時点の施工状況に移動します。例:「${EXAMPLE}」「25%」「4分の1」「半分」「完成」`,
    "bot"
  );

  // --- Phrase / date parser -------------------------------------------------
  /**
   * @param {string} raw
   * @returns {{ date: Date, label: string } | null}
   */
  function parse(raw) {
    // 日本語入力に対応: 全角英数字を半角にし、「年月日」形式を解析できる形に変換
    const text = raw
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/, "$1-$2-$3")
      .replace(/(\d{4})\s*年\s*(\d{1,2})\s*月/, "$1-$2-1")
      .replace(/^(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/, "$1/$2")
      .replace(/(\d{4})\/(\d{1,2})\/(\d{1,2})/, "$1-$2-$3")
      .replace(/(\d)\s*分の\s*(\d)/, "$2/$1")
      .replace(/パーセント/g, "%");
    if (!text) return null;

    const at = (ms) => new Date(Math.max(startMs, Math.min(endMs, ms)));

    // Keyword anchors（日本語）
    if (/(開始|着工|着手|起工|始め|はじめ|最初)/.test(text)) {
      return { date: at(startMs), label: "着工" };
    }
    if (/(完成|完了|竣工|終了|終わり|最後|引き渡し|引渡し|上棟)/.test(text)) {
      return { date: at(endMs), label: "完成" };
    }
    if (/(半分|中間|折り返し|真ん中|中盤)/.test(text)) {
      return { date: at((startMs + endMs) / 2), label: "工期の中間" };
    }
    // Keyword anchors
    if (/\b(start|begin|beginning|groundbreak|day\s*one|kick\s*off)\b/.test(text)) {
      return { date: at(startMs), label: "着工" };
    }
    if (/\b(end|finish|final|complete|completion|handover|done|topp?ed?\s*out)\b/.test(text)) {
      return { date: at(endMs), label: "完成" };
    }
    if (/\b(half|halfway|midpoint|middle|mid)\b/.test(text)) {
      return { date: at((startMs + endMs) / 2), label: "工期の中間" };
    }

    // Fractions / quarters / thirds → percentage through the build
    const frac = fractionOf(text);
    if (frac != null) {
      const p = Math.round(frac * 100);
      return { date: at(startMs + frac * (endMs - startMs)), label: `工程の ${p}% 時点` };
    }

    // Percent through the build
    const pct = text.match(/(\d{1,3})\s*(%|percent)/);
    if (pct) {
      const p = Math.max(0, Math.min(100, Number(pct[1])));
      return { date: at(startMs + (p / 100) * (endMs - startMs)), label: `工程の ${p}% 時点` };
    }

    // A bare whole number 0–100 (no % sign) is read as a percentage.
    const bare = text.match(/^(\d{1,3})$/);
    if (bare && Number(bare[1]) <= 100) {
      const p = Number(bare[1]);
      return { date: at(startMs + (p / 100) * (endMs - startMs)), label: `工程の ${p}% 時点` };
    }

    // ISO date  2025-11-01
    const iso = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      const d = calendarDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
      if (!isNaN(+d)) return { date: at(+d), label: fmtDate.format(d) };
    }

    // US date  11/1/2025
    const us = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (us) {
      const d = calendarDate(Number(us[3]), Number(us[1]) - 1, Number(us[2]));
      if (!isNaN(+d)) return { date: at(+d), label: fmtDate.format(d) };
    }

    // Month/day with no year (e.g., "10/23") — infer the year from the build window
    const md = text.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (md) {
      const mo = Number(md[1]) - 1;
      const day = Number(md[2]);
      if (mo >= 0 && mo <= 11 && day >= 1 && day <= 31) {
        const startY = new Date(startMs).getFullYear();
        const endY = new Date(endMs).getFullYear();
        const mid = (startMs + endMs) / 2;
        let best = null;
        for (let y = startY; y <= endY; y++) {
          const cand = calendarDate(y, mo, day);
          if (+cand >= startMs && +cand <= endMs) { best = cand; break; }
          if (!best || Math.abs(+cand - mid) < Math.abs(+best - mid)) best = cand;
        }
        if (best && !isNaN(+best)) return { date: at(+best), label: fmtDate.format(best) };
      }
    }

    // Month-name date  "nov 1 2025" / "1 november 2025" / "november 2025"
    const monRe = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/;
    const mon = text.match(monRe);
    if (mon) {
      const month = MONTHS[mon[1]];
      const nums = text.match(/\d{1,4}/g) || [];
      let day = 1;
      let year = new Date((startMs + endMs) / 2).getFullYear();
      for (const n of nums) {
        const v = Number(n);
        if (v > 31) year = v;
        else if (v >= 1) day = v;
      }
      const d = calendarDate(year, month, day);
      if (!isNaN(+d)) return { date: at(+d), label: fmtDate.format(d) };
    }

    // Last resort: let the engine try (handles "Nov 1, 2025" etc.), keeping
    // the calendar day it read.
    const loose = new Date(raw);
    if (!isNaN(+loose)) {
      const d = PROJECT.timeZone
        ? calendarDate(loose.getFullYear(), loose.getMonth(), loose.getDate())
        : loose;
      return { date: at(+d), label: fmtDate.format(d) };
    }

    return null;
  }

  // --- Submit ---------------------------------------------------------------
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = input.value;
    if (!raw.trim()) return;
    bubble(raw, "user");
    input.value = "";

    const hit = parse(raw);
    if (!hit) {
      bubble(QUIPS[Math.floor(Math.random() * QUIPS.length)], "bot");
      return;
    }

    onDate(hit.date);
    bubble(`${hit.label}（${fmtDate.format(hit.date)}）に移動します。`, "bot");
  });

  return { open, close };
}

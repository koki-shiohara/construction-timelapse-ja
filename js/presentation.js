// =============================================================================
// presentation.js - self-contained "Presentation Mode": a clean, captioned
// walkthrough of the app's key features for recording demo videos.
//
// Start it from the launcher button, press "P", or open the page with ?present.
// Advance with the on-screen controls or → / Space (← to go back); Esc exits.
// Each beat shows a lower-third subtitle, an optional action cue, and softly
// spotlights the element being described. No dependencies; load once per page.
// =============================================================================

const PAGE = document.body && document.body.dataset.help === "progress" ? "progress" : "index";

// The demo script - one entry per beat: { label, text, target?, cue? }.
const SCRIPTS = {
  index: [
    { label: "ようこそ", text: "ArcGIS Maps SDK for JavaScript で構築した、建設のデジタルツインへようこそ。ArcGIS を、あらゆる業務ソリューションに合わせて自由にカスタマイズできるアプリケーションへと拡張したものです。このようなアプリケーションの構築に、もはや開発チームは必要ありません。AI 支援エンジニアリングで構築しており、既存の ArcGIS ユーザー タイプの価値と投資対効果を高めます。" },
    { label: "デジタルツイン", text: "着工前の検証プロセスの一環として、まず BIM モデルを可視化します。Autodesk Revit で作成し、buildingSMART の Industry Foundation Classes、いわゆる IFC として書き出した高層ビルを、ここでは 3D デジタルツインとして表示しています。" },
    { label: "4D シーケンス", text: "ArcGIS で、BIM モデルの位置が正しく設定され、施工スケジュールを保持していることを検証します。再生を押すと、タワーがスケジュールどおりに時間とともに組み上がります。これが 4D シーケンスです。", target: ".dock", cue: "▶ 再生を押す" },
    { label: "リアルタイム ダッシュボード", text: "検証の一環として、チームはタイムライン上の任意の日付でダッシュボードを確認できます。全体の進捗、現在の工程、施工中の部位、経過日数と残り日数です。施工チームが頼りにしている期限をスケジュールが守れているかを、ここで確認します。", target: ".dashboard" },
    { label: "建物の部位", text: "構造、外装、設備まで、建物の各部位はそれぞれ独立したレイヤーです。クリックすると分離表示され、建物がどのように組み上がるかを確認できます。", target: ".dashboard", cue: "レイヤーをクリックして分離表示" },
    { label: "BIM の検証", text: "着工前に、オープンな buildingSMART の情報納品仕様、いわゆる IDS でモデルを検証します。すべての要素をプロジェクトのデータ基準と提出要件に照らしてチェックし、施工の前に、モデルが合意した設計基準を満たしていることを確認します。", target: "#auditBtn", cue: "☑ モデル監査を開く" },
    { label: "監査の実行", text: "監査では、すべての要素を仕様と照合し、プロジェクト全体を数秒で採点します。合格か、確認が必要か、不適合かが分かります。", target: "#auditPanel" },
    { label: "要件ごとの判定", text: "各要件は、実際の要素データで判定されます。一意の ID、名称、4D スケジュールの日付、耐火等級、分類などです。BIM データのどこが適合し、何が不足しているかが正確に分かります。", target: "#auditPanel" },
    { label: "問題の特定", text: "要件を展開するとレイヤーごとの内訳が表示され、レイヤーを掘り下げると、基準を満たしていない要素を正確に確認できます。", target: "#auditPanel" },
    { label: "強調表示と修正", text: "不適合のコンポーネントをすべて 3D モデル上で可視化して強調表示し、buildingSMART の BIM Collaboration Format、いわゆる BCF ファイルにまとめます。これにより、設計チームは着工前にモデルを修正できます。", target: "#auditPanel", cue: "⭳ 強調表示して BCF をエクスポート" },
    { label: "改善のサイクル", text: "設計チームは BCF ファイルを受け取ると、指摘された問題をそれぞれ修正して、もう一度監査を実行します。モデルの適合率が 100% になるまで、これを繰り返します。", target: "#auditPanel" },
    { label: "計画から現場へ", text: "以上が検証済みの計画です。では、実際の施工は計画に対してどのように進んでいるでしょうか。アプリケーションの次の画面に移りましょう。", target: ".tab-link", cue: "→ シミュレーションによる施工状況を見る" },
  ],
  progress: [
    { label: "施工のデジタルツイン", text: "同じタワーを、実際の施工状況で色分けしています。施工チームが ArcGIS Field Maps で現場から更新しているため、計画と比較して測定できます。" },
    { label: "状況をひと目で", text: "緑は設置済み、青はまもなく予定、オレンジは月末までに予定、グレーはまだ数週間先です。工事全体の状況をひと目で把握できます。" },
    { label: "スケジュール · 4D", text: "4D ビューでは、計画上の進捗と実質的な進捗を比較します。計画スケジュールからどれだけ遅れているかを示し、工事全体を状況別に分類します。", target: ".dashboard" },
    { label: "リアルタイム IoT", text: "風、ガス、粉じん、騒音、気象のリアルタイム フィードが ArcGIS Velocity から届きます。これを検知、保存、分析して、環境や現場に起因する遅延のコストを測定します。早期検知のモニタリングで、現場作業員の安全確保にも役立ちます。", target: ["#sensorDetailPanel", ".sensor-panel"], cue: "⤢ フィードを展開" },
    { label: "3D のセンサー", text: "各センサーは、測定値に応じて色分けされた光る点としてモデル上に表示されます。クリックすると、最新の測定値と状態を確認できます。", target: ["#sensorDetailPanel", ".sensor-panel"], cue: "センサーの位置を表示" },
    { label: "測定値をひと目で", text: "ポップアップでは、現場監督がセンサーの現在値を明確に把握できます。同じリアルタイムの測定値は大きなフィード パネルにも集約されるため、現場全体の状況を常に確認できます。", target: [".sensor-pop", "#sensorDetailPanel", ".sensor-panel"] },
    { label: "コスト · 5D", text: "財務タブをクリックすると、ERP と GIS の連携画面が開きます。ERP からプロジェクトのコストをリアルタイムにデジタルツインへ取り込みます。予算、累計コスト、アーンド バリューの健全性、今回の出来高請求です。これが 5D です。", target: "#viewFinancial", cue: "財務 · 5D を開く" },
    { label: "リスクと差異", text: "リスクと差異では、設計段階で計画できなかったすべてのコストを追跡します。現場のセンサーが検知した環境による作業中断や、遅れているコンポーネントのコストです。計画外の支出を把握し、数値化します。", target: "#finRisks", cue: "リスクと差異" },
    { label: "AI 現場アナリスト", text: "AI 現場アナリストを開いて、これらのリスクが収支にどう影響するかを質問します。リアルタイムのフィードとコストの数値をもとに推論し、計画外の事象が予算総額にどれだけ上乗せされたかを、分かりやすい言葉で回答します。", target: "#sc-fab", cue: "✨ AI 現場アナリストに質問" },
    { label: "誰にでも分かりやすく", text: "現場監督や関係者にとって、これこそが成果です。ダッシュボードを読み解く必要はありません。データとシステムが連携し、アシスタントが明確な答えに変えるため、誰もが現場の状況とそれに続く判断をよく理解できます。" },
    { label: "AIA 請求レポート", text: "最後に、AIA 請求レポートを作成します。どれだけの工事が完了し、どれだけのコストがかかったかを完全に透明化します。ワンクリックで支払申請書が作成され、すぐに提出でき、プロジェクトの記録として保存されます。", target: "#finBilling", cue: "AIA 請求レポートを作成" },
    { label: "1 つのデジタルツイン", text: "検証済みの計画から、追跡される施工まで。1 つの建設デジタルツインです。ArcGIS で、計画をモデル化し、施工を管理し、予算を掌握しましょう。" },
  ],
};

const steps = SCRIPTS[PAGE] || [];
const AUTO_MS = 9000;

let idx = 0;
let active = false;
let autoOn = false;
let autoTimer = null;
let lastKey = "";

// ---- Styles -----------------------------------------------------------------
const STYLE_ID = "presentation-styles";
if (!document.getElementById(STYLE_ID)) {
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
  .present-fab { position: fixed; right: 18px; z-index: 45; display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 15px; border-radius: 999px; cursor: pointer; color: #eaf0ff; letter-spacing: .01em;
    font: 600 13px/1 "Inter","Segoe UI","Yu Gothic UI","Hiragino Sans","Meiryo",system-ui,sans-serif; border: 1px solid rgba(124,92,255,.5);
    background: rgba(14,18,32,.66); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    box-shadow: 0 10px 30px -12px rgba(0,0,0,.7), 0 0 18px -6px rgba(124,92,255,.6);
    transition: transform .2s ease, box-shadow .2s ease, opacity .2s ease; }
  .present-fab:hover { transform: translateY(-1px); box-shadow: 0 10px 30px -10px rgba(0,0,0,.8), 0 0 26px -4px rgba(124,92,255,.9); }
  .present-fab:focus-visible { outline: 2px solid rgba(124,92,255,.8); outline-offset: 2px; }
  .present-fab__i { display: grid; place-items: center; width: 18px; height: 18px; color: #c9bcff; }
  .present-fab__i svg { width: 17px; height: 17px; }
  body.is-presenting .present-fab, body.is-presenting .help-fab, body.is-presenting .res-fab,
  .capture-clean .present-fab { opacity: 0 !important; pointer-events: none !important; }

  .present-ring { position: fixed; z-index: 91; border-radius: 14px; pointer-events: none; opacity: 0;
    box-shadow: 0 0 0 2px rgba(72,223,229,.95), 0 0 0 5px rgba(72,223,229,.18), 0 0 26px 6px rgba(72,223,229,.5);
    animation: present-ring-pulse 2.4s ease-in-out infinite;
    transition: left .4s cubic-bezier(.22,1,.36,1), top .4s cubic-bezier(.22,1,.36,1),
      width .4s cubic-bezier(.22,1,.36,1), height .4s cubic-bezier(.22,1,.36,1), opacity .3s ease; }
  @keyframes present-ring-pulse {
    0%, 100% { box-shadow: 0 0 0 2px rgba(72,223,229,.9), 0 0 0 5px rgba(72,223,229,.16), 0 0 20px 4px rgba(72,223,229,.4); }
    50% { box-shadow: 0 0 0 2px rgba(72,223,229,1), 0 0 0 7px rgba(72,223,229,.26), 0 0 32px 8px rgba(72,223,229,.62); }
  }

  .present-cap { position: fixed; left: 50%; bottom: 118px; transform: translateX(-50%) translateY(14px);
    z-index: 100001; width: min(840px, calc(100vw - 40px)); padding: 18px 24px 14px; border-radius: 16px;
    color: #eaf1ff; overflow: hidden; background: rgba(9,12,24,.85); border: 1px solid rgba(124,92,255,.34);
    -webkit-backdrop-filter: blur(18px) saturate(140%); backdrop-filter: blur(18px) saturate(140%);
    box-shadow: 0 26px 64px -18px rgba(0,0,0,.85), 0 0 34px -12px rgba(124,92,255,.5);
    opacity: 0; pointer-events: none; transition: opacity .3s ease, transform .3s ease;
    font-family: "Inter","Segoe UI","Yu Gothic UI","Hiragino Sans","Meiryo",system-ui,sans-serif; }
  .present-cap.is-on { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
  .present-cap__label { display: flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 700;
    letter-spacing: .08em; text-transform: uppercase; color: #b7a6ff; }
  .present-cap__count { margin-left: auto; letter-spacing: .08em; color: #8ea0c8; font-weight: 600; }
  .present-cap__text { margin: 11px 0 0; font-size: 21px; line-height: 1.5; font-weight: 500; color: #eff4ff; }
  .present-cap__cuewrap:not(:empty) { margin-top: 12px; }
  .present-cap__cue { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 999px;
    font-size: 13.5px; font-weight: 700; letter-spacing: .01em; color: #05141b;
    background: linear-gradient(135deg,#48dfe5,#7c5cff); box-shadow: 0 0 16px -4px rgba(72,223,229,.6); }
  .present-cap__nav { display: flex; align-items: center; gap: 8px; margin-top: 15px; }
  .present-cap__btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px;
    padding: 0 15px; border-radius: 9px; border: 1px solid rgba(140,170,230,.28); background: rgba(255,255,255,.05);
    color: #dbe7f2; font: 600 13px/1 "Inter",system-ui,sans-serif; cursor: pointer;
    transition: background .15s ease, border-color .15s ease, opacity .15s ease; }
  .present-cap__btn:hover { background: rgba(255,255,255,.1); border-color: rgba(72,223,229,.5); }
  .present-cap__btn:disabled { opacity: .38; cursor: default; }
  .present-cap__btn--primary { background: linear-gradient(135deg, rgba(0,121,193,.55), rgba(124,92,255,.45));
    border-color: rgba(124,92,255,.6); color: #fff; }
  .present-cap__spacer { flex: 1; }
  .present-cap__icon { width: 34px; padding: 0; font-size: 12px; }
  .present-cap__bar { position: absolute; left: 0; bottom: 0; height: 2px; width: 0;
    background: linear-gradient(90deg,#48dfe5,#7c5cff); opacity: 0; }
  .present-cap__bar.is-run { opacity: 1; }
  @media (max-width: 900px) { .present-cap { bottom: 96px; } .present-cap__text { font-size: 18px; } }
  @media (prefers-reduced-motion: reduce) { .present-ring { transition: opacity .2s ease; animation: none; } }
  `;
  document.head.appendChild(style);
}

// ---- DOM --------------------------------------------------------------------
const ring = document.createElement("div");
ring.className = "present-ring";
ring.setAttribute("aria-hidden", "true");

const cap = document.createElement("div");
cap.className = "present-cap";
cap.setAttribute("role", "region");
cap.setAttribute("aria-label", "プレゼンテーションのナレーション");
cap.innerHTML = `
  <div class="present-cap__bar"></div>
  <div class="present-cap__label"><span class="present-cap__labeltext"></span><span class="present-cap__count"></span></div>
  <p class="present-cap__text"></p>
  <div class="present-cap__cuewrap"></div>
  <div class="present-cap__nav">
    <button type="button" class="present-cap__btn present-cap__prev">‹ 戻る</button>
    <button type="button" class="present-cap__btn present-cap__btn--primary present-cap__next">次へ ›</button>
    <span class="present-cap__spacer"></span>
    <button type="button" class="present-cap__btn present-cap__icon present-cap__exit" title="終了 (Esc)" aria-label="プレゼンテーションを終了">✕</button>
  </div>`;

const fab = document.createElement("button");
fab.type = "button";
fab.className = "present-fab is-hidden";
fab.style.bottom = PAGE === "progress" ? "186px" : "132px";
fab.setAttribute("aria-label", "プレゼンテーション モードを開始");
fab.innerHTML = `<span class="present-fab__i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M10.5 8.2v4.6L14.5 10.5z" fill="currentColor" stroke="none"/><path d="M8 20h8"/></svg></span><span>プレゼンテーション</span>`;

document.body.appendChild(ring);
document.body.appendChild(cap);
document.body.appendChild(fab);

const prevBtn = cap.querySelector(".present-cap__prev");
const nextBtn = cap.querySelector(".present-cap__next");
const exitBtn = cap.querySelector(".present-cap__exit");
const bar = cap.querySelector(".present-cap__bar");

// ---- Spotlight --------------------------------------------------------------
function resolveTarget(t) {
  const list = Array.isArray(t) ? t : [t];
  for (const sel of list) {
    const el = document.querySelector(sel);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0) return el;
    }
  }
  return null;
}
function positionSpotlight() {
  const s = steps[idx];
  if (!s || !s.target) {
    if (lastKey !== "none") {
      ring.style.opacity = "0";
      lastKey = "none";
    }
    return;
  }
  // Prefer the first visible target (e.g. the expanded panel), keep the ring if none is measurable yet.
  const el = resolveTarget(s.target);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const pad = 6;
  const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
  if (key !== lastKey) {
    ring.style.left = r.left - pad + "px";
    ring.style.top = r.top - pad + "px";
    ring.style.width = r.width + pad * 2 + "px";
    ring.style.height = r.height + pad * 2 + "px";
    lastKey = key;
  }
  ring.style.opacity = "1";
}

// ---- Auto-play --------------------------------------------------------------
function startAuto() {
  clearTimeout(autoTimer);
  bar.classList.remove("is-run");
  bar.style.transition = "none";
  bar.style.width = "0";
  requestAnimationFrame(() => {
    bar.style.transition = `width ${AUTO_MS}ms linear`;
    bar.classList.add("is-run");
    bar.style.width = "100%";
  });
  autoTimer = setTimeout(() => (idx < steps.length - 1 ? next() : stop()), AUTO_MS);
}
function stopAuto() {
  clearTimeout(autoTimer);
  bar.classList.remove("is-run");
  bar.style.transition = "none";
  bar.style.width = "0";
}
// ---- Narration (Web Speech API) ---------------------------------------------
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
const audioEl = new Audio();
let voices = [];
let currentVoice = null;
let narrateOn = true;
let audioMode = null; // becomes true/false once we know if pre-recorded clips exist

function audioPath() {
  return `assets/narration/ja/${PAGE}-${String(idx + 1).padStart(2, "0")}.mp3`;
}
async function ensureAudioMode() {
  if (audioMode !== null) return audioMode;
  try {
    const res = await fetch(`assets/narration/ja/${PAGE}-01.mp3`, { method: "HEAD" });
    if (res.ok) {
      audioMode = true;
      return true;
    }
    if (res.status === 404) audioMode = false; // no clips authored — settle on TTS
    return false;
  } catch {
    // Probe aborted (e.g. fired during heavy scene load) — don't cache; retry next beat.
    return false;
  }
}
function advanceIfAuto() {
  if (active && autoOn && narrateOn) {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => (idx < steps.length - 1 ? next() : stop()), 1100);
  }
}

// Spell out acronyms so the narrator pronounces them cleanly.
function speechText(t) {
  return t
    .replace(/buildingSMART/gi, "ビルディングスマート")
    .replace(/\bArcGIS\b/g, "アークジーアイエス")
    .replace(/\bField Maps\b/g, "フィールドマップス")
    .replace(/\bVelocity\b/g, "ベロシティ")
    .replace(/\bRevit\b/g, "レビット")
    .replace(/\bBIM\b/g, "ビム")
    .replace(/\bIFC\b/g, "アイエフシー")
    .replace(/\bIDS\b/g, "アイディーエス")
    .replace(/\bBCF\b/g, "ビーシーエフ")
    .replace(/\bIoT\b/g, "アイオーティー")
    .replace(/\bAIA\b/g, "エーアイエー")
    .replace(/\bSDK\b/g, "エスディーケー")
    .replace(/\bERP\b/g, "イーアールピー")
    .replace(/\bGIS\b/g, "ジーアイエス")
    .replace(/\bAI\b/g, "エーアイ")
    .replace(/\b3D\b/g, "スリーディー")
    .replace(/\b4D\b/g, "フォーディー")
    .replace(/\b5D\b/g, "ファイブディー");
}
function pickVoice(list) {
  const rx = (re) => list.find((v) => re.test(v.name));
  return (
    rx(/(Nanami|Keita|Aoi|Daichi|Mayu|Naoki|Shiori).*Natural|Natural.*Japan/i) ||
    rx(/Microsoft (Nanami|Haruka|Ayumi|Ichiro|Sayaka)/i) ||
    rx(/Google 日本語/) ||
    rx(/^(Kyoko|O-ren|Otoya)/) ||
    list.find((v) => /^ja/i.test(v.lang)) ||
    list[0] ||
    null
  );
}
function loadVoices() {
  if (!synth) return;
  const all = synth.getVoices();
  if (!all.length) return;
  const ja = all.filter((v) => /^ja/i.test(v.lang));
  voices = ja.length ? ja : all;
  const keep = currentVoice && currentVoice.name;
  currentVoice = (keep && voices.find((v) => v.name === keep)) || pickVoice(voices);
}
function canSpeak() {
  return !!(synth && narrateOn);
}
// Narrate the current beat: prefer a pre-recorded clip, fall back to the browser voice.
async function narrate() {
  if (!active) return;
  audioEl.pause();
  synth && synth.cancel();
  if (!narrateOn) {
    if (autoOn) startAuto();
    return;
  }
  const myIdx = idx;
  const useAudio = await ensureAudioMode();
  if (idx !== myIdx || !active || !narrateOn) return;
  if (!useAudio) {
    speakCurrent();
    return;
  }
  let fellBack = false;
  const toTTS = () => {
    if (!fellBack && active && idx === myIdx) {
      fellBack = true;
      speakCurrent();
    }
  };
  audioEl.onended = advanceIfAuto;
  audioEl.onerror = toTTS;
  audioEl.src = audioPath();
  audioEl.play().catch(toTTS);
}
function speakCurrent() {
  if (!active) return;
  if (!canSpeak()) {
    if (autoOn) startAuto();
    return;
  }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(speechText(steps[idx].text));
  u.lang = "ja-JP";
  if (currentVoice) u.voice = currentVoice;
  u.rate = 1.0;
  u.pitch = 1;
  u.onend = advanceIfAuto;
  u.onerror = advanceIfAuto;
  synth.speak(u);
}
if (synth) {
  synth.onvoiceschanged = loadVoices;
  loadVoices();
}

// ---- Render / navigate ------------------------------------------------------
function render() {
  const s = steps[idx];
  cap.querySelector(".present-cap__labeltext").textContent = s.label;
  cap.querySelector(".present-cap__count").textContent = `${idx + 1} / ${steps.length}`;
  cap.querySelector(".present-cap__text").textContent = s.text;
  cap.querySelector(".present-cap__cuewrap").innerHTML = s.cue
    ? `<span class="present-cap__cue">${s.cue}</span>`
    : "";
  prevBtn.disabled = idx === 0;
  nextBtn.textContent = idx === steps.length - 1 ? "完了 ✓" : "次へ ›";
  lastKey = "";
  positionSpotlight();
  clearTimeout(autoTimer);
  narrate();
}
function next() {
  if (idx < steps.length - 1) {
    idx++;
    render();
  } else {
    stop();
  }
}
function prev() {
  if (idx > 0) {
    idx--;
    render();
  }
}

// ---- Start / stop -----------------------------------------------------------
let poll = null;
function start() {
  if (active || !steps.length) return;
  active = true;
  idx = 0;
  const w = document.getElementById("welcome");
  if (w) w.setAttribute("hidden", "");
  document.body.classList.add("is-presenting");
  cap.classList.add("is-on");
  render();
  nextBtn.focus();
  poll = setInterval(() => active && positionSpotlight(), 300);
}
function stop() {
  active = false;
  autoOn = false;
  stopAuto();
  synth && synth.cancel();
  audioEl.pause();
  clearInterval(poll);
  document.body.classList.remove("is-presenting");
  cap.classList.remove("is-on");
  ring.style.opacity = "0";
  lastKey = "none";
}

// ---- Wiring -----------------------------------------------------------------
fab.addEventListener("click", start);
exitBtn.addEventListener("click", stop);
prevBtn.addEventListener("click", prev);
nextBtn.addEventListener("click", next);
window.addEventListener("resize", () => active && positionSpotlight());

window.addEventListener(
  "keydown",
  (e) => {
    if (e.key.toLowerCase() === "p" && !active && !/^(input|textarea)$/i.test(document.activeElement?.tagName || "")) {
      start();
      return;
    }
    if (!active) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown" || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      next();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      e.stopPropagation();
      prev();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      stop();
    }
  },
  true,
);

// Reveal the launcher once the page has settled; auto-start with ?present.
setTimeout(() => fab.classList.remove("is-hidden"), 1200);
if (new URLSearchParams(location.search).has("present")) setTimeout(start, 900);

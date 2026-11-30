// =============================================================================
// progress-drilldown.js — themed "drill-down" detail windows for the three
// Financials (5D) risk cards. Every card (schedule / delayed / pending) opens a
// colour-themed modal with a headline total and a staggered list of sample
// line items. The figures are illustrative — the demo's cost/map backend is
// mocked — but each card now has its own satisfying detail view.
// =============================================================================

import { ENVIRONMENTAL_RISK, FINANCIALS } from "./config.js?v=15";

const SYMBOL = FINANCIALS.currency?.symbol ?? "$";
const money = (n) => `${SYMBOL}${Math.round(n).toLocaleString("en-US")}`;

/** Per-risk modal content: heading, glyph, colour theme, total caption, rows. */
const RISK_DETAILS = {
  schedule: {
    title: "クリティカル パスへのスケジュール影響",
    icon: "\u25B2",
    theme: "rose",
    totalLabel: "遅延損害金のリスク額",
    rows: [
      { label: "12 階スラブ打設", meta: "5 日遅れ", amount: 50000 },
      { label: "コア部ジャンプフォーム", meta: "4 日遅れ", amount: 40000 },
      { label: "カーテンウォール揚重", meta: "3 日遅れ", amount: 30000 },
      { label: "設備シャフト接続", meta: "2 日遅れ", amount: 20000 },
    ],
  },
  delayed: {
    title: "遅延しているコンポーネントの内訳",
    icon: "\u25A0",
    theme: "amber",
    totalLabel: "期限超過分の設置金額",
    rows: [
      { label: "柱 C4", meta: "12 階", amount: 2400 },
      { label: "スラブ S2", meta: "12 階", amount: 15000 },
      { label: "梁 B7", meta: "11 階", amount: 8200 },
      { label: "カーテンウォール パネル", meta: "10 階", amount: 46500 },
      { label: "設備シャフト", meta: "9 階", amount: 122000 },
      { label: "柱 C1", meta: "8 階", amount: 3100 },
      { label: "スラブ S5", meta: "7 階", amount: 19800 },
      { label: "外装ブラケット一式", meta: "6 階", amount: 54000 },
      { label: "階段コア（構造）", meta: "5 階", amount: 88000 },
      { label: "梁 B3", meta: "4 階", amount: 6900 },
    ],
  },
  pending: {
    title: "承認待ちの変更指示",
    icon: "\u21C4",
    theme: "cyan",
    totalLabel: "発注者の承認待ち",
    rows: [
      { label: "COR-018 \u00b7 地下防水", meta: "提出済み", amount: 128000 },
      { label: "COR-021 \u00b7 カーテンウォールのガラス", meta: "提出済み", amount: 96500 },
      { label: "COR-024 \u00b7 鉄筋補強", meta: "審査中", amount: 74000 },
      { label: "COR-027 \u00b7 設備の防火ダンパー", meta: "審査中", amount: 61500 },
      { label: "COR-030 \u00b7 ロビー仕上げ", meta: "保留中", amount: 65000 },
    ],
  },
  environmental: {
    title: "環境センサーによるリスク",
    icon: "\u26A0",
    theme: "violet",
    totalLabel: "センサーが検知したリスク額",
    rows: ENVIRONMENTAL_RISK.events.map(({ label, meta, amount }) => ({ label, meta, amount })),
  },
};

// The roadway lists its own overdue work and change orders (config.js); its
// liquidated-damages rows arrive live with the critical-path delay.
if (FINANCIALS.delayedComponents) RISK_DETAILS.delayed.rows = FINANCIALS.delayedComponents;
if (FINANCIALS.changeOrders) RISK_DETAILS.pending.rows = FINANCIALS.changeOrders;
if (FINANCIALS.milestones) {
  RISK_DETAILS.schedule.title = "マイルストーン別の遅延損害金";
  RISK_DETAILS.schedule.rows = [];
}

/** Live headline total + subtitle per risk, refreshed each panel render. */
const riskContext = {
  schedule: { total: 0, sub: "" },
  delayed: { total: 0, sub: "" },
  pending: { total: 0, sub: "" },
  environmental: { total: 0, sub: "" },
};

/** Push the latest computed totals/subtitles in from renderFinancialPanel. */
export function refreshRiskContext(next) {
  for (const key of Object.keys(riskContext)) {
    if (next[key]) riskContext[key] = { ...riskContext[key], ...next[key] };
  }
}

/** Wire the modal's dismiss affordances once (backdrop, ✕, Close, Escape). */
export function wireDrillDownModal() {
  const modal = document.getElementById("finModal");
  if (!modal) return;
  const close = () => {
    modal.hidden = true;
  };
  for (const btn of modal.querySelectorAll("[data-modal-close]")) {
    btn.addEventListener("click", close);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) close();
  });
}

/** Open the themed drill-down for a given risk id and animate its rows in. */
export function openDrillDownModal(riskId = "delayed") {
  const modal = document.getElementById("finModal");
  const detail = RISK_DETAILS[riskId];
  if (!modal || !detail) return;
  const ctx = riskContext[riskId] ?? { total: 0, sub: "" };

  const panel = document.getElementById("finModalPanel");
  if (panel) panel.dataset.theme = detail.theme;
  setText("finModalIcon", detail.icon);
  setText("finModalTitle", detail.title);
  setText("finModalSub", ctx.sub);
  setText("finModalTotalLabel", detail.totalLabel);
  setText("finModalTotal", money(ctx.total));

  const list = document.getElementById("finModalList");
  if (list) {
    list.textContent = "";
    (ctx.rows ?? detail.rows).forEach((row, i) => {
      const li = document.createElement("li");
      li.style.setProperty("--i", String(i));
      const wrap = document.createElement("div");
      wrap.className = "fin-modal__row-label";
      const name = document.createElement("span");
      name.textContent = row.label;
      wrap.appendChild(name);
      if (row.meta) {
        const meta = document.createElement("span");
        meta.className = "fin-modal__row-meta";
        meta.textContent = row.meta;
        wrap.appendChild(meta);
      }
      const amount = document.createElement("strong");
      amount.textContent = money(row.amount);
      li.append(wrap, amount);
      list.appendChild(li);
    });
  }

  modal.hidden = false;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

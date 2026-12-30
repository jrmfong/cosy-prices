"use strict";
// Appliance optimiser: finds the cheapest whole-hour delay for each appliance.
// It uses the globals from app.js: state, $, p, fmtTime, fmtDayKey, fmtDayShort.

const TIME_SLOTS = {
  morning: { label: "Morning", from: 7 * 60, to: 12 * 60 },
  afternoon: { label: "Afternoon", from: 12 * 60, to: 17 * 60 },
  evening: { label: "Evening", from: 17 * 60, to: 22 * 60 },
  overnight: { label: "Overnight", from: 22 * 60, to: 7 * 60 }, // wraps midnight
};

const SAMPLE_APPLIANCES = [
  { name: "Washing machine", duration: 4, power: 0.5, mode: "start", maxDelay: 24, slots: ["morning", "afternoon", "evening", "overnight"] },
  { name: "Dishwasher", duration: 4, power: 0.6, mode: "start", maxDelay: 24, slots: ["evening", "overnight"] },
];

const HOUR = 3600e3;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

let appliances = loadAppliances();
let editingIndex = null;

// Browser storage can be changed by other code on the same site, so check every field.
function cleanAppliance(a) {
  if (!a || typeof a !== "object") return null;
  const num = (v, min, max) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : null);
  const duration = num(a.duration, 0.25, 24);
  const maxDelay = num(a.maxDelay, 0, 48);
  if (duration == null || maxDelay == null) return null;
  return {
    name: String(a.name ?? "").slice(0, 40) || "Appliance",
    duration,
    power: a.power == null || a.power === "" ? null : num(a.power, 0, 50),
    mode: a.mode === "finish" ? "finish" : "start",
    maxDelay: Math.round(maxDelay),
    slots: Array.isArray(a.slots) ? a.slots.filter((k) => Object.hasOwn(TIME_SLOTS, k)) : [],
  };
}

function loadAppliances() {
  try {
    const saved = JSON.parse(localStorage.getItem("cosyAppliances.v3"));
    if (Array.isArray(saved)) return saved.map(cleanAppliance).filter(Boolean).slice(0, 50);
  } catch {}
  return SAMPLE_APPLIANCES.map((a) => ({ ...a }));
}

function saveAppliances() {
  localStorage.setItem("cosyAppliances.v3", JSON.stringify(appliances));
}

/* ---------- maths ---------- */

// Time-weighted average price over [start, end). Returns null if any part has no price yet.
function averagePrice(start, end) {
  let covered = 0, total = 0;
  for (const r of state.periods) {
    const a = Math.max(+r.from, start), b = Math.min(+r.to, end);
    if (b > a) { covered += b - a; total += (b - a) * r.price; }
  }
  return covered >= end - start - 1000 ? total / covered : null;
}

function minuteOfDay(t) {
  const [h, m] = fmtTime.format(new Date(t)).split(":").map(Number);
  return h * 60 + m;
}
function inSlot(min, slot) {
  return slot.from < slot.to ? min >= slot.from && min < slot.to : min >= slot.from || min < slot.to;
}
// Every 5 minutes of the run must be inside one of the allowed time slots.
function runAllowed(start, end, slots) {
  const allowed = slots.map((k) => TIME_SLOTS[k]).filter(Boolean);
  if (!allowed.length) return false;
  for (let t = start; t < end; t += 5 * 60e3) {
    const min = minuteOfDay(t);
    if (!allowed.some((s) => inSlot(min, s))) return false;
  }
  return true;
}

// All whole-hour delay options for an appliance, with their average price.
function candidates(app, now) {
  const dur = app.duration * HOUR;
  const list = [];
  const minDelay = app.mode === "finish" ? Math.ceil(app.duration) : 0;
  for (let k = minDelay; k <= app.maxDelay; k++) {
    const start = app.mode === "start" ? +now + k * HOUR : +now + k * HOUR - dur;
    const end = start + dur;
    const avg = averagePrice(start, end);
    if (avg == null) continue; // prices not published yet
    list.push({ delay: k, start, end, avg, allowed: runAllowed(start, end, app.slots) });
  }
  return list;
}

function cheapest(list) {
  // Earliest option wins a tie.
  return list.reduce((best, c) => (!best || c.avg < best.avg - 1e-9 ? c : best), null);
}

function optimise(app, now) {
  const all = candidates(app, now);
  return {
    preferred: cheapest(all.filter((c) => c.allowed)),
    within6: cheapest(all.filter((c) => c.delay <= 6)),
    within12: cheapest(all.filter((c) => c.delay <= 12)),
    best: cheapest(all),
    runNow: { avg: averagePrice(+now, +now + app.duration * HOUR) },
  };
}

/* ---------- rendering ---------- */

function dayPrefix(t, now) {
  return fmtDayKey.format(new Date(t)) === fmtDayKey.format(now) ? "" : `${fmtDayShort.format(new Date(t))}, `;
}
function windowText(c, now) {
  return `${dayPrefix(c.start, now)}${fmtTime.format(new Date(c.start))}–${fmtTime.format(new Date(c.end))}`;
}
function delayText(app, c) {
  if (app.mode === "start") return c.delay === 0 ? `<b>Start now</b>` : `Delay start by <b>${c.delay}</b> h`;
  return `Ends in <b>${c.delay}</b> h`;
}
function costText(app, c) {
  if (!app.power) return "";
  const pence = app.power * app.duration * c.avg;
  return pence >= 100 ? `£${(pence / 100).toFixed(2)}` : `${pence.toFixed(1)}p`;
}

function cell(app, c, now) {
  if (!c) return `<td class="muted">No available option</td>`;
  const cost = costText(app, c);
  return `<td>${delayText(app, c)}<div class="cell-price">${p(c.avg)}p/kWh${cost ? ` · ${cost}` : ""}</div><div class="cell-sub">${windowText(c, now)}</div></td>`;
}

function renderOptimiser(now = new Date()) {
  if (!state.periods.length) return;
  const results = appliances.map((a) => optimise(a, now));

  $("glance").innerHTML = appliances.map((app, i) => {
    const r = results[i];
    const c = r.preferred || r.best;
    if (!c) return `<div class="item"><div class="name">${esc(app.name)}</div><div class="muted">Octopus has not published the prices for this run yet</div></div>`;
    let saving = "";
    if (app.power && r.runNow.avg != null && r.runNow.avg > c.avg + 1e-9) {
      const pence = app.power * app.duration * (r.runNow.avg - c.avg);
      saving = `<div class="cell-sub">Saves ${pence >= 100 ? `£${(pence / 100).toFixed(2)}` : `${pence.toFixed(1)}p`} compared with a start now</div>`;
    }
    return `<div class="item">
      <div class="name">${esc(app.name)}</div>
      <div class="delay">${app.mode === "start"
        ? (c.delay === 0 ? "Start now" : `Delay start by <b>${c.delay}</b> hours`)
        : `Set to finish in <b>${c.delay}</b> hours`}</div>
      <div class="when">Starts ${dayPrefix(c.start, now)}${fmtTime.format(new Date(c.start))} · finishes ${dayPrefix(c.end, now)}${fmtTime.format(new Date(c.end))}</div>
      <div class="cell-sub">Average ${p(c.avg)}p/kWh${costText(app, c) ? ` · approximately ${costText(app, c)} for each cycle` : ""}${r.preferred ? "" : " · not in your allowed times"}</div>
      ${saving}
    </div>`;
  }).join("") || `<p class="muted">There are no appliances. To add an appliance, select "Add appliance".</p>`;

  $("opt-body").innerHTML = appliances.map((app, i) => {
    const r = results[i];
    const slots = app.slots.map((k) => TIME_SLOTS[k]?.label).filter(Boolean).join(", ") || "none";
    return `<tr>
      <td><b>${esc(app.name)}</b><div class="cell-sub">${esc(app.duration)} h · delay timer counts to ${esc(app.mode)} · max ${esc(app.maxDelay)} h</div><div class="cell-sub">Allowed: ${slots}</div></td>
      ${cell(app, r.preferred, now)}${cell(app, r.within6, now)}${cell(app, r.within12, now)}${cell(app, r.best, now)}
      <td class="icons"><button type="button" data-edit="${i}" title="Edit" aria-label="Edit ${esc(app.name)}">📝</button><button type="button" data-del="${i}" title="Delete" aria-label="Delete ${esc(app.name)}">🗑️</button></td>
    </tr>`;
  }).join("");
}

/* ---------- form ---------- */

const dialog = $("appliance-dialog");
const form = $("appliance-form");

function openForm(index = null) {
  editingIndex = index;
  const a = index == null ? { name: "", duration: 2, power: "", mode: "start", maxDelay: 24, slots: Object.keys(TIME_SLOTS) } : appliances[index];
  $("dialog-title").textContent = index == null ? "Add appliance" : "Edit appliance";
  form.name.value = a.name;
  form.duration.value = a.duration;
  form.power.value = a.power ?? "";
  form.maxDelay.value = a.maxDelay;
  form.querySelector(`input[name=mode][value=${a.mode}]`).checked = true;
  form.querySelectorAll("input[name=slots]").forEach((cb) => (cb.checked = a.slots.includes(cb.value)));
  dialog.showModal();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const app = {
    name: form.name.value.trim(),
    duration: Number(form.duration.value),
    power: form.power.value ? Number(form.power.value) : null,
    mode: form.querySelector("input[name=mode]:checked").value,
    maxDelay: Math.round(Number(form.maxDelay.value)),
    slots: [...form.querySelectorAll("input[name=slots]:checked")].map((cb) => cb.value),
  };
  const clean = cleanAppliance(app);
  if (!clean) return;
  if (editingIndex == null) appliances.push(clean);
  else appliances[editingIndex] = clean;
  saveAppliances();
  dialog.close();
  renderOptimiser();
});
$("dialog-cancel").onclick = () => dialog.close();
$("add-appliance").onclick = () => openForm();
$("opt-body").addEventListener("click", (e) => {
  const edit = e.target.closest("[data-edit]");
  const del = e.target.closest("[data-del]");
  if (edit) openForm(Number(edit.dataset.edit));
  if (del) {
    const i = Number(del.dataset.del);
    if (confirm(`Delete "${appliances[i].name}"?`)) {
      appliances.splice(i, 1);
      saveAppliances();
      renderOptimiser();
    }
  }
});

renderOptimiser();

"use strict";

const API = "https://api.octopus.energy/v1";
const TZ = "Europe/London";
const REGIONS = {
  A: "Eastern England",
  B: "East Midlands",
  C: "London",
  D: "Merseyside & North Wales",
  E: "West Midlands",
  F: "North East England",
  G: "North West England",
  H: "Southern England",
  J: "South East England",
  K: "South Wales",
  L: "South West England",
  M: "Yorkshire",
  N: "South Scotland",
  P: "North Scotland",
};
const DEFAULT_REGION = "J"; // South East England

// Plans are found from the API so new product versions are picked up automatically.
const PLANS = {
  variable: (p) => /^COSY-\d/.test(p.code) && p.is_variable,
  fixed: (p) => /^COSY-FIX-/.test(p.code),
};

const BANDS = {
  cosy: { key: "cosy", label: "Cosy" },
  standard: { key: "standard", label: "Standard" },
  peak: { key: "peak", label: "Peak" },
};
const bandColor = (b) => `var(--${b.key})`;

const fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const fmtDay = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" });
const fmtDayShort = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const fmtDayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const p = (v) => v.toFixed(2);
const $ = (id) => document.getElementById(id);

const savedRegion = localStorage.getItem("cosyRegion");
const state = { region: REGIONS[savedRegion] ? savedRegion : DEFAULT_REGION, plan: localStorage.getItem("cosyPlan") === "fixed" ? "fixed" : "variable", products: null, periods: [], standing: null };

/* ---------- data ---------- */

async function getJSON(url) {
  const r = await apiLimiter.fetch(url, { cache: "no-cache" });
  if (r.status === 429) throw new Error("Octopus received too many requests. Wait a few minutes, then try again.");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function findProducts() {
  let url = `${API}/products/?brand=OCTOPUS_ENERGY&page_size=100`;
  const all = [];
  while (url) {
    const d = await getJSON(url);
    all.push(...d.results.filter((x) => x.direction === "IMPORT"));
    url = d.next;
  }
  const pick = (test) =>
    all.filter(test).sort((a, b) => (b.available_from || "").localeCompare(a.available_from || ""))[0]?.code;
  return { variable: pick(PLANS.variable), fixed: pick(PLANS.fixed) };
}

async function fetchPeriods(product) {
  const tariff = `E-1R-${product}-${state.region}`;
  const base = `${API}/products/${product}/electricity-tariffs/${tariff}`;
  const from = new Date(Date.now() - 30 * 3600e3).toISOString();
  const to = new Date(Date.now() + 50 * 3600e3).toISOString();
  const [rates, sc] = await Promise.all([
    getJSON(`${base}/standard-unit-rates/?period_from=${from}&period_to=${to}&page_size=200`),
    getJSON(`${base}/standing-charges/?page_size=5`),
  ]);
  const list = rates.results
    .map((r) => ({ from: new Date(r.valid_from), to: new Date(r.valid_to), price: r.value_inc_vat }))
    .sort((a, b) => a.from - b.from);
  // Merge back-to-back periods that have the same price on the same UK day.
  const merged = [];
  for (const r of list) {
    const last = merged.at(-1);
    if (last && +last.to === +r.from && last.price === r.price && fmtDayKey.format(last.from) === fmtDayKey.format(r.from)) {
      last.to = r.to;
    } else merged.push({ ...r });
  }
  // Name each period by its rank among that day's prices.
  const byDay = {};
  for (const r of merged) (byDay[fmtDayKey.format(r.from)] ??= new Set()).add(r.price);
  for (const r of merged) {
    const prices = [...byDay[fmtDayKey.format(r.from)]].sort((a, b) => a - b);
    r.band = prices.length === 1 ? BANDS.standard
      : r.price === prices[0] ? BANDS.cosy
      : r.price === prices.at(-1) && prices.length > 2 ? BANDS.peak
      : BANDS.standard;
  }
  const scNow = sc.results.find((s) => new Date(s.valid_from) <= new Date() && (!s.valid_to || new Date(s.valid_to) > new Date()));
  return { periods: merged, standing: scNow?.value_inc_vat ?? null };
}

/* ---------- rendering ---------- */

function setStatus(msg, err = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", err);
}

function setBand(el, period) {
  if (!period) { el.textContent = ""; return; }
  el.textContent = period.band.label;
  el.style.setProperty("--c", bandColor(period.band));
}

const win = (r) => `${fmtTime.format(r.from)}–${fmtTime.format(r.to)}`;

function duration(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}

function render() {
  const now = new Date();
  const ps = state.periods;
  const i = ps.findIndex((r) => r.from <= now && now < r.to);
  const cur = ps[i];
  const next = i >= 0 ? ps[i + 1] : ps.find((r) => r.from > now);

  $("now-price").textContent = cur ? p(cur.price) : "–";
  setBand($("now-band"), cur);
  $("now-window").textContent = cur ? win(cur) : "";
  $("now-left").textContent = cur ? `The rate changes in ${duration(cur.to - now)}` : "There is no rate for this time";

  $("next-price").textContent = next ? p(next.price) : "–";
  setBand($("next-band"), next);
  $("next-window").textContent = next ? win(next) : "";

  const cosy = ps.find((r) => r.band === BANDS.cosy && r.to > now);
  if (cosy) {
    $("cosy-window").textContent = win(cosy);
    $("cosy-when").textContent = cosy.from <= now
      ? `On now · ${duration(cosy.to - now)} left`
      : `${fmtDayKey.format(cosy.from) === fmtDayKey.format(now) ? "Today" : fmtDayShort.format(cosy.from)} · starts in ${duration(cosy.from - now)}`;
  } else {
    $("cosy-window").textContent = "–";
    $("cosy-when").textContent = "Octopus has not published this yet";
  }

  const todayKey = fmtDayKey.format(now);
  const today = ps.filter((r) => fmtDayKey.format(r.from) === todayKey);
  const tomorrow = ps.filter((r) => r.from > now && fmtDayKey.format(r.from) !== todayKey && r.from - now < 48 * 3600e3);
  const tomorrowKey = tomorrow[0] && fmtDayKey.format(tomorrow[0].from);
  const tomorrowList = tomorrow.filter((r) => fmtDayKey.format(r.from) === tomorrowKey);

  const rates = {};
  for (const r of today) rates[r.band.key] = r;
  $("rates").innerHTML = Object.values(BANDS).filter((b) => rates[b.key]).map(
    (b) => `<dt><i style="background:${bandColor(b)}"></i>${b.label}</dt><dd>${p(rates[b.key].price)}p</dd>`
  ).join("");
  $("standing").textContent = state.standing != null ? `${p(state.standing)}p/day` : "–";

  $("today-title").textContent = `Today · ${fmtDay.format(now)}`;
  $("today-list").innerHTML = listHTML(today, cur, now);
  $("tomorrow-title").textContent = tomorrowList.length ? `Tomorrow · ${fmtDay.format(tomorrowList[0].from)}` : "Tomorrow";
  $("tomorrow-list").innerHTML = tomorrowList.length ? listHTML(tomorrowList, cur, now) : `<li class="past">Octopus has not published these rates yet</li>`;

  if (cur) document.title = `${p(cur.price)}p ${cur.band.label} · Cosy Prices`;
  renderChart([...today, ...tomorrowList], now);
  if (typeof renderOptimiser === "function") renderOptimiser(now);
}

function listHTML(list, cur, now) {
  return list.map((r) => {
    const cls = r === cur ? "current" : r.to <= now ? "past" : "";
    return `<li class="${cls}"><span>${win(r)}</span><span class="band" style="--c:${bandColor(r.band)}">${r.band.label}</span><span>${p(r.price)}p</span></li>`;
  }).join("");
}

function renderChart(ps, now) {
  const svg = $("chart");
  const W = svg.clientWidth || 800, H = svg.clientHeight || 260;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  if (!ps.length) { svg.innerHTML = ""; return; }

  const m = { t: 22, r: 8, b: 36, l: 36 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const t0 = +ps[0].from, t1 = +ps.at(-1).to;
  const x = (t) => m.l + ((t - t0) / (t1 - t0)) * pw;
  const hi = Math.ceil(Math.max(...ps.map((r) => r.price)) / 10) * 10;
  const y = (v) => m.t + ph - (v / hi) * ph;

  let out = "";
  for (let v = 0; v <= hi; v += 10) {
    out += `<line class="${v ? "grid" : "baseline"}" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>`;
    out += `<text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  // hour ticks every 3h (6h on narrow screens), day labels at midnight
  const every = pw < 600 ? 6 : 3;
  for (let t = Math.ceil(t0 / 3600e3) * 3600e3; t <= t1; t += 3600e3) {
    const label = fmtTime.format(new Date(t));
    const hh = Number(label.slice(0, 2));
    if (hh % every || x(t) > W - m.r - 14) continue;
    out += `<text x="${x(t)}" y="${H - m.b + 16}" text-anchor="middle">${label}</text>`;
    if (hh === 0) {
      out += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${H - m.b}"/>`;
    }
  }
  const days = [...new Set(ps.map((r) => fmtDayKey.format(r.from)))];
  for (const d of days) {
    const first = ps.find((r) => fmtDayKey.format(r.from) === d);
    out += `<text x="${x(+first.from) + 2}" y="${H - 4}">${fmtDayShort.format(first.from)}</text>`;
  }

  ps.forEach((r, i) => {
    const x0 = x(+r.from) + 1, x1 = x(+r.to) - 1, w = Math.max(1, x1 - x0);
    const yt = y(r.price), rr = Math.min(4, w / 2);
    const dim = r.to <= now ? ` class="bar dim"` : ` class="bar"`;
    out += `<path${dim} fill="${bandColor(r.band)}" d="M${x0},${y(0)}V${yt + rr}Q${x0},${yt} ${x0 + rr},${yt}H${x1 - rr}Q${x1},${yt} ${x1},${yt + rr}V${y(0)}Z"/>`;
    if (w > 34) out += `<text class="bar-label" x="${(x0 + x1) / 2}" y="${yt - 5}" text-anchor="middle">${r.price.toFixed(1)}</text>`;
    out += `<rect class="hit" data-i="${i}" x="${x0 - 1}" y="${m.t}" width="${w + 2}" height="${ph}"/>`;
  });

  if (now >= t0 && now <= t1) {
    const nx = x(+now);
    out += `<line class="now-line" x1="${nx}" x2="${nx}" y1="${m.t - 6}" y2="${H - m.b}"/>`;
    out += `<text class="now-label" x="${nx}" y="${m.t - 9}" text-anchor="middle">Now ${fmtTime.format(now)}</text>`;
  }
  svg.innerHTML = out;

  const tip = $("tooltip");
  svg.onmousemove = (e) => {
    const t = e.target.closest(".hit");
    if (!t) { tip.hidden = true; return; }
    const r = ps[Number(t.dataset.i)];
    tip.innerHTML = `${fmtDayShort.format(r.from)}, ${win(r)}<br><strong>${p(r.price)}p</strong>/kWh · ${r.band.label}`;
    tip.hidden = false;
    const rect = svg.getBoundingClientRect();
    const cx = ((x(+r.from) + x(+r.to)) / 2 / W) * rect.width;
    const tw = tip.offsetWidth;
    tip.style.left = `${Math.min(Math.max(0, cx - tw / 2), rect.width - tw)}px`;
    tip.style.top = `${(y(r.price) / H) * rect.height - tip.offsetHeight - 22}px`;
  };
  svg.onmouseleave = () => { tip.hidden = true; };
}

/* ---------- lifecycle ---------- */

function publishedUpTo() {
  const end = state.periods.at(-1)?.to;
  if (!end) return "";
  return fmtTime.format(end) === "00:00"
    ? `end of ${fmtDayShort.format(new Date(end - 60e3))}`
    : `${fmtDayShort.format(end)}, ${fmtTime.format(end)}`;
}

let loading = null;
function load() {
  // If a load is already running, reuse it instead of starting another.
  loading ??= doLoad().finally(() => {
    loading = null;
    $("refresh").disabled = false;
  });
  return loading;
}

async function doLoad() {
  $("refresh").disabled = true;
  try {
    setStatus("Loading rates…");
    state.products ??= await findProducts();
    const product = state.products[state.plan];
    if (!product) throw new Error("Octopus does not sell this plan now.");
    $("product-code").textContent = `E-1R-${product}-${state.region}`;
    Object.assign(state, await fetchPeriods(product));
    state.loadedAt = new Date();
    setStatus(`Updated ${fmtTime.format(state.loadedAt)} · rates published up to ${publishedUpTo()}`);
    render();
  } catch (err) {
    console.error(err);
    setStatus(`The page cannot get the rates: ${err.message}`, true);
  }
}

function setPlan(plan) {
  state.plan = plan;
  localStorage.setItem("cosyPlan", plan);
  document.querySelectorAll(".switch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.plan === plan)));
  // Wait for any running load (it may be for the other plan), then load this plan.
  Promise.resolve(loading).then(() => load());
}

function setRegion(code) {
  state.region = code;
  localStorage.setItem("cosyRegion", code);
  $("region").value = code;
  document.title = `Cosy Prices – ${REGIONS[code]}`;
  // Clear the old region's rates so they are never shown under the new name.
  state.periods = [];
  Promise.resolve(loading).then(() => load());
}

function init() {
  const sel = $("region");
  sel.innerHTML = Object.entries(REGIONS).map(([c, n]) => `<option value="${c}">${n} (${c})</option>`).join("");
  sel.value = state.region;
  sel.onchange = () => setRegion(sel.value);
  document.title = `Cosy Prices – ${REGIONS[state.region]}`;
  $("legend").innerHTML = Object.values(BANDS).map((b) => `<li><i style="background:${bandColor(b)}"></i>${b.label}</li>`).join("");
  document.querySelectorAll(".switch button").forEach((b) => (b.onclick = () => setPlan(b.dataset.plan)));
  setPlan(state.plan);

  // Update the countdown every 20 s; reload when a period ends, and every 30 min.
  setInterval(() => {
    const cur = state.periods.find((r) => r.from <= new Date() && new Date() < r.to);
    if (!cur || Date.now() - state.loadedAt > 30 * 60e3) load();
    else render();
  }, 20000);

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  // Do not let the user send the same requests again and again.
  const REFRESH_WAIT = 30e3;
  $("refresh").onclick = () => {
    const age = state.loadedAt ? Date.now() - state.loadedAt : Infinity;
    if (age < REFRESH_WAIT) {
      setStatus(`The rates are up to date. You can refresh again in ${Math.ceil((REFRESH_WAIT - age) / 1000)} seconds.`);
      return;
    }
    load();
  };
  // Phones and background tabs pause the page. When it is shown again,
  // get fresh rates if the last load was over 5 minutes ago.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (!state.loadedAt || Date.now() - state.loadedAt > 5 * 60e3) load();
    else render();
  });
}

init();

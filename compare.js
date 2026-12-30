"use strict";
/*
 * Tariff comparison.
 *
 * Security rules for the API key:
 *  - It is read from the input, the input is cleared at once, and the key is only
 *    held in a local variable while the account and usage are downloaded.
 *  - It is never written to storage, cookies, the URL, the page or the console.
 *  - It is only ever sent to API_ORIGIN (also enforced by the page's CSP).
 */

// Refuse to run inside another site's frame (protects against clickjacking).
if (window.top !== window.self) {
  document.documentElement.textContent = "";
  throw new Error("Framed");
}

const API_ORIGIN = "https://api.octopus.energy";
const API = `${API_ORIGIN}/v1`;
const TZ = "Europe/London";
const DAY = 86400e3;

const PERIODS = [
  { key: "week", label: "Last week", days: 7 },
  { key: "month", label: "Last month", days: 30 },
  { key: "3m", label: "Last 3 months", days: 91 },
  { key: "6m", label: "Last 6 months", days: 182 },
  { key: "year", label: "Last year", days: 365 },
];

// Tariffs to compare. "dynamic" tariffs have no fixed daily pattern, so they
// always use the actual prices at the time.
const TARIFFS = [
  { name: "Cosy Octopus", test: (c) => /^COSY-\d/.test(c), note: "Needs a heat pump" },
  { name: "Cosy Octopus 12M Fixed", test: (c) => /^COSY-FIX-12M-/.test(c), note: "Needs a heat pump" },
  { name: "Flexible Octopus", test: (c) => /^VAR-\d/.test(c) },
  { name: "Octopus 12M Fixed", test: (c) => /^OE-FIX-12M-/.test(c) },
  { name: "Agile Octopus", test: (c) => /^AGILE-\d/.test(c), dynamic: true, note: "Prices change every half hour" },
  { name: "Octopus Tracker", test: (c) => /^SILVER-\d/.test(c), dynamic: true, note: "Prices change every day" },
  { name: "Octopus Go", test: (c) => /^GO-VAR-/.test(c), note: "Needs an electric vehicle" },
  { name: "Snug Octopus", test: (c) => /^SNUG-/.test(c), note: "Needs electric storage heaters" },
];

const fmtDayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtHM = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fmtDate = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pounds = (pence) => `£${(pence / 100).toFixed(2)}`;

let result = null;   // downloaded data (no secrets)
let basis = "historic";

/* ---------- network ---------- */

function assertApiUrl(url) {
  let u;
  try { u = new URL(url); } catch { u = null; }
  if (!u || u.origin !== API_ORIGIN || !u.pathname.startsWith("/v1/") || u.username || u.password) {
    throw new Error("Blocked a request to an unexpected address.");
  }
}

async function getJSON(url, key = null) {
  assertApiUrl(url);
  const headers = { Accept: "application/json" };
  if (key) headers.Authorization = `Basic ${btoa(`${key}:`)}`;
  const r = await apiLimiter.fetch(url, { headers, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
  if (r.status === 429) throw new Error("Octopus received too many requests. Wait a few minutes, then try again.");
  if (r.status === 401 || r.status === 403) throw new Error("Octopus did not accept this API key.");
  if (r.status === 404) throw new Error("Octopus did not find the account.");
  if (!r.ok) throw new Error(`The Octopus API sent an error (HTTP ${r.status}). Try again later.`);
  return r.json();
}

async function getAll(url, key = null) {
  const out = [];
  while (url) {
    const d = await getJSON(url, key);
    out.push(...(d.results || []));
    url = d.next; // checked by assertApiUrl on the next loop
  }
  return out;
}

// Run async jobs with limited parallelism.
async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n], n); }
  }));
  return out;
}

/* ---------- account and usage (the only calls that use the key) ---------- */

// POST a GraphQL query to the Octopus API.
async function graphql(query, variables, token = null) {
  const url = `${API}/graphql/`;
  assertApiUrl(url);
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (token) headers.Authorization = token;
  const r = await apiLimiter.fetch(url, { method: "POST", headers, body: JSON.stringify({ query, variables }), cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
  if (r.status === 429) throw new Error("Octopus received too many requests. Wait a few minutes, then try again.");
  if (!r.ok) throw new Error(`The Octopus API sent an error (HTTP ${r.status}). Try again later.`);
  const d = await r.json();
  if (d.errors?.length) {
    const auth = d.errors.some((e) => /auth/i.test(e.extensions?.errorDescription || e.message || ""));
    throw new Error(auth ? "Octopus did not accept this API key. Copy the key again from the API access page." : "The Octopus API sent an error. Try again later.");
  }
  return d.data;
}

// Find the account numbers that belong to the API key. The key is swapped for a
// short-lived token, which is used for one query and then dropped.
async function findAccountNumbers(key) {
  const t = await graphql("mutation($k: String!) { obtainKrakenToken(input: { APIKey: $k }) { token } }", { k: key });
  let token = t?.obtainKrakenToken?.token;
  if (!token) throw new Error("Octopus did not accept this API key.");
  try {
    const v = await graphql("query { viewer { accounts { number } } }", {}, token);
    const numbers = (v?.viewer?.accounts || []).map((a) => a.number).filter((n) => /^A-[0-9A-Z]{8}$/.test(n));
    if (!numbers.length) throw new Error("Octopus found no accounts for this API key.");
    return numbers;
  } finally {
    token = null;
  }
}

async function downloadAccount(accountNo, key) {
  const acct = await getJSON(`${API}/accounts/${encodeURIComponent(accountNo)}/`, key);
  const props = acct.properties || [];
  const prop = props.find((p) => !p.moved_out_at) || props.at(-1);
  const mp = (prop?.electricity_meter_points || []).find((m) => !m.is_export);
  if (!mp) throw new Error("This account has no electricity import meter.");
  const serials = (mp.meters || []).map((m) => m.serial_number).filter(Boolean);
  if (!serials.length) throw new Error("This electricity supply has no smart meter.");

  const agreements = (mp.agreements || []).map((a) => ({
    code: a.tariff_code,
    from: +new Date(a.valid_from),
    to: a.valid_to ? +new Date(a.valid_to) : Infinity,
  })).sort((a, b) => a.from - b.from);

  const from = new Date(Date.now() - 370 * DAY).toISOString();
  const lists = await pool(serials, 2, (serial) =>
    getAll(`${API}/electricity-meter-points/${encodeURIComponent(mp.mpan)}/meters/${encodeURIComponent(serial)}/consumption/?period_from=${from}&page_size=25000&order_by=period`, key)
      .catch(() => []) // an old meter may have no data
  );
  // Merge readings from all meters; if two meters report the same half hour, keep the larger.
  const byStart = new Map();
  for (const list of lists) for (const r of list) {
    const t = +new Date(r.interval_start);
    if (!(byStart.get(t) >= r.consumption)) byStart.set(t, r.consumption);
  }
  return { mpan: mp.mpan, agreements, readings: [...byStart].map(([t, kwh]) => ({ t, kwh })).sort((a, b) => a.t - b.t) };
}

/* ---------- tariffs and prices (public, no key) ---------- */

const productOf = (tariffCode) => tariffCode.replace(/^E-[12]R-/, "").replace(/-[A-P]$/, "");
const regionOf = (tariffCode) => tariffCode.match(/-([A-P])$/)?.[1];

async function findProducts() {
  const all = await getAll(`${API}/products/?brand=OCTOPUS_ENERGY&page_size=100`);
  const imports = all.filter((p) => p.direction === "IMPORT");
  return TARIFFS.map((t) => {
    const p = imports.filter((x) => t.test(x.code)).sort((a, b) => (b.available_from || "").localeCompare(a.available_from || ""))[0];
    return p ? { ...t, product: p.code } : null;
  }).filter(Boolean);
}

const okPayment = (r) => r.payment_method == null || r.payment_method === "DIRECT_DEBIT";
const toRange = (r) => ({ from: +new Date(r.valid_from), to: r.valid_to ? +new Date(r.valid_to) : Infinity, p: r.value_inc_vat });

async function fetchTariffPrices(tariffCode, fromISO) {
  const base = `${API}/products/${encodeURIComponent(productOf(tariffCode))}/electricity-tariffs/${encodeURIComponent(tariffCode)}`;
  const [units, standing] = await Promise.all([
    getAll(`${base}/standard-unit-rates/?period_from=${fromISO}&page_size=1500`),
    getAll(`${base}/standing-charges/?page_size=100`),
  ]);
  const sort = (a, b) => a.from - b.from;
  return { units: units.filter(okPayment).map(toRange).sort(sort), standing: standing.filter(okPayment).map(toRange).sort(sort) };
}

// Find the price in force at time t (ranges sorted by start).
function priceAt(ranges, t) {
  let lo = 0, hi = ranges.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ranges[mid].from <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found >= 0 && t < ranges[found].to ? ranges[found].p : null;
}

// Today's daily pattern: price for each half hour of the UK day, plus today's standing charge.
function todayPattern(prices) {
  const now = Date.now();
  const todayKey = fmtDayKey.format(now);
  const slots = new Array(48).fill(null);
  // Walk through today in 30-minute steps from 26 hours ago, keeping only today's half hours.
  for (let t = Math.floor((now - 26 * 3600e3) / 1800e3) * 1800e3; t < now + 26 * 3600e3; t += 1800e3) {
    if (fmtDayKey.format(t) !== todayKey) continue;
    const [h, m] = fmtHM.format(t).split(":").map(Number);
    const p = priceAt(prices.units, t);
    if (p != null) slots[h * 2 + (m >= 30 ? 1 : 0)] = p;
  }
  // Fill any gap (for example on a clock-change day) from the previous slot.
  for (let i = 0; i < 96; i++) if (slots[i % 48] == null) slots[i % 48] = slots[(i + 47) % 48];
  return { slots, standing: priceAt(prices.standing, now) };
}

/* ---------- maths ---------- */

function shiftDay(dayKey, n) {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
// A time that is always inside the UK day (UK noon is 11:00 or 12:00 UTC).
const noonOf = (dayKey) => Date.parse(`${dayKey}T12:00:00Z`);

function prepareUsage(readings) {
  const perDay = new Map();
  for (const r of readings) {
    r.day = fmtDayKey.format(r.t);
    const [h, m] = fmtHM.format(r.t).split(":").map(Number);
    r.slot = h * 2 + (m >= 30 ? 1 : 0);
    perDay.set(r.day, (perDay.get(r.day) || 0) + 1);
  }
  // Last full day: at least 46 half hours (a clock-change day has 46 or 50).
  const today = fmtDayKey.format(Date.now());
  const full = [...perDay].filter(([d, n]) => n >= 46 && d < today).map(([d]) => d).sort();
  if (!full.length) throw new Error("There is not a full day of smart meter data yet.");
  return { lastDay: full.at(-1), perDay };
}

function periodData(usage, readings, days) {
  const first = shiftDay(usage.lastDay, -(days - 1));
  const dayKeys = Array.from({ length: days }, (_, i) => shiftDay(first, i));
  const set = new Set(dayKeys);
  const rows = readings.filter((r) => set.has(r.day));
  const missingDays = dayKeys.filter((d) => (usage.perDay.get(d) || 0) < 46).length;
  return { first, last: usage.lastDay, dayKeys, rows, kwh: rows.reduce((a, r) => a + r.kwh, 0), missingDays };
}

// Cost of one period. `pricing(t, slot)` gives p/kWh, `standingFor(dayKey)` gives p/day.
// Returns null if any price is missing.
function costFor(period, pricing, standingFor) {
  let unit = 0;
  for (const r of period.rows) {
    const p = pricing(r.t, r.slot);
    if (p == null) return null;
    unit += r.kwh * p;
  }
  let standing = 0;
  for (const d of period.dayKeys) {
    const s = standingFor(d);
    if (s == null) return null;
    standing += s;
  }
  return { unit, standing, total: unit + standing };
}

function historicPricer(prices) {
  return {
    pricing: (t) => priceAt(prices.units, t),
    standingFor: (d) => priceAt(prices.standing, noonOf(d)),
  };
}
function todayPricer(prices) {
  const pat = todayPattern(prices);
  return { pricing: (_t, slot) => pat.slots[slot], standingFor: () => pat.standing };
}

// Your actual tariff: use whichever agreement was in force at each time.
function actualPricer(agreements, pricesByCode) {
  const find = (t) => agreements.find((a) => a.from <= t && t < a.to);
  return {
    pricing: (t) => { const a = find(t); return a && pricesByCode[a.code] ? priceAt(pricesByCode[a.code].units, t) : null; },
    standingFor: (d) => { const t = noonOf(d); const a = find(t); return a && pricesByCode[a.code] ? priceAt(pricesByCode[a.code].standing, t) : null; },
  };
}

/* ---------- main flow ---------- */

function setStatus(msg, err = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", err);
}

const SAVE_KEY = "cosyCompareData.v1";

// Save only what's needed to redraw the comparison. Never the key.
function saveAccountData(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 1,
      savedAt: data.savedAt,
      accountNo: data.accountNo,
      mpan: data.mpan,
      agreements: data.agreements.map((a) => [a.code, a.from, a.to === Infinity ? null : a.to]),
      readings: data.readings.map((r) => [r.t, r.kwh]),
    }));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}

function loadAccountData() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d || d.v !== 1 || !Array.isArray(d.readings)) return null;
    // Browser storage can be changed by other code on the same site, so check every field.
    const finite = (v) => typeof v === "number" && Number.isFinite(v);
    if (!/^A-[0-9A-Z]{8}$/.test(d.accountNo) || !/^\d{13}$/.test(d.mpan) || !finite(d.savedAt)) return null;
    const agreements = (Array.isArray(d.agreements) ? d.agreements : [])
      .filter((a) => Array.isArray(a) && /^E-[12]R-[A-Z0-9-]{4,40}-[A-P]$/.test(a[0]) && finite(a[1]) && (a[2] === null || finite(a[2])))
      .map(([code, from, to]) => ({ code, from, to: to ?? Infinity }));
    const readings = d.readings
      .filter((r) => Array.isArray(r) && finite(r[0]) && finite(r[1]) && r[1] >= 0 && r[1] < 1000)
      .map(([t, kwh]) => ({ t, kwh }));
    if (!agreements.length || !readings.length) return null;
    return { savedAt: d.savedAt, accountNo: d.accountNo, mpan: d.mpan, agreements, readings };
  } catch {
    return null;
  }
}

function clearSaved() {
  localStorage.removeItem(SAVE_KEY);
  result = null;
  $("results").hidden = true;
  $("clear-saved").hidden = true;
  setStatus("The page deleted the saved data from this browser.");
}

async function run(key) {
  setStatus("Finding your account…");
  let account, accountNo;
  try {
    const numbers = await findAccountNumbers(key);
    setStatus("Downloading your meter readings from Octopus…");
    // Use the first account that has an electricity import meter.
    let lastErr;
    for (const n of numbers) {
      try { account = await downloadAccount(n, key); accountNo = n; break; }
      catch (err) { lastErr = err; }
    }
    if (!account) throw lastErr;
  } finally {
    key = null; // the key is not needed after this point
  }
  if (!account.readings.length) throw new Error("Octopus has no smart meter readings for the last year.");
  const data = { ...account, accountNo, savedAt: Date.now() };
  const saved = saveAccountData(data);
  await build(data);
  $("clear-saved").hidden = !saved;
  if (!saved) setStatus("The page cannot save the results in this browser. After a refresh, you must enter the key again.");
}

// Works out the comparison from downloaded account data. Uses only public price data.
async function build(account) {
  const { accountNo } = account;
  const current = account.agreements.find((a) => a.from <= Date.now() && Date.now() < a.to) || account.agreements.at(-1);
  if (!current) throw new Error("This account has no tariff agreement.");
  const region = regionOf(current.code);
  if (!region) throw new Error("The page cannot find your region from your tariff.");

  setStatus("Downloading tariff prices…");
  const usage = prepareUsage(account.readings);
  const fromISO = new Date(Date.parse(`${shiftDay(usage.lastDay, -370)}T00:00:00Z`)).toISOString();
  const products = await findProducts();

  const singleRateAgreements = account.agreements.filter((a) => a.code.startsWith("E-1R-"));
  const codes = new Set([
    ...products.map((t) => `E-1R-${t.product}-${region}`),
    ...singleRateAgreements.filter((a) => a.to > Date.parse(fromISO)).map((a) => a.code),
  ]);
  const pricesByCode = {};
  await pool([...codes], 4, async (code) => {
    try { pricesByCode[code] = await fetchTariffPrices(code, fromISO); }
    catch { /* tariff not offered in this region */ }
  });

  result = {
    accountNo,
    mpan: account.mpan,
    region,
    current,
    agreements: singleRateAgreements,
    twoRate: account.agreements.length !== singleRateAgreements.length,
    readings: account.readings,
    usage,
    periods: PERIODS.map((p) => ({ ...p, ...periodData(usage, account.readings, p.days) })),
    products: products.filter((t) => pricesByCode[`E-1R-${t.product}-${region}`]),
    pricesByCode,
  };
  result.savedAt = account.savedAt;
  setStatus("");
  render();
}

function computeRows() {
  const r = result;
  const rows = [];
  const curCode = r.current.code;
  const curProduct = productOf(curCode);
  const curTariff = TARIFFS.find((t) => t.test(curProduct));

  // Your tariff
  let mine;
  if (basis === "historic") {
    mine = { name: "Your tariff", note: "The prices you actually paid", pricer: actualPricer(r.agreements, r.pricesByCode) };
  } else {
    const prices = r.pricesByCode[curCode];
    mine = prices
      ? { name: "Your tariff", note: "Your current tariff at today's prices", pricer: curTariff?.dynamic ? historicPricer(prices) : todayPricer(prices) }
      : { name: "Your tariff", note: "Octopus does not publish the prices for your tariff", pricer: null };
  }
  rows.push({ ...mine, mine: true });

  for (const t of r.products) {
    const prices = r.pricesByCode[`E-1R-${t.product}-${r.region}`];
    const firstPrice = prices.units[0]?.from;
    const useHistoric = basis === "historic" || t.dynamic;
    rows.push({
      name: t.name,
      note: [t.note, t.dynamic && basis === "today" ? "Uses the real past prices" : ""].filter(Boolean).join(" · "),
      launched: firstPrice,
      pricer: useHistoric ? historicPricer(prices) : todayPricer(prices),
    });
  }

  for (const row of rows) {
    row.costs = r.periods.map((p) => (row.pricer ? costFor(p, row.pricer.pricing, row.pricer.standingFor) : null));
  }
  return rows;
}

function render() {
  const r = result;
  $("results").hidden = false;
  const masked = `••••••••••${String(r.mpan).slice(-3)}`;
  $("meter-info").textContent = `Account A-••••${r.accountNo.slice(-4)} · meter ${masked} · region ${r.region} · current tariff ${r.current.code} · meter data up to ${fmtDate.format(noonOf(r.usage.lastDay))}`
    + ` · readings downloaded ${fmtDate.format(r.savedAt)}`
    + (r.twoRate ? " · “Your tariff” does not include the two-rate (Economy 7) periods on your account." : "");
  $("basis-note").textContent = basis === "historic"
    ? "This method uses the real price of each tariff on each day. If a tariff started during a period, the page cannot calculate a cost for that period."
    : "This method uses today's prices for each day. It shows what the same electricity use will cost from now. Agile and Tracker prices change every day. Thus they use their real past prices.";

  const rows = computeRows();
  $("cmp-head").innerHTML = `<tr><th>Tariff</th>${r.periods.map((p) => `<th>${esc(p.label)}</th>`).join("")}</tr>`;

  const usageRow = `<tr class="usage-row"><td><b>Your usage</b></td>${r.periods.map((p) =>
    `<td><b>${p.kwh.toFixed(1)} kWh</b><div class="cell-sub">${esc(fmtDate.format(noonOf(p.first)))} – ${esc(fmtDate.format(noonOf(p.last)))}</div>${p.missingDays ? `<div class="cell-sub warn">⚠ ${p.missingDays} day${p.missingDays > 1 ? "s" : ""} missing data</div>` : ""}</td>`).join("")}</tr>`;

  const cheapest = r.periods.map((_, i) => Math.min(...rows.map((row) => row.costs[i]?.total ?? Infinity)));
  const mineRow = rows[0];
  const body = rows.map((row) => {
    const cells = row.costs.map((c, i) => {
      if (!c) {
        const why = row.mine ? "No tariff on record for part of this period"
          : row.launched && row.launched > noonOf(r.periods[i].first) ? `Launched ${fmtDate.format(row.launched)}` : "No prices";
        return `<td class="muted">–<div class="cell-sub">${esc(why)}</div></td>`;
      }
      const base = mineRow.costs[i];
      let diff = "";
      if (!row.mine && base) {
        const d = c.total - base.total;
        diff = `<div class="cell-sub">${Math.abs(d) < 0.5 ? "Same as yours" : `${pounds(Math.abs(d))} ${d < 0 ? "less" : "more"}`}</div>`;
      }
      const best = Math.abs(c.total - cheapest[i]) < 1e-6 ? `<div class="cell-sub best">✓ Cheapest</div>` : "";
      return `<td class="${best ? "is-best" : ""}"><span class="cell-price">${pounds(c.total)}</span>${diff}${best}</td>`;
    }).join("");
    return `<tr class="${row.mine ? "mine" : ""}"><td><b>${esc(row.name)}</b>${row.note ? `<div class="cell-sub">${esc(row.note)}</div>` : ""}</td>${cells}</tr>`;
  }).join("");
  $("cmp-body").innerHTML = usageRow + body;

  renderDetail(rows);
}

function renderDetail(rows) {
  const i = Number($("period").value);
  const p = result.periods[i];
  const list = rows.map((row) => ({ row, c: row.costs[i] })).filter((x) => x.c).sort((a, b) => a.c.total - b.c.total);

  $("detail-body").innerHTML = list.map(({ row, c }) => `<tr class="${row.mine ? "mine" : ""}">
    <td><b>${esc(row.name)}</b></td><td>${pounds(c.unit)}</td><td>${pounds(c.standing)}</td>
    <td><b>${pounds(c.total)}</b></td><td>${p.kwh > 0 ? (c.unit / p.kwh).toFixed(2) : "–"}</td></tr>`).join("")
    || `<tr><td colspan="5" class="muted">The page cannot calculate a cost for any tariff in this period.</td></tr>`;

  // Horizontal bar chart, cheapest first. One series, so one colour; your tariff is labelled.
  const svg = $("cmp-chart");
  const W = svg.clientWidth || 800, rowH = 30, m = { t: 6, r: 70, b: 6, l: 190 };
  const H = m.t + m.b + list.length * rowH;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("height", H);
  const max = Math.max(...list.map((x) => x.c.total), 1);
  const x = (v) => m.l + (v / max) * (W - m.l - m.r);
  svg.innerHTML = list.map(({ row, c }, k) => {
    const y = m.t + k * rowH;
    const w = Math.max(2, x(c.total) - m.l), h = rowH - 10, rr = Math.min(4, w / 2);
    const x0 = m.l, x1 = m.l + w, y0 = y + 4, y1 = y0 + h;
    return `<text class="cmp-label" x="${m.l - 8}" y="${y0 + h / 2 + 4}" text-anchor="end">${esc(row.name)}${row.mine ? " (yours)" : ""}</text>
      <path class="cmp-bar${row.mine ? " mine" : ""}" d="M${x0},${y0}H${x1 - rr}Q${x1},${y0} ${x1},${y0 + rr}V${y1 - rr}Q${x1},${y1} ${x1 - rr},${y1}H${x0}Z"><title>${esc(row.name)}: ${pounds(c.total)}</title></path>
      <text class="cmp-value" x="${x1 + 6}" y="${y0 + h / 2 + 4}">${pounds(c.total)}</text>`;
  }).join("");
}

/* ---------- form ---------- */

$("period").innerHTML = PERIODS.map((p, i) => `<option value="${i}"${p.key === "month" ? " selected" : ""}>${esc(p.label)}</option>`).join("");
$("period").onchange = () => result && render();
document.querySelectorAll("[data-basis]").forEach((b) => (b.onclick = () => {
  basis = b.dataset.basis;
  document.querySelectorAll("[data-basis]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  if (result) render();
}));

const COMPARE_WAIT = 30e3;
let lastCompare = 0;

$("account-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  // Each comparison sends many requests. Let the user start a new one only after a short wait.
  // This check comes first, so the key stays in the input box if the user must wait.
  const wait = COMPARE_WAIT - (Date.now() - lastCompare);
  if (wait > 0) { setStatus(`Wait ${Math.ceil(wait / 1000)} seconds, then select Compare again.`, true); return; }

  const keyInput = $("apikey");
  let key = keyInput.value.trim();
  keyInput.value = ""; // clear the key from the page straight away

  if (!/^sk_live_[A-Za-z0-9]{10,60}$/.test(key)) { key = null; setStatus("The API key must start with sk_live_. Copy the key again from the Octopus website.", true); return; }

  lastCompare = Date.now();

  const btn = $("compare-btn");
  btn.disabled = true;
  try {
    const k = key;
    key = null;
    await run(k);
    // Ask the browser's password manager to offer saving the key (Chrome and Edge).
    // Other browsers offer this from the form by themselves.
    if (window.PasswordCredential && navigator.credentials?.store) {
      navigator.credentials.store(new PasswordCredential({ id: "Octopus API key", name: "Octopus API key", password: k })).catch(() => {});
    }
  } catch (err) {
    setStatus(err.message, true); // messages never contain the key
  } finally {
    btn.disabled = false;
  }
});

$("clear-saved").onclick = clearSaved;

// Show saved results straight away after a refresh (no key needed).
const savedData = loadAccountData();
if (savedData) {
  setStatus("Loading your saved results…");
  build(savedData)
    .then(() => {
      $("clear-saved").hidden = false;
      setStatus(`These are your saved results. To get newer meter readings, enter your API key and select Compare.`);
    })
    .catch((err) => setStatus(err.message, true));
}

let rt;
window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => result && render(), 150); });

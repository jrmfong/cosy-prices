"use strict";
/*
 * Rate limit for requests to the Octopus API from this browser tab.
 * See docs/adr/0010-rate-limits-for-api-requests.md.
 *
 * - Token bucket: not more than RATE requests each second, with bursts of BURST.
 * - Not more than MAX_ACTIVE requests at the same time.
 * - If Octopus replies 429 (too many requests) or 503 (busy), all requests
 *   wait, and the request is sent again. The wait doubles each time.
 */
const apiLimiter = (() => {
  const RATE = 4;          // requests each second
  const BURST = 8;         // largest burst
  const MAX_ACTIVE = 4;    // requests at the same time
  const MAX_RETRIES = 3;   // retries after a 429 or 503 reply
  const BASE_WAIT = 2000;  // first wait after a 429 or 503 reply, in ms

  let tokens = BURST;
  let last = Date.now();
  let active = 0;
  let pausedUntil = 0;
  let timer = null;
  const queue = [];

  function refill() {
    const now = Date.now();
    tokens = Math.min(BURST, tokens + ((now - last) / 1000) * RATE);
    last = now;
  }

  function pump() {
    timer = null;
    refill();
    while (queue.length && active < MAX_ACTIVE && tokens >= 1 && Date.now() >= pausedUntil) {
      tokens -= 1;
      active += 1;
      queue.shift()();
    }
    if (queue.length && !timer) {
      const waitForToken = tokens >= 1 ? 0 : ((1 - tokens) / RATE) * 1000;
      const waitForPause = Math.max(0, pausedUntil - Date.now());
      timer = setTimeout(pump, Math.max(25, waitForToken, waitForPause));
    }
  }

  function schedule(task) {
    return new Promise((resolve, reject) => {
      queue.push(() => {
        Promise.resolve()
          .then(task)
          .then(resolve, reject)
          .finally(() => { active -= 1; pump(); });
      });
      pump();
    });
  }

  async function limitedFetch(url, options = {}, attempt = 0) {
    const response = await schedule(() => fetch(url, options));
    if ((response.status === 429 || response.status === 503) && attempt < MAX_RETRIES) {
      // Retry-After is usually not readable across origins, so use our own wait.
      const header = Number(response.headers.get("Retry-After"));
      const wait = Number.isFinite(header) && header > 0 ? Math.min(header, 60) * 1000 : BASE_WAIT * 2 ** attempt;
      pausedUntil = Math.max(pausedUntil, Date.now() + wait);
      return limitedFetch(url, options, attempt + 1);
    }
    return response;
  }

  return Object.freeze({ fetch: limitedFetch });
})();

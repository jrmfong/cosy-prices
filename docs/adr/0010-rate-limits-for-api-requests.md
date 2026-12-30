# ADR-0010: Rate limits for API requests

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

- The site has no server (ADR-0001). Each visitor's browser sends requests directly to the Octopus API.
- Octopus does not publish rate limits for the API (ADR-0008). But if a client sends too many requests, the API can reply with HTTP 429 (too many requests).
- One comparison sends many requests. For example, one year of Agile prices needs 12 or more pages of data.
- Without a limit, a bug, a loop or many clicks can send a large number of requests. This can cause Octopus to block the visitor. It can also cause problems for Octopus.
- A real rate limit needs a server. A limit in the browser cannot stop a person who wants to send many requests. That person can use other tools. A limit in the browser only controls the requests that this site sends.

## Decision

1. **All requests to the Octopus API go through one limiter** (`limiter.js`). Each page loads `limiter.js` before its other scripts. The limiter has these settings:

   | Setting | Value |
   |---|---|
   | Requests each second (average) | 4 |
   | Largest burst | 8 requests |
   | Requests at the same time | not more than 4 |
   | Retries after a 429 or 503 reply | not more than 3 |
   | First wait after a 429 or 503 reply | 2 seconds. The wait doubles after each retry. |

2. **After a 429 or 503 reply, all requests wait.** The limiter stops all requests for the wait time, not only the request that failed. Then it sends the failed request again. The browser usually cannot read the `Retry-After` header from another origin. Thus the limiter uses its own wait time. If the header is readable, the limiter uses it, up to 60 seconds.
3. **If all retries fail**, the page tells the user: "Octopus received too many requests. Wait a few minutes, then try again."
4. **The buttons have a wait time.**
   - **↻ Refresh:** if the last update was less than 30 seconds before, the page does not send requests. It tells the user when they can refresh again.
   - **Compare:** the user can start a new comparison only 30 seconds after the last one. The page does this check before it reads the key, so the key stays in the input box. An incorrect key does not start the wait time.
5. **The automatic updates stay as they are** (ADR-0002). They occur at the end of each price period, every 30 minutes, and when the page shows again after 5 minutes or more.

## Consequences

- A bug or many clicks cannot send a flood of requests to Octopus.
- A comparison that needs many pages takes a few seconds longer. A test with 20 requests took approximately 3 seconds.
- The limit applies to one browser tab. A user with many tabs can send more requests.
- The limit does not protect Octopus against attacks. Only Octopus can do that, on its servers.

## Alternatives considered

- **A server-side proxy with a shared rate limit:** this gives one limit for all users. But the server would then receive customers' API keys (ADR-0005).
- **No limit:** this is simpler. But a bug could cause Octopus to block users of the site.

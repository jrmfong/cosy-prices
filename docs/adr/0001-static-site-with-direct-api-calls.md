# ADR-0001: Static site that calls the Octopus API from the browser

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The site shows Octopus Energy electricity prices: Cosy rates for a chosen region, an appliance optimiser and a tariff comparison.

- Octopus publishes prices through a public REST API at `https://api.octopus.energy/v1/`. Price endpoints do not need a login.
- The API sends `Access-Control-Allow-Origin: *`, and its preflight response allows the `Authorization` header. A browser page on any site can therefore call it directly, with or without an API key.
- The site has one owner and a small number of users. There is no budget for a server, and no wish to maintain one.

## Decision

Build the site as plain static files: HTML, CSS and JavaScript, with no build step and no framework. Each visitor's browser calls the Octopus API directly. There is no server-side code.

## Consequences

- No server to run, patch, pay for or secure.
- Customer data (API keys and meter readings) never reaches the site owner. This greatly reduces security and data-protection risk. See ADR-0005 and ADR-0008.
- No dependencies, so there are no supply-chain updates to track.
- Every visitor makes their own API requests. Octopus does not publish rate limits. The site keeps its request count low (see ADR-0002), but heavy use could still be throttled.
- No server-side caching or history. Each page load gets data again.
- If Octopus changes or restricts CORS, the site stops working, and a server-side proxy would be needed.

## Alternatives considered

- **Server-side app with a database:** this would allow caching and price history. But it would mean holding customer API keys on a server, and it costs money and effort to run.
- **Framework (React, Astro and so on):** it adds a build step and dependencies, and the site is small enough not to need one.

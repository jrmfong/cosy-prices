# ADR-0001: Static site that calls the Octopus API from the browser

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The site shows Octopus Energy electricity prices. It has three parts: Cosy rates for a region, an appliance optimiser and a tariff comparison.

- Octopus publishes prices through a public REST API at `https://api.octopus.energy/v1/`. The price endpoints do not need a login.
- The API sends `Access-Control-Allow-Origin: *`. Its preflight response permits the `Authorization` header. Thus a browser page on any site can call the API directly, with or without an API key.
- The site has one owner and a small number of users. The owner does not want to pay for a server or to maintain one.

## Decision

The site is a set of static files: HTML, CSS and JavaScript. It has no build step and no framework. The browser of each visitor calls the Octopus API directly. The site has no server-side code.

## Consequences

- There is no server to operate, update, pay for or protect.
- Customer data (API keys and meter readings) never goes to the site owner. This decreases the security risk and the data-protection risk. See ADR-0005 and ADR-0008.
- The site has no dependencies. Thus there are no supply-chain updates to monitor.
- Each visitor sends their own API requests. Octopus does not publish rate limits. The site sends few requests (see ADR-0002). But if many people use the site, Octopus can slow or block the requests.
- There is no server-side cache and no price history. Each page load gets the data again.
- If Octopus changes or removes CORS access, the site will stop. Then the site will need a server-side proxy.

## Alternatives considered

- **A server-side app with a database:** this permits a cache and a price history. But the server must then keep customer API keys. Also, a server costs money and work to operate.
- **A framework (React, Astro or a similar framework):** a framework adds a build step and dependencies. The site is small and does not need a framework.

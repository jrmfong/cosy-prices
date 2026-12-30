# ADR-0002: Get tariff codes and price periods from the API

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

- Octopus product codes include a version date, for example `COSY-22-12-08` and `AGILE-24-10-01`. A new version can replace an old one at any time.
- In December 2026 there were two Cosy products: Cosy Octopus (variable) and Cosy Octopus 12M Fixed (launched 23 December 2026). Their prices are different.
- The Cosy time windows (Cosy: 04:00–07:00, 13:00–16:00 and 22:00–00:00; Peak: 16:00–19:00) are set by Octopus. The API returns them as price periods in UTC.
- The UK changes between GMT and BST twice a year.
- Prices are published up to the end of the next day, usually in the afternoon.

## Decision

- Find the current product codes when the page loads, from `GET /v1/products/`. Match product codes by pattern and pick the newest `available_from` date.
- Never write prices or time windows into the code. Read them from the `standard-unit-rates` and `standing-charges` endpoints.
- Name each Cosy period by ranking that day's prices: lowest = Cosy, highest = Peak, any other = Standard.
- Show all times in `Europe/London` time with `Intl.DateTimeFormat`.
- Get new data when the current price period ends and every 30 minutes, and when the page becomes visible again after more than 5 minutes. Send requests with `cache: "no-cache"`, so the browser checks with Octopus instead of reusing its saved copy.

## Consequences

- New product versions, price changes and clock changes are picked up with no code change.
- If Octopus changes its naming pattern (for example, a code that no longer starts with `COSY-`), the match fails and the site shows an error until the pattern is updated.
- Ranking periods by price assumes that a day has at most three price levels. A tariff with four or more levels would need new names.
- The fixed-tariff price shown is the current offer. A customer who fixed earlier may have different prices. The page says this.

## Alternatives considered

- **Write product codes and windows into the code:** simpler, but it breaks silently when Octopus releases a new version or changes the windows.

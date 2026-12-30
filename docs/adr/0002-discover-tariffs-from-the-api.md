# ADR-0002: Get tariff codes and price periods from the API

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

- Each Octopus product code includes a version date, for example `COSY-22-12-08` and `AGILE-24-10-01`. Octopus can replace a version with a new version at any time.
- In December 2026, Octopus had two Cosy products: Cosy Octopus (variable) and Cosy Octopus 12M Fixed. The fixed product started on 23 December 2026. The two products have different prices.
- Octopus sets the Cosy time windows. Cosy is 04:00–07:00, 13:00–16:00 and 22:00–00:00. Peak is 16:00–19:00. The API gives these windows as price periods in UTC.
- The UK changes between GMT and BST two times each year.
- Octopus publishes prices up to the end of the next day. Usually, this occurs in the afternoon.

## Decision

- When the page loads, it gets the current product codes from `GET /v1/products/`. It finds each product by a pattern in the code. If there are two or more matches, it uses the match with the newest `available_from` date.
- The code contains no prices and no time windows. The site reads them from the `standard-unit-rates` and `standing-charges` endpoints.
- The site gives a name to each Cosy period from the order of that day's prices. The lowest price is Cosy. The highest price is Peak. All other prices are Standard.
- The site shows all times in `Europe/London` time. It uses `Intl.DateTimeFormat` for this.
- The site gets new data at these times:
  - when the current price period ends
  - every 30 minutes
  - when the page shows again, if the last update was more than 5 minutes before

  The requests use `cache: "no-cache"`. Thus the browser gets the data from Octopus, not from its own cache.

## Consequences

- The site uses new product versions, new prices and the clock changes, with no change to the code.
- Octopus can change its pattern for product codes. For example, a Cosy code can stop with `COSY-` at the start. Then the site cannot find the product, and it shows an error. A developer must then change the pattern in the code.
- The names for the periods are correct only if a day has not more than three price levels. A tariff with four or more levels needs new names.
- The fixed-tariff price on the site is the current offer. A customer who fixed their prices before can have different prices. The page tells the user this.

## Alternatives considered

- **Put the product codes and the time windows in the code:** this is simpler. But when Octopus releases a new version or changes the windows, the site will show incorrect data, with no error.

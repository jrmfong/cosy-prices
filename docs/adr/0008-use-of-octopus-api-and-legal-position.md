# ADR-0008: Use of the Octopus API and legal position

- **Status:** Accepted
- **Date:** 2026-12-30

> This record gives the owner's interpretation of the documents that Octopus Energy published on 2026-12-30. It is not legal advice.

## Context

The site uses the Octopus Energy API, and it shows Octopus prices to the public. Before the site went public, the owner examined the terms that apply.

The owner examined these documents on 2026-12-30:

- **Developer documentation** (`developer.octopus.energy`, which now sends visitors to `developer.oegb-kraken.energy`). This includes the REST API basics guide. The documentation tells how to log in, and it tells you to use HTTPS. It has **no terms of use, no rate limits, no rules for third-party apps, and no instructions about how to share API keys.**
- **Policies page** (`octopus.energy/policies/`). This page has links to the supply terms and the tariff terms. It also has links to the privacy policy and the website and app terms. **It has no link to API terms.**
- **Website and App terms of use** (`octopus.energy/policies/terms-of-use/`). These terms are for the Octopus website and apps. They do not mention the API. These clauses are important:
  - "You must not sell, licence, distribute or otherwise make available the content of our website" without "prior consent".
  - "You must not attempt to copy or modify any part of… our trademarks".
  - Octopus makes "no guarantee that the content… is accurate, complete or up to date".
  - The law of England and Wales applies to the terms.
- **Privacy policy.** It does not mention the API, API keys or third-party apps.

Other independent tools use the same API publicly, for example AgileBuddy and AgileAlert. This shows that Octopus accepts these tools. It does not show that Octopus gives formal permission.

## Decision

- The site uses only data from the API. It does not copy content from the Octopus website.
- The site shows only factual data: prices, time periods and standing charges. It does not use Octopus logos or the Octopus brand design. It uses the names "Octopus Energy" and the tariff names only to identify the tariffs.
- Each page says "Not affiliated with Octopus Energy".
- Each page has a notice with these statements:
  - The site is for information only.
  - The site is not financial advice.
  - The data can be incorrect or old.
  - Users must check prices with Octopus before they make a decision.
  - The owner accepts no responsibility for decisions that users make with the site.
- The comparison page tells users that its costs are estimates. The costs do not include discounts or credits.
- The site is free, and it shows no advertisements.
- The owner does not get customer data (ADR-0001, ADR-0005). The site has no server, so the owner never gets the keys or the meter readings of other people. Thus most data-protection duties do not apply to the owner.
- If Octopus asks, the owner will remove or change the site.

## Consequences

- The site can operate because Octopus accepts it, not because of a written permission. Octopus can object. For example, Octopus can use the "content" clause of the website terms.
- If Octopus publishes API terms, the owner must compare this record with those terms.
- For more certainty, the owner can ask Octopus for written permission. The owner has not asked yet.

## Alternatives considered

- **Ask Octopus for permission before the site goes public:** this gives the most certainty. But it delays a personal project. The owner can still do this.
- **Keep the site private:** then the site does not publish Octopus data. But the owner cannot use the site on a phone without more work.

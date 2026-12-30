# ADR-0008: Use of the Octopus API and legal position

- **Status:** Accepted
- **Date:** 2026-12-30

> This record describes the owner's reading of Octopus Energy's published documents on 2026-12-30. It is not legal advice.

## Context

The site uses Octopus Energy's API and shows Octopus prices to the public. Before publishing, the owner checked which terms apply.

Documents checked on 2026-12-30:

- **Developer documentation** (`developer.octopus.energy`, which now redirects to `developer.oegb-kraken.energy`), including the REST API basics guide: it explains authentication and says requests must use HTTPS. It has **no terms of use, no rate limits, no rules for third-party apps, and no guidance on sharing API keys.**
- **Policies page** (`octopus.energy/policies/`): it lists supply terms, smart and export tariff terms, the privacy policy and the website and app terms. **No API terms are listed.**
- **Website and App terms of use** (`octopus.energy/policies/terms-of-use/`): written for Octopus's own website and apps, and they do not mention the API. Relevant clauses:
  - "You must not sell, licence, distribute or otherwise make available the content of our website" without "prior consent".
  - "You must not attempt to copy or modify any part of… our trademarks".
  - Octopus makes "no guarantee that the content… is accurate, complete or up to date".
  - The terms are governed by the law of England and Wales.
- **Privacy policy:** it does not mention the API, API keys or third-party apps.

Other independent tools use the same API openly, for example AgileBuddy and AgileAlert. This shows that Octopus tolerates such tools, not that it formally permits them.

## Decision

- Use only data from the API. Do not copy content from the Octopus website.
- Show only factual data (prices, time periods, standing charges). Do not use Octopus logos or brand design. Use the names "Octopus Energy" and tariff names only to describe the tariffs.
- Say "Not affiliated with Octopus Energy" on every page.
- Show an information-only notice on every page: not financial advice, the data may be wrong or out of date, users should check with Octopus before acting, and the owner accepts no responsibility for decisions made using the site.
- Label comparison costs as estimates that exclude discounts and credits.
- Do not charge for the site, and do not show advertising.
- Keep customer data out of the owner's control (ADR-0001, ADR-0005). The site has no server, so the owner never receives other people's keys or meter readings. This keeps the owner out of most data-protection duties.
- Remove the site, or change it, if Octopus asks.

## Consequences

- The legal position depends on Octopus's tolerance, not on a written permission. Octopus could object, for example under the "content" clause of the website terms.
- If Octopus publishes API terms, review this record against them.
- For more certainty, the owner can ask Octopus for written permission. This has not been done yet.

## Alternatives considered

- **Ask Octopus for permission before publishing:** this gives the most certainty but delays a personal project. It is still an option.
- **Keep the site private:** this avoids publishing Octopus data, but the owner could not use it from a phone without extra setup.

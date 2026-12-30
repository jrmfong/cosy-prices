# Architecture decision records

This folder records the important decisions about this site: what we decided, why, and what follows from each decision.

Each record uses this format:

- **Status:** Proposed, Accepted, Superseded or Deprecated.
- **Context:** the problem and the facts that applied at the time.
- **Decision:** what we chose.
- **Consequences:** what follows from the decision, good and bad.
- **Alternatives considered:** the other options and why we did not choose them.

Do not change the decision in an accepted record. If a decision changes, write a new record and set the old record's status to "Superseded by ADR-NNNN".

| ADR | Title | Status | Date |
|---|---|---|---|
| [0001](0001-static-site-with-direct-api-calls.md) | Static site that calls the Octopus API from the browser | Accepted | 2026-12-29 |
| [0002](0002-discover-tariffs-from-the-api.md) | Get tariff codes and price periods from the API | Accepted | 2026-12-29 |
| [0003](0003-host-on-github-pages.md) | Host on GitHub Pages | Accepted | 2026-12-29 |
| [0004](0004-appliance-optimiser-method.md) | Appliance optimiser method | Accepted | 2026-12-29 |
| [0005](0005-api-key-handling.md) | How the site uses the customer's Octopus API key | Accepted | 2026-12-30 |
| [0006](0006-tariff-comparison-pricing.md) | How the tariff comparison calculates costs | Accepted | 2026-12-30 |
| [0007](0007-browser-security-controls.md) | Browser security controls | Accepted | 2026-12-30 |
| [0008](0008-use-of-octopus-api-and-legal-position.md) | Use of the Octopus API and legal position | Accepted | 2026-12-30 |
| [0009](0009-separate-origin-for-the-tool.md) | Separate web origin for the tool | Proposed | 2026-12-30 |
| [0010](0010-rate-limits-for-api-requests.md) | Rate limits for API requests | Accepted | 2026-12-30 |
| [0011](0011-keep-secrets-out-of-the-repository.md) | Keep secrets out of the repository | Accepted | 2026-12-30 |

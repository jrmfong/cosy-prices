# ADR-0003: Host on GitHub Pages

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The site is static (ADR-0001). The owner wants it on the internet so it can be used from a phone, at no cost, and updated with a git push.

## Decision

- Host the site on GitHub Pages from the `main` branch of the public repository `jrmfong/cosy-prices`. The site address is `https://jrmfong.github.io/cosy-prices/`.
- Enforce HTTPS. Plain HTTP requests redirect to HTTPS.
- Add a `.nojekyll` file, so GitHub publishes the files as they are, without processing them with Jekyll.
- Write commits as the account's GitHub noreply address, so no personal email address appears in the public history.

## Consequences

- Free hosting with HTTPS, and automatic publishing about one minute after each push.
- The repository must be public, because GitHub Pages on a free account needs a public repository. Anyone can read the code. This is acceptable, because the code contains no secrets, and it lets users check how their API key is handled.
- GitHub Pages cannot send custom HTTP headers. Security policies must be set with `<meta>` tags, which cannot do everything. For example, `frame-ancestors`, `Cross-Origin-Opener-Policy` and HSTS preload are not available. See ADR-0007.
- Anyone who can push to the repository can change the code that handles users' API keys. The GitHub account must be protected with two-factor authentication.
- The site shares the origin `https://jrmfong.github.io` with the owner's other Pages site. See ADR-0009.

## Alternatives considered

- **Cloudflare Pages, Netlify:** these also offer free static hosting, and they can send custom security headers. Not chosen at first because the owner already uses GitHub. ADR-0009 proposes looking at this again.
- **A server or cloud VM:** not needed for a static site, and it adds cost and maintenance.

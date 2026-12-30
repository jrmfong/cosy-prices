# ADR-0003: Host on GitHub Pages

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The site is static (ADR-0001). The owner wants the site on the internet, to use it on a phone. The owner wants no cost, and wants to update the site with a git push.

## Decision

- GitHub Pages hosts the site from the `main` branch of the public repository `jrmfong/cosy-prices`. The site address is `https://jrmfong.github.io/cosy-prices/`.
- HTTPS is mandatory. GitHub Pages sends each plain HTTP request to the HTTPS address.
- The repository has a `.nojekyll` file. Thus GitHub publishes the files with no change. It does not use Jekyll on them.
- The commits use the GitHub noreply address of the account. Thus no personal email address shows in the public history.

## Consequences

- The site has free hosting with HTTPS. GitHub publishes each change approximately one minute after a push.
- The repository must be public, because GitHub Pages on a free account needs a public repository. Thus anyone can read the code. This is acceptable, because the code contains no secrets. Also, users can see how the site uses their API key.
- GitHub Pages cannot send custom HTTP headers. Thus the site sets its security policies with `<meta>` tags. `<meta>` tags cannot set all policies. For example, they cannot set `frame-ancestors`, `Cross-Origin-Opener-Policy` or HSTS preload. See ADR-0007.
- A person who can push to the repository can change the code that uses the API keys of users. Thus the GitHub account must use two-factor authentication.
- The site and the owner's other Pages site have the same origin, `https://jrmfong.github.io`. See ADR-0009.

## Alternatives considered

- **Cloudflare Pages or Netlify:** these services also give free hosting for static sites, and they can send custom security headers. The owner did not use them at first, because the owner already uses GitHub. ADR-0009 proposes these services again.
- **A server or a cloud VM:** a static site does not need a server. Also, a server adds cost and maintenance.

# ADR-0009: Separate web origin for the tool

- **Status:** Proposed
- **Date:** 2026-12-30

## Context

- The site is served from `https://jrmfong.github.io/cosy-prices/` (ADR-0003). The owner's blog is served from `https://jrmfong.github.io/`. Browsers treat both as **one origin**.
- Code on the same origin can read the same `localStorage` (the saved meter readings and appliance list). It can also open the compare page in a new window and reach into it, for example to read the API key as it is typed.
- Password managers may offer the saved "Octopus API key" on any page of the origin.
- The blog is built with Astro and npm packages through GitHub Actions. On 2026-12-30 it loaded no outside scripts, so there is no active risk. But a compromised package, build step or future blog change would run on the same origin as the compare page.
- GitHub Pages cannot send `frame-ancestors`, `Cross-Origin-Opener-Policy` or other security headers (ADR-0007).

## Proposed decision

Move the tool to its own origin, by one of these:

1. **A custom subdomain** (for example `cosy.example.co.uk`) pointing at GitHub Pages for this repository. This separates the origin but still cannot send security headers.
2. **Cloudflare Pages or Netlify** on its own `*.pages.dev` or `*.netlify.app` address, or a custom subdomain. This separates the origin, and these hosts can send real headers: `Content-Security-Policy` including `frame-ancestors 'none'`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security` and `X-Content-Type-Options: nosniff`.

Option 2 is recommended.

## Consequences if accepted

- The blog can no longer read the tool's stored data or reach into its pages.
- Security headers replace the JavaScript-only frame protection.
- The site address changes. Bookmarks, home-screen icons, saved results and password manager entries are linked to the old address, and must be set up again.
- Option 2 adds a second hosting account to look after.

## Until a decision is made

Accept the risk. Keep the blog free of third-party scripts, and keep two-factor authentication on the GitHub account.

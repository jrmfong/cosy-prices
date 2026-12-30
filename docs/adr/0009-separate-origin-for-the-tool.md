# ADR-0009: Separate web origin for the tool

- **Status:** Proposed
- **Date:** 2026-12-30

## Context

- GitHub Pages serves this site from `https://jrmfong.github.io/cosy-prices/` (ADR-0003). It serves the owner's blog from `https://jrmfong.github.io/`. Browsers use **one origin** for the two sites.
- Code on the same origin can read the same `localStorage`. This includes the saved meter readings and the list of appliances.
- Code on the same origin can also open the compare page in a new window and get access to it. For example, the code can read the API key when the user types it.
- Password managers can show the saved "Octopus API key" on each page of the origin.
- GitHub Actions builds the blog with Astro and npm packages. On 2026-12-30, the blog loaded no external scripts. Thus there was no active risk. But a bad package, build step or future blog change would run on the same origin as the compare page.
- GitHub Pages cannot send `frame-ancestors`, `Cross-Origin-Opener-Policy` or other security headers (ADR-0007).

## Proposed decision

Move the tool to its own origin. There are two options:

1. **A custom subdomain** (for example `cosy.example.co.uk`). The subdomain points to GitHub Pages for this repository. This gives a separate origin. But GitHub Pages still cannot send security headers.
2. **Cloudflare Pages or Netlify**, on its own `*.pages.dev` or `*.netlify.app` address, or on a custom subdomain. This gives a separate origin. Also, these hosts can send real headers:
   - `Content-Security-Policy`, with `frame-ancestors 'none'`
   - `Cross-Origin-Opener-Policy: same-origin`
   - `Strict-Transport-Security`
   - `X-Content-Type-Options: nosniff`

We recommend option 2.

## Consequences if the owner accepts this decision

- The blog cannot read the stored data of the tool. It cannot get access to the pages of the tool.
- Security headers replace the JavaScript frame check.
- The site address changes. Bookmarks, home-screen icons, saved results and password manager entries use the old address. The user must make them again.
- With option 2, the owner must maintain a second hosting account.

## Until the owner makes a decision

The owner accepts the risk. The blog must not use third-party scripts. The GitHub account must use two-factor authentication.

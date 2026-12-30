# ADR-0007: Browser security controls

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The compare page receives the customer's API key (ADR-0005). The main page has the same origin. Thus an attacker can use a weakness on one page against the other page. GitHub Pages cannot send custom HTTP headers (ADR-0003).

A security review on 2026-12-30 found these risks:

- The main page had no Content Security Policy.
- The site used data from `localStorage` without a check. This data is the list of appliances and the saved comparison results. A changed value could become code when the site put it into the page.
- The check of API addresses compared the start of the text. It did not parse the URL.

## Decision

1. **Each page has a Content Security Policy in a `<meta>` tag.**
   - **compare.html:** `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; manifest-src 'self'; connect-src https://api.octopus.energy; base-uri 'none'; form-action 'none'`. The page has no inline scripts and no inline styles.
   - **index.html:** the same policy, but with `style-src 'self' 'unsafe-inline'`. The price colours use inline style attributes. The policy permits only the scripts of the site.
2. **The site has no third-party code.** It has no analytics, CDN scripts, web fonts or other external code.
3. **The site escapes all text that it puts into the page.** This includes all values from the API or from storage that go into `innerHTML`. Where possible, the site uses `textContent`.
4. **The site does a check of all stored data.** Before it uses a field from `localStorage`, it does a check of the type, the range and the pattern. The site discards each field that is not correct. The check applies to these items:
   - appliances
   - the plan and the region
   - the account number and the MPAN
   - tariff codes and readings
5. **The page parses each URL before it sends credentials.** It parses the address with `new URL()`. It sends credentials only if all these conditions are true:
   - The origin is `https://api.octopus.energy`.
   - The path starts with `/v1/`.
   - The address contains no user information.
6. **The compare page does not operate in a frame.** If `window.top !== window.self`, the page clears itself and stops. A `<meta>` tag cannot set `frame-ancestors`, so the page uses this JavaScript check.
7. **Privacy settings.** Each page has `<meta name="referrer" content="no-referrer">`. External links have `rel="noopener noreferrer"`.
8. **The site hides most of each identifier.** It shows only some characters of the account number and the MPAN.

## Consequences

- If an attacker puts a script into the page, the script cannot load external code. It cannot send data to an address other than the Octopus API.
- Tests on 2026-12-30 showed two results. The site shows an HTML appliance name as text. The site does not use stored data that has an incorrect format.
- `'unsafe-inline'` for styles on the main page lets an attacker put styles into that page. This risk is lower, because the policy still blocks scripts. To remove this risk, move the colours into CSS classes.
- Without HTTP headers, only JavaScript protects the page against clickjacking. Also, the site has no `Cross-Origin-Opener-Policy`. Thus a page on the same origin can open the compare page in a new window and get access to it (see ADR-0009).
- A browser extension with access to all sites can read each page. The site cannot prevent this.

## Alternatives considered

- **Move to a host that can send security headers:** this adds `frame-ancestors`, HSTS and `Cross-Origin-Opener-Policy`. ADR-0009 proposes this change.

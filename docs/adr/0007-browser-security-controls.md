# ADR-0007: Browser security controls

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The compare page handles the customer's API key (ADR-0005). The main page is on the same origin, so a weakness on either page can be used against the other. GitHub Pages cannot send custom HTTP headers (ADR-0003).

A security review on 2026-12-30 found these risks:

- The main page had no Content Security Policy.
- Data loaded from `localStorage` (the appliance list and saved comparison results) was used without being checked. A tampered value could become code when inserted into the page.
- The check on API request addresses used a text prefix match, not a parsed URL.

## Decision

1. **Content Security Policy as a `<meta>` tag on both pages:**
   - **compare.html:** `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; manifest-src 'self'; connect-src https://api.octopus.energy; base-uri 'none'; form-action 'none'`. No inline scripts or styles.
   - **index.html:** the same, except `style-src 'self' 'unsafe-inline'`, because the price colours use inline style attributes. Scripts are still limited to the site's own files.
2. **No third-party code:** no analytics, CDN scripts, web fonts or other outside code.
3. **Escape all inserted text:** every value from the API or storage that goes into `innerHTML` is escaped. Where possible, use `textContent` instead.
4. **Check stored data:** check every field loaded from `localStorage` for type, range and pattern (appliances, plan, region, account number, MPAN, tariff codes, readings). Drop anything that fails.
5. **Parse URLs before sending credentials:** parse each address with `new URL()`, and send credentials only if the origin is `https://api.octopus.energy`, the path starts with `/v1/`, and the address contains no user information.
6. **Refuse framing:** the compare page clears itself and stops if `window.top !== window.self`, because `frame-ancestors` cannot be set with a `<meta>` tag.
7. **Privacy settings:** `<meta name="referrer" content="no-referrer">`, and `rel="noopener noreferrer"` on outside links.
8. **Mask identifiers:** show the account number and MPAN with most characters hidden.

## Consequences

- If a script were injected, it could not load outside code or send data anywhere except the Octopus API.
- Tests on 2026-12-30 confirmed that a planted HTML appliance name is shown as text, and that malformed stored data is rejected.
- `'unsafe-inline'` for styles on the main page allows style injection there. This is lower risk, because scripts are still blocked. It could be removed by moving the colours into CSS classes.
- Without HTTP headers, clickjacking protection depends on JavaScript, and there is no `Cross-Origin-Opener-Policy`. A same-origin page that opens the compare page in a new window could still reach into it (see ADR-0009).
- Browser extensions with access to all sites can read any page. The site cannot prevent this.

## Alternatives considered

- **Move to a host that can send security headers:** this would add `frame-ancestors`, HSTS and `Cross-Origin-Opener-Policy`. Proposed in ADR-0009.

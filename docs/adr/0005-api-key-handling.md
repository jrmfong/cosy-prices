# ADR-0005: Handling the customer's Octopus API key

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The tariff comparison needs the customer's smart meter readings. These are only available with the customer's Octopus API key (`sk_live_…`).

- The key is very sensitive. It can be exchanged through the GraphQL mutation `obtainKrakenToken` for a token that gives wide access to the customer's account, not only meter readings.
- No REST endpoint returns the account number for a key. The customer would have to type the account number, which is less convenient. Other tools ask for the key only.
- Users found it inconvenient to enter the key again after every page refresh.

## Decision

1. **Ask for the key only.** Use `obtainKrakenToken` to get a short-lived token. Use the token for one GraphQL query (`viewer { accounts { number } }`) to find the account numbers, then discard it. If there are several accounts, use the first one with an electricity import meter.
2. **Send the key only to Octopus.** Send the key only to `https://api.octopus.energy/v1/`, with HTTP Basic authentication over HTTPS. Before each request, parse the address and check its origin and path. Requests use `credentials: "omit"`, `redirect: "error"` and `referrerPolicy: "no-referrer"`. A Content Security Policy also enforces this (see ADR-0007).
3. **The site never saves the key.** It is not put in `localStorage`, `sessionStorage`, cookies, the URL, the page or the console. The input box is cleared as soon as the form is submitted. The key is held only in local variables until the readings have downloaded.
4. **Password managers may save the key, with the user's agreement.** The form uses `autocomplete="current-password"` and a hidden username field labelled "Octopus API key". In Chrome and Edge, after a successful comparison, the page calls `navigator.credentials.store()` with a `PasswordCredential`, so the browser asks the user whether to save the key.
5. **Save the results, not the key.** After a successful download, save only the account number, meter number (MPAN), tariff agreements and half-hourly readings in `localStorage`. After a refresh, redraw the comparison from this data and public prices, with no key. A **Clear saved data** button deletes the saved data.
6. **Explain the protection on the page,** and tell users to make a new key on the Octopus API access page if they think the key has leaked.

## Consequences

- The key never leaves the user's device except to go to Octopus. The site owner never receives it.
- JavaScript strings cannot be wiped from memory. The key stays in memory until garbage collection removes it. Dropping all references is the best that a browser page can do.
- Saved meter readings are personal data. They show when someone uses electricity at home. They stay in the user's browser and can be read by any code on the same origin (see ADR-0009). They cannot be used to get into the account.
- Users who refuse the password manager prompt must paste the key each time they want newer readings.
- If Octopus removes API-key login for `obtainKrakenToken`, the page must ask for the account number again.

## Alternatives considered

- **Ask for the account number as well:** this avoids the GraphQL token, but it is less convenient and gives no real security benefit, because the same key can get the token anyway.
- **"Remember my key" in `localStorage`:** rejected. Anything that can run code on the origin could read the key, and the key gives wide account access.
- **Send the key to a server-side proxy:** rejected. The site owner would then hold customers' keys.

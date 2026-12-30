# ADR-0005: How the site uses the customer's Octopus API key

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The tariff comparison needs the smart meter readings of the customer. The customer's Octopus API key (`sk_live_…`) is necessary to get these readings.

- The key is very sensitive. The GraphQL mutation `obtainKrakenToken` can change the key into a token. This token gives wide access to the customer's account, not only to meter readings.
- No REST endpoint gives the account number for a key. Without another method, the customer must type the account number. This is less convenient. Other tools ask only for the key.
- Users did not want to enter the key again after each page refresh.

## Decision

1. **The page asks only for the key.** The page uses `obtainKrakenToken` to get a short-lived token. It uses the token for one GraphQL query (`viewer { accounts { number } }`) that gives the account numbers. Then it discards the token. If there are two or more accounts, the page uses the first account that has an electricity import meter.
2. **The page sends the key only to Octopus.** The page sends the key only to `https://api.octopus.energy/v1/`, with HTTP Basic authentication over HTTPS. Before each request, the page parses the address and does a check of its origin and its path. The requests use `credentials: "omit"`, `redirect: "error"` and `referrerPolicy: "no-referrer"`. Also, a Content Security Policy permits connections only to this API (see ADR-0007).
3. **The site never saves the key.** The key does not go into `localStorage`, `sessionStorage`, cookies, the URL, the page or the console. The page clears the input box immediately when the user submits the form. Only local variables contain the key, until the readings download.
4. **A password manager can save the key, if the user agrees.** The form uses `autocomplete="current-password"`. It also has a hidden username field with the value "Octopus API key". After a successful comparison in Chrome or Edge, the page calls `navigator.credentials.store()` with a `PasswordCredential`. The browser then asks the user if it can save the key.
5. **The site saves the results, not the key.** After a successful download, the page saves only these items in `localStorage`:
   - the account number
   - the meter number (MPAN)
   - the tariff agreements
   - the half-hourly readings

   After a refresh, the page shows the comparison again from this data and the public prices. It does not need the key. The **Clear saved data** button deletes the saved data.
6. **The page tells the user how it protects the key.** It also tells users what to do if the key is not secret. They must make a new key on the Octopus API access page.

## Consequences

- The key goes only from the user's device to Octopus. The site owner never gets the key.
- JavaScript cannot erase a string from memory. The key stays in memory until the garbage collector removes it. The page removes all references to the key. A browser page cannot do more than this.
- The saved meter readings are personal data. They show when a person uses electricity at home. They stay in the user's browser. But all code on the same origin can read them (see ADR-0009). A person cannot use them to get access to the account.
- If a user does not let the password manager save the key, the user must paste the key each time. This is necessary only to get newer readings.
- If Octopus stops API-key login for `obtainKrakenToken`, the page must ask for the account number again.

## Alternatives considered

- **Ask for the account number also:** this method does not need the GraphQL token. But it is less convenient. Also, it does not increase security, because a person with the key can get the token.
- **"Remember my key" in `localStorage`:** we did not use this method. All code that runs on the origin can read `localStorage`. The key gives wide access to the account.
- **Send the key to a server-side proxy:** we did not use this method. The site owner would then have the keys of customers.

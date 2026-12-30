# ADR-0011: Keep secrets out of the repository

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

- The front-end code contains no API key. The price endpoints do not need a key (ADR-0001).
- The only key is the customer's own key. The customer enters it in the browser, and the site never saves it (ADR-0005). The browser must have the key to call the Octopus API. To keep the key out of the browser, the site would need a server that keeps the keys. ADR-0005 does not permit this.
- The repository is public (ADR-0003). If a developer commits a key by accident, the key is public immediately. A person can then get wide access to that Octopus account.
- During development, tests use fake keys such as `sk_live_TEST…`. A real key could go into a test file by accident.
- On 2026-12-30, a check of the full git history found no keys. It found only the placeholder account number `A-1234ABCD`.

## Decision

1. **A check script** (`scripts/check-secrets.sh`) searches for these patterns:
   - an Octopus API key: `sk_live_` followed by 16 or more letters or digits
   - a Kraken token (a JWT): `eyJ….eyJ…`

   If the script finds a match, it shows the file name and the line number. It does not show the secret. Then it stops with an error.
2. **A pre-commit hook** (`.githooks/pre-commit`) runs the script on the staged files before each commit. To turn on the hook in a new copy of the repository, run `git config core.hooksPath .githooks`.
3. **A GitHub Actions workflow** (`.github/workflows/secret-scan.yml`) runs the script on all files for each push and each pull request. The workflow has these settings:
   - It has read-only permission (`contents: read`).
   - It uses `actions/checkout` pinned to a commit SHA, not to a tag.
   - It does not keep the GitHub token after the checkout (`persist-credentials: false`).
4. **GitHub secret scanning and push protection are on** for the repository. GitHub's "non-provider patterns" setting is not available for this repository, because it needs GitHub Advanced Security. GitHub's scanner possibly does not identify Octopus keys. Thus the check script is the main control.
5. **The site's code never contains a key.** Test pages that use fake keys stay in temporary folders, outside the repository.

## Consequences

- A commit that contains a key stops before it goes into the history, if the hook is on.
- If a developer does not turn on the hook, the GitHub workflow finds the key after the push. But by then the key is public. The developer must make a new key on the Octopus API access page immediately. Removal of the key from the history is not sufficient.
- The patterns can find text that is not a secret. If this occurs, change the text or make the pattern more exact.
- The patterns cannot find all possible secrets. They find only Octopus keys and JWTs.

## Alternatives considered

- **A third-party scanner, such as gitleaks:** this finds more types of secrets. But it adds a dependency and a supply-chain risk to a project that has no dependencies (ADR-0001). The project can add it in the future.
- **Only GitHub secret scanning:** GitHub's scanner possibly does not identify Octopus keys.

# Instructions for Claude

## Writing style

Use the `plain-technical-english` skill (in `.claude/skills/`) for all text in this repository and on the website. This includes:

- the README and the architecture decision records in `docs/adr/`
- the text on the web pages (`index.html` and `compare.html`)
- the messages that the scripts show to users

Do not change technical names, code, commands, file names, tariff names or quotations.

## Commits

Do not add a Co-Authored-By trailer to commit messages.

## Security

- Send all requests to the Octopus API through `apiLimiter.fetch` in `limiter.js`. Do not call `fetch` directly. See `docs/adr/0010-rate-limits-for-api-requests.md`.
- Do not commit API keys or tokens, also not in tests. Keep test pages with fake keys outside the repository. Run `scripts/check-secrets.sh --all` before a push. See `docs/adr/0011-keep-secrets-out-of-the-repository.md`.

Read `docs/adr/0005-api-key-handling.md` and `docs/adr/0007-browser-security-controls.md` before you change code that uses the API key or browser storage.

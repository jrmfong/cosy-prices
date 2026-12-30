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

Read `docs/adr/0005-api-key-handling.md` and `docs/adr/0007-browser-security-controls.md` before you change code that uses the API key or browser storage.

#!/bin/sh
# Stops a commit or a push that contains something like an Octopus API key or a Kraken token.
# See docs/adr/0011-keep-secrets-out-of-the-repository.md.
#
# Use:
#   scripts/check-secrets.sh            Check the files that are staged for the next commit.
#   scripts/check-secrets.sh --all      Check all the files in the repository.

PATTERN='sk_live_[A-Za-z0-9]{16,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}'

if [ "$1" = "--all" ]; then
  FILES=$(git ls-files)
else
  FILES=$(git diff --cached --name-only --diff-filter=ACMR)
fi

[ -z "$FILES" ] && exit 0

FOUND=$(printf '%s\n' "$FILES" | while IFS= read -r f; do
  [ -f "$f" ] && grep -nIE "$PATTERN" "$f" /dev/null 2>/dev/null
done)

if [ -n "$FOUND" ]; then
  echo "ERROR: These lines look like an Octopus API key or a Kraken token:"
  # Show the file and line number only. Do not show the secret.
  printf '%s\n' "$FOUND" | cut -d: -f1,2
  echo "Remove the secret, then try again. If the key is real, make a new key on the Octopus API access page."
  exit 1
fi
exit 0

#!/usr/bin/env bash
set -euo pipefail

BUMP=${1:-patch}

# Guard: refuse to run on a dirty working tree
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: working tree has uncommitted changes. Commit or stash them first." >&2
  exit 1
fi

# Bump version in package.json + package-lock.json only (no git commit/tag yet)
npm version "$BUMP" --no-git-tag-version > /dev/null
NEW=$(node -p "require('./package.json').version")
echo "Releasing v$NEW"

# Collect commits since the last tag (or all commits if no tags exist)
LAST_TAG=$(git describe --tags --abbrev=0 2>/dev/null || echo "")
if [ -z "$LAST_TAG" ]; then
  CHANGES=$(git log --pretty=format:"- %s")
else
  CHANGES=$(git log "$LAST_TAG"..HEAD --pretty=format:"- %s")
fi

DATE=$(date +%Y-%m-%d)
ENTRY="## v$NEW ($DATE)

$CHANGES"

# Update CHANGES.md — create with header if absent, otherwise prepend new entry
if [ ! -f CHANGES.md ]; then
  printf '# Changelog\n\n%s\n' "$ENTRY" > CHANGES.md
else
  TMP=$(mktemp)
  # If the first line is the changelog header, insert after it; otherwise prepend
  if head -1 CHANGES.md | grep -q '^# '; then
    head -1 CHANGES.md > "$TMP"
    printf '\n%s\n' "$ENTRY" >> "$TMP"
    tail -n +2 CHANGES.md >> "$TMP"
  else
    printf '%s\n\n' "$ENTRY" | cat - CHANGES.md >> "$TMP"
  fi
  mv "$TMP" CHANGES.md
fi

# Build compiled output
npm run build

# Commit everything that belongs in the release
git add package.json package-lock.json CHANGES.md dist/
git commit -m "chore: release v$NEW"

# Tag, publish, push
git tag "v$NEW"
npm publish
git push && git push --tags

echo "Done — v$NEW published and pushed."

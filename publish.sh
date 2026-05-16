#!/usr/bin/env bash
set -euo pipefail

BUMP=${1:-patch}

# Guard: refuse to run on a dirty working tree
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: working tree has uncommitted changes. Commit or stash them first." >&2
  exit 1
fi

ORIGINAL_VERSION=$(node -p "require('./package.json').version")
COMMITTED=false
TAGGED=false

rollback() {
  echo "Error: rolling back release changes..." >&2
  if [ "$TAGGED" = true ]; then
    git tag -d "v$NEW" 2>/dev/null || true
  fi
  if [ "$COMMITTED" = true ]; then
    git reset --hard HEAD~1
  else
    npm version "$ORIGINAL_VERSION" --no-git-tag-version > /dev/null 2>&1 || true
    git checkout -- CHANGES.md 2>/dev/null || true
  fi
}
trap rollback ERR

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
COMMITTED=true

# Tag, publish, push
git tag "v$NEW"
TAGGED=true
npm publish
git push && git push --tags

echo "Done — v$NEW published and pushed."

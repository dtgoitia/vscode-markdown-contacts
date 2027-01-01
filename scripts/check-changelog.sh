#!/bin/sh
# Pre-push hook: on master, fails unless CHANGELOG.md is what `prepare_release`
# generates from the git history. Leaves the regenerated file in place.
set -eu

if [ "$(git rev-parse --abbrev-ref HEAD)" != "master" ]; then
  echo "Current branch is not master, skipping the changelog check"
  exit 0
fi

if ! command -v prepare_release >/dev/null 2>&1; then
  echo "error: prepare_release is not on PATH, can't check CHANGELOG.md" >&2
  exit 1
fi

before=$(mktemp)
trap 'rm -f "$before"' EXIT
cp CHANGELOG.md "$before"

prepare_release --update-changelog

diff -U5 "$before" CHANGELOG.md

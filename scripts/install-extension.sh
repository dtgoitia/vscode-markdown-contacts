#!/bin/sh
# Packages the extension as a .vsix and installs it into the local VS Code,
# replacing any copy already installed. Run it from the dev shell, which
# provides node; reload VS Code afterwards.
#
# It installs with code-insiders if it is on PATH, otherwise code;
# MARKDOWN_CONTACTS_CLI (a command name or a path) overrides the choice.
set -eu

cd "$(dirname "$0")/.."

if [ -n "${MARKDOWN_CONTACTS_CLI:-}" ]; then
  cli=$MARKDOWN_CONTACTS_CLI
elif command -v code-insiders >/dev/null 2>&1; then
  cli=code-insiders
elif command -v code >/dev/null 2>&1; then
  cli=code
else
  echo "error: no VS Code CLI found: put code-insiders or code on PATH, or set MARKDOWN_CONTACTS_CLI" >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
vsix="$tmp/markdown-contacts.vsix"

# --no-dependencies: esbuild already bundles them into dist/extension.cjs.
node_modules/.bin/vsce package --no-dependencies --out "$vsix"

"$cli" --install-extension "$vsix" --force

echo "Installed the extension with $cli. Reload VS Code to use it (Developer: Reload Window)."

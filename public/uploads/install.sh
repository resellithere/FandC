#!/usr/bin/env bash
set -euo pipefail

VERSION="0.6.0"
PKG="terminus-agent@${VERSION}"

echo "┌──      ──┐  TERMINUS v${VERSION} Installer (FandC)"
echo "│   ████   │  Security-First Autonomous Engineering CLI"
echo "└──      ──┘"
echo ""

if command -v bun >/dev/null 2>&1; then
  echo "→ Installing ${PKG} globally with Bun..."
  bun add -g "${PKG}"
elif command -v npm >/dev/null 2>&1; then
  echo "→ Installing ${PKG} globally with npm..."
  npm install -g "${PKG}"
else
  echo "✕ Error: Node.js (>=22.5) or Bun (>=1.2) is required."
  echo "  Install Node.js from https://nodejs.org or Bun from https://bun.sh"
  exit 1
fi

echo ""
echo "✓ Installed! Verify with:"
echo "  terminus --version"
echo "  terminus --doctor"

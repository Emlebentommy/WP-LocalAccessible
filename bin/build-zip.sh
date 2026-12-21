#!/usr/bin/env bash
# Builds an installable plugin ZIP (folder "wp-localaccessible") from the committed state.
# Files marked export-ignore in .gitattributes (tests, docs, tooling) are left out.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
version="$(sed -n 's/^[ *]*Version:[[:space:]]*//p' wp-localaccessible.php | head -n 1 | tr -d '[:space:]')"
out="build/wp-localaccessible-${version:-dev}.zip"
git archive --format=zip --prefix=wp-localaccessible/ -o "$out" HEAD
echo "Created $out"

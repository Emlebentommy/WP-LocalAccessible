#!/usr/bin/env bash
# Builds the installable plugin ZIP (folder "localaccessible") from the
# committed state and writes it to dist/localaccessible.zip, the file the
# README links to for download. Files marked export-ignore in .gitattributes
# (tests, docs, tooling, dist itself) are left out.
#
# Typical release flow: commit the code changes, run this script, then commit
# the updated dist/localaccessible.zip.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist
out="dist/localaccessible.zip"
git archive --format=zip --prefix=localaccessible/ -o "$out" HEAD
version="$(sed -n 's/^[ *]*Version:[[:space:]]*//p' localaccessible.php | head -n 1 | tr -d '[:space:]')"
echo "Created $out (version ${version:-unknown})"

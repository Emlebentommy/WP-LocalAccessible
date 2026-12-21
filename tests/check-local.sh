#!/usr/bin/env bash
# Static "100 % local" check for the shipped plugin files.
#
# Fails when a shipped PHP/JS/CSS/SVG/JSON file contains
#   - a URL to another host (http://, https:// or protocol-relative //host),
#   - a network API (fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource),
#   - cookie access (document.cookie, setcookie).
# Not scanned: languages/ (generated translations; they contain the plugin header
# strings such as the Plugin URI, which is never requested).
# Allowed: XML namespace identifiers (never requested) and the plugin header /
# license URLs in wp-localaccessible.php, plus comments that only document URLs.
set -euo pipefail
cd "$(dirname "$0")/.."

status=0
files=$(git ls-files -- '*.php' '*.js' '*.css' '*.svg' '*.json' | grep -v -E '^(tests|docs|bin|node_modules|languages)/' | grep -v -E '^package(-lock)?\.json$' || true)

url_hits=$(grep -H -n -i -E "https?://[a-z0-9.-]+|[\"'(]//[a-z0-9-]+(\.[a-z0-9-]+)+" $files \
	| grep -v -E "www\.w3\.org/(2000/svg|1999/xhtml|1999/xlink)" \
	| grep -v -E "^wp-localaccessible\.php:[0-9]+: \* (Plugin URI|License URI|Update URI):" \
	| grep -v -E ":[0-9]+:\s*(\*|//|#)" || true)
if [ -n "$url_hits" ]; then
	echo "External URLs found:"
	echo "$url_hits"
	status=1
fi

api_hits=$(grep -H -n -E "\b(fetch\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource|document\.cookie|setcookie\()" $files | grep -v -E ":[0-9]+:\s*(\*|//)" || true)
if [ -n "$api_hits" ]; then
	echo "Network or cookie APIs found:"
	echo "$api_hits"
	status=1
fi

if [ "$status" -eq 0 ]; then
	echo "OK: no external URLs, network APIs or cookies in shipped files."
fi
exit "$status"

#!/usr/bin/env bash
# Check a README's badges, images and relative links.
# Usage: check-readme.sh [README.md]
# Prints one line per item: OK or FAIL, with the reason. Exits 1 if anything fails.
set -uo pipefail

readme="${1:-README.md}"
if [[ ! -f "$readme" ]]; then
  echo "no such file: $readme" >&2
  exit 2
fi
dir="$(cd "$(dirname "$readme")" && pwd)"
fails=0
ok() { echo "OK    $1"; }
fail() { echo "FAIL  $1 ($2)"; fails=$((fails + 1)); }

# Image addresses from <img src>, <source srcset> and ![alt](url).
images="$(
  {
    grep -oE '(src|srcset)="https?://[^"]+"' "$readme" | sed -E 's/^(src|srcset)="//; s/"$//'
    grep -oE '!\[[^]]*\]\(https?://[^) ]+' "$readme" | sed -E 's/^!\[[^]]*\]\(//'
  } | sed 's/&amp;/\&/g' | awk '!seen[$0]++'
)"

while IFS= read -r url; do
  [[ -z "$url" ]] && continue
  if [[ "$url" == https://shieldcn.dev/* ]]; then
    # shieldcn returns HTTP 200 and a red image for a badge it cannot fill.
    # The .json form of the same address says what went wrong.
    json_url="$(printf '%s' "$url" | sed -E 's/\.(svg|png)(\?|#|$)/.json\2/')"
    body="$(curl -sS -L --max-time 20 "$json_url" 2>&1)" || { fail "$url" "request failed: $body"; continue; }
    if printf '%s' "$body" | grep -q '"error"'; then
      fail "$url" "shieldcn says: $(printf '%s' "$body" | head -c 200)"
    else
      ok "$url"
    fi
  else
    read -r code type < <(curl -sS -L -o /dev/null --max-time 20 -w '%{http_code} %{content_type}\n' "$url" 2>/dev/null || echo "000 none")
    if [[ "$code" == 200 && "$type" == image/* ]]; then ok "$url"; else fail "$url" "HTTP $code, $type"; fi
  fi
done <<< "$images"

# Relative links and images: markdown links and href/src attributes that are not web addresses.
relative="$(
  {
    grep -oE '\]\([^)# ][^) ]*' "$readme" | sed -E 's/^\]\(//'
    grep -oE '(href|src)="[^"#][^"]*"' "$readme" | sed -E 's/^(href|src)="//; s/"$//'
  } | grep -vE '^(https?:|mailto:|tel:|data:)' | sed -E 's/[#?].*$//' | awk 'NF && !seen[$0]++'
)"

while IFS= read -r path; do
  [[ -z "$path" ]] && continue
  if [[ "$path" == /* ]]; then
    target="$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null || echo "$dir")$path"
  else
    target="$dir/$path"
  fi
  if [[ -e "$target" ]]; then ok "$path"; else fail "$path" "no such file in the repo"; fi
done <<< "$relative"

if ((fails > 0)); then
  echo "$fails problem(s)"
  exit 1
fi
echo "all checks passed"

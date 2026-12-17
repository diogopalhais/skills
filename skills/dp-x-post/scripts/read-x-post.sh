#!/usr/bin/env bash
# Print X (Twitter) posts as plain text through https://x.txt.mn.
# Arguments: post links (x.com, twitter.com, mobile, fxtwitter, vxtwitter) or numeric post IDs.
# Add --json to print the raw post object instead.
set -uo pipefail

json=""
inputs=()
for arg in "$@"; do
  if [[ "$arg" == "--json" ]]; then
    json="?json"
  else
    inputs+=("$arg")
  fi
done

if [[ ${#inputs[@]} -eq 0 ]]; then
  echo "usage: read-x-post.sh [--json] <x.com link or post ID>..." >&2
  exit 2
fi

status=0
for input in "${inputs[@]}"; do
  if [[ "$input" =~ ^[0-9]+$ ]]; then
    id="$input"
  elif [[ "$input" =~ /status(es)?/([0-9]+) ]]; then
    id="${BASH_REMATCH[2]}"
  else
    echo "=== $input"
    echo "error: no post ID in this link (expected .../status/<id>)"
    status=1
    continue
  fi

  echo "=== $input"
  body=$(curl -sSL --max-time 20 -w '\n%{http_code}' "https://x.txt.mn/https://x.com/i/status/${id}${json}" 2>&1)
  code="${body##*$'\n'}"
  body="${body%$'\n'*}"
  echo "$body"
  if [[ "$code" != "200" ]]; then
    echo "error: x.txt.mn answered HTTP $code"
    status=1
  fi
  echo
done

exit "$status"

#!/usr/bin/env bash
# Check whether names are free on common registries and as domains.
# Usage: check-names.sh [--tlds com,dev,sh] name [name ...]
# Results: "free", "taken", or "?" when the check failed or was unclear.
# Domain results come from DNS and whois, so "free" means "probably free".

set -u

tlds="com,dev,sh,so,app,io"
names=()
while [ $# -gt 0 ]; do
  case "$1" in
    --tlds) tlds="${2:-$tlds}"; shift 2 ;;
    --tlds=*) tlds="${1#--tlds=}"; shift ;;
    -h|--help) sed -n 2,5p "$0"; exit 0 ;;
    *) names+=("$1"); shift ;;
  esac
done

if [ ${#names[@]} -eq 0 ]; then
  echo "Usage: check-names.sh [--tlds com,dev,sh] name [name ...]" >&2
  exit 1
fi

ua="name-check-script/1.0"

# Run a command with a time limit, without GNU timeout (macOS lacks it).
with_timeout() {
  local secs="$1"; shift
  perl -e 'alarm shift; exec @ARGV' "$secs" "$@"
}

# Map an HTTP status to free (404), taken (200) or unknown.
http_status() {
  local url="$1"
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 8 -A "$ua" "$url" 2>/dev/null)
  case "$code" in
    404) echo "free" ;;
    200) echo "taken" ;;
    *) echo "?" ;;
  esac
}

check_brew() {
  local formula cask
  formula=$(http_status "https://formulae.brew.sh/api/formula/$1.json")
  cask=$(http_status "https://formulae.brew.sh/api/cask/$1.json")
  if [ "$formula" = "taken" ] || [ "$cask" = "taken" ]; then echo "taken"
  elif [ "$formula" = "free" ] && [ "$cask" = "free" ]; then echo "free"
  else echo "?"; fi
}

check_github() {
  if command -v gh >/dev/null 2>&1; then
    local out
    if out=$(with_timeout 10 gh api "users/$1" 2>&1 >/dev/null); then echo "taken"
    elif printf '%s' "$out" | grep -q "404"; then echo "free"
    else echo "?"; fi
  else
    http_status "https://api.github.com/users/$1"
  fi
}

check_bin() {
  if command -v "$1" >/dev/null 2>&1; then echo "taken"; else echo "free"; fi
}

check_domain() {
  local domain="$1"
  if command -v dig >/dev/null 2>&1; then
    local ns
    ns=$(with_timeout 6 dig +short NS "$domain" 2>/dev/null)
    if [ -n "$ns" ]; then echo "taken"; return; fi
  fi
  # RDAP is the structured successor to whois: 404 means no registration.
  # rdap.org redirects to the registry. A 404 from rdap.org itself only means
  # it knows no RDAP server for the TLD, so it proves nothing.
  local result code url
  result=$(curl -s -L -o /dev/null -w '%{http_code} %{url_effective}' --max-time 10 -A "$ua" \
    "https://rdap.org/domain/$domain" 2>/dev/null)
  code="${result%% *}"
  url="${result#* }"
  case "$code" in
    200) echo "taken"; return ;;
    404) case "$url" in https://rdap.org/*) ;; *) echo "free"; return ;; esac ;;
  esac
  if command -v whois >/dev/null 2>&1; then
    local out
    out=$(with_timeout 10 whois "$domain" 2>/dev/null)
    # Without a referral, macOS whois prints only the IANA record for the TLD.
    # Ask IANA for the TLD's own whois server and query that instead.
    if printf '%s' "$out" | grep -q 'IANA WHOIS server'; then
      local server
      server=$(with_timeout 8 whois -h whois.iana.org "${domain##*.}" 2>/dev/null | awk '/^whois:/{print $2; exit}')
      if [ -n "$server" ]; then
        out=$(with_timeout 10 whois -h "$server" "$domain" 2>/dev/null)
      fi
    fi
    if printf '%s' "$out" | grep -q 'IANA WHOIS server' && ! printf '%s' "$out" | grep -qi "domain name: *$domain"; then
      echo "?"
    elif printf '%s' "$out" | grep -qiE 'no match for|not found|no data found|no entries found|status: *free|is available|no object found'; then
      echo "free"
    elif printf '%s' "$out" | grep -qiE 'creation date|created:|registrar:|registered on'; then
      echo "taken"
    else
      echo "?"
    fi
  else
    echo "?"
  fi
}

IFS=',' read -r -a tld_list <<< "$tlds"

header="name|npm|pypi|crates|brew|github|local bin"
for t in "${tld_list[@]}"; do header="$header|.$t"; done
{
echo "$header"

for raw in "${names[@]}"; do
  name=$(printf '%s' "$raw" | tr '[:upper:]' '[:lower:]')
  row="$name"
  row="$row|$(http_status "https://registry.npmjs.org/$name")"
  row="$row|$(http_status "https://pypi.org/pypi/$name/json")"
  row="$row|$(http_status "https://crates.io/api/v1/crates/$name")"
  row="$row|$(check_brew "$name")"
  row="$row|$(check_github "$name")"
  row="$row|$(check_bin "$name")"
  for t in "${tld_list[@]}"; do
    row="$row|$(check_domain "$name.$t")"
  done
  echo "$row"
done
} | column -t -s '|'

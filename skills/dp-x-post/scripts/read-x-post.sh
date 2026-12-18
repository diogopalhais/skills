#!/usr/bin/env bash
# Print X (Twitter) posts as plain text through https://x.txt.mn.
# Arguments: post links (x.com, twitter.com, mobile, fxtwitter, vxtwitter) or numeric post IDs.
#   --json          print the raw post object instead of plain text
#   --media <dir>   also download each post's images into <dir> (off by default)
set -uo pipefail

json=""
media_dir=""
inputs=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --json) json="?json"; shift ;;
    --media)
      if [[ $# -lt 2 ]]; then echo "error: --media needs a folder" >&2; exit 2; fi
      media_dir="$2"; shift 2 ;;
    *) inputs+=("$1"); shift ;;
  esac
done

if [[ ${#inputs[@]} -eq 0 ]]; then
  echo "usage: read-x-post.sh [--json] [--media <dir>] <x.com link or post ID>..." >&2
  exit 2
fi
if [[ -n "$media_dir" && -n "$json" ]]; then
  echo "error: use --media without --json" >&2
  exit 2
fi

# Download the images in a post's output. x.txt.mn has changed how it labels media
# ("[image] <url>", later "photo: <url>"), so this looks for X's image links anywhere in the
# output instead of a label. Only X's image host is accepted, so a link in the post text cannot
# make the script download anything else.
download_images() {
  local id="$1" text="$2" n=0 url ext file
  mkdir -p "$media_dir" || return 1
  while IFS= read -r url; do
    [[ "$url" =~ ^https://pbs\.twimg\.com/ ]] || continue
    n=$((n + 1))
    ext="${url##*.}"; ext="${ext%%\?*}"
    [[ "$ext" =~ ^(jpg|jpeg|png|webp|gif)$ ]] || ext="jpg"
    file="$media_dir/x-$id-$n.$ext"
    if curl -sSfL --max-time 20 -o "$file" "$url"; then
      echo "saved image: $file"
    else
      echo "error: could not download $url"
    fi
  done < <(printf '%s\n' "$text" | grep -oE 'https://pbs\.twimg\.com/media/[^[:space:]]+' | awk '!seen[$0]++')
  [[ $n -gt 0 ]] || echo "no images in this post"
}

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
  elif [[ -n "$media_dir" ]]; then
    download_images "$id" "$body" || status=1
  fi
  echo
done

exit "$status"

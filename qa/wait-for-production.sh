#!/usr/bin/env bash
# Poll only for a byte-identical deployment. A deadline failure remains a CI failure.
set -eu
base=https://briefready-team-lion.vercel.app
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
deadline=$((SECONDS+100))
while (( SECONDS < deadline )); do
  matched=1
  for path in dist/* docs/BriefReady_Round2.pdf docs/BriefReady_Round3.pdf; do
    [[ -f "$path" ]] || continue
    route=$(basename "$path")
    [[ "$route" != index.html ]] || route=""
    if ! curl --fail --silent --location --max-time 4 --proto '=https' --proto-redir '=https' "$base/$route" -o "$tmp/file" || ! cmp -s "$path" "$tmp/file"; then
      echo "Awaiting production bytes: $path"
      matched=0
      break
    fi
  done
  if (( matched )); then echo "Production matches checkout $(git rev-parse HEAD)"; exit 0; fi
  sleep 5
done
echo "::error::Production did not converge to the checked-out commit within the bounded wait"
exit 1

#!/usr/bin/env bash
#
# Puts one image tag of tadap live on this server. CI runs it over SSH on every
# merge to main (see docs/deploy.md); it also serves for a manual rollback:
#
#   ~/tadap/deploy.sh <tag>
#
# If CI left a fresh environment in .env.next, it replaces .env first. If the
# new tag cannot be pulled, nothing restarts. If it does not come up healthy,
# the tag that was serving before is brought back and the script fails.

set -euo pipefail
cd "$(dirname "$0")"

tag="${1:?usage: deploy.sh <image-tag>}"
wait_timeout=180

compose() { docker compose --project-name tadap "$@"; }

# The tag currently recorded in .env (written by use_tag, never quoted).
recorded_tag() { [[ -f .env ]] && sed -n 's/^IMAGE_TAG=//p' .env | tail -n1; }

# use_tag TAG records TAG in .env, so plain `docker compose` commands on the
# server keep pointing at what is live.
use_tag() {
  local tmp
  tmp=$(mktemp .env.XXXXXX)
  { grep -v '^IMAGE_TAG=' .env || true; printf 'IMAGE_TAG=%s\n' "$1"; } > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" .env
}

# prune KEEP... removes this app's images except the given tags: the live one
# and the one a rollback would need.
prune() {
  local image repo ref keep keep_it
  for image in $(compose config --images | grep -E '/(api|web):'); do
    repo="${image%:*}"
    for ref in $(docker image ls "$repo" --format '{{.Repository}}:{{.Tag}}'); do
      keep_it=false
      for keep in "$@"; do [[ "$ref" == "$repo:$keep" ]] && keep_it=true; done
      $keep_it || docker image rm "$ref" >/dev/null || true
    done
  done
}

previous=$(recorded_tag || true)
if [[ -f .env.next ]]; then
  mv .env.next .env
  chmod 600 .env
fi
use_tag "$tag"

echo "Pulling $tag..."
if ! compose pull --quiet api web; then
  echo "Could not pull $tag: nothing was restarted." >&2
  [[ -n "$previous" ]] && use_tag "$previous"
  exit 1
fi

echo "Starting $tag..."
if compose up --detach --no-build --remove-orphans --wait --wait-timeout "$wait_timeout"; then
  # The Caddyfile is bind-mounted: a changed file needs a reload, not a restart.
  compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || true
  prune "$tag" ${previous:+"$previous"}
  echo "Deployed $tag."
  exit 0
fi

echo "$tag did not come up healthy." >&2
compose ps >&2 || true
compose logs --tail 50 api web >&2 || true

if [[ -z "$previous" || "$previous" == "$tag" ]]; then
  echo "No earlier tag to roll back to." >&2
  exit 1
fi

echo "Rolling back to $previous..." >&2
use_tag "$previous"
if compose up --detach --no-build --remove-orphans --wait --wait-timeout "$wait_timeout"; then
  echo "Rolled back: $previous is serving again." >&2
else
  echo "Rollback to $previous failed too: check the server." >&2
fi
exit 1

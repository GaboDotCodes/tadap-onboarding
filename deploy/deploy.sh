#!/usr/bin/env bash
#
# Puts one image tag of tadap live on this server. CI runs it over SSH on every
# merge to main (see docs/deploy.md); it also serves for a manual rollback:
#
#   ~/tadap/deploy.sh <tag>
#
# CI first leaves the new configuration (docker-compose.yml, Caddyfile, .env)
# in incoming/. The configuration that is serving now is kept in .rollback/, so
# a failed deploy brings back the previous images *and* their configuration:
# if the new tag cannot be pulled, nothing restarts; if the stack does not come
# up healthy or Caddy rejects its config, the previous version is restored and
# the script fails.

set -euo pipefail
cd "$(dirname "$0")"

tag="${1:?usage: deploy.sh <image-tag>}"
wait_timeout=180
config_files=(docker-compose.yml Caddyfile .env)

compose() { docker compose --project-name tadap "$@"; }

start_stack() {
  compose up --detach --no-build --remove-orphans --wait --wait-timeout "$wait_timeout"
}

# The Caddyfile is bind-mounted, so a changed file needs a reload. Caddy keeps
# serving its old config when it rejects a new one, and the reload fails.
reload_caddy() {
  compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
}

# The tag recorded in .env (written by use_tag, never quoted).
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

# install_from DIR copies the configuration files found in DIR over the live
# ones. cp, not mv: it keeps the inode the Caddyfile bind mount points at.
install_from() {
  local file
  for file in "${config_files[@]}"; do
    if [[ -f "$1/$file" ]]; then cp "$1/$file" "$file"; fi
  done
  chmod 600 .env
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
rm -rf .rollback
if [[ -n "$previous" ]]; then
  mkdir .rollback
  for file in "${config_files[@]}"; do
    if [[ -f "$file" ]]; then cp -p "$file" .rollback/; fi
  done
fi
if [[ -d incoming ]]; then
  install_from incoming
  rm -rf incoming
fi
use_tag "$tag"

echo "Pulling $tag..."
if ! compose pull --quiet api web; then
  echo "Could not pull $tag: nothing was restarted." >&2
  if [[ -d .rollback ]]; then install_from .rollback; fi
  exit 1
fi

echo "Starting $tag..."
if start_stack && reload_caddy; then
  prune "$tag" ${previous:+"$previous"}
  echo "Deployed $tag."
  exit 0
fi

echo "$tag did not come up healthy, or Caddy rejected its config." >&2
compose ps >&2 || true
compose logs --tail 50 api web caddy >&2 || true

if [[ ! -d .rollback ]]; then
  echo "No earlier version to roll back to." >&2
  exit 1
fi

echo "Rolling back to $previous and its configuration..." >&2
install_from .rollback
if start_stack && reload_caddy; then
  echo "Rolled back: $previous is serving again." >&2
else
  echo "Rollback to $previous failed too: check the server." >&2
fi
exit 1

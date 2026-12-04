#!/usr/bin/env bash
#
# Prepares a fresh Ubuntu VPS to receive tadap deploys. Runs as root, from the
# setup wizard (deploy/setup-wizard.sh), and is safe to run again:
#
#   ssh root@<host> "bash -s -- '<deploy public key>'" < deploy/bootstrap-server.sh
#
# It installs Docker, creates the `deploy` user that CI logs in as, authorizes
# exactly the given public key for it (so a re-run rotates the key), and opens
# the HTTP/HTTPS ports.

set -euo pipefail

pubkey="${1:?usage: bootstrap-server.sh '<ssh public key>'}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Instalando Docker..."
  curl -fsSL https://get.docker.com | sh
fi

# Cap container logs so they cannot fill a small disk.
if [[ ! -f /etc/docker/daemon.json ]]; then
  printf '{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }\n' \
    > /etc/docker/daemon.json
  systemctl restart docker
fi

if ! id deploy >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash deploy
fi
# Membership in the docker group is root-equivalent on this host: the deploy
# key can do anything Docker can. That is the price of deploying without sudo.
usermod --append --groups docker deploy

install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
printf '%s\n' "$pubkey" > /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

install -d -m 700 -o deploy -g deploy /home/deploy/tadap

if command -v ufw >/dev/null 2>&1 && grep -q 'Status: active' <<< "$(ufw status)"; then
  ufw allow OpenSSH >/dev/null
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
fi

echo "Servidor listo: deploy@$(hostname) puede usar Docker."

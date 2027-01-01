#!/system/bin/sh
set -eu
cd "$HOME/homefinance"
test -s .hf-key
export HF_KEY="$(cat .hf-key)"
../../bin/caddy start --config Caddyfile --adapter caddyfile --pidfile api.pid >api.log 2>&1

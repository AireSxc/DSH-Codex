#!/bin/sh
set -eu
cd "$(dirname "$0")"
for node in "${DSH_HOME:-$HOME/.dsh}/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node" "/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin/node" "$(command -v node || true)"; do
  if [ -x "$node" ]; then exec "$node" setup.cjs "$@"; fi
done
echo 'Please start DSH Desktop once or install Node.js 22.'
exit 1

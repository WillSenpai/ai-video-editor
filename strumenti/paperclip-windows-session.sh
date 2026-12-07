#!/bin/bash
set -euo pipefail
# Also restart an explicitly stopped service when a keeper already exists.
systemctl --user start paperclipai.service
# Keep WSL running while the user uses Paperclip. One keeper per user.
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/paperclip-windows-session.lock"
flock -n 9 || exit 0
exec sleep infinity

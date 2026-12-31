#!/bin/zsh
set -euo pipefail
set +x
[[ -t 0 ]] || { print -u2 'Run this launcher in your local Terminal.'; exit 1; }
read -rs 'explorer_db_password?Mật khẩu Postgres của Supabase demo (ẩn): '
print
read -rs 'explorer_passphrase?Tạo mật khẩu riêng cho Explorer, ít nhất 16 ký tự (ẩn): '
print
if [[ -z "$explorer_db_password" || ${#explorer_passphrase} -lt 16 || ${#explorer_passphrase} -gt 256 || "$explorer_passphrase" == "$explorer_db_password" ]]; then
  print -u2 'Dùng mật khẩu Explorer riêng, dài từ 16 đến 256 ký tự.'
  exit 1
fi
printf '%s\n%s\n' "$explorer_db_password" "$explorer_passphrase" | node "${0:A:h}/server.mjs"

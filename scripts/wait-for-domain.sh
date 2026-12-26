#!/usr/bin/env bash
# Watch one URL and print one plain WORKING / NOT WORKING line each interval.
# Sends one desktop notification when the site starts working.
#
# Usage: scripts/wait-for-domain.sh [--url URL] [--every SECONDS] [--max MINUTES]
#                                   [--plain] [--dry-run]
# Exit: 0 working, 1 gave up after --max minutes, 2 bad arguments.
set -euo pipefail

url="https://blood.kevin-mok.com"
every=5
max_minutes=120
dry_run=0
plain=0

usage() { awk 'NR>1 && /^#/ {sub(/^# ?/, ""); print; next} NR>1 {exit}' "$0"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --url) url="${2:?--url needs a value}"; shift 2 ;;
    --every) every="${2:?--every needs a value}"; shift 2 ;;
    --max) max_minutes="${2:?--max needs a value}"; shift 2 ;;
    --plain) plain=1; shift ;;
    --dry-run) dry_run=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "error: unknown argument '$1'" >&2; echo "run with --help for usage" >&2; exit 2 ;;
  esac
done

# Color only on a real terminal, never under NO_COLOR or --plain.
color=0
if (( ! plain )) && [[ -z "${NO_COLOR:-}" ]] && [[ -t 1 ]]; then color=1; fi

paint() { # paint ESCAPE-CODE TEXT
  if (( color )); then printf '\033[%sm%s\033[0m' "$1" "$2"; else printf '%s' "$2"; fi
}

host=${url#*://}
host=${host%%/*}
deadline=$(( $(date +%s) + max_minutes * 60 ))
start=$(( $(date +%s) ))

tries() { (( $1 == 1 )) && printf '1 try' || printf '%s tries' "$1"; }

elapsed_label() { # seconds -> 4h27m / 12m / 40s
  local s=$1
  if (( s >= 3600 )); then printf '%dh%02dm' $(( s / 3600 )) $(( (s % 3600) / 60 ))
  elif (( s >= 60 )); then printf '%dm%02ds' $(( s / 60 )) $(( s % 60 ))
  else printf '%ds' "$s"; fi
}

if (( plain )); then
  printf 'WAIT  %s\n' "$host"
  printf '      every %ss, up to %s min, Ctrl-C to stop\n\n' "$every" "$max_minutes"
else
  printf '🩸 watching  %s\n' "$(paint 1 "$host")"
  printf '   every %ss   up to %s min   Ctrl-C to stop\n\n' "$every" "$max_minutes"
fi

notify() {
  if (( dry_run )); then return 0; fi
  if command -v notify-send >/dev/null 2>&1; then
    notify-send -u normal "$1" "$2" || true
  else
    printf '%s: %s\n' "$1" "$2" >&2
  fi
}

attempt=0
while :; do
  attempt=$(( attempt + 1 ))
  code=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$url" 2>/dev/null) && rc=0 || rc=$?

  reason=""
  ok=0
  if (( rc == 0 )) && [[ "$code" =~ ^2 ]]; then
    ok=1
  else
    case "$rc" in
      6) reason="cannot resolve DNS (HTTP 000)" ;;
      7) reason="cannot connect (HTTP 000)" ;;
      28) reason="timed out after 10s" ;;
      35|51|60) reason="certificate or TLS error" ;;
      *) reason="HTTP ${code:-000}" ;;
    esac
  fi

  stamp=$(date +%H:%M:%S)
  elapsed=$(elapsed_label $(( $(date +%s) - start )))
  reason=$(printf '%-29.29s' "$reason")
  if (( plain )); then
    status=$(printf '%-12s' "$( (( ok )) && echo OK || echo DOWN )")
    printf '%s  #%-4s %s %s  +%s\n' "$stamp" "$attempt" "$status" "$reason" "$elapsed"
  else
    if (( ok )); then
      printf '%s  #%-4s %s %s  +%s\n' "$stamp" "$attempt" "$(paint 32 "$(printf '%-13s' '✓ WORKING')")" "$reason" "$elapsed"
    else
      printf '%s  #%-4s %s %s  +%s\n' "$stamp" "$attempt" "$(paint 31 "$(printf '%-13s' '✗ NOT WORKING')")" "${reason}" "$elapsed"
    fi
  fi

  if (( ok )); then
    report=$(printf 'working after %s (%s)' "$(elapsed_label $(( $(date +%s) - start )))" "$(tries "$attempt")")
    if (( dry_run )); then
      printf '\ndry run: would notify "Site is working"\n'
    else
      printf '\n'
      printf '%s  %s\n' "$(paint 32 '🎉')" "$report"
      notify "Site is working" "$url answered ${code} at $stamp"
    fi
    exit 0
  fi

  if (( $(date +%s) >= deadline )); then
    report=$(printf 'still not working after %s (%s)' "$(elapsed_label $(( $(date +%s) - start )))" "$(tries "$attempt")")
    if (( dry_run )); then
      printf '\ndry run: would notify "Site still not working"\n'
    else
      printf '\n'
      printf '%s  %s\n' "$(paint 33 '💤')" "$report"
      notify "Site still not working" "$url did not answer after $max_minutes min"
    fi
    exit 1
  fi
  sleep "$every"
done

#!/usr/bin/env bash
# Side-by-side images for OPTIONS.md: every key screen, current design beside options A, B and C,
# iPhone SE on the top row and Pro Max below. Dev-only (ImageMagick).
#   bash review/options/compare.sh  ->  review/options/compare/NN-name.jpg
set -euo pipefail
cd "$(dirname "$0")/shots"
OUT=../compare; mkdir -p "$OUT"; T=$(mktemp -d)
row() { # $1 phone, $2 shot, $3 width
  local args=()
  for d in current a b c; do
    local f="$d/$1-$2.jpg"; [ -f "$f" ] || continue
    local label; case $d in current) label="Current";; a) label="A · Club Room";; b) label="B · Park Table";; c) label="C · Poster";; esac
    args+=(-label "$label  ($1)" "$f")
  done
  montage "${args[@]}" -tile 4x1 -geometry "$3"x+10+8 -pointsize 15 -fill '#e8e4da' -background '#111' "$T/$1.jpg"
}
for f in current/se-*.jpg; do
  s=$(basename "$f" .jpg); s=${s#se-}
  row se "$s" 320
  if [ -f "current/promax-$s.jpg" ]; then row promax "$s" 320; convert "$T/se.jpg" "$T/promax.jpg" -background '#111' -append -quality 78 "$OUT/$s.jpg"
  else convert "$T/se.jpg" -quality 78 "$OUT/$s.jpg"; fi
  echo "$OUT/$s.jpg"
done
# One strip per design: its key screens on the SE, for comparing at a glance
for d in current a b c; do
  montage $(for n in 01-home-first-launch 03-choose-opponent 04-story-ladder 05-story-moment 07-two-players 08-puzzles-home 10-game-3d 11-game-2d 14-result-card 15-review-key-moment 17-records 20-large-text-opponent; do echo "$d/se-$n.jpg"; done) \
    -tile 12x1 -geometry 250x+5+5 -background '#111' -quality 78 "$OUT/strip-$d.jpg"
  echo "$OUT/strip-$d.jpg"
done
rm -rf "$T"

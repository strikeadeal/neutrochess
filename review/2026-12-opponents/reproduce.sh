#!/bin/sh
# Every number in RESULTS.txt, from the repository root:  sh review/2026-12-opponents/reproduce.sh <empty data dir>
# Needs curl, zstd, Debian's Stockfish 16 (/usr/games/stockfish) and, for Maia-2, Python 3.12 with maia2 0.11.0 and
# torch 2.8.0 (MAIA=<python>; left out without it). About three hours on four cores. SUMMARY=1 only prints, from data already there.
set -e
D=$1; T="node tools/opponent-review.mjs"; export NODES=30000
mkdir -p $D/scored $D/same $D/maia $D/try
BOTS="pip rosa marco priya tomasz femi margit joon aiko ines ofori emil"
BANDS="400-599 600-799 800-999 1000-1199 1200-1399 1400-1599 1650-1849 1900-2099 2150-2349"
band() { case $1 in pip|rosa) echo 400-599;; marco) echo 600-799;; priya) echo 800-999;; tomasz) echo 1000-1199;; femi|margit) echo 1200-1399;; joon|aiko) echo 1400-1599;; ines) echo 1650-1849;; ofori) echo 1900-2099;; emil) echo 2150-2349;; esac; }
label() { case $1 in pip|rosa) echo 500;; marco) echo 700;; priya) echo 900;; tomasz) echo 1100;; femi|margit) echo 1300;; joon|aiko) echo 1500;; ines) echo 1750;; ofori) echo 2000;; emil) echo 2250;; esac; }

if [ -z "$SUMMARY" ]; then
# People: the first 400 MiB of Lichess's January 2025 rated games (CC0). SHA-256 1e303aa9cf67aed5306823807750384afc5f726036dcdabad9f014bbb1e8b7f7
curl -fL -r 0-419430399 https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst -o $D/games.zst
zstd -dc $D/games.zst > $D/games.pgn 2>/dev/null || true # the last frame is cut short
$T humans $D/games.pgn 400 $BANDS > $D/humans.jsonl
for h in $BANDS; do grep "^{\"set\":\"$h\"" $D/humans.jsonl > $D/$h.jsonl; done

# The opponents against themselves (400 games; Emil 230, stopped early; Neutro 4), and in people's positions
for b in $BOTS neutro; do $T bots $b $(case $b in emil) echo 230;; neutro) echo 4;; *) echo 400;; esac) > $D/$b.jsonl; done
for b in $BOTS; do $T same $b $D/$(band $b).jsonl > $D/same/$b.jsonl; done

# The referee
for h in $BANDS; do head -$(case $h in 400*|800*) echo 100;; *) echo 60;; esac) $D/$h.jsonl > $D/x; $T score $D/x > $D/scored/$h.jsonl; done
for b in $BOTS; do
  head -$(case $b in ines|ofori|emil) echo 30;; *) echo 40;; esac) $D/$b.jsonl > $D/x; $T score $D/x > $D/scored/$b.jsonl
  $T same $b $D/scored/$(band $b).jsonl > $D/x; $T score $D/x > $D/scored/$b-in-$(band $b).jsonl
done
for x in "marco 800-999" "tomasz 1400-1599" "tomasz 1650-1849" "aiko 1900-2099"; do set -- $x
  $T same $1 $D/scored/$2.jsonl > $D/x; $T score $D/x > $D/scored/$1-in-$2.jsonl; done

# Other settings, for the causes. The clamp and the head start for taking back need a scratch copy of src/engine.js (METHOD.md).
head -150 $D/800-999.jsonl > $D/x
TUNE='{"4":{"blunder":0}}' $T same priya $D/x > $D/try/priya-no-tunnel-vision.jsonl
TUNE='{"4":{"temp":40}}' $T same priya $D/x > $D/try/priya-temp-40.jsonl
TUNE='{"4":{"temp":40,"blunder":0}}' $T same priya $D/x > $D/try/priya-both.jsonl
NOSTYLE=1 $T bots femi 200 > $D/try/femi-no-style.jsonl

fi
echo "## Against themselves, and people"; $T features $D/humans.jsonl; for b in $BOTS neutro; do $T features $D/$b.jsonl; done
echo; echo "## The first 30 moves only"; for b in $BOTS; do MAXPLY=60 $T features $D/$b.jsonl | grep "###\|moves back"; done; MAXPLY=60 $T features $D/humans.jsonl | grep "###\|moves back"
echo; echo "## In people's positions"; for b in $BOTS; do $T features $D/same/$b.jsonl | grep -v "moves back"; done
echo; echo "## Priya with other settings, in 150 of those games"; for f in $D/try/priya*; do echo; echo "$f" | sed 's/.*\//-- /'; $T features $f | grep "takes back\|mate in one\|pieces lost" | head -3; done
echo; echo "## The referee"; $T judge $D/scored/*.jsonl
echo; echo "## The range the report would show"; $T report $D/scored/[a-z]*[a-z].jsonl $D/scored/[0-9]*.jsonl
echo; echo "## Telling them apart"; for p in "femi margit" "femi tomasz" "aiko joon" "rosa marco"; do set -- $p; for b in $1 $2; do head -200 $D/$b.jsonl > $D/x-$b; done; echo "$1 and $2"; $T tell $D/x-$1 $D/x-$2; done
echo "femi with and without the lean"; $T tell $D/x-femi $D/try/femi-no-style.jsonl | head -1; echo "people 800-999 and 1650-1849"; $T tell $D/800-999.jsonl $D/1650-1849.jsonl
echo; echo "## First five plies"; for b in $BOTS; do $T openings $D/$b.jsonl; done
echo; echo "## Time to reply"; $T time review/2026-12-opponents/by-hand.jsonl; for h in $BANDS; do head -100 $D/$h.jsonl > $D/x; $T time $D/x; done
[ -n "$MAIA" ] || exit 0
echo; echo "## Maia-2"; for b in $BOTS; do head -80 $D/same/$b.jsonl > $D/x; $MAIA -I review/2026-12-opponents/maia.py $D/weights $D/x $(label $b) 2>&1 >/dev/null | grep "Maia's"; done
for b in priya joon ofori; do head -150 $D/$b.jsonl | node -e 'require("fs").readFileSync(0,"utf8").trim().split("\n").forEach((l)=>{const g=JSON.parse(l);g.moves=g.moves.slice(0,40);console.log(JSON.stringify(g))})' > $D/x; PLY=2 $MAIA -I review/2026-12-opponents/maia.py $D/weights $D/x $(label $b) 2>&1 >/dev/null | grep "repertoire\|later"; done

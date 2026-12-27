#!/bin/sh
# The measurements for ranks 2 and 7 (2/FIXES.txt, 7/FIXES.txt), from the repository root:
#   MAIA=<python> MAIA1=<maia1 dir> MAIA2=<weights dir> SEED=78 sh review/2026-12-opponents/fixes/measure.sh <data dir> <main's commit>
# <data dir> holds people's games as <band>.jsonl, from ../reproduce.sh. MAIA, MAIA1 and MAIA2 as in ../../2026-12-strength/METHOD.md.
# Up to four programs at once, about an hour and a half. ONLY="priya aiko" limits it.
# SUMMARY=1 only prints: unpack 2/results.tar.xz into <data dir> first. Its folder main/ holds the same from main's build.
D=$(cd "$1" && pwd); MAIN=${2:-2f11dd6}; F=review/2026-12-opponents; T="node tools/opponent-review.mjs"; S="node tools/strength.mjs"
export SEED=${SEED:-79} NODES=30000 AT=1 D F T S
mkdir -p $D/m $D/same $D/maia $D/scored $D/bots
WHO=${ONLY:-pip rosa marco priya tomasz femi margit joon aiko ines ofori emil}
band() { case $1 in pip|rosa) echo 400-599;; marco) echo 600-799;; priya) echo 800-999;; tomasz) echo 1000-1199;; femi|margit) echo 1200-1399;; joon|aiko) echo 1400-1599;; ines) echo 1650-1849;; ofori) echo 1900-2099;; emil) echo 2150-2349;; esac; }
label() { case $1 in pip|rosa) echo 500;; marco) echo 700;; priya) echo 900;; tomasz) echo 1100;; femi|margit) echo 1300;; joon|aiko) echo 1500;; ines) echo 1750;; ofori) echo 2000;; emil) echo 2250;; esac; }
run() { xargs -P4 -d '\n' -I{} sh -c '{}'; }
m() { [ -s "$D/m/$1~$2.jsonl" ] || echo "$S match $1 $2 $3 > $D/m/$1~$2.jsonl"; }
if [ -z "$SUMMARY" ]; then
{
  for o in $WHO; do case $o in
    priya|tomasz|femi|margit|joon|aiko) for k in 1 5 9; do m $o maia$k 400; done;;
    pip|rosa|marco) m $o $o@$MAIN 400; m $o person:1000 400; m $o maia1 400;;
    *) m $o $o@$MAIN 400;; esac; done
  m tomasz priya 400; m femi tomasz 400; m margit femi 400; m joon margit 400; m aiko joon 400
  m rosa pip 200; m marco rosa 200; m priya marco 200; m ines aiko 200; m ofori ines 200; m emil ofori 200
} | run
for o in $WHO; do b=$(band $o); head -80 $D/$b.jsonl > $D/80-$b.jsonl; head -60 $D/$b.jsonl > $D/60-$b.jsonl; done
for o in $WHO; do echo "SEED=1 $T same $o $D/80-$(band $o).jsonl > $D/same/$o.jsonl"; echo "$T bots $o 100 > $D/bots/$o.jsonl"; done | run
for o in $WHO; do echo "head -60 $D/same/$o.jsonl > $D/same/60-$o; $T score $D/same/60-$o > $D/scored/$o.jsonl"; done | run
for o in $WHO; do $MAIA -I $F/maia.py $MAIA2 $D/same/$o.jsonl $(label $o) 2>&1 >/dev/null | grep "Maia's" > $D/maia/$o.txt; done
fi
h() { echo; echo "## $1"; }
h "Against main's own ($MAIN), then people-like players"; for f in $D/m/*@*.jsonl $D/m/*person*.jsonl $D/m/*maia*.jsonl; do $S scores $f; done
h "Ratings from every game against maia1, maia5 and maia9 (Lichess rapid)"; $S rate $D/m/*~maia?.jsonl | grep "^priya\|^tomasz\|^femi\|^margit\|^joon\|^aiko"
h "The steps"; for x in rosa~pip marco~rosa priya~marco tomasz~priya femi~tomasz margit~femi joon~margit aiko~joon ines~aiko ofori~ines emil~ofori; do $S scores $D/m/$x.jsonl; done
h "Out of nowhere, by Maia-2, in people's positions"; cat $D/maia/*.txt
h "What the board shows, in the same positions, the opponent and then the people"; for o in $WHO; do $T features $D/same/$o.jsonl | grep -v "moves back\|pressure\|^$"; done
h "Mistakes and average loss, the opponent and then the people, 60 games"; for o in $WHO; do $T judge $D/scored/$o.jsonl | grep "^###\|average loss [0-9.]* points"; $S errors $D/scored/$o.jsonl; done
h "Against themselves, 100 games"; for o in $WHO; do $T features $D/bots/$o.jsonl | grep "moves back\|^###\|pieces lost"; done; node $F/fixes/finish.mjs $D/bots/*.jsonl

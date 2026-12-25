#!/bin/sh
# Every number in FIXES.txt, from the repository root, printed from the results kept here and the review's:
#   sh review/2026-12-strength/fixes/reproduce.sh <empty dir>
# The results came from this build, with MAIA, MAIA1 and MAIA2 set as in ../reproduce.sh, NODES=30000 and SEED=7:
#   node tools/strength.mjs match tomasz maia1 1000        and maia5, maia9; femi maia1 1000; the rest of femi, margit and joon 600
#   node tools/strength.mjs match tomasz priya 600         and femi tomasz, margit femi, joon margit, aiko joon; tomasz person:1300 400
#   node tools/strength.mjs same <player> <people> | ...   120 games of each band, then opponent-review.mjs score, as in ../reproduce.sh
#   node tools/strength.mjs patterns <player> <games>      into calibrate.mjs patterns with the January 2025 PGN (its first 450 MiB), BANDS=1200-1400,1400-1600,1600-1800,1800-2000
#   node tools/strength.mjs mix <player> <games>           the matches against maia1 (Tomasz) and maia5
set -e
D=$(mkdir -p "$1" && cd "$1" && pwd); H=review/2026-12-strength; T="node tools/strength.mjs"
tar -xJf $H/fixes/results.tar.xz -C $D; mkdir -p $D/was; tar -xJf $H/matches.tar.xz -C $D/was; tar -xJf $H/scored.tar.xz -C $D/was
h() { echo; echo "## $1"; }
echo "# The strength review's fixes, ranks 1 and 2, measured on 24 December 2026 (reproduce.sh)"
h "Ratings from the new games alone, against maia1, maia5 and maia9 (Lichess rapid)"
for o in tomasz femi margit joon; do $T rate $D/m/A.$o~*.jsonl | grep "^$o"; done
h "With the review's 400 games at the same settings"
for o in tomasz femi margit joon; do $T rate $D/m/A.$o~*.jsonl $D/was/t/new-$o.maia*.jsonl | grep "^$o"; done
h "The steps, 600 new games and the review's 400 together"
for x in tomasz.priya femi.tomasz margit.femi joon.margit aiko.joon; do cat $D/m/L.${x%.*}~${x#*.}.jsonl $D/was/t/new-$x.jsonl > $D/x; $T scores $D/x; done
h "A simulated person (person:1300, measured at 1350) against Tomasz, the person's opponent first"; $T scores $D/m/C.*.jsonl
h "Mistakes beside people's, in the same positions"
for f in $D/s/*.jsonl; do $T errors $f; done
h "The rating where people lose as much as Tomasz does (his four bands, set by the three networks)"
$T equal $D/was/s/maia[159].*.jsonl $D/s/tomasz.*.jsonl | grep "^tomasz"
h "What the mistakes are, the opponent's and then the people's"
for f in tomasz.1200-1399 tomasz.1400-1599 femi.1400-1599 margit.1650-1849 joon.1900-2099; do $T kinds $D/s/$f.jsonl; done
h "What a person sees first, the opponent and then the people"
for f in tomasz.1200-1399 tomasz.1400-1599 femi.1400-1599 margit.1650-1849 joon.1900-2099; do node tools/opponent-review.mjs features $D/s/$f.jsonl | grep "^###\|takes back\|mate in one"; done
h "One-move losses in the matches, beside people's games (calibrate.mjs patterns, as run)"; cat $D/patterns.txt
h "How the replies are timed: 60 games each (strength.mjs mix, as run)"; cat $D/mix.txt
h "The labels: Lichess rapid converted to Chess.com rapid (chesscom.mjs)"; node $H/fixes/chesscom.mjs

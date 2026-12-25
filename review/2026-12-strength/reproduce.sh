#!/bin/sh
# Every number in RESULTS.txt, from the repository root:
#   sh review/2026-12-strength/reproduce.sh <dir>        only prints, from the results kept here (a few minutes, needs Node and xz)
#   FULL=1 sh review/2026-12-strength/reproduce.sh <empty dir>   plays and judges everything again (about six hours on four cores)
# FULL needs the reviewed build, whose opponents are the ones without a revision here (git checkout 9e25599),
# the whole git history (git fetch --unshallow), curl, zstd, Debian's stockfish 16 and ethereal-chess 12, a C compiler,
# and MAIA=<python 3.12 with maia2 0.11.0, torch 2.8.0, onnxruntime 1.32.0 and chess 1.11.2>. Games are drawn at random with
# several at once, so a rerun lands inside the intervals, not on the same digits.
set -e
D=$(mkdir -p "$1" && cd "$1" && pwd); H=review/2026-12-strength; T="node tools/strength.mjs"; O="node tools/opponent-review.mjs"
export NODES=30000 MAIA1=$D/maia1 MAIA2=$D/weights
mkdir -p $D/m $D/t $D/s $D/e $D/x
BANDS="400-599 600-799 800-999 1000-1199 1200-1399 1400-1599 1650-1849 1900-2099 2150-2349"
NEW='{"5":{"depth":2,"top":5,"temp":120,"blunder":0.1},"5a":{"blunder":0.09},"5b":{"blunder":0.05,"recapture":true},"5c":{"top":4}}'
name() { echo "$1~$2" | tr : _; }
play() { $T match $2 $3 $4 > $D/m/$1.$(name $2 $3).jsonl; }           # <set> <a> <b> <games>
try() { TUNE="$4" $T match $5 $2 $3 > $D/t/$1.$(echo $2 | tr : _).jsonl; } # <name> <against> <games> <settings> <player>
judge() { head -$3 $D/s/people.$2.jsonl > $D/x/in; SEED=$4 $T same $1 $D/x/in > $D/x/out; $O score $D/x/out > $D/s/$5$1.$2.s$4.jsonl; } # <player> <band> <games> <seed> [prefix]

if [ -z "$FULL" ]; then for f in matches scored; do tar -xJf $H/$f.tar.xz -C $D; done; else

# People, and the real games of the three Lichess accounts: the first 400 MiB of January 2025's rated games (CC0).
# SHA-256 1e303aa9cf67aed5306823807750384afc5f726036dcdabad9f014bbb1e8b7f7
curl -fL -r 0-419430399 https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst -o $D/games.zst
zstd -dc $D/games.zst > $D/games.pgn 2>/dev/null || true # the last frame is cut short
$O humans $D/games.pgn 400 $BANDS > $D/humans.jsonl
# The Maia networks as ONNX, and Maia-2's rapid weights (maia2 fetches them on first use)
for w in 1100 1500 1900; do curl -fL --create-dirs https://huggingface.co/cstr/maia-chess-onnx-opset15/resolve/main/maia-$w.onnx -o $D/maia1/maia-$w.onnx; done
awk 'BEGIN{RS="";ORS="\n\n"} /^\[Event/{h=$0; next} h ~ /"maia[159]"/{print h; print $0}' $D/games.pgn > $D/maia-games.pgn
$MAIA -I $H/maia-check.py $D/maia-games.pgn $MAIA1 $MAIA2 > $D/maia-check.txt

# A: every opponent against the three accounts' networks, now and before #108. Tomasz on every build that changed him.
for m in maia1 maia5 maia9; do
  for r in "" @babd7f6; do
    play A tomasz$r $m 1000
    for o in priya femi aiko; do play A $o$r $m 500; done
    for o in margit joon ines ofori emil; do play A $o$r $m 400; done
  done
  play A tomasz@c0c7023 $m 400; play A coach:tomasz $m 400; AT=1 play A tomasz@101ea79 $m 200
done
for o in pip rosa marco; do play C $o maia1 200; done
# C: against simulated people, whose own strength comes from the same three networks
for p in 1000 1300 1500 1700; do
  for m in maia1 maia5 maia9; do play C person:$p $m 400; done
  for r in "" @babd7f6; do for o in tomasz priya femi aiko; do case $o$p$r in priya1[57]00@babd7f6|priya1700|femi1[57]00@babd7f6|aiko1[57]00@babd7f6) ;; *) play C $o$r person:$p 400;; esac; done; done
done
for r in "" @babd7f6; do for o in pip rosa marco; do play C $o$r person:1000 400; done; done
play C person:1300 person:1000 400; play C person:1500 person:1300 400; play C person:1700 person:1500 400
# The ladder, step by step, and Stockfish's own rating scale (the first Tomasz too: §12's anchor)
set -- pip rosa marco priya tomasz femi margit joon aiko ines ofori emil
while [ $# -gt 1 ]; do play L $2 $1 1000; shift; done
for u in 1320 1500 1700; do for o in tomasz aiko ines maia1 maia5 maia9; do play U $o uci:$u 400; done; done
AT=1 play U tomasz@101ea79 uci:1320 200
# Other settings for brief 2
for x in 't130 {"5":{"temp":130}}' 't170 {"5":{"temp":170}}' 'b12 {"5":{"blunder":0.12}}' 'b20 {"5":{"blunder":0.2}}' 'd2 {"5":{"depth":2}}' 'd2t120 {"5":{"depth":2,"temp":120}}' 'd2t150 {"5":{"depth":2,"temp":150}}'; do try ${x%% *} maia1 300 "${x#* }" tomasz; done
for x in "tomasz maia1" "tomasz maia5" "tomasz maia9" "femi maia1" "femi maia5" "femi maia9" "margit maia1" "margit maia5" "margit maia9" "joon maia5" "joon maia9" \
  "tomasz person:1300" "tomasz priya" "femi tomasz" "margit femi" "joon margit" "aiko joon"; do set -- $x; try new-$1 $2 400 "$NEW" $1; done

FIRST='{"5":{"depth":2,"top":5,"temp":130,"blunder":0.11},"5b":{"blunder":0.03,"recapture":true}}' # the set tried before it
for x in "tomasz maia1" "tomasz maia5" "margit maia1" "margit maia5" "margit maia9"; do set -- $x; try first-$1 $2 400 "$FIRST" $1; done

# B: the same positions as people, judged
for h in $BANDS; do grep "^{\"set\":\"$h\"" $D/humans.jsonl | head -120 > $D/x/p; $O score $D/x/p > $D/s/people.$h.jsonl; done
for s in 1 2 3 4; do for r in "" @babd7f6; do judge tomasz$r 1000-1199 120 $s; done; done
for s in 1 2; do for r in "" @babd7f6; do judge priya$r 800-999 120 $s; judge femi$r 1200-1399 120 $s; judge aiko$r 1400-1599 120 $s; done; done
for h in 600-799 800-999 1000-1199 1200-1399 1400-1599 1650-1849 1900-2099 2150-2349; do
  for p in tomasz maia1 maia5 maia9; do [ $p$h = tomasz1000-1199 ] || judge $p $h 120 1; done; done
for h in 800-999 1200-1399 1400-1599 1650-1849 1900-2099; do judge tomasz@babd7f6 $h 120 1; done
for h in 400-599 600-799 1000-1199 1200-1399 1400-1599; do judge priya $h 80 1; done
for h in 400-599 600-799 800-999 1000-1199 1200-1399 1400-1599; do judge marco $h 80 1; done
for h in 400-599 600-799 800-999 1000-1199; do judge pip $h 80 1; judge rosa $h 80 1; done
for h in 1000-1199 1200-1399 1400-1599 1650-1849 1900-2099 2150-2349; do for p in femi margit joon aiko ines ofori emil; do
  case $p$h in femi1200*|aiko1400*|[!f]*1000*|[ioe]*1200*) ;; *) judge $p $h 80 1;; esac; done; done
for h in 800-999 1000-1199 1200-1399 1400-1599 1650-1849; do TUNE="$NEW" judge tomasz $h 120 1 new-; done
TUNE="$NEW" judge femi 1400-1599 120 1 new-; TUNE="$NEW" judge margit 1650-1849 120 1 new-; TUNE="$NEW" judge joon 1900-2099 120 1 new-

# The second referee: Ethereal 12 at depth 10. It ignores "go nodes", and Debian's package lacks a symbol, supplied here.
printf '#include <stdbool.h>\nextern bool tb_init(const char*); bool tb_init_impl(const char*p){return tb_init(p);} void tb_free_impl(void){}\n' > $D/x/shim.c
cc -shared -fPIC -o $D/x/shim.so $D/x/shim.c
printf '#!/bin/sh\nsed -u "s/go nodes .*/go depth 10/" | env LD_PRELOAD=%s /usr/games/ethereal-chess\n' $D/x/shim.so > $D/x/ethereal.sh; chmod +x $D/x/ethereal.sh
for x in tomasz.1000-1199 tomasz@babd7f6.1000-1199 maia1.1000-1199 tomasz.1400-1599 maia1.1400-1599 tomasz.1650-1849 maia1.1650-1849 priya.800-999; do
  head -60 $D/s/$x.s1.jsonl | node -e 'for (const l of require("fs").readFileSync(0,"utf8").split("\n").filter(Boolean)) { const {ev,sec,best,aev,...g}=JSON.parse(l); console.log(JSON.stringify(g)) }' > $D/x/e
  REFEREE=$D/x/ethereal.sh $O score $D/x/e > $D/e/$x.s1.jsonl; done
fi

h() { echo; echo "## $1"; }
echo "# Results of review/2026-12-strength (reproduce.sh)"
h "The networks here against the accounts' real games (maia-check.py)"; cat $D/maia-check.txt 2>/dev/null || cat $H/maia-check.txt
h "A: ratings from games against maia1, maia5 and maia9 alone (Lichess rapid)"; $T rate $D/m/A.*maia[159].jsonl
h "A and C: with the simulated people"; $T rate $D/m/A.* $D/m/C.*
h "C: ratings from the simulated people alone"; $T rate $D/m/C.person*maia* $D/m/C.*~person*
h "Every match: A and C"; $T scores $D/m/A.* $D/m/C.*
h "The ladder"; $T scores $D/m/L.*
h "Stockfish's own scale (UCI_Elo)"; $T scores $D/m/U.*
h "B: Tomasz in the positions of people rated 1000-1199, now and before #108, seeds 1-4"; $T errors $D/s/tomasz.1000-1199.s?.jsonl $D/s/tomasz@babd7f6.1000-1199.s?.jsonl
for o in priya.800-999 femi.1200-1399 aiko.1400-1599; do $T errors $D/s/${o%%.*}.${o#*.}.s?.jsonl $D/s/${o%%.*}@babd7f6.${o#*.}.s?.jsonl; done
h "B: the change with #108, same positions"
for o in tomasz.1000-1199 priya.800-999 femi.1200-1399 aiko.1400-1599; do
  cat $D/s/${o%%.*}@babd7f6.${o#*.}.s?.jsonl > $D/x/was; cat $D/s/$o.s?.jsonl > $D/x/is; echo "$o"; $T against $D/x/was $D/x/is; done
echo "tomasz.1000-1199, the first 60 games only"; for r in tomasz@babd7f6 tomasz; do for s in 1 2 3 4; do head -60 $D/s/$r.1000-1199.s$s.jsonl; done > $D/x/$r.60; done; $T against $D/x/tomasz@babd7f6.60 $D/x/tomasz.60
h "B: the rating where people slip as often (error-equivalent)"
$T equal $(ls $D/s/*.s1.jsonl | grep -v /new-)
h "B: what the mistakes are"; for x in priya.800-999 tomasz@babd7f6.1000-1199 tomasz.1000-1199 tomasz.1400-1599 tomasz.1650-1849 maia1.1400-1599; do $T kinds $D/s/$x.s1.jsonl; done
h "The second referee, Ethereal, on 60 games of each"; for f in $D/e/*.jsonl; do echo "Ethereal:  $($T errors $f)"; head -60 $D/s/$(basename $f) > $D/x/sf; echo "Stockfish: $($T errors $D/x/sf)"; done
echo "Where people lose as much, by each referee, over the same 60 games in three bands"; for p in maia1 tomasz; do echo "Ethereal:  $($T equal $D/e/$p.*.jsonl | grep average)"
  for h in 1000-1199 1400-1599 1650-1849; do head -60 $D/s/$p.$h.s1.jsonl; done > $D/x/sf; echo "Stockfish: $($T equal $D/x/sf | grep average)"; done
h "Brief 2: single changes to Tomasz, against maia1"; for f in $D/t/[btd]*.jsonl; do echo "$(basename $f .maia1.jsonl): $($T scores $f)"; done
h "Brief 2: the tested set of four"; $T scores $D/t/new-*.jsonl; $T rate $D/t/new-*maia*.jsonl; echo "the set tried before it:"; $T rate $D/t/first-*maia*.jsonl
$T equal $D/s/maia?.*.jsonl $D/s/new-tomasz.*.jsonl | grep tomasz; for f in $D/s/new-*.jsonl; do $T errors $f; done; $T kinds $D/s/new-tomasz.1400-1599.s1.jsonl
for f in new-tomasz.1200-1399 new-tomasz.1400-1599 tomasz.1400-1599; do echo "$f"; $O features $D/s/$f.s1.jsonl | grep "takes back\|free\|mate in one\|nobody can stop\|pieces lost" | head -6; done

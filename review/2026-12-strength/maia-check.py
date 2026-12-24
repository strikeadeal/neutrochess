"""Dev-only: do the networks here play the moves the Lichess accounts played?  python -I maia-check.py <games.pgn> <maia-1 dir> <maia-2 dir>
Reads rated rapid games of maia1, maia5 and maia9 from a Lichess dump, asks maia-player.py for each of their moves and
counts agreement. Also their score against the people in those games, and what their rating predicted."""
import collections, json, os, subprocess, sys, chess, chess.pgn
f, m1, m2 = sys.argv[1:4]
p = subprocess.Popen([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "maia-player.py"), m1, m2, "1"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
S = collections.defaultdict(lambda: dict(games=0, early=[0, 0], late=[], people=[], own=[]))
fh = open(f)
while (g := chess.pgn.read_game(fh)):
    h = g.headers
    for me, them in (("White", "Black"), ("Black", "White")):
        w = h[me]
        if w not in ("maia1", "maia5", "maia9"): continue
        us = [m.uci() for m in g.mainline_moves()]; ks = range(me == "Black", len(us), 2)
        if len(us) < 10: continue
        s = S[w]; s["games"] += 1; s["own"].append(int(h[me + "Elo"]))
        p.stdin.write("".join(json.dumps({"id": k, "who": w, "moves": us[:k]}) + "\n" for k in ks)); p.stdin.flush()
        late = [0, 0]
        for _ in ks:
            r = json.loads(p.stdout.readline()); hit = r["move"] == us[r["id"]]
            x = s["early"] if r["id"] < 16 else late
            x[0] += hit; x[1] += 1
        s["late"] += [late] if late[1] else []
        if h.get(them + "Title") != "BOT":
            res = {"1/2-1/2": .5, "1-0": float(me == "White"), "0-1": float(me == "Black")}[h["Result"]]
            s["people"].append((res, 1 / (1 + 10 ** ((int(h[them + "Elo"]) - int(h[me + "Elo"])) / 400)), int(h[them + "Elo"])))
for w, s in sorted(S.items()):
    q = s["people"]; k = len(q)
    print(f"{w}: {s['games']} games, rated {min(s['own'])}-{max(s['own'])}; same move {s['early'][0]}/{s['early'][1]} in the first eight moves, then {sum(x[0] for x in s['late'])}/{sum(x[1] for x in s['late'])}; from move 9 every move is the same in {sum(a == b for a, b in s['late'])} of {len(s['late'])} games"
          + (f"; against {k} people averaging {sum(x[2] for x in q) / k:.0f}: scored {100 * sum(x[0] for x in q) / k:.0f}%, rating predicted {100 * sum(x[1] for x in q) / k:.0f}%" if k else ""))

"""Dev-only: how likely a person was to play each move, by Maia-2 (https://pypi.org/project/maia2/ 0.11.0, rapid weights).
  python -I maia.py <weights dir> <games.jsonl> <rating>  >  <games with p, top, topp>      (rates on stderr)
With `alt` (tools/opponent-review.mjs same), judges the opponent's move (p) and the person's (pp) in the same positions.
Its lowest rating group is everyone under 1100. Starts at ply 16 (PLY), where the repertoire is mostly over."""
import contextlib, json, os, sys, chess, pandas as pd, torch
from maia2 import model, inference

torch.set_num_threads(1)
PLY = int(os.environ.get("PLY", 16))
root, path, elo = sys.argv[1], sys.argv[2], int(sys.argv[3])
with contextlib.redirect_stdout(sys.stderr):  # the package prints as it loads
    net = model.from_pretrained(type="rapid", device="cpu", save_root=root)
games, rows = [json.loads(l) for l in open(path)], []
for n, g in enumerate(games):
    b = chess.Board()
    for k, u in enumerate(g["moves"]):
        alt = g["alt"][k] if "alt" in g and k < len(g["alt"]) else None
        if k >= PLY and (alt or "alt" not in g):
            rows.append((n, k, b.fen(), u, alt, elo, elo))
        b.push_uci(u)
d = pd.DataFrame(rows, columns=["game", "k", "board", "move", "alt", "active_elo", "opponent_elo"])
d, _ = inference.inference_batch(d, net, False, 256, 0)
for g in games:
    g.update(p=[None] * len(g["moves"]), pp=[None] * len(g["moves"]), top=[None] * len(g["moves"]), topp=[None] * len(g["moves"]))
for r in d.itertuples():
    g, probs = games[r.game], r.move_probs
    best = next(iter(probs))
    g["p"][r.k], g["pp"][r.k], g["top"][r.k], g["topp"][r.k] = probs[r.alt or r.move], probs[r.move], best, probs[best]
for g in games:
    print(json.dumps(g))

def rates(name, seen):  # seen: (probability of the move, the likeliest move's, was it the likeliest)
    sure = [x for x in seen if x[1] >= 0.9]
    print(f"{name}: Maia's own choice {sum(x[2] for x in seen) / len(seen):.1%} of {len(seen)} | ignores the obvious "
          f"{sum(not x[2] for x in sure)}/{len(sure)} = {sum(not x[2] for x in sure) / max(1, len(sure)):.1%} | "
          f"out of nowhere {sum(x[0] < 0.005 for x in seen)}/{len(seen)} = {sum(x[0] < 0.005 for x in seen) / len(seen):.1%}", file=sys.stderr)
out = {}
for g in games:
    alt, mine = g.get("alt"), {0: 0, 1: 0}
    for k, p in enumerate(g["p"]):
        if p is None: continue
        out.setdefault(g["set"], []).append((p, g["topp"][k], (alt[k] if alt else g["moves"][k]) == g["top"][k]))
        if alt: out.setdefault(g["set"] + ": the people", []).append((g["pp"][k], g["topp"][k], g["moves"][k] == g["top"][k]))
        elif "how" in g and g["how"][k] != "b":  # against itself: the seam where the repertoire ends
            mine[k % 2] += 1
            out.setdefault(g["set"] + (": first four moves after the repertoire" if mine[k % 2] <= 4 else ": later"), []).append(out[g["set"]][-1])
for name, seen in out.items():
    rates(name, seen)

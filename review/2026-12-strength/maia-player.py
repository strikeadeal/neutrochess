"""Dev-only: moves from models of people, for tools/strength.mjs. One JSON request a line in, one reply a line out.
  python -I maia-player.py <maia-1 dir> <maia-2 weights dir> <seed>
maia1, maia5, maia9: the networks behind those Lichess accounts (maia-1100/1500/1900, https://maiachess.com), the likeliest move.
person:<rating>: a move drawn from Maia-2's (rapid) chances for a player of that rating against another of the same.
Requests waiting together are answered as one batch."""
import contextlib, json, os, random, select, sys
import chess, numpy as np, onnxruntime as ort

m1dir, m2dir, seed = sys.argv[1], sys.argv[2], int(sys.argv[3])
rng = random.Random(seed)
NETS = {"maia1": "maia-1100", "maia5": "maia-1500", "maia9": "maia-1900"}

# lc0's 1858 moves, from White's side: every queen and knight move by square, then promotions (a knight has no letter).
def policy_index():
    out = []
    for a in range(64):
        for b in range(64):
            f, r = abs((a & 7) - (b & 7)), abs((a >> 3) - (b >> 3))
            if a != b and (f == 0 or r == 0 or f == r or {f, r} == {1, 2}):
                out.append(chess.square_name(a) + chess.square_name(b))
    for f in range(8):
        for t in range(max(0, f - 1), min(7, f + 1) + 1):
            out += [f"{'abcdefgh'[f]}7{'abcdefgh'[t]}8{p}" for p in "qrb"]
    return {u: i for i, u in enumerate(out)}
INDEX = policy_index()
assert len(INDEX) == 1858

def planes(moves):  # lc0's classical input: eight positions of history, castling, side, fifty-move count, ones
    b, hist = chess.Board(), []
    seen = {}
    def snap():
        k = b._transposition_key(); seen[k] = seen.get(k, 0) + 1
        hist.append((b.copy(stack=False), seen[k] > 1))
    snap()
    for u in moves:
        b.push_uci(u); snap()
    us, x = b.turn, np.zeros((112, 8, 8), np.float32)
    for i, (p, rep) in enumerate(reversed(hist[-8:])):
        for c, side in enumerate((us, not us)):
            for t in range(1, 7):
                for s in p.pieces(t, side):
                    s = s if us else s ^ 56
                    x[i * 13 + c * 6 + t - 1, s >> 3, s & 7] = 1
        if rep: x[i * 13 + 12] = 1
    for k, (side, queen) in enumerate([(us, 1), (us, 0), (not us, 1), (not us, 0)]):
        if (b.has_queenside_castling_rights if queen else b.has_kingside_castling_rights)(side): x[104 + k] = 1
    if us == chess.BLACK: x[108] = 1
    x[109], x[111] = b.halfmove_clock, 1
    return b, x
def label(b, m):  # a legal move in lc0's words: from the mover's side, castling as the king taking its rook
    a, z = m.from_square, m.to_square
    if b.is_castling(m): z = (a & 56) | (7 if z > a else 0)
    if b.turn == chess.BLACK: a, z = a ^ 56, z ^ 56
    return chess.square_name(a) + chess.square_name(z) + {5: "q", 4: "r", 3: "b"}.get(m.promotion, "")

nets = {}
def ask_maia1(who, reqs):
    if who not in nets:
        o = ort.SessionOptions(); o.intra_op_num_threads = 1; o.log_severity_level = 3
        nets[who] = ort.InferenceSession(os.path.join(m1dir, NETS[who] + ".onnx"), o)
    bs, xs = zip(*(planes(r["moves"]) for r in reqs))
    pol = nets[who].run(["/output/policy"], {"/input/planes": np.stack(xs)})[0]
    return [max(b.legal_moves, key=lambda m: p[INDEX[label(b, m)]]).uci() for b, p in zip(bs, pol)]

m2 = None
def ask_person(reqs):
    global m2
    import torch
    if m2 is None:
        torch.set_num_threads(1)
        with contextlib.redirect_stdout(sys.stderr):
            from maia2 import model
            net = model.from_pretrained(type="rapid", device="cpu", save_root=m2dir).eval()
        from maia2.inference import preprocessing, _masked_softmax
        from maia2.utils import create_elo_dict, get_all_possible_moves, mirror_move
        allm = get_all_possible_moves()
        m2 = net, preprocessing, _masked_softmax, create_elo_dict(), {u: i for i, u in enumerate(allm)}, allm, mirror_move
    net, prep, soft, elos, index, allm, mirror = m2
    fens = []
    for r in reqs:
        b = chess.Board()
        for u in r["moves"]: b.push_uci(u)
        fens.append(b.fen())
    rows = [prep(f, int(r["who"].split(":")[1]), int(r["who"].split(":")[1]), elos, index) for f, r in zip(fens, reqs)]
    with torch.no_grad():
        logits = net(torch.stack([x[0] for x in rows]), torch.tensor([x[1] for x in rows]), torch.tensor([x[2] for x in rows]))[0]
        probs = soft(logits, torch.stack([x[3] for x in rows])).tolist()
    out = []
    for f, p in zip(fens, probs):
        u = allm[rng.choices(range(len(p)), p)[0]]
        out.append(mirror(u) if " b " in f else u)
    return out

buf = b""
while True:
    chunk = os.read(0, 1 << 20)
    if not chunk: break
    buf += chunk
    while select.select([0], [], [], 0.0005)[0]:
        chunk = os.read(0, 1 << 20)
        if not chunk: break
        buf += chunk
    *ls, buf = buf.split(b"\n")
    by = {}
    for l in ls:
        r = json.loads(l); by.setdefault("person" if r["who"].startswith("person") else r["who"], []).append(r)
    for who, reqs in by.items():
        for i in range(0, len(reqs), 64):
            part = reqs[i:i + 64]
            for r, u in zip(part, ask_person(part) if who == "person" else ask_maia1(who, part)):
                sys.stdout.write(json.dumps({"id": r["id"], "move": u}) + "\n")
    sys.stdout.flush()

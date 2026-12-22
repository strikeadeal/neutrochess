"""Check the coach's sentences without the app's code (DECISIONS.md#coach-reasons).

Reads the sentences as text and tests each against python-chess's rules and, for what a move gains or costs, against a
different Stockfish searching more deeply than the app does. Development only: needs `pip install chess` and a Stockfish
binary. Prints a summary and writes every failure as JSON lines.

  python3 tools/explain-check.py claims.jsonl [--engine /usr/games/stockfish] [--nodes 400000] [--jobs 4] [--out failures.jsonl]

Board failures are false claims. Engine doubts are for reading: two engines may differ about a close move.
"""
import argparse, json, re, sys
from concurrent.futures import ThreadPoolExecutor
import chess, chess.engine

NAMES = {'pawn': 1, 'knight': 2, 'bishop': 3, 'rook': 4, 'queen': 5, 'king': 6}
WORTH = [0, 1, 3, 3, 5, 9, 99]
P = r'(pawn|knight|bishop|rook|queen|king)'
SQ = r'([a-h][1-8])'
SAN = r'((?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?)'


def piece(b, side, name, sq):
    p = b.piece_at(chess.parse_square(sq))
    return p is not None and p.color == side and p.piece_type == NAMES[name]


def recaptures(b, sq):
    return [m for m in b.legal_moves if m.to_square == sq]


def other(b):
    """The same board with the other side to move."""
    c = b.copy(stack=False)
    c.turn = not c.turn
    c.ep_square = None
    return c


def exchange(b, m):
    """Material won by capture m when both sides go on taking on that square, or stop, with legal moves only."""
    got = WORTH[b.piece_type_at(m.to_square) or (1 if b.is_en_passant(m) else 0)] + (WORTH[m.promotion] - 1 if m.promotion else 0)
    b.push(m)
    best = max([0] + [exchange(b, r) for r in cheapest(b, m.to_square)])
    b.pop()
    return got - best


def cheapest(b, sq):
    r = [m for m in recaptures(b, sq) if m.promotion in (None, chess.QUEEN)]
    low = min((b.piece_type_at(m.from_square) for m in r), default=0)
    return [m for m in r if b.piece_type_at(m.from_square) == low][:1]


def wins_on(b, sq):
    return max([0] + [exchange(b, m) for m in recaptures(b, sq) if m.promotion in (None, chess.QUEEN)])


class Checker:
    def __init__(self, r):
        self.r, self.bad, self.seen = r, [], 0
        self.b = chess.Board(r['fen'])          # before the player's move
        self.me, self.foe = self.b.turn, not self.b.turn
        self.a = self.b.copy()
        self.a.push_uci(r['move'])              # after it
        self.claimed = None                     # (board, move) whose value the engine is asked about

    def need(self, ok, what):
        self.seen += 1
        if not ok:
            self.bad.append(what)

    def san(self, b, s):
        try:
            return b.parse_san(s)
        except ValueError:
            self.need(False, f'{s} is not legal')
            return None

    def capture(self, b, taker, name, sq, side, text):
        """`taker` of the side to move takes `name` on sq. Returns the move the words fit best."""
        s = chess.parse_square(sq)
        self.need(piece(b, side, name, sq), f'no {name} on {sq}')
        ms = [m for m in b.legal_moves if (m.to_square == s or ('en passant' in text and b.is_en_passant(m))) and b.piece_type_at(m.from_square) == NAMES[taker]]
        self.need(bool(ms), f'{taker} cannot take on {sq}')
        if not ms:
            return None
        m = max(ms, key=lambda m: exchange(b, m))
        self.price(b, m, text)
        return m

    def price(self, b, m, text):
        self.need(exchange(b, m) >= 1, f'{b.san(m)} wins nothing on its square')
        c = b.copy(); c.push(m)
        if 'for nothing' in text:
            self.need(not recaptures(c, m.to_square), f'{b.san(m)} can be taken back')
        for w in re.findall(rf'(?:all you get back is|, for) a {P}', text):
            self.need(b.piece_type_at(m.from_square) == NAMES[w] and bool(recaptures(c, m.to_square)), f'price of {b.san(m)}')
        g = re.search(rf'(Your|My) {P} on {SQ} looks like a guard', text)
        if g:
            sq = chess.parse_square(g[3])
            self.need(piece(b, not b.turn, g[2], g[3]) and b.is_pinned(not b.turn, sq) and m.to_square in b.attacks(sq), 'the guard is not pinned')

    def pattern(self, b, m, text, a, z):
        """`text` says what m does. a: the words for the side moving ('my' or 'your'), z: the other side's."""
        side, c = b.turn, b.copy()
        c.push(m)
        to, passed = m.to_square, other(c)
        x = re.search(rf'{a} {P} attacks {z} {P}(?: on {SQ})? and {z} {P}(?: on {SQ})? at once, and (nothing can take it|.* can’t take it)', text)
        if x:
            self.need(b.piece_type_at(m.from_square) == NAMES[x[1]] or m.promotion == NAMES[x[1]], 'wrong forking piece')
            for name, sq in ((x[2], x[3]), (x[4], x[5])):
                s = c.king(not side) if name == 'king' else chess.parse_square(sq)
                self.need(c.piece_type_at(s) == NAMES[name] and s in c.attacks(to), f'fork misses the {name}')
            self.need(not recaptures(c, to) if x[6].startswith('nothing') else wins_on(c, to) == 0, 'the forking piece can be taken')
        x = re.search(rf'it takes {z} {P} on {SQ}', text)
        if x:
            self.need(piece(b, not side, x[1], x[2]) and (m.to_square == chess.parse_square(x[2]) or b.is_en_passant(m)), f'does not take the {x[1]} on {x[2]}')
            if 'That looks guarded' not in text:
                self.price(b, m, text)
        x = re.search(rf'if (?:you|I) take back, (?:you|I) take {z} {P} on {SQ}', text)
        if x:
            back = recaptures(c, to)
            self.need(bool(back), 'nothing takes back')
            for t in back:
                d = c.copy(); d.push(t)
                self.need(piece(d, not side, x[1], x[2]) and wins_on(d, chess.parse_square(x[2])) >= 1, f'after {c.san(t)} the {x[1]} is not lost')
        x = re.search(rf'leaves both {z} {P} on {SQ} and {z} {P} on {SQ} open to capture', text)
        if x:
            for name, sq in ((x[1], x[2]), (x[3], x[4])):
                self.need(piece(c, not side, name, sq) and wins_on(passed, chess.parse_square(sq)) >= 1, f'the {name} on {sq} is not open to capture')
        x = re.search(rf'it (?:checks|attacks) {z} {P}(?: on {SQ})?, and when (?:the king|that) moves, {z} {P} on {SQ} falls', text)
        if x:
            front = c.king(not side) if x[1] == 'king' else chess.parse_square(x[2])
            back = chess.parse_square(x[4])
            self.need(c.piece_type_at(front) == NAMES[x[1]] and piece(c, not side, x[3], x[4]) and front in c.attacks(to) and front in chess.SquareSet(chess.between(to, back)), 'no skewer')
        x = re.search(rf'it pins {z} {P} on {SQ} to {z} {P}(?: on {SQ})?', text)
        if x:
            back = c.king(not side) if x[3] == 'king' else chess.parse_square(x[4])
            front = chess.parse_square(x[2])
            self.need(piece(c, not side, x[1], x[2]) and c.piece_type_at(back) == NAMES[x[3]] and front in c.attacks(to) and front in chess.SquareSet(chess.between(to, back)) and len(chess.SquareSet(chess.between(to, back)) & c.occupied) == 1, 'no pin')
        x = re.search(rf'it attacks {z} {P} on {SQ}', text)
        if x:
            self.need(piece(c, not side, x[1], x[2]) and chess.parse_square(x[2]) in c.attacks(to), f'does not attack the {x[1]}')
            if 'pinned to' in text:
                self.need(c.is_pinned(not side, chess.parse_square(x[2])) and not [q for q in c.legal_moves if q.from_square == chess.parse_square(x[2])], 'not held')
        x = re.search(rf'{z} {P} on {SQ} is attacked and has no safe square', text)
        if x:
            sq = chess.parse_square(x[2])
            self.need(piece(c, not side, x[1], x[2]) and wins_on(passed, sq) >= 1, 'the trapped piece is not attacked')
            for q in [q for q in c.legal_moves if q.from_square == sq]:
                got = WORTH[c.piece_type_at(q.to_square) or 0]
                d = c.copy(); d.push(q)
                self.need(wins_on(d, q.to_square) > got, f'{c.san(q)} is a safe square')
        x = re.search(rf'it opens the way for {a} {P} on {SQ} to take {z} {P} on {SQ}', text)
        if x:
            s, t = chess.parse_square(x[2]), chess.parse_square(x[4])
            self.need(piece(b, side, x[1], x[2]) and piece(b, not side, x[3], x[4]) and t not in b.attacks(s) and t in c.attacks(s), 'nothing is opened')
        x = re.search(rf'it takes the {P} that guarded {z} {P} on {SQ}, and that falls next', text)
        if x:
            t = chess.parse_square(x[3])
            self.need(b.piece_type_at(to) == NAMES[x[1]] and piece(b, not side, x[2], x[3]) and t in b.attacks(to) and wins_on(passed, t) >= 1, 'no guard removed')
        x = re.search(r'after ([^;.]*?), (?:you|I)’ve won (?:material|(.*?))(?:\.|$)', text)
        if x:
            self.sequence(c, x[1].split(', '), side, x[2])
        x = re.search(rf'pawn (?:gets through and )?promotes on {SQ}', text)
        if x:
            self.need(any(u[2:4] == x[1] and len(u) == 5 for u in self.r['best'] + self.r['reply'] + [self.r['move']]), 'no promotion there in the line')
        if 'pawn promotes' in text and not x:
            self.need(bool(m.promotion), 'no promotion')

    def sequence(self, b, sans, side, haul):
        """Play the moves named; count what side has won, the player's own capture included, against the words."""
        b, bal = b.copy(), 0
        start = self.b if b.move_stack[:len(self.b.move_stack)] == self.b.move_stack else None
        for s in sans:
            m = self.san(b, s)
            if m is None:
                return
            b.push(m)
        count = lambda b, c: sum(WORTH[p.piece_type] for p in b.piece_map().values() if p.color == c and p.piece_type != 6)
        won = (count(b, side) - count(b, not side)) - (count(start, side) - count(start, not side))
        self.need(won >= 1, f'after {", ".join(sans)}: {won}')
        if haul:
            n = 0
            for i, part in enumerate(haul.split(' for ')):
                for k, w in re.findall(r'(a|two|three|four) (pawn|knight|bishop|rook|queen)s?', part):
                    n += (1 if i == 0 else -1) * {'a': 1, 'two': 2, 'three': 3, 'four': 4}[k] * WORTH[NAMES[w]]
            self.need(n == won, f'"{haul}" is worth {n}, the moves win {won}')

    def words(self):
        r, w, a, b = self.r, self.r['why'], self.a, self.b
        if r['kind'] in ('inaccuracy', 'mistake', 'miss', 'blunder'):
            x = re.search(rf'[Mm]y {P} can take your {P} on {SQ}', w) or re.search(rf'[Mm]y {P}\. Now it can take your {P} on {SQ}', w)
            y = re.search(rf'your {P} on {SQ}(?: (?:was already|was) open to capture, and it still is| open)?[:.] (?:[Nn]ow )?my {P} can take it', w) or re.search(rf'[Yy]our {P} on {SQ} was (?:already )?open to capture, and it still is: my {P} can take it', w)
            if x or y:
                taker, name, sq = (x[1], x[2], x[3]) if x else (y[3], y[1], y[2])
                m = self.capture(a, taker, name, sq, self.me, w)
                self.claimed = m and ('after', m)
                if 'already open' in w or 'After my last move' in w:
                    self.need(piece(b, self.me, name, sq) and (b.is_check() or wins_on(other(b), chess.parse_square(sq)) >= 1), 'it was not open before')
                z = re.search(rf'Your {P} was guarding', w)
                if z:
                    f = chess.Move.from_uci(r['move']).from_square
                    self.need(b.piece_type_at(f) == NAMES[z[1]] and chess.parse_square(sq) in b.attacks(f) and chess.parse_square(sq) not in a.attacks(chess.Move.from_uci(r['move']).to_square), 'it was not the guard')
                z = re.search(rf'Your {P} was in the way of', w)
                if z and m:
                    f = chess.Move.from_uci(r['move']).from_square
                    self.need(f in chess.SquareSet(chess.between(m.from_square, m.to_square)), 'it was not in the way')
            x = re.search(rf'^You take a {P}, but then my {P} takes your {P}', w)
            if x:
                m = chess.Move.from_uci(r['move'])
                self.need((b.piece_type_at(m.to_square) or 1) == NAMES[x[1]], 'took something else')
                ms = [q for q in recaptures(a, m.to_square) if a.piece_type_at(q.from_square) == NAMES[x[2]]]
                self.need(bool(ms) and a.piece_type_at(m.to_square) == NAMES[x[3]], 'cannot be taken back')
                self.claimed = ms and ('after', ms[0])
            x = re.search(rf'^That (?:allows|doesn’t stop) {SAN}(?:: (.*)|, checkmate\.)$', w)
            if x:
                m = self.san(a, x[1])
                if m:
                    self.claimed = ('after', m)
                    if x[2]:
                        self.pattern(a, m, x[2], 'my', 'your')
                    else:
                        c = a.copy(); c.push(m); self.need(c.is_checkmate(), 'not checkmate')
            x = re.search(rf'^You had {SAN}: (.*)$', w)
            if x:
                m = self.san(b, x[1])
                if m:
                    self.claimed = ('before', m)
                    self.pattern(b, m, x[2], 'your', 'my')
            x = re.search(rf'^You had checkmate with {SAN}\.', w)
            if x:
                m = self.san(b, x[1])
                if m:
                    c = b.copy(); c.push(m); self.need(c.is_checkmate(), 'not checkmate')
            x = re.search(rf'^You could have taken my {P} on {SQ} with {SAN}(.*)$', w)
            if x:
                m = self.san(b, x[3])
                if m:
                    self.need(piece(b, self.foe, x[1], x[2]) and (m.to_square == chess.parse_square(x[2]) or b.is_en_passant(m)), 'takes something else')
                    self.price(b, m, x[4]); self.claimed = ('before', m)
            x = re.search(rf'^I’d just taken on {SQ}, and you could have taken back with {SAN}', w)
            if x:
                m = self.san(b, x[2])
                self.need(r['last'] and r['last'][2:4] == x[1] and m and chess.square_name(m.to_square) == x[1], 'nothing to take back')
                self.claimed = m and ('before', m)
            x = re.search(rf'forced? mate.*starting with {SAN}\.', w)
            if x:
                m = self.san(b if w.startswith('You had') else a, x[1])
                self.claimed = m and ('before' if w.startswith('You had') else 'after', m)
            x = re.search(rf'engine’s line starts {SAN} and wins (me|you) (.*?)\.', w)
            if x:
                m = self.san(a if x[2] == 'me' else b, x[1])
                if m:
                    line = ([r['move']] + r['reply'] if x[2] == 'me' else r['best'])
                    self.claimed = ('after' if x[2] == 'me' else 'before', m)
                    self.haul_in(line, self.foe if x[2] == 'me' else self.me, x[3])
            x = re.search(rf'^{SAN} attacks your {P}, so it has to move again', w)
            if x:
                m = self.san(a, x[1])
                if m:
                    c = a.copy(); c.push(m); sq = chess.Move.from_uci(r['move']).to_square
                    self.need(sq in c.attacks(m.to_square) and c.piece_type_at(sq) == NAMES[x[2]] and wins_on(other(c), sq) >= 1, 'no need to move')
            x = re.search(rf'^That lets me check you again and again: {SAN}, {SAN}, {SAN}', w)
            if x:
                c = a.copy(); checks = []
                for i, u in enumerate(r['reply'][:5]):
                    s = c.san(chess.Move.from_uci(u)); c.push_uci(u)
                    if i % 2 == 0:
                        checks.append(s); self.need(c.is_check(), f'{s} is not check')
                self.need(checks == [x[1], x[2], x[3]], 'other checks')
            x = re.search(rf'^That lets me keep checking, starting with {SAN}, and the best', w)
            if x: # every move of mine in the line checks, and one of them, or one more, brings back a position from the line
                c, seen, loop = a.copy(), [], False
                self.need(c.san(chess.Move.from_uci(r['reply'][0])) == x[1], 'the line starts otherwise')
                for i, u in enumerate(r['reply'] + [None]):
                    if i % 2 == 0:
                        for q in [chess.Move.from_uci(u)] if u else list(c.legal_moves):
                            d = c.copy(); d.push(q)
                            loop = loop or (d.is_check() and d.epd() in seen)
                    if loop or not u:
                        break
                    c.push_uci(u)
                    if i % 2 == 0:
                        self.need(c.is_check(), f'{u} is not check'); seen.append(c.epd())
                self.need(loop, 'the checks do not come round again')
                self.claimed = ('draw', chess.Move.from_uci(r['reply'][0]))
            if 'stalemate' in w:
                self.need(a.is_stalemate(), 'not stalemate')
            x = re.search(rf'^Taking on {SQ} was right, but {SAN} was', w)
            if x:
                q = self.san(b, x[2])
                self.need(q and r['move'][2:4] == x[1] and chess.square_name(q.to_square) == x[1] and b.is_capture(q), 'not another way to take')
            if 'can’t castle after that' in w:
                self.need(b.has_castling_rights(self.me) and not a.has_castling_rights(self.me), 'castling rights')
        else:
            m = chess.Move.from_uci(r['move'])
            x = re.search(rf'my {P} on {SQ} was there for nothing', w)
            if x:
                self.need(piece(b, self.foe, x[1], x[2]) and not recaptures(a, m.to_square) and b.is_capture(m), 'not for nothing')
            x = re.search(rf'you give a {P} for a {P}', w)
            if x:
                self.need(b.piece_type_at(m.from_square) == NAMES[x[1]] and b.piece_type_at(m.to_square) == NAMES[x[2]] and WORTH[NAMES[x[2]]] > WORTH[NAMES[x[1]]], 'not that trade')
            x = re.search(rf'you come out ahead when the captures on {SQ} are done', w)
            if x:
                self.need(chess.square_name(m.to_square) == x[1] and exchange(b, m) >= 1, 'does not come out ahead')
            x = re.search(rf'^Good: my {P} was attacking your {P}(?: on {SQ})?, and now it’s (safe|covered)', w)
            if x:
                sq = chess.parse_square(x[3]) if x[3] else m.from_square
                self.need(b.piece_type_at(sq) == NAMES[x[2]] and any(b.piece_type_at(q) == NAMES[x[1]] for q in b.attackers(self.foe, sq)) and (b.is_check() or wins_on(other(b), sq) >= 1), 'it was not attacked')
                now = m.to_square if not x[3] else sq
                self.need(wins_on(a, now) == 0, 'it is not safe')
            x = re.search(r'^Good: (.*)$', w)
            if x and not re.match(r'^Good: (my \w+ was attacking|you come|you give)', w):
                self.pattern(b, m, x[1], 'your', 'my')
            x = re.search(rf'The next best, {SAN}, loses', w) or re.search(rf'After {SAN}, I could force mate', w)
            if x:
                self.claimed = ('next', self.san(b, x[1]))
        self.advice()

    def haul_in(self, line, side, haul):
        b = self.b.copy(); base = self.balance(b, side); vals = []
        want = 0
        for i, part in enumerate(haul.split(' for ')):
            for k, w in re.findall(r'(a|two|three|four) (pawn|knight|bishop|rook|queen)s?', part):
                want += (1 if i == 0 else -1) * {'a': 1, 'two': 2, 'three': 3, 'four': 4}[k] * WORTH[NAMES[w]]
        for u in line:
            b.push_uci(u); vals.append(self.balance(b, side) - base)
        self.need(want >= 1 and want in vals, f'the line never wins {haul}: {vals}')

    @staticmethod
    def balance(b, side):
        return sum((1 if p.color == side else -1) * WORTH[p.piece_type] for p in b.piece_map().values() if p.piece_type != 6)

    def advice(self):
        """The sentence about the better move."""
        t = self.r['better'] or (self.r['why'] if re.match(rf'^{SAN} was better', self.r['why']) else '')
        x = re.search(rf'^{SAN}(?: was better)?(?:[:.]| )(.*)$', t)
        if not x:
            return
        m = self.san(self.b, x[1])
        if not m:
            return
        w, b, c = x[2], self.b, self.b.copy()
        c.push(m)
        self.need(m.uci() == self.r['best'][0], 'not the engine’s move')
        y = re.search(rf'gets your {P} out of danger', w)
        if y:
            self.need(b.piece_type_at(m.from_square) == NAMES[y[1]] and wins_on(c, m.to_square) == 0, f'{x[1]} does not save the {y[1]}')
        y = re.search(rf'keeps your {P} on {SQ} (guarded|out of reach)', w)
        if y:
            sq = chess.parse_square(y[2])
            self.need(piece(c, self.me, y[1], y[2]) and wins_on(c, sq) == 0 and (y[3] == 'guarded' or not recaptures(c, sq)), f'{x[1]} does not keep the {y[1]}')
        if 'takes the piece that does the damage' in w:
            self.need(b.is_capture(m) and chess.square_name(m.to_square) == self.r['reply'][0][:2], 'takes another piece')
        y = re.search(rf'attacks my {P} on {SQ}\.?$', w)
        if y:
            self.need(piece(c, self.foe, y[1], y[2]) and chess.parse_square(y[2]) in c.attacks(m.to_square) and wins_on(other(c), chess.parse_square(y[2])) >= 1, 'no attack')
        elif not re.search('gets your|keeps your|does the damage|brings out|pushes your|brings your king|puts a|castled', w):
            self.pattern(b, m, w, 'your', 'my')
        if 'castled' in w:
            self.need(b.is_castling(m), 'not castling')
        y = re.search(r'You have (\w+) knights and bishops still at home', w)
        if y:
            home = [s for s in (chess.B1, chess.C1, chess.F1, chess.G1, chess.B8, chess.C8, chess.F8, chess.G8) if b.piece_at(s) and b.color_at(s) == self.me and (chess.square_rank(s) == 0) == (self.me == chess.WHITE) and b.piece_type_at(s) == (2 if chess.square_file(s) in (1, 6) else 3)]
            self.need(['no', 'one', 'two', 'three', 'four'][len(home)] == y[1] and m.from_square in home, 'pieces at home')
        if 'passed pawn' in w:
            f, k = chess.square_file(m.from_square), chess.square_rank(m.from_square)
            ahead = lambda s: abs(chess.square_file(s) - f) <= 1 and (chess.square_rank(s) > k if self.me else chess.square_rank(s) < k)
            self.need(b.piece_type_at(m.from_square) == 1 and not [s for s in b.pieces(1, self.foe) if ahead(s)], 'not passed')
        y = re.search(r'rook on the open ([a-h])-file', w)
        if y:
            self.need(chess.square_name(m.to_square)[0] == y[1] and not [s for s in (b.pieces(1, True) | b.pieces(1, False)) if chess.square_name(s)[0] == y[1]], 'file not open')

    def value(self, engine, limit):
        """What a deeper search by another engine makes of the move named. Returns a doubt, or None."""
        r = self.r
        sc = lambda b, side: engine.analyse(b, limit)['score'].pov(side).score(mate_score=3000)
        cap = lambda s: max(-1500, min(1500, s))
        bad = r['kind'] in ('inaccuracy', 'mistake', 'miss', 'blunder')
        if r['sort'] == 'none':
            return None
        n = re.search(r'mate in (\d+)', r['why']) or re.search(r'checkmate', r['why'])
        if n and bad:
            mine = r['why'].startswith('You had')
            got = engine.analyse(self.b if mine else self.a, chess.engine.Limit(nodes=limit.nodes * 4))['score'].pov(self.me if mine else self.foe).mate()
            want = int(n[1]) if n.groups() else 1
            return None if got and 0 < got <= want else f'no mate in {want} found: {got}'
        best, played = cap(sc(self.b, self.me)), cap(sc(self.a, self.me) if not self.a.is_game_over() else (1500 if self.a.is_checkmate() else 0))
        out = []
        if bad and best - played < 30:
            out.append(f'deeper search sees no real mistake: {best} to {played}')
        if not bad and best - played > 100:
            out.append(f'deeper search dislikes the praised move: {best} to {played}')
        if self.claimed and self.claimed[1]:
            where, m = self.claimed
            c = (self.a if where == 'after' else self.b).copy()
            c.push(m)
            v = cap(sc(c, self.me) if not c.is_game_over() else (1500 if c.is_checkmate() and c.turn != self.me else -1500 if c.is_checkmate() else 0))
            if where == 'after' and v > played + 100:
                out.append(f'the coach’s move is not the punishment: {played} but {v} after {m.uci()}')
            if where == 'after' and v > best - 30:
                out.append(f'the coach’s move does not gain on the best line: {best} but {v} after {m.uci()}')
            if where == 'before' and v < played + 30:
                out.append(f'the missed move is no better: {played} but {v} after {m.uci()}')
            if where == 'draw' and v > 100:
                out.append(f'not a draw: {v} after {m.uci()}')
            if where == 'next' and v > best - 100:
                out.append(f'the next best move is nearly as good: {best} but {v} after {m.uci()}')
        return '; '.join(out) or None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('claims'); ap.add_argument('--engine', default='/usr/games/stockfish'); ap.add_argument('--nodes', type=int, default=400000)
    ap.add_argument('--jobs', type=int, default=4); ap.add_argument('--out', default='')
    o = ap.parse_args()
    rows = [json.loads(l) for l in open(o.claims) if l.strip()]
    def work(part):
        eng = chess.engine.SimpleEngine.popen_uci(o.engine) if o.nodes else None
        res = []
        for r in part:
            c = Checker(r); c.words()
            res.append((r, c.seen, c.bad, c.value(eng, chess.engine.Limit(nodes=o.nodes)) if eng else None))
        if eng:
            eng.quit()
        return res
    with ThreadPoolExecutor(o.jobs) as ex:
        done = [x for part in ex.map(work, [rows[i::o.jobs] for i in range(o.jobs)]) for x in part]
    silent = [r for r, n, _, _ in done if n == 0 and r['sort'] != 'none']
    false = [(r, b) for r, _, b, _ in done if b]
    doubt = [(r, d) for r, _, b, d in done if d and not b]
    print(f'{len(rows)} comments, {sum(n for _, n, _, _ in done)} board checks, {len(false)} with a false claim, {len(silent)} with nothing the board can test')
    if o.nodes:
        print(f'{len(doubt)} doubted by {o.engine} at {o.nodes} nodes')
    if o.out:
        with open(o.out, 'w') as f:
            for r, why in false: f.write(json.dumps({'false': why, 'id': r['id'], 'how': r['how'], 'sort': r['sort'], 'fen': r['fen'], 'move': r['move'], 'why': r['why'], 'better': r['better']}, ensure_ascii=False) + '\n')
            for r, why in doubt: f.write(json.dumps({'doubt': why, 'id': r['id'], 'how': r['how'], 'sort': r['sort'], 'kind': r['kind'], 'before': r['before'], 'now': r['now'], 'fen': r['fen'], 'move': r['move'], 'why': r['why'], 'better': r['better']}, ensure_ascii=False) + '\n')
            for r in silent: f.write(json.dumps({'untested': True, 'id': r['id'], 'how': r['how'], 'why': r['why']}, ensure_ascii=False) + '\n')
    sys.exit(1 if false else 0)


if __name__ == '__main__':
    main()

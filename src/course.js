// Courses (DECISIONS §32): the courses, reading their lines, and the drill schedule. No DOM and no engine:
// unit-tested in Node (test/courses.test.mjs also checks every move with the review's engine and categories).
//
// A course is a few lines for one side. A line is move text with notes in braces, each note about the move just before
// it, and `end`, what to remember. `fen` (optional) starts a line from a position: the hook for middlegame and endgame
// courses later. `key` is the course's defining moves, shown on the Courses screen.
import { Position, START_FEN } from './chess.js';

export const COURSES = [
  {
    id: 'italian', kind: 'opening', side: 'w', name: 'Italian Game', key: 'e4 e5 Nf3 Nc6 Bc4',
    about: 'Put your bishop on c4, aiming at f7: the square next to Black’s king that only the king defends. Then build a centre with c3 and d4 and castle. For when Black answers 1.e4 with 1…e5 2.Nf3 Nc6.',
    lines: [
      {
        id: 'giuoco', name: 'Giuoco Piano: c3 and d4',
        pgn: `1.e4 {Take the centre, and open lines for your queen and bishop.} e5 2.Nf3 {Develop with a threat: the knight attacks e5.} Nc6 {Black defends the pawn.}
3.Bc4 {The Italian bishop, aiming at f7.} Bc5 {Black’s bishop mirrors yours and eyes f2.} 4.c3 {Prepare d4 for a big pawn centre.} Nf6 {Black develops and attacks e4.}
5.d4 {Strike now: d4 attacks the bishop on c5 and the pawn on e5 at once.} exd4 6.cxd4 {Take back with the c-pawn: two pawns side by side in the centre.}
Bb4+ {The bishop was attacked, so it moves with check.} 7.Bd2 {Block with your bishop and offer a trade.} Bxd2+
8.Nbxd2 {Take back with the knight: it develops and guards e4 and your bishop.} d5 {Black hits back: the pawn attacks your bishop and e4.}
9.exd5 {Take the pawn that was attacking your bishop.} Nxd5 10.Qb3 {Your queen lines up behind the bishop against the knight on d5, and attacks b7.}
Nce7 {Black guards the knight on d5 again.} 11.O-O {Castle: your king is safe and a rook can come to e1.} O-O`,
        end: 'c3, then d4 for a big centre. Meet …Bb4+ with Bd2 and take back with the knight. After …d5, Qb3 puts pressure on d5 and b7.',
      },
      {
        id: 'd6', name: 'Black plays …d6 first',
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 d6 {Black supports e5 with a pawn instead of developing the knight.} 5.d4 {Same plan: d4, and the centre is yours.}
exd4 6.cxd4 Bb6 {The bishop steps back from the d4 pawn.} 7.h3 {First h3: now Black’s bishop can’t pin your knight from g4.}
Nf6 8.O-O {Now castle.} O-O 9.Nc3 {Develop your last knight: it guards e4 and d5.}`,
        end: 'The same plan as the main line: c3, d4, castle. When Black’s bishop drops back, play h3 first, then castle and bring out the last knight.',
      },
      {
        id: 'two-knights', name: 'Two Knights: 4.d3',
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 {The Two Knights: Black attacks e4 instead of copying your bishop.} 4.d3 {Defend e4 calmly with a pawn. Sharper ideas can wait.}
Bc5 5.O-O {Castle first.} d6 6.c3 {Prepare d4, as in the Giuoco Piano.} O-O 7.d4 {Now strike: d4 attacks the bishop and the e5 pawn at once.}
exd4 8.cxd4 Bb6 9.Nc3 {Develop, guarding e4 and d5.}`,
        end: 'Against the Two Knights: d3 first, castle, c3, then d4 when you’re ready.',
      },
    ],
  },
  {
    id: 'london', kind: 'opening', side: 'w', name: 'London System', key: 'd4 d5 Bf4',
    about: 'Play 1.d4 and bring your dark-squared bishop out to f4 before e3 shuts it in. Then the same set-up against almost anything: pawns on c3, d4 and e3, knights on d2 and f3, bishop on d3, and castle.',
    lines: [
      {
        id: 'e6', name: 'Against …d5 and …e6',
        pgn: `1.d4 {Take the centre with the queen’s pawn.} d5 2.Bf4 {The London bishop: out before you play e3, which would shut it in.}
Nf6 3.e3 {Support d4, and open a path for your other bishop.} e6 4.Nd2 {The knight goes to d2 first: from there it watches e4 and c4.}
c5 {Black attacks your centre.} 5.c3 {The London triangle: c3, d4 and e3. If Black takes on d4, a pawn takes back.} Nc6 6.Ngf3 {Now the other knight.}
Bd6 {Black challenges your bishop.} 7.Bg3 {Keep the bishop. If Black swaps on g3, take back with the h-pawn for a half-open h-file.}
O-O 8.Bd3 {Your last minor piece, aimed at h7. Castling comes next.}`,
        end: 'The set-up: Bf4, e3, Nd2, c3, Ngf3, Bd3, then castle. When Black offers a trade on d6, step back to g3.',
      },
      {
        id: 'c5', name: 'Against an early …c5 and …Qb6',
        pgn: `1.d4 d5 2.Bf4 c5 {Black attacks your centre at once.} 3.e3 {Support d4 with a pawn.} Nc6 4.c3 {The triangle again: d4 is solid.}
Qb6 {Black’s queen hits b2, no longer guarded by your bishop.} 5.Qb3 {Meet the queen with yours, defending b2.}
c4 {Black attacks your queen with a pawn.} 6.Qxb6 {Take first. Black can only take back with the a-pawn, and gets doubled b-pawns.} axb6
7.Nd2 {Develop: the knight attacks c4, and can help b3 or e4 later.} Nf6 8.Ngf3`,
        end: 'Against …c5 and …Qb6: guard b2 with Qb3. If Black pushes …c4, trade queens on b6.',
      },
      {
        id: 'bf5', name: 'Against …Bf5',
        pgn: `1.d4 d5 2.Bf4 Bf5 {Black copies you, bishop and all.} 3.e3 e6 4.Bd3 {Offer to trade the light-squared bishops.} Bxd3
5.Qxd3 {Take back with the queen: it develops, and looks along the diagonal at h7.} Nf6 6.Nf3`,
        end: 'If Black copies with …Bf5, offer the trade with Bd3 and take back with the queen. Then finish developing and castle.',
      },
      {
        id: 'kid', name: 'Against a King’s Indian set-up',
        pgn: `1.d4 Nf6 2.Bf4 {The same bishop move against 1…Nf6.} g6 {Black will put the bishop on g7, on the long diagonal.} 3.e3 Bg7
4.Nf3 O-O 5.Be2 {A calm square for the bishop. Castle next.} d6 6.O-O {Castle. Your b1 knight comes next.}`,
        end: 'Against …g6 and …Bg7: the same bishop, e3, Nf3, Be2 and castle.',
      },
    ],
  },
  {
    id: 'scotch', kind: 'opening', side: 'w', name: 'Scotch Gambit', key: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4',
    about: 'Strike at once with 3.d4, and when Black takes, develop instead of taking back: 4.Bc4 aims at f7. You can win the pawn back later, or offer a second one with c3 for quick development and open lines. For when Black answers 1.e4 with 1…e5 2.Nf3 Nc6.',
    lines: [
      {
        id: 'c3', name: 'Against 4…Bc5: 5.c3 and 6.e5',
        pgn: `1.e4 {Take the centre, and open lines for your queen and bishop.} e5 2.Nf3 {Develop with a threat: the knight attacks e5.} Nc6 {Black defends the pawn.}
3.d4 {Strike at e5 straight away.} exd4 4.Bc4 {The Scotch Gambit: develop first, aiming at f7. The pawn on d4 can wait.} Bc5 {Black’s bishop guards the pawn on d4.}
5.c3 {Attack d4 again, offering a second pawn.} Nf6 {Black develops and hits e4.} 6.e5 {Kick the knight. Your Italian course takes on d4 in this same position.}
d5 {Black hits back at your bishop.} 7.Bb5 {Pin the knight on c6 to Black’s king.} Ne4 {The knight jumps forward, out of the pawn’s reach.}
8.cxd4 {Now take back: your pawn attacks the bishop on c5.} Bb6 9.Nc3 {Develop, and challenge the knight on e4.} O-O 10.Be3 {Develop, and guard d4.}
Bg4 {Black pins your knight to your queen.} 11.Qc2 {Step out of the pin, and attack the knight on e4 a second time.}`,
        end: 'Against 4…Bc5: c3, then e5 when the knight comes to f6. After …d5, pin with Bb5, take back on d4, and develop with Nc3 and Be3.',
      },
      {
        id: 'dxc3', name: 'Against 5…dxc3: the f7 trick',
        pgn: `1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Bc5 5.c3 dxc3 {Black takes a second pawn.}
6.Bxf7+ {The trick: give the bishop to drag Black’s king out.} Kxf7 7.Qd5+ {Check, and the queen attacks the bishop on c5 at the same time.}
Kf8 {The king steps away.} 8.Qxc5+ {Win the bishop back, with check.} d6 {Black blocks the check.}
9.Qxc3 {Take a pawn back too. Material is level, and Black’s king can no longer castle.}`,
        end: 'Against 5…dxc3: Bxf7+ and Qd5+ win the bishop on c5 back with check. Then take on c3: level material, and Black can’t castle.',
      },
      {
        id: 'nf6', name: 'Against 4…Nf6: 5.e5',
        pgn: `1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Nf6 {Black develops and attacks e4.} 5.e5 {Push past the attack: the knight must move.}
d5 {Black hits your bishop, as in the main line.} 6.Bb5 {Pin the knight on c6, as before.} Ne4 7.Nxd4 {Now win your pawn back.}
Bd7 {Black blocks the pin.} 8.Bxc6 {Trade, and Black is left with doubled c-pawns.} bxc6 9.O-O {Castle.} Be7
10.f3 {Kick the knight on e4.} Nc5 11.f4 {Gain space on the kingside, and guard e5.}`,
        end: 'Against 4…Nf6: e5, then Bb5 after …d5, Nxd4 to win the pawn back, and trade on c6. Then f3 and f4 drive the knight back.',
      },
    ],
  },
  {
    id: 'caro', kind: 'opening', side: 'b', name: 'Caro-Kann Defence', key: 'e4 c6',
    about: 'Answer 1.e4 with 1…c6, so that after …d5 you can take back on d5 with a pawn and keep one in the centre. Bring your light-squared bishop out before …e6 shuts it in. Solid, with simple plans.',
    lines: [
      {
        id: 'classical', name: 'Classical: 3.Nc3 dxe4',
        pgn: `1.e4 c6 {Prepare …d5, backed by the c-pawn.} 2.d4 d5 {Now challenge e4.} 3.Nc3 {White defends e4 with the knight.}
dxe4 {Take on e4.} 4.Nxe4 Bf5 {The Caro-Kann bishop, outside the pawns, and it attacks the knight.} 5.Ng3 {The knight attacks your bishop.}
Bg6 {Step back on the same diagonal.} 6.h4 {White threatens h5, which would trap your bishop: h7 is taken by your own pawn.}
h5 {Stop the h-pawn where it is.} 7.Nf3 Nd7 {Develop, and cover e5, where White’s knight would like to land.}
8.Bd3 {White offers to trade the light-squared bishops.} Bxd3 {Trade. Your bishop did its job: it came out before …e6.} 9.Qxd3 e6 {Now …e6, to open the way for your other bishop.}`,
        end: 'The Classical: take on e4, bishop to f5, back to g6 when the knight hits it, and meet h4 with …h5. Trade on d3, then …e6.',
      },
      {
        id: 'advance', name: 'Advance: 3.e5',
        pgn: `1.e4 c6 2.d4 d5 3.e5 {The Advance: White takes space and blocks the centre.} Bf5 {Bishop out before …e6.} 4.Nf3
e6 {Now …e6: your bishop is already outside.} 5.Be2 c5 {Hit d4, the pawn that holds up e5.} 6.O-O Nc6 {More pressure on d4.}
7.c3 {White supports d4.} cxd4 8.cxd4 Nge7 {Develop the last knight. It can’t go to f6, where the e5 pawn would hit it.}`,
        end: 'Against the Advance: …Bf5 first, then …e6 and …c5 against d4, with …Nc6 adding pressure.',
      },
      {
        id: 'exchange', name: 'Exchange: 3.exd5',
        pgn: `1.e4 c6 2.d4 d5 3.exd5 {The Exchange: White trades in the centre.} cxd5 {Take back with the c-pawn. This is why you played …c6.}
4.Bd3 Nc6 {Develop, with pressure on d4.} 5.c3 Nf6 6.Bf4 Bg4 {Your bishop comes out before …e6, and attacks White’s queen.}
7.Qb3 {The queen moves away and attacks b7 and d5.} Qd7 {Guard b7 along the rank, and d5 too.} 8.Nd2 e6 {Now …e6. Solid, and your bishop is outside.}`,
        end: 'Against the Exchange: take back with the c-pawn, put pressure on d4 with …Nc6, and get your bishop to g4 before …e6.',
      },
      {
        id: 'two-knights', name: 'Two Knights: 2.Nc3 and 3.Nf3',
        pgn: `1.e4 c6 2.Nc3 d5 3.Nf3 {The Two Knights: White develops instead of playing d4.} Bg4 {Pin the knight on f3 to the queen.}
4.h3 Bxf3 {Take the knight.} 5.Qxf3 e6 {Support d5 again, and open the way for your other bishop.} 6.d4 Nf6 7.Bd3 dxe4 {Take on e4.}
8.Nxe4 Nxe4 9.Qxe4 Nd7 {Develop. …Nf6 next would attack the queen.}`,
        end: 'Against the Two Knights: pin with …Bg4, take on f3 when h3 asks, then …e6 and …Nf6.',
      },
    ],
  },
  {
    id: 'nimzo', kind: 'opening', side: 'b', name: 'Nimzo-Indian Defence', key: 'd4 Nf6 c4 e6 Nc3 Bb4',
    about: 'Answer 1.d4 with 1…Nf6 and 2…e6. If White plays Nc3, pin it with …Bb4: a pinned knight can’t move, so it can’t fight for e4. Take on c3 when it doubles White’s pawns. If White plays 3.Nf3 instead, play …d5: a Queen’s Gambit Declined.',
    lines: [
      {
        id: 'e3', name: 'Rubinstein: 4.e3',
        pgn: `1.d4 Nf6 {Develop, and keep White from playing e4 for now.} 2.c4 e6 {Prepare …Bb4 and …d5.} 3.Nc3 Bb4 {The Nimzo-Indian: pin the knight to the king.}
4.e3 {White calmly develops.} O-O {Castle early.} 5.Bd3 d5 {Claim the centre.} 6.Nf3 c5 {Hit d4 from the side.} 7.O-O Nc6 {More pressure on d4.}
8.a3 {White asks your bishop: take or retreat.} Bxc3 {Take: White’s c-pawns will be doubled.} 9.bxc3 dxc4 {Make White take back with the bishop.}
10.Bxc4 Qc7 {Your queen comes to c7, watching e5.}`,
        end: 'Against 4.e3: castle, …d5 and …c5, …Nc6, and take on c3 when a3 asks.',
      },
      {
        id: 'qc2', name: 'Classical: 4.Qc2',
        pgn: `1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.Qc2 {White defends c3 with the queen, so the pawns won’t be doubled.} O-O
5.a3 Bxc3+ {Take anyway: White has spent moves on the queen and the a-pawn.} 6.Qxc3 d5 {Claim the centre.} 7.Nf3
dxc4 {Take the pawn, so the queen has to move again.} 8.Qxc4 b6 {Next …Ba6, attacking the queen, or …Bb7 on the long diagonal.}`,
        end: 'Against 4.Qc2: castle, take on c3 when a3 asks, then …d5 and …dxc4 to gain time against the queen.',
      },
      {
        id: 'a3', name: 'Sämisch: 4.a3',
        pgn: `1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.a3 {White asks at once.} Bxc3+ 5.bxc3 {Doubled c-pawns for White, but a broad centre.}
c5 {Hit d4.} 6.e3 Nc6 {More pressure on d4.} 7.Bd3 O-O 8.Ne2 b6 {Next …Ba6, against the pawn on c4.}`,
        end: 'Against 4.a3: take on c3, hit the centre with …c5 and …Nc6, then …b6 and …Ba6 against the doubled c-pawns.',
      },
      {
        id: 'qgd', name: '3.Nf3: a Queen’s Gambit Declined',
        pgn: `1.d4 Nf6 2.c4 e6 3.Nf3 {White avoids the pin.} d5 {Then a Queen’s Gambit Declined: a solid pawn on d5.} 4.Nc3 Be7 {Develop modestly, ready to castle.}
5.Bg5 {The bishop puts pressure on your f6 knight.} O-O 6.e3 h6 {Ask the bishop: take or retreat.} 7.Bh4 b6 {Your light-squared bishop will come to b7.}`,
        end: 'If White plays 3.Nf3: …d5, …Be7, castle, then …h6 and …b6 with the bishop on b7.',
      },
    ],
  },
  {
    id: 'kid', kind: 'opening', side: 'b', name: 'King’s Indian Defence', key: 'd4 Nf6 c4 g6',
    about: 'Let White build a big centre, then attack it. Put your bishop on g7, castle, and strike with …e5 or …c5. When White closes the centre with d5, your play is on the kingside with …f5. For when White plays 1.d4 and 2.c4.',
    lines: [
      {
        id: 'classical', name: 'Classical: 5.Nf3 and 6.Be2',
        pgn: `1.d4 Nf6 {Develop, and stop e4 for now.} 2.c4 g6 {Prepare a home for your bishop on g7.} 3.Nc3 Bg7 {The bishop aims along the long diagonal at the centre.}
4.e4 {White builds a big centre.} d6 {Let it come: d6 guards e5 and prepares your own …e5.} 5.Nf3 O-O {Castle early, behind the bishop.}
6.Be2 e5 {Now strike at the centre.} 7.O-O Nc6 {More pressure on d4.} 8.d5 {White closes the centre and kicks your knight.}
Ne7 {The knight heads for the kingside.} 9.Ne1 {White’s knight is on its way to d3.} Nd7 {Clear the way for the f-pawn.}
10.Nd3 f5 {The King’s Indian break: attack e4 and start play on the kingside.} 11.Bd2 Nf6 {Back to f6, adding pressure on e4.}`,
        end: 'Castle, then …e5 and …Nc6. When White closes the centre with d5: …Ne7, …Nd7 and …f5, with your play on the kingside.',
      },
      {
        id: 'samisch', name: 'Sämisch: 5.f3',
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 {The Sämisch: f3 guards e4 and makes room for Be3.} O-O 6.Be3 e5 {Strike at d4, as in the Classical.}
7.d5 {White closes the centre.} Nh5 {Clear the way for …f5. The knight also eyes f4.} 8.Qd2 f5 {Hit e4 at once.}
9.O-O-O {White castles on the other side.} Nd7 {Bring out your last knight, ready for f6.}`,
        end: 'Against the Sämisch: castle, then …e5. When White closes the centre, …Nh5 clears the f-pawn, and …f5 hits e4 at once.',
      },
      {
        id: 'four-pawns', name: 'Four Pawns: 5.f4',
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f4 {The Four Pawns: White takes all the centre it can.} O-O 6.Nf3 c5 {Strike at d4 with the c-pawn.}
7.d5 e6 {Undermine the pawn on d5.} 8.Be2 exd5 9.cxd5 Re8 {Your rook hits e4, and so does your knight: White must look after it.}`,
        end: 'Against the Four Pawns: castle, then …c5 and …e6 to open the centre. After the trades on d5, …Re8 puts pressure on e4.',
      },
      {
        id: 'fianchetto', name: 'Fianchetto: 3.Nf3 and 4.g3',
        pgn: `1.d4 Nf6 2.c4 g6 3.Nf3 Bg7 4.g3 {White puts a bishop on the long diagonal too.} O-O 5.Bg2 d6 6.O-O Nbd7 {The knight backs up …e5.}
7.Nc3 e5 {The break against d4.} 8.e4 c6 {Control d5, and open the way for your queen to b6.} 9.h3 Qb6 {The queen eyes d4 and b2.}`,
        end: 'Against the fianchetto: castle, …d6 and …Nbd7, then …e5. After e4, …c6 and …Qb6 put pressure on d4 and b2.',
      },
    ],
  },
  {
    id: 'plans', kind: 'middlegame', side: 'w', name: 'Middlegame Plans', topic: 'Piece activity and pawn breaks',
    about: 'Find a plan after the Italian Game, the King’s Indian and the London System.',
    lines: [
      {
        id: 'rook', name: 'Activate a rook',
        fen: 'r1bq1rk1/ppp1nppp/8/3n4/2BP4/1Q3N2/PP1N1PPP/R4RK1 w - - 4 12',
        pgn: `12.Rfe1 {The e-file is open. Use the f-rook so the other rook can still come to c1 or d1.} Nb6
13.Bf1 {Save the bishop from the knight on b6. From f1 it guards g2.} Be6
14.Qc2 {Step out of the bishop’s attack and aim along the diagonal towards h7.} Nc6
15.Ne4 {Bring the d2-knight to the centre. The rook on e1 guards it.} Bd5
16.Re3 {Lift the rook behind the knight. If the bishop takes on e4, the rook can recapture.} Nb4
17.Qd2 {The knight attacks your queen. Move it to d2 and attack the knight in return.} Bxe4
18.Rxe4 {Take back. From e4 your rook now defends the isolated pawn on d4.}`,
        end: 'An open file is a route into the game. The rook went from f1 to e1, then up to e3 to support the knight and finally to e4.',
      },
      {
        id: 'wing', name: 'Break on the queenside',
        fen: 'r1bq1rk1/pp2n1bp/2pp1np1/3Ppp2/2P1P3/2NN1P2/PP1BB1PP/R2Q1RK1 w - - 0 13',
        pgn: `13.Rc1 {The centre is blocked. Put a rook behind the c-pawn before opening the queenside.} f4
14.Be1 {From e1 the bishop can reach f2 to help defend your king.} g5
15.a4 {Prepare a5. Black is advancing towards your king, so make threats on the other wing.} b6
16.b4 {Control c5 and prepare to open a file with a pawn exchange.} c5
17.a5 {Black closed the c-file. Attack the base of the pawn chain on b6 instead.} Ng6
18.Nb5 {Attack d6. Black’s c-pawn has moved past the square where it could chase your knight.}`,
        end: 'In a closed centre, look to the wings. When Black blocked one route with …c5, a5 attacked b6 and the knight gained b5.',
      },
      {
        id: 'tempo', name: 'Develop with tempo',
        fen: 'r1bq1rk1/pp3p1p/5np1/2ppb3/7B/2PBP3/PP1N1PPP/R2QK2R w KQ - 0 12',
        pgn: `12.f4 {Attack the bishop on e5. Next, bring your queen to f3 to support the pawn.} Bb8
13.Qf3 {Develop the queen behind the f-pawn. The bishop on h4 pins the knight to Black’s queen.} Qb6
14.Bxf6 {The knight is free to move. Take it now to draw the queen to f6.} Qxf6
15.O-O-O {Castle long. Your king leaves the centre and your rook comes to d1 in one move.} d4
16.Ne4 {Attack the queen on f6 while moving the knight to a central square.} Qc6
17.Bc4 {Clear d3 for the rook and point the bishop at f7.} Bg4
18.Qxg4 {Take the bishop that attacks your queen. Black can take the knight, so count both captures.} Qxe4`,
        end: 'Look for a move that improves a piece and makes a threat. Ne4 centralised the knight while forcing Black to deal with the attack on the queen.',
      },
    ],
  },
];

export const courseById = (id) => COURSES.find((c) => c.id === id) || null;
export const lineById = (c, id) => (c && c.lines.find((l) => l.id === id)) || null;
export const lineKey = (courseId, lineId) => `${courseId}/${lineId}`;

// Move text with notes, as above: the moves (SAN as written, and UCI) and notes[i], the note on move i (or '').
// Throws on an illegal move: the unit tests read every line.
export function parseLine(text, fen = START_FEN) {
  const p = new Position(fen), sans = [], uci = [], notes = [];
  for (const [, note, tok] of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (note !== undefined) { if (!sans.length || notes[sans.length - 1]) throw new Error(`stray note: ${note}`); notes[sans.length - 1] = note.trim(); continue; }
    const san = tok.replace(/^\d+\.(\.\.)?/, '');
    if (!san) continue;
    const m = p.moveFromSan(san);
    if (!m) throw new Error(`illegal move ${san} after ${sans.join(' ')}`);
    sans.push(p.san(m)); uci.push(p.uci(m)); p.make(m);
  }
  for (let i = 0; i < sans.length; i++) notes[i] ||= '';
  return { fen, sans, uci, notes };
}
const parsed = new Map();
export function readLine(c, l) { // parsed once per line
  const k = lineKey(c.id, l.id);
  if (!parsed.has(k)) parsed.set(k, parseLine(l.pgn, l.fen));
  return parsed.get(k);
}
// "1.e4 e5 2.Nf3 Nc6 3.Bc4" from a course's key moves.
export function moveText(sans, from = 0) {
  return sans.map((s, i) => { const n = from + i; return n % 2 === 0 ? `${n / 2 + 1}.${s}` : i === 0 ? `${(n + 1) / 2}…${s}` : s; }).join(' ');
}

// ---------------------------------------------------------------- the schedule (a Leitner system)
// Progress (the neutrochess:v1:courses key): { lines: { 'course/line': { learnt, box, due, done, drills, misses, at } } }.
// learnt: when Learn first reached the end; done: the first clean drill after that (the line is then learnt for good);
// box 0-5 and due: when it comes back. Every change goes through store.update, so it's applied to what's stored.
export const DAY = 864e5;
export const DAYS = [0, 1, 3, 7, 14, 30]; // a line in box n is due n's days after its last clean drill
const entry = (data, key) => ((data.lines ||= {})[key] ||= { learnt: 0, box: 0, due: 0, done: 0, drills: 0, misses: 0, at: 0 });
// Learn reached the end of the line: it's drillable, and due now.
export function markLearnt(data, key, at = Date.now()) {
  const e = entry(data, key);
  if (!e.learnt) { e.learnt = at; e.due = at; }
  e.at = at;
  return data;
}
// A mistake or a hint in a drill: back to box 0, due now. Recorded the moment it happens.
export function markMissed(data, key, at = Date.now()) {
  const e = entry(data, key);
  e.learnt ||= at; e.box = 0; e.due = at; e.misses++; e.drills++; e.at = at;
  return data;
}
// A clean drill: up a box, and due again after that box's days.
export function markClean(data, key, at = Date.now()) {
  const e = entry(data, key);
  e.learnt ||= at; e.done ||= at; e.box = Math.min(DAYS.length - 1, e.box + 1); e.due = at + DAYS[e.box] * DAY; e.drills++; e.at = at;
  return data;
}

// A line's state: 'new' (never learnt), 'due', or 'learnt' (done, and not due yet).
export function lineState(data, key, now = Date.now()) {
  const e = data.lines && data.lines[key];
  if (!e || !e.learnt) return { state: 'new' };
  return { state: e.done && e.due > now ? 'learnt' : 'due', box: e.box, due: e.due, done: !!e.done };
}
export function courseProgress(data, c, now = Date.now()) {
  const st = c.lines.map((l) => lineState(data, lineKey(c.id, l.id), now));
  const learnt = st.filter((s) => s.done).length;
  return { lines: c.lines.length, learnt, due: st.filter((s) => s.state === 'due').length, fresh: st.filter((s) => s.state === 'new').length, complete: learnt === c.lines.length, started: st.some((s) => s.state !== 'new') };
}
// What a drill takes: the lines that are due, most overdue first. With nothing due, every learnt line, weakest first
// (lowest box, then the one due soonest). Never a line you haven't learnt.
export function drillQueue(data, c, now = Date.now()) {
  const learnt = c.lines.map((l) => ({ id: l.id, s: lineState(data, lineKey(c.id, l.id), now) })).filter((x) => x.s.state !== 'new');
  const due = learnt.filter((x) => x.s.state === 'due').sort((a, b) => a.s.due - b.s.due);
  return (due.length ? due : learnt.sort((a, b) => a.s.box - b.s.box || a.s.due - b.s.due)).map((x) => x.id);
}
// What the course's start button does: drill what's due, else learn the next new line, else drill everything.
export function nextStep(data, c, now = Date.now()) {
  const p = courseProgress(data, c, now), q = drillQueue(data, c, now);
  if (p.due) return { kind: 'drill', lines: q, due: true };
  const fresh = c.lines.find((l) => lineState(data, lineKey(c.id, l.id), now).state === 'new');
  if (fresh) return { kind: 'learn', lines: [fresh.id] };
  return { kind: 'drill', lines: q, due: false };
}
// "in 3 days", "tomorrow", "today": when a learnt line comes back.
export function dueText(due, now = Date.now()) {
  const d = Math.ceil((due - now) / DAY);
  return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`;
}

// ---------------------------------------------------------------- from a game to a course
// The deepest position of a game (within its first `plies`) that's on a course line, transpositions included:
// { course, line, ply } (ply: how far into the game), or null. key(pos) identifies a position.
let index = null;
export function findCourse(ucis, plies = 30) {
  const key = (p) => p.fen().split(' ').slice(0, 3).join(' ');
  if (!index) {
    index = new Map();
    for (const c of COURSES) for (const l of c.lines) {
      if (c.kind !== 'opening') continue;
      // A game is in the course once it reaches the course's key moves (1.e4 e5 2.Nf3 Nc6 3.Bc4, not just 1.e4), or for
      // a line that leaves them early (the Nimzo course's 3.Nf3), one move after it leaves.
      const r = readLine(c, l), p = new Position(r.fen), k = c.key.split(' '), d = k.findIndex((s, i) => r.sans[i] !== s);
      const from = d < 0 ? k.length - 1 : d + 1;
      r.uci.forEach((u, i) => { p.make(p.moveFromUci(u)); const q = key(p); if (i >= from && (!index.has(q) || index.get(q).depth < i)) index.set(q, { course: c.id, line: l.id, depth: i }); });
    }
  }
  const p = new Position();
  let found = null;
  for (let i = 0; i < Math.min(plies, ucis.length); i++) {
    const m = p.moveFromUci(ucis[i]);
    if (!m) break;
    p.make(m);
    const hit = index.get(key(p));
    if (hit) found = { course: hit.course, line: hit.line, ply: i + 1 };
  }
  return found;
}

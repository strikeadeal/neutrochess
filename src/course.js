// Courses (DECISIONS §32): the courses, reading their lines, and the drill schedule. No DOM and no engine:
// unit-tested in Node (test/courses.test.mjs also checks every move with the review's engine and categories).
//
// An opening line inherits the course colour unless it names its own. A line is move text with notes in braces, each note about the move just before
// it, and `end`, what to remember. `fen` (optional) starts a line from a position: used by the legacy lessons.
// `key` is the course's defining moves, shown on the Courses screen.
import { Position, START_FEN } from './chess.js';
import { plans } from './principles.js';
import { endings } from './endings.js';

export const COURSES = [
  {
    id: 'italian', kind: 'opening', side: 'w', name: 'Italian Game', key: 'e4 e5 Nf3 Nc6 Bc4',
    about: 'Put your bishop on c4, aiming at f7: the square next to Black’s king that only the king defends. Then build a centre with c3 and d4 and castle. For when Black answers 1.e4 with 1…e5, then 2…Nc6 or 2…Nf6.',
    info: {
      overview: 'The Italian Game starts 1.e4 e5 2.Nf3 Nc6 3.Bc4. Your bishop goes to c4, where it aims at f7: the square next to Black’s king that only the king defends. Then you build a centre with c3 and d4, and castle. The same plan works whether Black answers 3…Bc5 or 3…Nf6, and the course also meets 2…Nf6, the Petrov. As Black, aim your bishop at f2 and castle, or attack e4 with a knight and meet Ng5 with …d5.',
      principles: [
        ['Aim at f7.', 'From c4 your bishop aims at f7 and watches d5. Keep it on that diagonal: against 6…Bb6 it steps back with 8.Bb3, where a later …d5 can’t hit it and it still aims at f7.'],
        ['Build a centre with c3 and d4.', 'c3 prepares d4. When Black takes on d4, take back with the c-pawn: two pawns side by side on d4 and e4. Time d4 so it hits two things at once, the bishop on c5 and the pawn on e5.'],
        ['Castle, and develop every piece.', 'In the 4.d3 lines you castle before c3 and d4. Your last knight comes out to c3 or d2, where it guards e4. In the …d6 line, 7.h3 first stops Black’s bishop pinning your knight from g4.'],
      ],
      purpose: 'Quick development and a pawn centre, with your king castled, so your pieces are ready when the centre opens. Against the Petrov the goals are the same: 5.d4, Bd3, castle, and Re1 against the knight on e4.',
      themes: [
        ['Pressure on d5.', 'In the Giuoco Piano, Black hits back with …d5. After the trades on d5, 10.Qb3 lines your queen up behind the bishop against the knight on d5, and attacks b7 as well.'],
        ['An isolated d-pawn.', 'After those trades your pawn on d4 has no pawn beside it. The e-file is open for a rook, and Black blocks the pawn with a knight on d5, guarded again by …Nce7.'],
        ['Space on the queenside.', 'Against 6…Bb6, 7.a4 gains space: a5 next would chase the bishop on b6. Then Bb3 and Nbd2, and d4 when you’re ready.'],
      ],
    },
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
        end: 'Play c3 and d4. When Black’s bishop retreats, play h3, castle and develop your last knight.',
      },
      {
        id: 'two-knights', name: 'Two Knights: 4.d3',
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 {The Two Knights: Black attacks e4 instead of copying your bishop.} 4.d3 {Defend e4 calmly with a pawn. Sharper ideas can wait.}
Bc5 5.O-O {Castle first.} d6 6.c3 {Prepare d4, as in the Giuoco Piano.} O-O 7.Nbd2 {Develop your last knight and guard e4.}
a6 8.Bb3 {Step back before …b5 can attack the bishop. Keep aiming at f7.} Ba7 9.Re1 {Support e4 again before opening the centre.}`,
        end: 'Against the Two Knights, castle and prepare d4 with c3. Bring the knight to d2 and the rook to e1 so e4 is well defended.',
      },
      // Added later (DECISIONS §36): the replies NeutroChess's own opponents play most often that the first three missed.
      {
        id: 'petrov', name: 'Petrov: 2…Nf6', added: true,
        pgn: `1.e4 e5 2.Nf3 Nf6 {The Petrov: Black attacks e4 instead of defending e5.} 3.Nxe5 {Take the pawn on e5.}
d6 {Black kicks your knight before taking back on e4.} 4.Nf3 {Back to f3, where it’s safe.} Nxe4 {Now Black wins the pawn back.}
5.d4 {Take the centre with your other pawn.} d5 {Black guards the knight with a pawn.} 6.Bd3 {Develop, and aim the bishop at the knight on e4.}
Nc6 7.O-O {Castle.} Be7 8.Re1 {The rook joins the bishop against the knight on e4.}`,
        end: 'Against 2…Nf6: take on e5, go back to f3 when …d6 kicks the knight, then d4, Bd3, castle and Re1 against the knight on e4.',
      },
      {
        id: 'na5', name: 'Giuoco Piano: 10…Na5', added: true,
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Bd2 Bxd2+ 8.Nbxd2 d5 9.exd5 Nxd5
10.Qb3 {Your queen lines up behind the bishop against the knight on d5.} Na5 {The knight attacks your queen and your bishop at once.}
11.Qa4+ {Move the queen with check, so Black has no time to take your bishop.} c6 {Black blocks the check with a pawn.}
12.Bxd5 {Your bishop was attacked: take the knight on d5 with it.} Qxd5`,
        end: 'Against 10…Na5: Qa4+ first, then take the knight on d5 with your bishop. Castle next.',
      },
      {
        id: 'bb6', name: 'Two Knights: 6…Bb6', added: true,
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Bc5 5.O-O d6 6.c3 Bb6 {Black steps the bishop back before d4 can hit it.}
7.a4 {Gain space: a5 next would chase the bishop.} a6 {Black makes room for the bishop on a7.}
8.Bb3 {Step back now, so a later …d5 can’t hit the bishop. It still aims at f7.} O-O 9.Nbd2 {Develop your last knight. It guards e4 and your bishop on b3.}`,
        end: 'Against 6…Bb6: a4 for space, Bb3 so that …d5 can’t hit the bishop, and Nbd2, which guards e4 and b3.',
      },
      {
        id: 'quiet', name: 'Giuoco Piano', added: true, side: 'b',
        pgn: `1.e4 e5 {Match White’s centre and open your bishop’s diagonal.} 2.Nf3 Nc6 {Defend e5 with a developing move.}
3.Bc4 Bc5 {Aim at f2. Only White’s king guards it.} 4.c3 Nf6 {Attack e4 before White can push d4.}
5.d3 d6 {Support e5 and let your other bishop out.} 6.O-O O-O {Castle while your pawn on f7 blocks the bishop.}
7.Re1 a6 {Make room on a7 for your bishop if White plays b4.}`,
        end: 'White is taking time over d4. Castle, support e5 and give your bishop a way to stay on the diagonal to f2.',
      },
      {
        id: 'polerio', name: 'Two Knights', added: true, side: 'b',
        pgn: `1.e4 e5 {Take a share of the centre.} 2.Nf3 Nc6 {Protect e5.} 3.Bc4 Nf6 {Attack e4. Watch for both pieces aiming at f7.}
4.Ng5 d5 {Block the bishop’s path to f7 and attack it.} 5.exd5 Na5 {Chase the bishop instead of taking the pawn back.}
6.Bb5+ c6 {Block the check and hit the bishop again.} 7.dxc6 bxc6 {Take back with another attack on the bishop.}
8.Be2 h6 {Now chase the knight.} 9.Nf3 e4 {Gain another move by attacking the knight again.}`,
        end: 'After the attack on f7, give up a pawn to chase the bishop. Then …h6 and …e4 keep White’s knight on the move.',
      },
    ],
  },
  {
    id: 'london', kind: 'opening', side: 'w', name: 'London System', key: 'd4 d5 Bf4',
    about: 'Play 1.d4 and bring your dark-squared bishop out to f4 before e3 shuts it in. Then the same set-up against almost anything: pawns on c3, d4 and e3, knights on d2 and f3, bishop on d3, and castle.',
    info: {
      overview: 'The London System is a set-up more than a sequence. Play 1.d4, bring your dark-squared bishop out with 2.Bf4, then build the same shape against almost anything: pawns on c3, d4 and e3, knights on d2 and f3, a bishop on d3, and castle. Because the plan rarely changes, there’s little to memorise. As Black, challenge d4 with …c5. Develop your bishop before …e6 or send your queen to b6 to attack b2.',
      principles: [
        ['Bishop out before e3.', 'Play Bf4 first, because a pawn on e3 would shut the bishop in behind it. Then e3 supports d4 and opens a path for your other bishop.'],
        ['The triangle: c3, d4 and e3.', 'Your pawns on c3 and e3 both guard d4. When Black hits it with …c5, a pawn can take back on d4, so you keep a pawn in the centre.'],
        ['Same pieces, same squares.', 'Knight to d2 first, where it watches e4 and c4. Then Ngf3, Bd3 aimed at h7, and castle. Against a King’s Indian set-up with …g6, Be2 is the calmer square for the bishop.'],
      ],
      purpose: 'Every piece out and d4 held by pawns, reached the same way against almost anything Black plays. From there you choose when to strike: e4 in the centre, or pressure on h7.',
      themes: [
        ['The e4 break.', 'Once your pieces are out, e4 strikes at d5. In the …Qb6 line it comes as 9.e4, with your knight on d2 backing it up.'],
        ['Watch b2.', 'With your bishop on f4, nothing guards b2, and …Qb6 hits it. Meet the queen with Qb3. If …c4 then attacks your queen, trade on b6 when Black can only take back with the a-pawn, or step back to c2, where your queen still guards b2.'],
        ['Kingside pressure.', 'Your bishop on d3 aims at h7, and so does the queen that takes back on d3 in the …Bf5 line. If Black swaps bishops on g3, take back with the h-pawn: it half-opens the h-file for a rook.'],
      ],
    },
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
      {
        id: 'nf6-c5', name: 'Against 1…Nf6 and 3…c5', added: true,
        pgn: `1.d4 Nf6 2.Bf4 d5 3.e3 c5 {Black hits your centre at once.} 4.c3 {The triangle again: c3, d4 and e3.} Nc6
5.Nd2 {The knight goes to d2 first, as in your other lines.} g6 {Black will put the bishop on g7.} 6.Ngf3 Bg7 {Nothing guards the pawn on c5.}
7.dxc5 {Take the pawn on c5.} O-O 8.h3 {Keep the knight off g4 and give your bishop on f4 a retreat to h2.}`,
        end: 'Against …Nf6 and …c5: the triangle, Nd2 and Ngf3. Once Black’s bishop is on g7, take on c5 and play h3 to give your bishop room.',
      },
      {
        id: 'qb6', name: 'Against …Qb6 after …Nc6', added: true,
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nd2 c5 5.c3 Nc6 6.Ngf3 Qb6 {Black’s queen hits b2, as in your …c5 line.}
7.Qb3 {Meet the queen with yours, defending b2.} c4 {The pawn attacks your queen.} 8.Qc2 {This time, step back: from c2 the queen still guards b2.}
Bd7 9.e4 {Strike in the centre: e4 attacks the pawn on d5.}`,
        end: 'Against …Qb6 here: Qb3. When …c4 hits your queen, step back to c2, where it still guards b2, then strike with e4.',
      },
      {
        id: 'active', name: 'Active bishop', added: true, side: 'b',
        pgn: `1.d4 d5 {Hold the centre and keep an eye on e4.} 2.Bf4 Nf6 {Bring out a knight to control e4 as well.}
3.e3 c5 {Challenge the pawn on d4 before White plays c3.} 4.c3 Nc6 {Add pressure on d4.}
5.Nd2 Bf5 {Bring the bishop out while the diagonal is open.} 6.Ngf3 e6 {Support d5 and clear the way for your other bishop.}`,
        end: 'Challenge d4 with …c5 and …Nc6. Get your bishop to f5 before …e6 shuts it in.',
      },
      {
        id: 'steinitz', name: 'Steinitz', added: true, side: 'b',
        pgn: `1.d4 d5 {Take space and control e4.} 2.Bf4 c5 {Hit d4 before White can support it.} 3.e3 Nc6 {Attack d4 again.}
4.c3 Qb6 {The bishop left c1. Who guards b2 now?} 5.Qb3 c4 {Chase the queen and close the queenside.}
6.Qc2 e5 {Attack the bishop on f4 and the pawn on d4.} 7.dxe5 Bf5 {Attack the queen with a developing move.} 8.Qc1 f6 {Challenge the extra pawn on e5.}`,
        end: 'Use the exposed b-pawn to draw the queen out. After …c4 and …e5, your bishop can develop with a threat.',
      },
    ],
  },
  {
    id: 'scotch', kind: 'opening', side: 'w', name: 'Scotch Gambit', key: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4',
    about: 'Strike at once with 3.d4, and when Black takes, develop instead of taking back: 4.Bc4 aims at f7. You can win the pawn back later, or offer a second one with c3 for quick development and open lines. For when Black answers 1.e4 with 1…e5, then 2…Nc6 or 2…Nf6.',
    info: {
      overview: 'The Scotch Gambit strikes at once with 3.d4. When Black takes, you don’t take back: 4.Bc4 develops and aims at f7, and the pawn on d4 can wait. You can win it back later, or offer a second pawn with 5.c3 for quick development and open lines. Against 2…Nf6, the Petrov, the course plays 3.d4 as well. As Black, give back material when it helps you develop. Strike with …d5 to hit the bishop on c4.',
      principles: [
        ['Develop first, take back later.', 'After 3…exd4, take the pawn back when that gains something: 8.cxd4 also attacks the bishop on c5, and 7.Nxd4 is safe once Bb5 pins the knight on c6 to Black’s king.'],
        ['Kick the knight with e5.', 'When Black’s knight comes to f6, push e5: the knight has to move. If …d5 then hits your bishop, pin the knight on c6 with Bb5, or take en passant if the knight has already jumped to e4.'],
        ['Checks gain time.', 'While Black’s king is still in the centre, look for checks and double attacks. Against 5…dxc3, 6.Bxf7+ drags the king out, and 7.Qd5+ checks and attacks the bishop on c5, which you then take with check.'],
      ],
      purpose: 'Get your pieces out fast and open lines while Black’s king is still in the centre, giving a pawn for time. In most of the course’s lines you win it back within a few moves, and in the f7 trick Black’s king also loses the right to castle.',
      themes: [
        ['The pin on c6.', 'Bb5 pins the knight to Black’s king. Trading on c6 leaves Black with doubled c-pawns, as 8.Bxc6 does in the 4…Nf6 line.'],
        ['Kick the knight on e4.', 'Black’s knight often lands on e4. Attack it with pieces, as Nc3 and Qc2 do in the 5.c3 line, or with pawns: f3 kicks it, then f4 gains space and guards e5.'],
        ['Open files and diagonals.', 'Against 3…exd4 in the Petrov, Re1+ gives check on the open e-file. Against 3…Nxe4, Qh5 lines your queen up with the bishop on d3 against h7.'],
      ],
    },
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
      {
        id: 'petrov', name: 'Petrov: 2…Nf6 3.d4', added: true,
        pgn: `1.e4 e5 2.Nf3 Nf6 {The Petrov: Black attacks e4 instead of defending e5.} 3.d4 {Strike in the centre, as in the Scotch.} Nxe4 {Black takes your e-pawn.}
4.Bd3 {Develop, and attack the knight.} d5 {Black guards the knight.} 5.Nxe5 {Now win your pawn back.} Nd7 {Black challenges your knight.}
6.Nxd7 {Trade knights.} Bxd7 7.O-O {Castle.} Bd6 8.c4 {Attack d5, the pawn that guards the knight on e4.} c6 9.cxd5 cxd5
10.Nc3 {Attack the knight on e4 again.} Nxc3 11.bxc3 O-O 12.Qh5 {Your queen and bishop both aim at h7.}`,
        end: 'Against 2…Nf6: d4 and Bd3. Win the pawn back with Nxe5, castle, hit d5 with c4, and bring the queen to h5.',
      },
      {
        id: 'petrov-exd4', name: 'Petrov: 3…exd4', added: true,
        pgn: `1.e4 e5 2.Nf3 Nf6 3.d4 exd4 {Black takes in the centre instead.} 4.e5 {Push, attacking the knight on f6.} Ne4
5.Qxd4 {Win the pawn back, and attack the knight on e4.} d5 {Black guards the knight.} 6.exd6 {Take en passant: your pawn captures the d-pawn that just passed it.}
Nxd6 7.Bd3 {Develop towards the kingside.} Nc6 {The knight attacks your queen.} 8.Qf4 {Step away. The queen stays active on f4.} g6 9.O-O Bg7
10.Re1+ {Check on the open e-file.}`,
        end: 'Against 3…exd4: e5 and Qxd4. Take en passant after …d5, then Bd3, Qf4, castle and check on the e-file.',
      },
      {
        id: 'ne4', name: 'Against 4…Nf6 5.e5 Ne4', added: true,
        pgn: `1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Nf6 5.e5 Ne4 {The knight jumps forward instead of retreating.} 6.O-O {Castle.}
d5 {Black hits your bishop.} 7.exd6 {Take en passant: your pawn captures the d-pawn that just passed it.} Nxd6 {Black takes back, attacking your bishop.}
8.Bb3 {Step back. The bishop still aims at f7.}`,
        end: 'Against 5…Ne4: castle, take en passant when …d5 hits your bishop, and step back to b3, still aiming at f7.',
      },
      {
        id: 'dubois', name: 'Dubois–Réti', added: true, side: 'b',
        pgn: `1.e4 e5 {Claim the centre.} 2.Nf3 Nc6 {Defend your pawn.} 3.d4 exd4 {Open the centre while White’s king is still there.}
4.Bc4 Nf6 {Attack e4 instead of guarding the extra pawn again.} 5.O-O Nxe4 {Take the pawn. Be ready for a pin on the e-file.}
6.Re1 d5 {Guard the knight and attack the bishop.} 7.Bxd5 Qxd5 {Take back and keep the knight defended.}
8.Nc3 Qa5 {Get out of the knight’s reach.} 9.Nxe4 Be6 {Develop and prepare to castle.}`,
        end: 'When the rook pins your knight, …d5 protects it and attacks the bishop. Give the knight back for the bishop and finish developing.',
      },
      {
        id: 'haxo', name: 'Haxo Gambit', added: true, side: 'b',
        pgn: `1.e4 e5 {Open your bishop’s diagonal.} 2.Nf3 Nc6 {Defend e5 and develop.} 3.d4 exd4 {Take the pawn and open the e-file on your side.}
4.Bc4 Bc5 {Guard d4 while aiming at f2.} 5.c3 Nf6 {Leave the pawn on d4 and attack e4.}
6.O-O Nxe4 {Take the central pawn.} 7.cxd4 d5 {Your bishop is under attack. Hit White’s bishop and guard your knight.}
8.dxc5 dxc4 {Take the bishop. Now watch the open d-file.}`,
        end: 'Develop with …Bc5 and …Nf6. When White’s pawn attacks your bishop, look for a counterattack with …d5.',
      },
    ],
  },
  {
    id: 'caro', kind: 'opening', side: 'b', name: 'Caro-Kann Defence', key: 'e4 c6',
    about: 'Answer 1.e4 with 1…c6, so that after …d5 you can take back on d5 with a pawn and keep one in the centre. Bring your light-squared bishop out before …e6 shuts it in. Solid, with simple plans.',
    info: {
      overview: 'The Caro-Kann answers 1.e4 with 1…c6, then …d5. The c-pawn backs up d5, so if White trades on d5 you take back with a pawn and keep one in the centre. Your light-squared bishop comes out before …e6, and the plans stay simple. As White, gain space with e5 or develop a knight to e4. In both lines the h-pawn helps chase Black’s bishop.',
      principles: [
        ['Challenge e4 with …d5.', 'Play …c6 first, so that d5 is backed by a pawn. Then meet each reply: take on e4 against 3.Nc3, take back with the c-pawn against 3.exd5, and against 3.e5, where the centre is blocked, hit it from the side.'],
        ['Bishop out before …e6.', 'Bring your light-squared bishop to f5 or g4 first, because …e6 would shut it in. Once it’s out, …e6 backs up d5 and opens the way for your other bishop.'],
        ['Hit d4.', 'When White’s pawn stands on e5, the pawn on d4 holds it up. …c5 attacks d4, and …Nc6 adds pressure. In the Advance, your other knight can come round by e7 to c6 as well.'],
      ],
      purpose: 'A pawn structure with no doubled or isolated pawns, simple development, and your light-squared bishop outside the pawn chain. You keep a pawn on d5 or take on e4, and when White’s pawns block the centre, …c5 hits them from the side.',
      themes: [
        ['Trade the bishop once it’s done its job.', 'Your light-squared bishop came out before …e6, so trading it is fine: …Bxd3 in the Classical, …Bxf3 in the Two Knights. Then …e6 and your other pieces follow.'],
        ['The half-open c-file.', 'In the Exchange, once you take back on d5 with the c-pawn, there’s no pawn of yours on the c-file, so your rooks can use it. White has the e-file in the same way.'],
        ['Answer a pawn push.', 'When White pushes a kingside pawn, stop it or hit back in the centre: …h5 holds the h-pawn after 6.h4 in the Classical, and …d4 kicks the knight on c3 after 6.g4.'],
      ],
    },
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
      {
        id: 'nf3', name: '2.Nf3, and 6.g4', added: true,
        pgn: `1.e4 c6 2.Nf3 {White develops before choosing d4 or Nc3.} d5 {Challenge e4, as always.} 3.Nc3 {Now it’s the position of your Two Knights line.}
Bg4 4.h3 Bxf3 5.Qxf3 e6 6.g4 {White pushes a pawn on the kingside.} d4 {Hit the knight on c3 with the pawn.} 7.Ne2 c5 {Support the pawn on d4.}
8.Bg2 Nc6 {Develop, and guard d4 again.}`,
        end: 'Against 2.Nf3: …d5, and after 3.Nc3 play your Two Knights line. If White pushes g4, …d4 kicks the knight, then …c5 and …Nc6.',
      },
      {
        id: 'nxd4', name: 'Advance: 8.Nxd4', added: true,
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.O-O Nc6 7.c3 cxd4 8.Nxd4 {White takes back with the knight instead of a pawn.}
Nxd4 {Trade knights.} 9.cxd4 Ne7 {Your other knight heads for c6, to hit d4 again.} 10.Nc3 Nc6 {Now it attacks d4.}`,
        end: 'Against 8.Nxd4: trade knights, then bring your other knight round by e7 to c6, where it hits d4 again.',
      },
      {
        id: 'tal', name: 'Tal Variation', added: true, side: 'w',
        pgn: `1.e4 {Take the centre and open your bishop’s diagonal.} c6 2.d4 {Claim more space before Black plays …d5.} d5
3.e5 {Push past the attack and keep a knight off f6.} Bf5 4.h4 {Prepare to chase the bishop with g4 and h5.} h5
5.Bd3 {Offer to swap Black’s active bishop.} Bxd3 6.Qxd3 {Take back and aim along the diagonal to h7.} e6
7.Bg5 {Develop with an attack on the queen.}`,
        end: 'Push e5 for space. If Black stops your h-pawn with …h5, trade bishops on d3 and use g5 for your other bishop.',
      },
      {
        id: 'long', name: 'Classical push', added: true, side: 'w',
        pgn: `1.e4 {Take space.} c6 2.d4 {Put both pawns in the centre.} d5 3.Nc3 {Defend e4 with a knight.} dxe4
4.Nxe4 {Take back and put the knight in the centre.} Bf5 5.Ng3 {Make the bishop move again.} Bg6 6.h4 {Threaten h5, trapping the bishop.} h6
7.Nf3 {Develop and guard d4.} Nd7 8.h5 {Gain space and chase the bishop to h7.} Bh7 9.Bd3 {Offer a trade on your terms.} Bxd3 10.Qxd3 {Take back and clear d1 for castling long.}`,
        end: 'Chase the bishop with your knight and h-pawn. After the swap on d3, your pawn on h5 still takes space near Black’s king.',
      },
    ],
  },
  {
    id: 'nimzo', kind: 'opening', side: 'b', name: 'Nimzo-Indian Defence', key: 'd4 Nf6 c4 e6 Nc3 Bb4',
    about: 'Answer 1.d4 with 1…Nf6 and 2…e6. If White plays Nc3, pin it with …Bb4: a pinned knight can’t move, so it can’t fight for e4. Take on c3 when it doubles White’s pawns. If White plays Nf3 instead of Nc3, play …d5: a Queen’s Gambit Declined. Against the London’s 2.Bf4, play …d5 and …c5.',
    info: {
      overview: 'The Nimzo-Indian answers 1.d4 with 1…Nf6 and 2…e6. When White’s knight comes to c3, pin it with 3…Bb4: the pinned knight can’t move, so it can’t fight for e4. Against 3.Nf3 the course plays …d5, a Queen’s Gambit Declined, and against the London’s 2.Bf4, …d5 and …c5. As White, prepare to castle before opening the centre, or use your queen to take back on c3 without doubling your pawns.',
      principles: [
        ['Pin, then take when it doubles the pawns.', 'Keep the pin until it pays to take. When a3 asks your bishop, take on c3: if a pawn takes back, White’s c-pawns are doubled. Against 4.Qc2 the queen takes back, but White has spent moves on the queen and the a-pawn.'],
        ['Castle, then …d5 and …c5.', 'Castle early, claim the centre with …d5, and hit d4 from the side with …c5. …Nc6 adds more pressure on d4.'],
        ['Take on c4 when it costs White a move.', 'Wait until White’s bishop has moved to d3, or the queen to c3, then play …dxc4: the piece that takes back has to move again.'],
      ],
      purpose: 'Fight for the centre, especially e4, with pieces as much as pawns. You give your bishop for the knight on c3, and in return White gets doubled c-pawns or loses time. Doubled pawns become your target.',
      themes: [
        ['Doubled c-pawns.', 'After the trade on c3 in the 4.a3 line, White’s pawns on c3 and c4 are a target: …c5 stops the c4 pawn advancing, and …b6 prepares your bishop on a6 against it.'],
        ['Bishop for knight.', 'Taking on c3 gives White both bishops against your one. In return the knight that fought for e4 is gone, and if a pawn takes back, White’s c-pawns are doubled.'],
        ['Your light-squared bishop.', 'With …b6 it comes to b7, on the long diagonal, as in the 3.Nf3 and London lines. In the 4.Qc2 line it can go to a6 instead, where it hits the queen on c4.'],
      ],
    },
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
      {
        id: 'nf3', name: '2.Nf3, then 4.e3', added: true,
        pgn: `1.d4 Nf6 2.Nf3 {White develops instead of playing c4.} e6 {Keep to your plan.} 3.c4 {Now it’s the position of your 3.Nf3 line.} d5
4.e3 {White supports d4 and opens a path for the bishop on f1.} Be7 5.Nc3 O-O 6.Bd3 dxc4 {Take the pawn, so the bishop has to move again to take back.}
7.Bxc4 c5 {Hit d4 from the side, as in your 4.e3 line.} 8.O-O a6 {Make room: …b5 next would chase the bishop.}`,
        end: 'Against 2.Nf3: …e6, then …d5 after c4. If White plays e3: …Be7, castle, …dxc4 once the bishop is on d3, then …c5 and …a6.',
      },
      {
        id: 'london', name: 'London: 2.Bf4', added: true,
        pgn: `1.d4 Nf6 2.Bf4 {The London System.} d5 {Take the centre.} 3.e3 c5 {Hit d4 at once.} 4.c3 {White supports d4.} Nc6 5.Nd2 e6 {Solid, and it opens the way for your bishop.}
6.Ngf3 Bd6 {Challenge White’s bishop.} 7.Bg3 O-O 8.Bd3 b6 {Your light-squared bishop will come to b7.}`,
        end: 'Against the London: …d5, …c5 and …Nc6 against d4, then …e6 and …Bd6 to challenge the bishop. Castle and play …b6.',
      },
      {
        id: 'rubinstein', name: 'Rubinstein', added: true, side: 'w',
        pgn: `1.d4 {Claim the centre.} Nf6 2.c4 {Fight for d5.} e6 3.Nc3 {Prepare e4.} Bb4
4.e3 {Support d4 and free your bishop.} O-O 5.Bd3 {Aim at h7.} d5 6.Nf3 {Guard d4 and prepare to castle.} c5
7.O-O {Get out of the pin before opening the centre.} Nc6 8.cxd5 {Exchange your c-pawn for Black’s d-pawn.} exd5
9.dxc5 {Leave Black with an isolated d-pawn.} Bxc5 10.a3 {Keep Black’s pieces off b4 and prepare b4.}`,
        end: 'Castle out of the pin, then trade on d5 and c5. Black has no pawn to defend d5 now. Try to stop it advancing.',
      },
      {
        id: 'classical-queen', name: 'Classical pin', added: true, side: 'w',
        pgn: `1.d4 {Take space in the centre.} Nf6 2.c4 {Control d5.} e6 3.Nc3 {Add another guard to d5.} Bb4
4.Qc2 {Back up your knight so the queen can take back.} O-O 5.a3 {Make the bishop choose.} Bxc3+ 6.Qxc3 {Keep both bishops and leave your pawns together.} d5
7.Bg5 {Pin the knight to the queen.} dxc4 8.Qxc4 {Take back. Your queen still helps defend d4.}`,
        end: 'Put the queen on c2 before a3. When Black takes on c3, take back with the queen to keep your pawns together.',
      },
    ],
  },
  {
    id: 'kid', kind: 'opening', side: 'b', name: 'King’s Indian Defence', key: 'd4 Nf6 c4 g6',
    about: 'Let White build a big centre, then attack it. Put your bishop on g7, castle, and strike with …e5 or …c5. When White closes the centre with d5, your play is on the kingside with …f5. For when White plays 1.d4, then 2.c4, 2.Nf3 or the London’s 2.Bf4.',
    info: {
      overview: 'The King’s Indian lets White build a big centre, then attacks it. Your bishop goes to g7, you castle, and …d6 prepares …e5 or …c5 against d4. When White closes the centre with d5, your play is on the kingside with …f5. As White, close the centre with d5. Make room on the queenside with b4, or prepare g4 to slow Black’s kingside play.',
      principles: [
        ['Bishop to g7, and castle.', '…g6 and …Bg7 put your bishop on the long diagonal, aimed at the centre. Castle early, behind it.'],
        ['Let White build, then strike.', '…d6 guards e5 and prepares your own …e5 against d4. Against the Four Pawns and the London, …c5 hits d4 from the side instead.'],
        ['When the centre closes, play …f5.', 'After d5, move a knight out of the f-pawn’s way, as …Nd7 and …Nh5 do, then …f5 attacks e4 and starts your play on the kingside.'],
      ],
      purpose: 'Counter-attack. Instead of holding the centre with pawns, you let White take it, then hit it with pawns and pieces. Against the quieter fianchetto and London set-ups, the same ideas put pressure on d4 and b2.',
      themes: [
        ['Play on the kingside.', 'Once the centre is closed, …f5 starts your play there, and a knight back on f6 adds pressure on e4. In the 2.Nf3 line, …a5 stops White’s b4 for now.'],
        ['Pressure on e4.', 'In the Four Pawns, …c5 and …e6 open the centre. After the trades on d5, …Re8 and your knight both hit e4, and White must look after it.'],
        ['d4 and b2.', 'Against the fianchetto, …Qb6 eyes d4 and b2. Against the London it hits b2, which the bishop on f4 no longer guards.'],
      ],
    },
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
      {
        id: 'nf3', name: '2.Nf3, then 7.d5', added: true,
        pgn: `1.d4 Nf6 2.Nf3 {White develops instead of playing c4.} g6 3.c4 Bg7 4.Nc3 O-O {Castle first: …d6 can wait a move.} 5.e4 d6
6.Be2 {Now it’s the position of your Classical line.} e5 7.d5 {White closes the centre at once.} a5 {Stop b4 for now: the pawn on a5 would take it.}
8.Bg5 {White pins your knight to your queen.} h6 9.Bh4 Na6 {The knight heads for c5.} 10.Nd2 Qe8 {Unpin: your queen steps off the diagonal.}`,
        end: 'Against 2.Nf3: castle before …d6, then play your Classical. If White closes with d5 at once: …a5, …h6, …Na6 and …Qe8.',
      },
      {
        id: 'london', name: 'London: 2.Bf4', added: true,
        pgn: `1.d4 Nf6 2.Bf4 {The London System.} g6 3.e3 Bg7 4.Nf3 O-O 5.Be2 d6 6.O-O c5 {Hit d4 from the side, as in your Four Pawns line.}
7.c3 {White supports d4.} Nc6 8.h3 Qb6 {Your queen hits b2, which the bishop on f4 no longer guards.}`,
        end: 'Against the London: bishop to g7, castle and …d6, then …c5 and …Nc6 against d4, and …Qb6 against b2.',
      },
      {
        id: 'bayonet', name: 'Bayonet Attack', added: true, side: 'w',
        pgn: `1.d4 {Take space and open a path for your bishop.} Nf6 2.c4 {Control d5 with a second pawn.} g6 3.Nc3 {Back up e4.} Bg7
4.e4 {Build your centre while Black develops.} d6 5.Nf3 {Guard d4 and clear the way to castle.} O-O 6.Be2 {Your bishop steps out of the king’s way.} e5
7.O-O {Get your king safe before the centre changes.} Nc6 8.d5 {Close the centre and chase the knight.} Ne7
9.b4 {Gain space on the queenside and prepare c5.} Nh5 10.Re1 {Free f1 for your bishop and put the rook behind e4.}`,
        end: 'After d5 shuts the centre, push b4. Your c-pawn can now advance to c5 with support, before Black’s attack gets going.',
      },
      {
        id: 'makogonov', name: 'Makogonov', added: true, side: 'w',
        pgn: `1.d4 {Put a pawn in the centre.} Nf6 2.c4 {Take more space and control d5.} g6 3.Nc3 {Prepare e4.} Bg7
4.e4 {Put two pawns side by side in the centre.} d6 5.h3 {Keep Black’s knight off g4 so your bishop can use e3.} O-O
6.Be3 {Add another guard to d4.} e5 7.d5 {Lock the centre before you advance on the wing.} Na6
8.g4 {Your h-pawn backs this up. You now control f5.} Nc5 9.Qc2 {Defend e4 against the knight on c5.}`,
        end: 'Play h3 before Be3. When the centre closes, the same h-pawn supports g4, making it harder for Black to play …f5.',
      },
    ],
  },
  {
    id: 'sicilian', kind: 'opening', side: 'w', name: 'Sicilian Defence', key: 'e4 c5',
    about: 'Open the centre with Nf3 and d4. Look at Black’s fifth move to choose your attack. Against …a6 or …g6, bring your bishop to e3 and castle long. Against …e6, you can push g4 straight away.',
    info: {
      overview: 'The Sicilian starts 1.e4 c5. Black’s c-pawn attacks d4 from the side. In the Open Sicilian you play 2.Nf3 and 3.d4 as White. After Black takes, your knight lands in the centre. As Black, you keep both centre pawns and open the c-file for a rook or queen.',
      principles: [
        ['Look after e4.', 'After 4…Nf6 the knight attacks e4. As White, play 5.Nc3 to guard the pawn. As Black, you’ve made White spend a move defending it.'],
        ['Read Black’s pawn moves.', 'After 2…d6, the Najdorf’s 5…a6 keeps a knight off b5. The Dragon’s 5…g6 makes room for the bishop on g7. In the Scheveningen, 5…e6 leaves Black’s bishop behind the pawn.'],
        ['Notice the move order.', 'In the Sveshnikov, Black plays 2…Nc6 instead. After 5…e5 White’s knight can jump to b5. Black plays …d6 to guard the pawn, then …a6 to chase the knight.'],
      ],
      purpose: 'As White, use your quick development to attack before Black gets going on the queenside. As Black, make threats of your own. In the Najdorf your queen on c7 looks down the file towards White’s king after it castles long.',
      themes: [
        ['Kings on opposite wings.', 'In the English and Yugoslav attacks, Be3 and Qd2 clear the way to castle long. Your f-pawn supports a later g4. Black can attack on the other wing.'],
        ['A pawn chase.', 'In the Keres Attack you play 6.g4 before moving either bishop. After …h6 and h4, your rook goes to g1. When you push g5 the pawn attacks the knight on f6.'],
        ['A hole on d5.', 'In the Sveshnikov, Black’s c-pawn is gone and the e-pawn has advanced. Neither can drive a White piece off d5. Black gets space on the queenside with …b5.'],
      ],
    },
    lines: [
      {
        id: 'english', name: 'English Attack', side: 'w',
        pgn: `1.e4 {Take space and open your bishop’s diagonal.} c5 2.Nf3 {Prepare to open the centre with d4.} d6
3.d4 {Offer your d-pawn for Black’s c-pawn.} cxd4 4.Nxd4 {Bring your knight into the centre.} Nf6 5.Nc3 {Defend e4.} a6 {The Najdorf keeps your knight off b5.}
6.Be3 {Develop and guard the knight on d4.} e5 7.Nb3 {Step out of the pawn’s reach and keep an eye on d4.} Be6
8.f3 {Support e4 and prepare g4.} Be7 9.Qd2 {Join up with your bishop and clear d1.} O-O 10.O-O-O {Put your king on the other wing and a rook on d1.}`,
        end: 'Meet the Najdorf with Be3. If …e5 chases your knight, bring it back to b3. Play f3 and Qd2, then castle long.',
      },
      {
        id: 'yugoslav', name: 'Yugoslav Attack', side: 'w',
        pgn: `1.e4 {Claim the centre.} c5 2.Nf3 {Bring a knight within reach of d4.} d6 3.d4 {Open the centre while you’re ahead in development.} cxd4
4.Nxd4 {Take back with the knight.} Nf6 5.Nc3 {Protect e4 against the knight.} g6 {The Dragon bishop is heading for g7.}
6.Be3 {Give your knight on d4 another guard.} Bg7 7.f3 {Guard e4 and keep Black’s knight off g4.} O-O
8.Qd2 {Back up your bishop and make room to castle long.} Nc6 9.Bc4 {Watch d5 so it’s harder for Black to break there.} Bd7
10.O-O-O {Your rook on d1 now backs up the queen.}`,
        end: 'Against the Dragon, play Be3, f3 and Qd2. Your bishop on c4 watches d5 while you castle away from Black’s king.',
      },
      {
        id: 'keres', name: 'Keres Attack', side: 'w',
        pgn: `1.e4 {Take space in the centre.} c5 2.Nf3 {Prepare d4.} d6 3.d4 {Challenge Black’s c-pawn.} cxd4 4.Nxd4 {Take back and centralise the knight.} Nf6
5.Nc3 {Defend e4.} e6 {The Scheveningen blocks the bishop on c8.} 6.g4 {Threaten g5 to chase the knight on f6.} h6
7.h4 {Give the g-pawn support when it reaches g5.} Nc6 8.Rg1 {Put the rook behind your g-pawn.} h5
9.g5 {Step past the attack on g4 and kick the knight.}`,
        end: 'When …e6 blocks the bishop’s path to g4, push the g-pawn. With h4 and Rg1 behind the attack, g5 chases the knight.',
      },
      {
        id: 'najdorf', name: 'Najdorf', side: 'b',
        pgn: `1.e4 c5 {Fight for d4 without copying White’s first move.} 2.Nf3 d6 {Control e5 and free your bishop on c8.}
3.d4 cxd4 {Trade a wing pawn for a centre pawn.} 4.Nxd4 Nf6 {Develop with an attack on e4.} 5.Nc3 a6 {Keep White’s pieces off b5 and prepare …b5.}
6.Bg5 e6 {Control d5 and open the way for your bishop on f8.} 7.f4 Be7 {Step between the knight and queen to break the pin.}
8.Qf3 Qc7 {Look down the c-file and keep an eye on e5.} 9.O-O-O Nbd7 {Develop the other knight and back up f6.}`,
        end: 'Start the Najdorf with …a6. Against Bg5, play …e6 and …Be7 to unpin the knight. Your queen belongs on the c-file.',
      },
      {
        id: 'dragon', name: 'Dragon', side: 'b',
        pgn: `1.e4 c5 {Control d4 from the side.} 2.Nf3 d6 {Guard e5.} 3.d4 cxd4 {Open the c-file on your side.}
4.Nxd4 Nf6 {Make White defend e4.} 5.Nc3 g6 {Make a home for your bishop on g7.} 6.Be2 Bg7 {Aim down the long diagonal behind your knight.}
7.O-O O-O {Tuck your king behind the bishop.} 8.Be3 Nc6 {Put pressure on the knight on d4.} 9.Nb3 Be6 {Develop your last bishop and watch c4.}`,
        end: 'In the Dragon, play …g6 and …Bg7, then castle. When White plays quietly with Be2, bring out your knight and bishop.',
      },
      {
        id: 'sveshnikov', name: 'Sveshnikov', side: 'b',
        pgn: `1.e4 c5 {Challenge d4.} 2.Nf3 Nc6 {Attack d4 with both knight and pawn.} 3.d4 cxd4 {Trade your c-pawn for White’s d-pawn.}
4.Nxd4 Nf6 {Attack e4.} 5.Nc3 e5 {Chase the knight on d4. You give up control of d5.} 6.Ndb5 d6 {Guard e5. Your bishop on f8 defends the pawn on d6.}
7.Bg5 a6 {Attack the knight on b5.} 8.Na3 b5 {Gain space and keep the knight out of c4.}`,
        end: 'Play …Nc6 before …d6 so you can push …e5 with both knights out. Chase the knight to a3, then take space with …b5.',
      },
    ],
  },
  {
    id: 'scandi', kind: 'opening', side: 'b', name: 'Scandinavian Defence', key: 'e4 d5',
    about: 'Meet 1.e4 with 1…d5 and trade a centre pawn at once. White keeps a small edge: after 2…Qxd5 your queen has to move again. In return your light-squared bishop gets out before …e6, and you know the opening from move one. As White, take on d5 and use the extra time.',
    info: {
      overview: 'The Scandinavian starts 1.e4 d5. After 2.exd5 you take back with the queen, or play 2…Nf6 and take back with the knight. White keeps a small edge. The queen costs you time, because 3.Nc3 attacks it. With 2…Nf6 White gains space by chasing your knight. What you get is a simple structure and an easy bishop. As White, take on d5, build with d4 and bring out a piece each time Black’s queen moves.',
      principles: [
        ['Give your queen a way back.', 'On a5 your queen pins the knight on c3 once White has played d4. Then …c6 opens the diagonal back to d8. Watch for Bd2: if that knight moves, the bishop attacks your queen.'],
        ['Bishop out, then …e6.', 'Your light-squared bishop goes to f5 in the 3…Qa5 line and g4 after 3.d4. Play …e6 first and the pawn shuts it in.'],
        ['As White, gain time on the queen.', '3.Nc3 attacks it. After 3…Qa5, 8.Nd5 uncovers your bishop against it. After 3…Qd6, 9.Bf4 hits it again.'],
      ],
      purpose: 'You choose the opening on move one, whatever White had planned after 1.e4. White’s e-pawn is gone, so your pawns on c6 and e6 both guard d5. You accept a little less space for that.',
      themes: [
        ['Doubled f-pawns.', 'After 9.Nxf6+ you take back with the g-pawn. Your f-pawns are doubled, but they guard e5 and the g-file is open for a rook. Your king goes to the queenside.'],
        ['A pawn for quick pieces.', 'If White keeps the pawn with 3.c4, offer it with 3…c6. After 4.dxc6 Nxc6 your pieces come out fast, and no white pawn can guard d4.'],
        ['White’s space.', 'With pawns on d4 and c4 White has more room. As Black aim at d4. As White guard it with Be3 and keep the bishop off g4 with h3.'],
      ],
    },
    lines: [
      {
        id: 'qa5', name: '2…Qxd5, 3…Qa5', side: 'b',
        pgn: `1.e4 d5 {Challenge e4 at once.} 2.exd5 Qxd5 {Take the pawn back. Your queen is out early, so it will have to move again.}
3.Nc3 {White develops and attacks your queen.} Qa5 {Stay active. Once White plays d4, your queen pins the knight to the king.}
4.d4 Nf6 {Develop, and watch e4 and d5.} 5.Nf3 c6 {Open a way back for your queen and guard d5.}
6.Bc4 Bf5 {Bring this bishop out before …e6 shuts it in.} 7.Bd2 {The pin is over. If the knight moves now, this bishop attacks your queen.} e6 {Guard d5 again and open the way for your other bishop.}
8.Nd5 {The knight uncovers the bishop’s attack on your queen.} Qd8 {Step back. If you take the knight, White takes your queen.}
9.Nxf6+ gxf6 {Take with the g-pawn. It guards e5 and opens the g-file for a rook.} 10.Bb3 Nd7 {Bring out your last knight. Next, move the queen and castle long.}`,
        end: 'Queen to a5, then …c6 so it can get back. Bishop to f5 before …e6. When Nd5 uncovers the bishop on d2, step back to d8.',
      },
      {
        id: 'nf6-d4', name: '2…Nf6, 3.d4', side: 'b',
        pgn: `1.e4 d5 {Hit e4 before White builds a centre.} 2.exd5 Nf6 {Take back with the knight, so your queen can stay at home.}
3.d4 {White builds instead of holding the pawn.} Nxd5 {Take the pawn back with a knight in the centre.} 4.Nf3 Bg4 {Pin the knight, and get this bishop out before …e6.}
5.Be2 {White breaks the pin.} e6 {Guard your knight and open the way for your other bishop.} 6.O-O Be7 {Develop and get ready to castle.}
7.c4 {White gains space and chases your knight.} Nb6 {Step back and attack c4.} 8.Nc3 O-O {Castle. Next …Nc6 puts pressure on d4.}`,
        end: 'Take back with the knight, then play …Bg4 before …e6. When c4 chases your knight, go to b6, castle and aim at d4.',
      },
      {
        id: 'nf6-c4', name: '2…Nf6, 3.c4', side: 'b',
        pgn: `1.e4 d5 {Offer a trade in the centre.} 2.exd5 Nf6 {Aim to take back with the knight.} 3.c4 {White holds on to the extra pawn.}
c6 {Don’t chase the pawn. Offer it for quick development.} 4.dxc6 Nxc6 {You’re a pawn down, but a knight is out and the centre is open.}
5.Nc3 e5 {Take space and aim at d4. White’s c- and e-pawns can’t guard that square any more.} 6.d3 Bf5 {Develop against the pawn on d3.}
7.Nf3 Bb4 {Pin the knight on c3. Next you can castle.}`,
        end: 'When White holds the pawn with c4, offer it with …c6. Then bring your pieces out quickly and press on d3 and d4.',
      },
      {
        id: 'vs-qa5', name: 'Against 3…Qa5', side: 'w',
        pgn: `1.e4 {Take the centre.} d5 2.exd5 {Take. Black has to spend a move to win the pawn back.} Qxd5 3.Nc3 {Develop and attack the queen.} Qa5
4.d4 {Take space and open the diagonal for your bishop on c1.} Nf6 5.Nf3 {Develop and guard d4.} c6 6.Bc4 {Develop and watch d5.} Bf5
7.Bd2 {Break the pin. Your bishop now looks at the queen through the knight.} e6 8.Nd5 {Uncover the bishop’s attack. If Black takes the knight, you take the queen.} Qd8
9.Nxf6+ {Trade before a pawn takes your knight.} Qxf6 10.Qe2 {Clear d1 so you can castle long.}`,
        end: 'Develop against the queen. Put a bishop on d2, then move the knight to d5 to uncover it. Trade on f6 and castle long.',
      },
      {
        id: 'vs-qd6', name: 'Against 3…Qd6', side: 'w',
        pgn: `1.e4 {Take space and free your bishop.} d5 2.exd5 {Take the pawn.} Qxd5 3.Nc3 {Attack the queen with a developing move.} Qd6 {The queen stays in the centre, where a bishop on f4 can hit it.}
4.d4 {Take the centre and clear the way to f4.} Nf6 5.Nf3 {Develop and guard d4.} c6 6.g3 {Back up f4 and make room for a bishop on g2.} Bg4
7.Bg2 {Guard the pinned knight, so a trade on f3 can’t double your pawns.} e6 8.O-O {Get your king safe.} Be7 9.Bf4 {Now attack the queen. It has to move a third time.} Qd8
10.h3 {Ask the bishop: take or retreat.}`,
        end: 'Against 3…Qd6, play g3 so f4 is ready for your bishop. Castle, hit the queen with Bf4, then ask the other bishop with h3.',
      },
      {
        id: 'vs-nf6', name: 'Against 2…Nf6', side: 'w',
        pgn: `1.e4 {Claim the centre.} d5 2.exd5 {Take the pawn.} Nf6 {Black wants to take back with the knight.} 3.d4 {Let the pawn go and build your centre.} Nxd5
4.Nf3 {Develop and guard d4.} g6 {Black’s bishop is heading for g7, aimed at d4.} 5.c4 {Gain space and chase the knight.} Nb6 6.Nc3 {Develop and take control of d5.} Bg7
7.h3 {Keep Black’s bishop off g4, where it would pin your knight.} O-O 8.Be3 {Guard d4 again.} Nc6 9.Qd2 {Back up your bishop and clear d1 for a rook.}`,
        end: 'Don’t cling to the pawn. Build with d4 and c4, stop …Bg4 with h3, then guard d4 with your bishop on e3.',
      },
    ],
  },
  {
    id: 'gambit', kind: 'opening', side: 'w', name: 'Queen’s Gambit', key: 'd4 d5 c4',
    about: 'Offer your c-pawn to pull Black’s pawn off d5. It isn’t a true gambit: in the main lines you win the pawn back. You get more space and easy development. As Black, pick one defence: hold d5 with …e6 (the Declined) or …c6 (the Slav), or take on c4 (the Accepted) and hit back with …c5.',
    info: {
      overview: 'The Queen’s Gambit starts 1.d4 d5 2.c4. White offers the c-pawn to pull Black’s pawn away from d5. It isn’t a true gambit. If Black takes and holds the pawn with 3…b5, White breaks the chain with 4.a4 and 7.b3 and wins it back. White keeps a little more space. Black holds d5 with 2…e6 (the Declined) or 2…c6 (the Slav), or takes with 2…dxc4 (the Accepted) and hits back with …c5. As Black, pick one defence and learn it first.',
      principles: [
        ['Win the pawn back calmly.', 'After 2…dxc4, play e3 and take with the bishop. In the Slav, 5.a4 stops …b5 first.'],
        ['As Black, plan for your c8-bishop.', 'In the Declined …e6 shuts it in, so you free it later with …e5. In the Slav it goes to f5 before …e6. In the Accepted it goes to b7.'],
        ['As Black, challenge d4.', 'White has more space. Hit back with …c5 or …e5, and trade pieces when you’re short of room.'],
      ],
      purpose: 'White puts pressure on d5 from move two and builds from a little more space. Black gets a firm centre in the Declined, an active bishop in the Slav or quick queenside play in the Accepted. You can reach the same positions when Black plays …Nf6 before …d5, or White plays Nf3 before c4.',
      themes: [
        ['The minority attack.', 'After 4.cxd5 exd5, 11.Rab1 prepares b4 and b5. White’s two queenside pawns attack Black’s three, to leave a weak pawn on c6.'],
        ['White’s e4.', 'In the Slav, 9.Qe2 and 10.e4 take the centre. As Black, a bishop on f5 or g6 and …Bb4 make that harder.'],
        ['A knight on e4.', 'After 4.cxd5 exd5 Black’s d-pawn supports a knight there. 11…Ne4 uses it, and offers a trade of bishops.'],
      ],
    },
    lines: [
      {
        id: 'exchange', name: 'Exchange, 4.cxd5', side: 'w',
        pgn: `1.d4 {Take the centre.} d5 2.c4 {Attack d5 from the side. If Black takes, you can win the pawn back.} e6 {Black declines and guards d5.}
3.Nc3 {Attack d5 again.} Nf6 4.cxd5 {Trade, so you have a clear target later: Black’s queenside pawns.} exd5 5.Bg5 {Pin the knight that guards d5.} Be7 {The pin is broken.}
6.e3 {Guard d4 and open the way for your other bishop.} O-O 7.Bd3 {Develop and aim at h7.} Nbd7 8.Nf3 {Develop and watch e5.} Re8
9.O-O {Castle before you start anything.} c6 {Black guards d5 again. This pawn is your target.} 10.Qc2 {Join the bishop against h7.} Nf8 {Black guards h7.}
11.Rab1 {Back up b4 and b5. Those pawns will attack c6.}`,
        end: 'Trade on d5 and develop behind d4 and e3. Then rook to b1, and push b4 and b5 to attack c6.',
      },
      {
        id: 'slav-w', name: 'Slav, 4…dxc4', side: 'w',
        pgn: `1.d4 {Start with the queen’s pawn.} d5 2.c4 {Put pressure on d5.} c6 {The Slav. Black guards d5 and leaves the bishop on c8 free.}
3.Nf3 {Develop and watch e5.} Nf6 4.Nc3 {Attack d5 again.} dxc4 {Black takes now. Next …b5 would hold the pawn.} 5.a4 {Stop …b5, so the pawn on c4 can’t be held for long.}
Bf5 {The bishop comes out and watches e4.} 6.e3 {Open your bishop’s way to c4.} e6 7.Bxc4 {Your pawn is back.} Bb4 {Black pins your knight.}
8.O-O {Castle. Your king leaves the pin.} O-O 9.Qe2 {Get ready for e4.} Nbd7 10.e4 {Now you have pawns on d4 and e4, side by side.}`,
        end: 'After …dxc4, play a4 to stop …b5. Win the pawn back with the bishop, castle, then play Qe2 and e4.',
      },
      {
        id: 'accepted-w', name: 'Accepted, 3…Nf6', side: 'w',
        pgn: `1.d4 {Take space in the centre.} d5 2.c4 {Offer the c-pawn.} dxc4 {Black accepts. Don’t rush: you’ll win the pawn back.}
3.Nf3 {Develop and stop …e5.} Nf6 4.e3 {Attack c4 with your bishop.} e6 5.Bxc4 {The pawn is back, and your bishop is out.} c5 {Black hits d4.}
6.O-O {Castle before the centre opens.} a6 {Black wants …b5.} 7.Bb3 {Step back first, so …b5 won’t attack your bishop.} Nc6 8.Nc3 {Develop and watch d5.} b5
9.Qe2 {Clear d1 for your rook.} Bb7 10.Rd1 {Face Black’s queen, and get ready to push d5.}`,
        end: 'Play e3 and take back on c4. Castle, keep the bishop on b3, then Qe2 and Rd1 get you ready to push d5.',
      },
      {
        id: 'accepted-b5', name: 'Accepted, 3…b5', side: 'w',
        pgn: `1.d4 {Claim the centre.} d5 2.c4 {Offer the c-pawn to get Black off d5.} dxc4 3.Nf3 {Develop first. The pawn on c4 won’t run away.} b5 {Black tries to keep the pawn.}
4.a4 {Hit the b5-pawn at once.} c6 {Black holds the chain together.} 5.e3 {Now your bishop backs up the attack on c4.} e6 6.axb5 {Trade here first.} cxb5
7.b3 {Hit the front of the chain. If Black takes, Bxb5+ wins a pawn back.} Nf6 8.bxc4 {Take, and the chain falls apart.} bxc4 9.Bxc4 {The pawn is back. Black’s a-pawn is left on its own.}`,
        end: 'If Black holds c4 with …b5, hit the chain with a4, then b3. You win the pawn back and Black’s a-pawn is left alone.',
      },
      {
        id: 'bg5', name: 'Declined, 4.Bg5', side: 'b',
        pgn: `1.d4 d5 {Take your share of the centre.} 2.c4 {White offers a pawn.} e6 {Decline it. Guard d5 and open the way for your king’s bishop.} 3.Nc3 Nf6 {Develop and guard d5 again.}
4.Bg5 {White pins your knight.} Be7 {Break the pin.} 5.e3 O-O {Castle.} 6.Nf3 Nbd7 {Develop, ready to back …c5 or …e5.}
7.Rc1 c6 {Guard d5 again, and wait for the bishop on f1 to move.} 8.Bd3 dxc4 {Now take. The bishop has to move a second time.} 9.Bxc4 Nd5 {Offer to trade bishops. You have less space, so trades help you.}
10.Bxe7 Qxe7 {Take back with the queen, behind …e5.} 11.O-O Nxc3 {Trade again before you open the centre.} 12.Rxc3 e5 {Hit d4. With e6 clear, your last bishop can come out once the knight moves.}`,
        end: 'Hold d5 with …e6 and …c6. Once the f1-bishop moves, take on c4. Trade with …Nd5, then free yourself with …e5.',
      },
      {
        id: 'cxd5', name: 'Declined, 4.cxd5', side: 'b',
        pgn: `1.d4 d5 {Meet the pawn head-on.} 2.c4 e6 {Keep a pawn on d5.} 3.Nc3 Nf6 {Develop and back up d5.} 4.cxd5 {White trades early.} exd5 {Take with the pawn. The way out for your c8-bishop is open again.}
5.Bg5 Be7 {Break the pin.} 6.e3 O-O {Castle.} 7.Bd3 Nbd7 {Develop, and back up the knight on f6.} 8.Qc2 {White aims at h7.} Re8 {Take the e-file, and leave f8 for a knight.}
9.Nf3 c6 {Guard d5, so your other pieces are free to move.} 10.O-O Nf8 {Guard h7. Now your other knight can move.} 11.h3 Ne4 {Jump to e4, where your d-pawn backs you up, and offer to trade bishops.}`,
        end: 'Take back with the e-pawn. Rook to e8, knight to f8 to guard h7, then the other knight jumps to e4.',
      },
      {
        id: 'nf3', name: 'Declined, 2.Nf3', side: 'b', from: 4,
        pgn: `1.d4 d5 {Start with the same pawn.} 2.Nf3 {White can still play c4 next.} Nf6 {Develop. This works against c4 and quieter moves.} 3.c4 {Now it’s a Queen’s Gambit.} e6 {Decline it, as in the other lines.}
4.Nc3 Be7 {Develop early, so Bg5 won’t pin your knight.} 5.Bg5 O-O {Castle.} 6.e3 Nbd7 {Develop, ready to back …c5.} 7.Qc2 {White’s queen leaves d4 with less support.} c5 {Hit d4 while White’s king is still in the centre.}
8.cxd5 Nxd5 {Take with the knight, so the bishops face each other.} 9.Bxe7 Qxe7 {Take back. Trades suit you, and White still hasn’t castled.}`,
        end: 'When White starts with Nf3, set up the same way. If the queen goes to c2, hit back with …c5 at once.',
      },
      {
        id: 'slav-b', name: 'Slav, 5…Bf5', side: 'b',
        pgn: `1.d4 d5 {Stop White’s e4.} 2.c4 c6 {The Slav. Guard d5 and keep your c8-bishop free.} 3.Nf3 Nf6 {Develop and guard d5 again.}
4.Nc3 dxc4 {Take now. Next …b5 would hold the pawn.} 5.a4 {White stops …b5.} Bf5 {The bishop is out before …e6, and it watches e4.}
6.e3 e6 {Now open the way for your other bishop.} 7.Bxc4 {White has the pawn back.} Bb4 {Pin the knight, so White’s e4 is harder.} 8.O-O O-O {Castle.}
9.Qe2 {White wants e4.} Bg6 {Step back, so e4 won’t attack the bishop.} 10.Ne5 Nbd7 {Develop and challenge the knight.}`,
        end: 'Take on c4, then bishop to f5 before …e6. Pin the knight with …Bb4, castle and keep an eye on e4.',
      },
      {
        id: 'accepted-b', name: 'Accepted, 5…c5', side: 'b',
        pgn: `1.d4 d5 {Claim the centre too.} 2.c4 dxc4 {Take it, but don’t try to keep it. You’ll use the time to hit the centre.} 3.Nf3 Nf6 {Develop and stop e4.}
4.e3 {White attacks c4.} e6 {Let the pawn go, and open the way for your f8-bishop.} 5.Bxc4 c5 {Hit d4 at once.} 6.O-O a6 {Get ready for …b5.}
7.Qe2 b5 {Gain space and attack the bishop.} 8.Bb3 Bb7 {Put your bishop on the long diagonal.} 9.Rd1 Nbd7 {Develop, guard c5 and keep the b7-bishop’s view clear.}`,
        end: 'Let the pawn go and hit d4 with …c5. Then …a6 and …b5 gain time on the bishop, and yours goes to b7.',
      },
    ],
  },
  plans,
  endings,
];

// Only used to finish saves from the former three-line course. The original
// keys never count toward mastery of the new lessons.
export const legacyPlans = {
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
        end: 'Gain time by making a threat. Ne4 brought the knight to the centre and attacked the queen.',
      },
    ],
};

export const courseById = (id) => COURSES.find((c) => c.id === id) || null;
export const lineById = (c, id) => (c && c.lines.find((l) => l.id === id)) || null;
export const lineSide = (c, l) => l?.side ?? c.side;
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
  const learnt = st.filter((s) => s.done).length, complete = learnt === c.lines.length;
  // earlier: every line the course had before lines were `added` (§36) is learnt. A course finished before keeps its check.
  const earlier = !complete && c.lines.some((l) => l.added) && c.lines.every((l, i) => l.added || st[i].done);
  return { lines: c.lines.length, learnt, due: st.filter((s) => s.state === 'due').length, fresh: st.filter((s) => s.state === 'new').length, complete, earlier, started: st.some((s) => s.state !== 'new') };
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
// { course, line, ply } (ply: how far into the game), or null. key(pos) identifies a position. Given the player's
// `side`, a line for that side wins where lines for both sides share a position (the London's lines and the
// Nimzo-Indian's and King's Indian's answers to 2.Bf4, §36).
// Two of the Nimzo-Indian's lines are Queen's Gambits Declined, for when White avoids …Bb4. Once …d5 is played they fit
// only Black, with …Nf6 before …d5 and …d5 before Nc3. Anyone else there played a Queen's Gambit, and gets that course (#123).
const NIMZO_QGD = ['qgd', 'nf3'];
let index = null;
export function findCourse(ucis, plies = 30, side = null) {
  const key = (p) => p.fen().split(' ').slice(0, 3).join(' ');
  if (!index) {
    index = new Map();
    for (const c of COURSES) for (const l of c.lines) {
      if (c.kind !== 'opening') continue;
      // A game is in the course once it reaches the course's key moves (1.e4 e5 2.Nf3 Nc6 3.Bc4, not just 1.e4), or for
      // a line that leaves them early (the Nimzo course's 3.Nf3), one move after it leaves.
      const r = readLine(c, l), p = new Position(r.fen), k = c.key.split(' '), d = k.findIndex((s, i) => r.sans[i] !== s);
      // `from` starts a line later, where White can still choose another opening (2.Nf3 isn't a Queen's Gambit until c4).
      const from = l.from ?? (d < 0 ? k.length - 1 : d + 1);
      r.uci.forEach((u, i) => {
        p.make(p.moveFromUci(u));
        if (i < from) return;
        const q = key(p);
        if (!index.has(q)) index.set(q, []);
        index.get(q).push({ course: c.id, line: l.id, depth: i, side: lineSide(c, l), qgd: c.id === 'nimzo' && NIMZO_QGD.includes(l.id) });
      });
    }
  }
  const deepest = (hits) => hits.reduce((a, b) => (a && a.depth >= b.depth ? a : b), null); // on a tie, the first course
  const when = (u) => ucis.indexOf(u) + 1 || Infinity, d5 = when('d7d5');
  const gambit = side === 'w' || d5 < when('g8f6') || when('b1c3') < d5;
  const p = new Position();
  let found = null, mine = null;
  for (let i = 0; i < Math.min(plies, ucis.length); i++) {
    const m = p.moveFromUci(ucis[i]);
    if (!m) break;
    p.make(m);
    const hits = (index.get(key(p)) || []).filter((h) => !(h.qgd && gambit && i + 1 >= d5)), at = (h) => ({ course: h.course, line: h.line, ply: i + 1 });
    const any = deepest(hits), own = deepest(hits.filter((h) => h.side === side));
    if (any) found = at(any);
    if (own) mine = at(own);
  }
  return mine || found;
}

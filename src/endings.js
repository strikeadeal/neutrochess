// Endings (DECISIONS.md#endings): seven endings played out against the engine, and what Bea says when a won one stands still.
// Plain functions and text. No DOM and no engine: test/endings.test.mjs plays every lesson through.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, VALUE, Position, moveFrom, moveTo } from './chess.js';
import { X, Y, gap as G, boxOf, away, best, holds, ladder, bridge, fences, edgeOf } from './method.js';

// goal: 'mate' (checkmate), 'queen' (promote and keep it: a rook or more ahead with them to have replied) or 'hold' (a draw).
const at = (p, side, type) => { for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.board[s] === (side << 3 | type)) return s; return -1; };
const gap = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));
const rankOf = (s, side) => (side === WHITE ? (s >> 4) + 1 : 8 - (s >> 4)); // from your side of the board
// Each ending's method is src/method.js: `kind` names it. fens: Learn's position, then the drill's. You play the side to move.
// plan: the strategy, a board and a few words each: { t, fen, move (an arrow), plain (no marks), text }. demo: a full example, { fen, steps:
// [your move, their reply, the plan's board it belongs to, why] }, ending with the goal on the board and `last`. end: what to remember.
// test/endings.test.mjs plays every example and checks what these words claim.
export const endings = {
  id: 'endings', kind: 'ending', name: 'Endings', topic: 'Seven endings, played to the end',
  about: 'Finish the games you’re winning, and save one you’re not. Each ending starts with the plan and a worked example. Then it’s your turn, against an engine that defends as well as it can. If a move lets the result slip, it goes back and you try again.',
  lines: [
    {
      id: 'rooks', kind: 'rooks', name: 'Two rooks', goal: 'mate', fens: ['8/8/8/4k3/8/8/1K6/R6R w - - 0 1', 'r6r/1k6/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with two rooks.',
      plan: [
        { t: 'The goal', fen: '3k3R/6R1/8/8/8/8/2K5/8 b - - 0 1', text: 'This is checkmate. One rook guards the line beside the edge. The other checks along the edge. The king has nowhere to go, and yours didn’t have to help.' },
        { t: '1. Guard a line', fen: '8/8/4k3/8/8/8/2K5/1R3R2 w - - 0 1', move: 'b1b5', text: 'Put one rook on the line next to their king. It can’t cross that line, so the rook is a fence.' },
        { t: '2. Then check', fen: '8/8/3k4/1R6/8/8/2K5/5R2 w - - 0 1', move: 'f1f6', text: 'Check with the other rook, on the line the king stands on. The way down is fenced off, so it has to step back a line. Now the rook that checked is the fence, and the first one goes past it.' },
        { t: '3. Stay clear', fen: '8/4k3/5R2/1R6/8/8/2K5/8 w - - 0 1', move: 'f6h6', text: 'When the king comes up to a rook, slide that rook to the far side. It stays on the same line, so the fence stays up.' },
        { t: 'How it goes wrong', fen: '8/4k3/5R2/1R6/8/8/2K5/8 w - - 0 1', text: 'Leave a rook beside the king and it gets taken. Lift the fence to give a check, and the king walks out.' },
      ],
      demo: { fen: '8/8/4k3/8/8/8/2K5/1R3R2 w - - 0 1', steps: [
        ['b1b5', 'e6d6', 1, 'Guard the fifth rank first, the row marked 5. Their king can’t come down past it. Your own king can stay at home.'],
        ['f1f6', 'd6e7', 2, 'The fifth rank is fenced. Check on the sixth, and the king has to go up a rank.'],
        ['f6h6', 'e7d7', 3, 'The king has come up to your rook. Slide it to the far side, along the same rank. The fence is now the sixth.'],
        ['b5b7', 'd7c8', 2, 'The sixth is guarded, so the other rook goes past it and checks on the seventh.'],
        ['b7g7', 'c8d8', 3, 'The king is beside this rook now. Far side again, next to the other rook but not in front of it.'],
        ['h6h8', '', 0, 'The seventh is guarded and the king is on the edge. Check along the edge, and there’s no line left to step back to.'],
      ], last: 'Checkmate. One rook guards, the other checks, and a rook the king comes near goes to the far side. That was the whole plan.' },
      end: 'One rook guards a line while the other checks on the next. When the king comes near a rook, move that rook to the far side.',
    },
    {
      id: 'queen', kind: 'queen', name: 'King and queen', goal: 'mate', fens: ['8/8/8/4k3/8/8/8/3QK3 w - - 0 1', 'k7/7q/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with your king and queen.',
      plan: [
        { t: 'The goal', fen: '8/8/Q7/8/8/8/k1K5/8 b - - 0 1', text: 'This is checkmate. The queen checks their king on the edge, and your king takes the crossed squares. She can’t do it alone: she shuts the king in, then yours comes to help.' },
        { t: '1. Make a box', fen: '8/8/8/1k6/8/8/8/2QK4 w - - 0 1', move: 'c1c7', text: 'Put your queen a knight’s move from their king: the dashed line. It can’t take her from there, and her lines shut it in a box.' },
        { t: '2. Follow it', fen: '8/2Q5/8/8/1k6/8/8/3K4 w - - 0 1', move: 'c7c6', text: 'When their king steps, make the same step with your queen. She is a knight’s move away again, and the box is smaller.' },
        { t: '3. Hold it there', fen: '8/8/8/8/2Q5/8/8/1k1K4 w - - 0 1', move: 'c4e2', text: 'Once it stands on the edge, stop following. Put your queen on the next line in. Now it can only shuffle along the edge, so leave her there.' },
        { t: '4. Bring your king', fen: '8/8/8/8/8/8/4Q3/k2K4 w - - 0 1', move: 'd1c2', text: 'Walk your king over until it takes the squares beside theirs. Leave theirs a square to step to: here it’s a2. Then the queen checks along the edge, and it’s mate.' },
        { t: 'How it goes wrong', fen: '8/8/8/8/8/8/4Q3/k1K5 b - - 0 1', text: 'Stalemate. Their king isn’t in check and has no square to go to, so it’s a draw. Before every quiet move, find the square it can still step to.' },
      ],
      demo: { fen: '8/8/8/1k6/8/8/8/2QK4 w - - 0 1', steps: [
        ['c1c7', 'b5b4', 1, 'A knight’s move from their king. It can’t reach her, and it can’t leave the box.'],
        ['c7c6', 'b4b3', 2, 'It stepped down a rank, so she does too. Same knight’s move, smaller box.'],
        ['c6c5', 'b3b2', 2, 'Copy the step again. Had it gone to the edge, you’d have stopped following and held it there.'],
        ['c5c4', 'b2b1', 2, 'And again. The box is down to six squares.'],
        ['c4e2', 'b1a1', 3, 'It’s on the edge, so stop following. On the second rank she keeps it there, and a1 is still free for it.'],
        ['d1c2', 'a1a2', 4, 'Now your king. It steps in front of the queen, so a2 is free. Going to c1 instead would be stalemate.'],
        ['e2a6', '', 0, 'Your king takes b1, b2 and b3. Check along the edge, and it’s over.'],
      ], last: 'Checkmate. The queen made a box and shrank it, held their king on the edge, then your king came to help.' },
      end: 'Queen a knight’s move away, follow the king to the edge, then bring your own king up. Always leave a square, or it’s stalemate.',
    },
    {
      id: 'rook', kind: 'rook', name: 'King and rook', goal: 'mate', fens: ['8/8/8/4k3/8/8/8/R3K3 w - - 0 1', 'r2k4/8/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with your king and rook.',
      plan: [
        { t: 'The goal', fen: '1k5R/8/1K6/8/8/8/8/8 b - - 0 1', text: 'This is checkmate. The rook checks along the edge, and your king takes the crossed squares in front. Neither can do it alone, so they work as a pair.' },
        { t: '1. Build a fence', fen: '8/4k3/8/8/1K6/8/8/R7 w - - 0 1', move: 'a1a6', text: 'Put your rook on a line between the two kings. Their king can’t cross it. That line is your fence, and what lies behind it is all the room it has.' },
        { t: '2. Bring your king', fen: '8/5k2/R7/6K1/8/8/8/8 w - - 0 1', move: 'g5f5', text: 'The fence holds by itself, so leave the rook. Walk your king up until the kings stand face to face: in line, with one square between them. Now yours takes the three crossed squares.' },
        { t: '3. Push it back', fen: '8/5k2/R7/5K2/8/8/8/8 w - - 0 1', move: 'a6a7', text: 'Face to face on your move, check from the side. The squares in front are taken, so their king has to go back a line. That’s your new fence. Do it again until the edge, where the same check is mate.' },
        { t: '4. Wait for it', fen: '3k4/R7/4K3/8/8/8/8/8 w - - 0 1', move: 'a7h7', text: 'Here the kings are a knight’s move apart: the dashed line. Don’t chase. Slide the rook along its fence and let them move. If their king steps opposite yours, check. If it runs, follow it.' },
        { t: 'How it goes wrong', fen: '8/8/8/1k6/R7/8/3K4/8 w - - 0 1', move: 'a4h4', text: 'The king can walk up and take your rook. Slide it along the fence to the far side. And don’t check until the kings are face to face: an early check only lets theirs step past.' },
      ],
      demo: { fen: '8/4k3/8/8/1K6/8/8/R7 w - - 0 1', steps: [
        ['a1a6', 'e7d7', 1, 'The fence first. Your rook takes the sixth rank, the row marked 6, so their king can’t come down past it.'],
        ['b4c5', 'd7e7', 2, 'The fence holds by itself. Now walk your king up towards theirs.'],
        ['c5d5', 'e7f7', 2, 'It backed away from you, so follow. You want to stand opposite it.'],
        ['d5e5', 'f7g7', 2, 'Keep following, one step at a time. The rook stays where it is.'],
        ['e5f5', 'g7f7', 2, 'It’s running out of board. It could hide on the h-file for a move, but it can’t keep away from you.'],
        ['a6a7', 'f7e8', 3, 'Face to face, and your move. Your king takes e6, f6 and g6, so this check forces it back a rank.'],
        ['f5e6', 'e8d8', 2, 'One rank left. Step up opposite it again. It’s their move, so it has to step aside.'],
        ['a7h7', 'd8c8', 4, 'A knight’s move apart, so wait. The rook slides to the far side of its fence. If their king goes back to e8, Rh8 is mate.'],
        ['e6d6', 'c8b8', 2, 'It ran the other way, so follow. Now d8 would be face to face again, and mate.'],
        ['d6c6', 'b8a8', 2, 'Follow again. It can’t go back to c8 for the same reason.'],
        ['c6b6', 'a8b8', 2, 'The corner. Your king takes a7 and b7, so the only move left is b8, right opposite you.'],
        ['h7h8', '', 0, 'Face to face on the edge. Check from the side: there’s no line left to step back to.'],
      ], last: 'Checkmate. Fence, walk your king up, check when they’re face to face, and wait when they’re a knight’s move apart.' },
      end: 'Fence the king in with the rook, walk your king up to face it, and check from the side when the kings stand face to face.',
    },
    {
      id: 'lead', kind: 'pawn', name: 'King before pawn', goal: 'queen', fens: ['4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', '4k3/3p4/8/8/8/8/8/4K3 b - - 0 1'],
      ask: 'Queen your pawn and keep the queen.',
      plan: [
        { t: 'The goal', fen: '8/5k2/8/8/2K1P3/8/8/8 w - - 0 1', text: 'Get your king to one of the three ringed squares, two rows ahead of the pawn. From there the pawn gets home whoever is to move, unless they can take it at once. Their king will try to stand in the way.' },
        { t: '1. King first', fen: '8/5k2/8/8/2K1P3/8/8/8 w - - 0 1', move: 'c4d5', text: 'So the king goes first and the pawn waits. Your king clears the road. The pawn can’t do that by itself.' },
        { t: '2. Face to face', fen: '8/4k3/8/4K3/4P3/8/8/8 b - - 0 1', text: 'The kings stand in line with one square between them. Neither can step onto the crossed squares. It’s their move, so they have to give way. That’s what you want: face to face, with them to move.' },
        { t: '3. Go round', fen: '8/3k4/8/4K3/4P3/8/8/8 w - - 0 1', move: 'e5f6', text: 'When their king steps to one side, step forward on the other. Now yours is ahead of the pawn for good.' },
        { t: '4. Then the pawn', fen: '8/3k4/5K2/8/4P3/8/8/8 w - - 0 1', move: 'e4e5', text: 'Now push, with your king beside the road to guard it. Keep the pawn in step behind your king until nothing can stop it.' },
        { t: 'How it goes wrong', fen: '8/8/4k3/4P3/4K3/8/8/8 w - - 0 1', text: 'Push the pawn too early and it ends up in front of its king. Theirs sits on the next square and can’t be moved. This is a draw.' },
      ],
      demo: { fen: '8/5k2/8/8/2K1P3/8/8/8 w - - 0 1', steps: [
        ['c4d5', 'f7e7', 1, 'King first, towards the ringed squares. The pawn waits.'],
        ['d5e5', 'e7d7', 2, 'Face to face, and it’s their move. They have to give way. Had they gone to f6 instead, you’d take d6, a ringed square.'],
        ['e5f6', 'd7d6', 3, 'It stepped to one side, so go round the other. You’re on a ringed square: the pawn will get home.'],
        ['e4e5', 'd6d5', 4, 'Now the pawn. It comes up beside your king, which guards it.'],
        ['e5e6', 'd5d6', 4, 'And again. Their king can only follow along, because yours guards the square ahead.'],
        ['f6f7', 'd6d5', 4, 'One more king step. From f7 it guards both e7 and e8.'],
        ['e6e7', 'd5d4', 4, 'The road is clear.'],
        ['e7e8q', '', 0, 'A new queen, and their king can’t touch her.'],
      ], last: 'Queened, and she’s safe. The king led, the kings met face to face with them to move, and the pawn came last.' },
      end: 'The king leads and the pawn follows. Pushing the pawn first lets the other king stand in front of it.',
    },
    {
      id: 'spare', kind: 'pawn', name: 'Save a pawn move', goal: 'queen', fens: ['8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', '8/3p4/8/3k4/8/3K4/8/8 b - - 0 1'],
      ask: 'Queen your pawn and keep the queen.',
      plan: [
        { t: 'The problem', fen: '8/4k3/8/4K3/8/4P3/8/8 w - - 0 1', text: 'The kings are face to face, and it’s your move. That’s the wrong way round: whoever has to move gives way. Step to one side and theirs steps across to face you again.' },
        { t: '1. The spare move', fen: '8/4k3/8/4K3/8/4P3/8/8 w - - 0 1', move: 'e3e4', text: 'Your pawn has a move it doesn’t need yet. Play it, and the kings haven’t moved, but now it’s their turn. They have to give way.' },
        { t: '2. Go round', fen: '8/5k2/8/4K3/4P3/8/8/8 w - - 0 1', move: 'e5d6', text: 'Their king stepped to one side, so step forward on the other. Your king gets ahead of the pawn and clears its road.' },
        { t: '3. Keep it in hand', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', text: 'That’s why the king goes first and the pawn stays home. A pawn still on its first square has a spare move to give. Spend it only when the kings are face to face and it’s your turn.' },
        { t: 'How it goes wrong', fen: '8/4k3/8/4K3/4P3/8/8/8 w - - 0 1', text: 'The same kings, but the pawn has already gone up and it’s your move. There’s nothing spare, so you have to give way, and it’s a draw.' },
      ],
      demo: { fen: '8/4k3/8/4K3/8/4P3/8/8 w - - 0 1', steps: [
        ['e3e4', 'e7f7', 1, 'Face to face on your move. Spend the spare pawn move, and it’s theirs.'],
        ['e5d6', 'f7f6', 2, 'They gave way to one side, so go round the other. They could have gone to d7: then you’d go to f6.'],
        ['e4e5', 'f6f5', 2, 'Your king is ahead, so the pawn can follow, guarded.'],
        ['e5e6', 'f5f6', 2, 'And again. Their king can only follow along.'],
        ['d6d7', 'f6f5', 2, 'One more king step. From d7 it guards both e7 and e8.'],
        ['e6e7', 'f5f4', 2, 'The road is clear.'],
        ['e7e8q', '', 0, 'A new queen, and their king can’t touch her.'],
      ], last: 'Queened, and she’s safe. One small pawn move made it their turn, and that decided it.' },
      end: 'When the kings stand face to face, the side to move gives way. A spare pawn move makes it their turn.',
    },
    {
      id: 'hold', kind: 'hold', name: 'Hold the draw', goal: 'hold', fens: ['8/4k3/8/3KP3/8/8/8/8 b - - 0 1', '8/8/8/8/3pk3/8/3K4/8 w - - 0 1'],
      ask: 'You’re a pawn down. Stop it queening.',
      plan: [
        { t: 'The goal', fen: '3k4/3P4/3K4/8/8/8/8/8 b - - 0 1', text: 'You have the lone king, and this is a draw. You aren’t in check and have no move: stalemate. You get here by staying in front of the pawn to the very end.' },
        { t: '1. Stand in front', fen: '8/8/3k4/3P4/3K4/8/8/8 b - - 0 1', text: 'The pawn can’t go through you. Get your king onto the ringed square in front of it, and go back there whenever you can.' },
        { t: '2. Straight back', fen: '8/3k4/3P4/3K4/8/8/8/8 b - - 0 1', move: 'd7d8', text: 'When you have to step back, step straight back, in line with the pawn. From there you can answer their king on either side.' },
        { t: '3. Face their king', fen: '3k4/8/3PK3/8/8/8/8/8 b - - 0 1', move: 'd8e8', text: 'When their king steps up beside the pawn, step opposite it: face to face, with one square between. Neither of you can step onto the crossed squares, so it can’t push past.' },
        { t: 'How it goes wrong', fen: '4k3/8/3PK3/8/8/8/8/8 b - - 0 1', text: 'Step back to one side and their king comes opposite you with your move to come. You have to give way, and the pawn queens. It’s the right picture on the wrong turn.' },
      ],
      demo: { fen: '8/8/3k4/8/3PK3/8/8/8 b - - 0 1', steps: [
        ['d6e6', 'd4d5', 3, 'Their king has come up beside the pawn, so step opposite it. It can’t get past you.'],
        ['e6d6', 'e4d4', 1, 'The pawn checks you. Step back in front of it.'],
        ['d6d7', 'd4e5', 2, 'You have to move, so step back, in line with the pawn.'],
        ['d7e7', 'd5d6', 3, 'Their king came up on one side. Step opposite it again. Nothing else holds.'],
        ['e7d7', 'e5d5', 1, 'Checked again. Back in front of the pawn.'],
        ['d7d8', 'd5e6', 2, 'This is the one to remember. Straight back is the only move: one step to either side loses.'],
        ['d8e8', 'd6d7', 3, 'Opposite their king. The other way, to c8, loses.'],
        ['e8d8', 'e6d6', 1, 'In front of the pawn for the last time. They must leave it to be taken, or guard it and give stalemate.'],
      ], last: 'Stalemate: you have no move and you aren’t in check, so it’s a draw. In front, straight back, face to face.' },
      end: 'Stay in front of the pawn, step straight back when you must, and meet their king face to face.',
    },
    {
      id: 'bridge', kind: 'bridge', name: 'Rook and pawn', goal: 'queen', fens: ['1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', '5r2/7R/8/8/8/8/6p1/4K1k1 b - - 0 1'],
      ask: 'Get your king out from in front of the pawn. Then queen, or win their rook for the pawn.',
      plan: [
        { t: 'The problem', plain: true, fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', text: 'The pawn is one step from queening, but your own king is in the way. Their king and rook guard both ways out, and once yours is out their rook will check it. You need shelter from those checks.' },
        { t: '1. Check it away', fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', move: 'e1f1', text: 'First send their king a file, or column, further off. Your rook’s file is a fence, so it can’t come back to the pawn.' },
        { t: '2. The fourth rank', fen: '3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', move: 'f1f4', text: 'Next, your rook goes up to the fourth rank, the fourth row from your side. It looks slow. It’s where the rook will meet your king later, to shelter it.' },
        { t: '3. Out and down', fen: '8/3PK1k1/8/8/5R2/8/8/4r3 w - - 0 1', move: 'e7d6', text: 'Now your king comes out. When their rook checks from behind, walk down the board towards your rook, and keep beside the pawn.' },
        { t: '4. The bridge', fen: '8/3P2k1/8/3K4/5R2/8/8/3r4 w - - 0 1', move: 'f4d4', text: 'Your king is next to the fourth rank. This time the rook steps in between and blocks the check. Nothing stops the pawn now. Players call this the bridge.' },
        { t: 'How it goes wrong', fen: '8/3P2k1/8/5K2/5R2/8/8/3r4 b - - 0 1', text: 'Your king has left the pawn, and their rook takes it: a draw. Stay beside the pawn until the rook can block. If they have to give up their rook to stop it, that’s a win too. King and rook is enough.' },
      ],
      demo: { fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', steps: [
        ['e1f1', 'f7g7', 1, 'Their king is too close. Check it a file further away, and the f-file is a fence.'],
        ['f1f4', 'c2c1', 2, 'The quiet move that makes it all work: the rook waits on the fourth rank.'],
        ['d8e7', 'c1e1', 3, 'Now your king comes out, on the side where your rook keeps theirs away.'],
        ['e7d6', 'e1d1', 3, 'Checked from behind. Walk down, beside the pawn.'],
        ['d6e6', 'd1e1', 3, 'Checked again. Keep beside the pawn, so it’s still guarded.'],
        ['e6d5', 'e1d1', 3, 'And down again. Now you’re next to the fourth rank.'],
        ['f4d4', 'd1d4', 4, 'The bridge. Your rook blocks the check, and your king guards it. Their rook can give itself up or let the pawn queen.'],
        ['d5d4', 'g7f7', 4, 'Their rook gave itself up. Take it back. Their king is too far away.'],
        ['d7d8q', '', 0, 'And the pawn is home.'],
      ], last: 'Queened. Check the king away, rook to the fourth rank, king out and down, and block the last check.' },
      end: 'Check the king away, put your rook on the fourth rank, bring your king out, and block the last check with the rook.',
    },
  ],
};

// The plan's boards and then the example's, in order, each as the app shows it: { t (the stage), fen, text, uci (the arrow), and in
// the example san, them (the reply before it), was (that reply's squares) and reply }. marks: with the arrow's move made, so that
// they show what it is for. The last is the finished board.
const read = new Map();
export function stepsOf(l) {
  if (read.has(l.id)) return read.get(l.id);
  const me = new Position(l.fens[0]).side, done = { mate: 'Checkmate', queen: 'A new queen', hold: 'The draw' }[l.goal], drawn = (fen, uci, at) => { const q = new Position(fen); if (uci) q.make(q.moveFromUci(uci)); return marksOf(l, q, me, at === 4); };
  const out = l.plan.map(({ move, ...c }, i) => ({ ...c, uci: move, marks: c.plain ? [] : drawn(c.fen, move, i) })), p = new Position(l.demo.fen);
  let them = '', was = null;
  for (const [uci, reply, at, text] of l.demo.steps) {
    const m = p.moveFromUci(uci), step = { demo: true, t: at ? l.plan[at].t : done, fen: p.fen(), uci, san: p.san(m), them, was, reply, text, marks: drawn(p.fen(), uci, at) };
    p.make(m);
    if (reply) { const r = p.moveFromUci(reply); them = p.san(r); was = reply; p.make(r); } else { them = ''; was = uci; }
    out.push(step);
  }
  out.push({ demo: true, t: done, fen: p.fen(), them, was, text: l.demo.last, end: true, marks: drawn(p.fen()) });
  read.set(l.id, out);
  return out;
}

// What each job in src/method.js is for. The same words are the tip in Learn and the reason beside Hint's move, so the two
// can't disagree. m: the move, { a, b, job } before (q) and after it.
const near = (m, q) => G(m.a, q.k) < G(q.a, q.k) || (G(m.a, q.k) === G(q.a, q.k) && walk(m.a, q.k) < walk(q.a, q.k));
const WHY = {
  rook: {
    mate: 'Their king is on the edge, and yours takes the squares in front of it. Check along the edge: that’s mate.',
    check: 'The kings are face to face, so yours takes the squares in front of theirs. Check from the side: it has to go back a line.',
    fence: 'Build the fence: your rook on a line between the two kings. Theirs can’t cross it.',
    closer: 'Move the fence closer. Their king gets less room, and still can’t cross.',
    king: (m, q) => (opposite(m.a, q.k) ? 'The fence is up, so leave the rook. Step your king opposite theirs, face to face.' : near(m, q) ? 'The fence is up, so leave the rook. Walk your king closer, until the two stand face to face.' : 'The fence is up, so leave the rook. Keep your king in step with theirs, until the two stand face to face.'),
    far: (m, q) => (G(m.b, q.k) > 1 ? 'Their king is beside your rook. Slide the rook along the fence, away from it. The fence stays up.' : 'Their king is beside your rook. Slide the rook along the fence to where your king guards it. The fence stays up.'),
    clear: 'There’s no good fence to build yet, so put your rook on a better square first.',
    wait: 'The kings are a knight’s move apart. Wait: slide the rook along its fence and let their king move.',
    free: FREE(),
  },
  queen: {
    mate: 'Their king is on the edge and yours is close enough to help. Check where it has no square left: that’s mate.',
    shut: 'Their king is on the edge. Put your queen on the next line in, and it can’t leave.',
    knight: 'Put your queen a knight’s move from their king. It can’t take her, and she shuts it in a box.',
    box: 'Make the box round their king smaller. No check is needed.',
    king: 'Their king can’t leave the edge, so leave the queen there. Bring your king over, and always leave theirs a square.',
    walk: 'The queen holds the box by herself for a move. Bring your king closer.',
    wait: 'Their king can’t leave the edge. Move your queen along the same line, so that it still has a square to step to.',
    free: FREE(),
  },
  rooks: {
    mate: 'Their king is on the edge, and a rook guards the line beside it. Check along the edge with the other: that’s mate.',
    check: 'One rook guards the line beside their king. Check with the other on the line it stands on, and it has to go back.',
    guard: 'Put a rook on a line their king can’t cross. That’s your fence.',
    far: 'Slide a rook along its line to the far side, away from their king. Then it’s safe, and ready for the next check.',
    free: FREE(),
  },
  pawn: {
    queen: 'The pawn can queen, and nothing can take her.',
    run: 'Nothing can stop the pawn any more. Push it.',
    face: 'Step opposite their king, face to face. It’s their move then, so they have to give way.',
    spare: 'The kings are face to face, and it’s your move. Spend a pawn move, and it’s theirs: they have to give way.',
    lead: 'King first. Step it forward to clear the road, and let the pawn wait.',
    push: 'Your king has done enough for now, so bring the pawn up.',
    king: 'Your king needs a better square before the pawn goes on. Move it into place.',
  },
  hold: {
    take: 'The pawn has nobody guarding it. Take it.',
    block: 'Stand in front of the pawn. It can’t go through you.',
    face: 'Step opposite their king, face to face. It can’t push past you.',
    back: 'Step straight back, in line with the pawn. From there you can answer their king on either side.',
    near: 'Stay close enough to get back in front of the pawn.',
  },
  bridge: {
    queen: 'The way is clear. Queen the pawn.',
    rook: 'Their rook can be taken, and then nothing is left to stop you.',
    away: 'Their king is too close. Check it a file further away, so that your rook’s file is a fence.',
    fourth: 'Put your rook on the fourth rank, counting from your side. It will shelter your king from the checks later.',
    out: 'Your rook is ready. Bring your king out from in front of the pawn.',
    free: 'Their rook can’t check your king if it steps out now. Bring it out, and the pawn is free.',
    down: (m, q) => (G(m.to, q.b) === 1 ? 'Walk your king out of the check, and keep beside the pawn so that it stays guarded.' : 'Walk your king down towards your rook. Next to its rank, the rook can block a check.'),
    keep: 'Keep your king beside the pawn, so that it stays guarded.',
    block: 'Your king is next to the fourth rank. Block the check with your rook: that’s the bridge.',
  },
};
const ENGINE = 'This one is an exception. The plan’s usual move doesn’t work here, so this is the engine’s.';
function FREE() { return 'The plan can’t start from here. This move makes room for it.'; }

// ---- the board as the method sees it: squares 0..63 from your side, a pawn on one of its own files
const from88 = (s) => (s >> 4) * 8 + (s & 7), to88 = (s) => (s >> 3) * 16 + (s & 7);
const opposite = (a, b) => G(a, b) === 2 && walk(a, b) === 2 && (X(a) === X(b) || Y(a) === Y(b));
const walk = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b));
const all = (p, side, type) => { const out = []; for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.board[s] === (side << 3 | type)) out.push(from88(s)); return out; };
// The pieces of a lesson's position, or null if they aren't the ones it is about.
export function view(l, p, me) {
  const holder = l.kind === 'hold' ? me ^ 1 : me, flip = holder === WHITE ? 0 : 56, P = all(p, holder, PAWN)[0], R = all(p, me, ROOK), Q = all(p, me, QUEEN);
  const mir = P !== undefined && (l.kind === 'bridge' ? X(P) > 3 : X(P) === 3) ? 7 : 0, v = (s) => (s === undefined ? s : s ^ flip ^ mir);
  const K = v(all(p, me, KING)[0]), k = v(all(p, me ^ 1, KING)[0]), q = { k, back: (s) => to88(s ^ flip ^ mir) };
  if (l.kind === 'rook' && R.length) return { ...q, kind: 'rook', a: K, b: v(R[0]) };
  if (l.kind === 'queen' && Q.length) return { ...q, kind: 'queen', a: K, b: v(Q[0]) };
  if (l.kind === 'rooks' && R.length === 2) return { ...q, kind: 'rooks', a: v(R[0]), b: v(R[1]), own: K };
  if (P === undefined) return null;
  if (l.kind === 'pawn') return { ...q, kind: 'pawn', a: K, b: v(P) };
  if (l.kind === 'hold') return { ...q, kind: 'hold', a: k, b: v(P), k: K }; // a: the attacker's king, k: yours
  const r = all(p, me ^ 1, ROOK)[0];
  return R.length && r !== undefined ? { ...q, kind: 'bridge', a: K, b: v(P), R: v(R[0]), r: v(r) } : null;
}
// The method's moves here, its first choice first: [{ uci, job, a, b, left }]. left: moves to the goal at most after it, where
// the ending has a table. `seen`: boards already met (the FEN's first field), which a move shouldn't bring back. With rook and
// pawn these are only candidates, and the engine has the last word (src/app.js).
export function advise(l, p, me, seen = []) {
  const q = view(l, p, me), take = l.kind === 'bridge' && p.legalMoves().filter((m) => p.board[moveTo(m)] === ((me ^ 1) << 3 | ROOK));
  const first = !take ? [] : take.length ? take.map((m) => ({ uci: p.uci(m), job: 'rook' })) // also once the pawn has gone for it
    : p.count[(me ^ 1) << 3 | ROOK] ? [] : p.legalMoves().map((m) => ({ uci: p.uci(m), job: 'queen' })).filter((m) => m.uci[4] === 'q'); // or the rooks have gone for each other
  if (!q) return first;
  const legal = new Map(p.legalMoves().map((m) => [p.uci(m), m])), name = (s) => { const t = q.back(s); return 'abcdefgh'[t & 7] + ((t >> 4) + 1); };
  let list;
  if (q.kind === 'hold') list = holds(q.a, q.b, q.k).map((m) => ({ ...m, from: q.k, a: q.a, b: q.b }));
  else if (q.kind === 'bridge') {
    const inv = new Map(Array.from({ length: 64 }, (_, s) => [q.back(s), s]));
    list = bridge(q.a, q.b, q.R, q.k, q.r, [...legal.values()].map((m) => [inv.get(moveFrom(m)), inv.get(moveTo(m))]));
  } else if (q.kind === 'rooks') list = ladder(q.a, q.b, q.own, q.k).list.map((m) => ({ ...m, from: m.a !== q.a ? q.a : m.b !== q.b ? q.b : q.own, to: m.a !== q.a ? m.a : m.b !== q.b ? m.b : m.o }));
  else list = best(q.kind, q.a, q.b, q.k).map((m) => (m.a !== q.a ? { ...m, from: q.a, to: m.a } : { ...m, from: q.b, to: m.b }));
  const fresh = (m) => { p.make(m); const key = p.fen().split(' ')[0]; p.unmake(); return !seen.includes(key); };
  const moves = (ms) => [...first, ...ms.map((m) => ({ ...m, uci: name(m.from) + name(m.to) + (m.job === 'queen' ? 'q' : '') }))].filter((m) => legal.has(m.uci));
  const out = moves(list);
  const now = out.filter((m, i) => out.findIndex((n) => n.uci === m.uci) === i && (q.kind === 'hold' || fresh(legal.get(m.uci))));
  return now.length || q.kind === 'bridge' ? now : out;
}
// Why the move is played, in the lesson's words. No m: a move from the engine, which the method didn't choose.
export function why(l, p, me, m) {
  const q = view(l, p, me), w = m ? WHY[l.kind][m.job] : ENGINE;
  return typeof w === 'function' ? w(m, q) : w;
}
// At most how many moves the goal is away by the method, with you to move, or 0 where that isn't known.
export function toGo(l, p, me) {
  const q = view(l, p, me);
  if (q?.kind === 'rooks') return ladder(q.a, q.b, q.own, q.k).now;
  return q && ['rook', 'queen', 'pawn'].includes(q.kind) ? away(q.kind, q.a, q.b, q.k) || (best(q.kind, q.a, q.b, q.k)[0]?.left + 1 || 0) : 0;
}
// The ideas as marks on the board: { t, s (0x88 squares), say }. t: 'line' (a fence, from end to end), 'box' (two corners), 'x'
// (squares taken), 'ring' (squares to reach), 'knight' (a knight's move apart). Each has its own shape, and `say` is its name.
// apart: with king and rook, whether the kings being a knight's move apart is the point (it's time to wait).
export function marksOf(l, p, me, apart = false) {
  const q = view(l, p, me), out = [];
  if (!q) return out;
  const sq = (s) => { const t = q.back(s); return 'abcdefgh'[t & 7] + ((t >> 4) + 1); };
  const list = (ss) => ss.map(sq).sort().join(', ').replace(/, ([^,]*)$/, ' and $1');
  const mark = (t, s, say) => out.push({ t, s: s.map(q.back), say });
  const row = (r, o) => { // the fence a rook or a queen makes on one side of their king
    const ends = o < 2 ? [Y(r) * 8, Y(r) * 8 + 7] : [X(r), 56 + X(r)];
    const [u, v] = ends.map((s) => sq(s));
    mark('line', ends, `${q.kind === 'bridge' && o < 2 ? 'your rook’s rank' : 'the fence'}, ${u} to ${v}`);
  };
  const shared = (a, b) => Array.from({ length: 64 }, (_, s) => s).filter((s) => G(s, a) === 1 && G(s, b) === 1 && !p.board[q.back(s)]);
  const cross = (mine, them) => { const s = shared(mine, them); if (s.length) mark('x', s, `squares ${l.goal === 'hold' ? 'their' : 'your'} king takes: ${list(s)}`); };
  const leap = (a, b) => mark('knight', [a, b], `a knight’s move apart: ${sq(a)} and ${sq(b)}`);
  const knight = (a, b) => G(a, b) === 2 && walk(a, b) === 3;
  const st = p.status(), over = !!st;
  if (q.kind === 'rook') {
    const f = fences(q.b, q.k, q.a);
    if (f.length) row(q.b, f[0].o);
    if (opposite(q.a, q.k) || over) cross(q.a, q.k); else if (apart && f.length && knight(q.a, q.k)) leap(q.a, q.k);
  } else if (q.kind === 'queen') {
    const o = edgeOf(q.b, q.k);
    if (over) cross(q.a, q.k);
    else if (o >= 0) row(q.b, o);
    else { mark('box', boxOf(q.b, q.k), `the box, ${boxOf(q.b, q.k).map(sq).sort().join(' to ')}`); if (knight(q.b, q.k)) leap(q.k, q.b); }
  } else if (q.kind === 'rooks') {
    const f = [q.a, q.b].flatMap((r) => fences(r, q.k).map((x) => ({ ...x, r }))).sort((x, y) => x.n - y.n)[0];
    if (f) row(f.r, f.o);
  } else if (q.kind === 'pawn') {
    const keys = [-1, 0, 1].map((d) => q.b + 16 + d);
    if (opposite(q.a, q.k) && X(q.a) === X(q.k)) mark('x', shared(q.a, q.k), `squares neither king can step on: ${list(shared(q.a, q.k))}`);
    else if (Y(q.b) < 4 && !keys.includes(q.a)) mark('ring', keys, `squares to reach: ${list(keys)}`);
  } else if (q.kind === 'hold') {
    if (over) cross(q.a, q.k);
    else if (opposite(q.a, q.k) && X(q.a) === X(q.k) && X(q.a) !== X(q.b)) mark('x', shared(q.a, q.k), `squares neither king can step on: ${list(shared(q.a, q.k))}`);
    else if (Y(q.b) < 7) mark('ring', [q.b + 8], `the square in front of the pawn: ${sq(q.b + 8)}`);
  } else if (Y(q.R) === 3) row(q.R, 0);
  else if (X(q.R) !== X(q.b) && (X(q.R) - X(q.b)) * (X(q.k) - X(q.R)) >= 0) row(q.R, 2);
  return out;
}

// Whether a move kept what the lesson is about. score: the engine's, for the side to move after it. Wins scored 377 or more
// and draws 81 or less on every position measured, so the line between them isn't fine (DECISIONS.md#endings).
export const KEEP = 200;
export const kept = (goal, score) => (goal === 'hold' ? score < KEEP : score <= -KEEP);
const worth = (p, side) => [PAWN, KNIGHT, BISHOP, ROOK, QUEEN].reduce((a, t) => a + p.count[side << 3 | t] * VALUE[t], 0);
// The lesson's end, with you to move or the game over: true (done), false (gone) or null (play on).
export function finished(goal, p, me) {
  const st = p.status();
  if (st) return st.result === '1/2-1/2' ? goal === 'hold' : goal !== 'hold' && p.side !== me;
  return goal === 'queen' && p.side === me && worth(p, me) - worth(p, me ^ 1) >= VALUE[ROOK] ? true : null;
}
// The attacker's move while you hold: every choice is a draw to the engine, so it would only shuffle. Its king tries somewhere
// new beside or ahead of the pawn, and after two tries the pawn goes on, never to a square where it's lost.
export function attack(p, seen = []) {
  const me = p.side, pawn = at(p, me, PAWN), foe = at(p, me ^ 1, KING), king = at(p, me, KING);
  const ms = p.legalMoves(), key = () => p.fen().split(' ')[0];
  const safe = (k, s) => gap(k, s) === 1 || gap(foe, s) > gap(k, s); // guarded, or the king gets back in time
  const push = ms.find((m) => moveFrom(m) === pawn && safe(king, moveTo(m)));
  const fresh = (m) => { p.make(m); const k = key(); p.unmake(); return !seen.includes(k); };
  const steps = ms.filter((m) => moveFrom(m) === king && safe(moveTo(m), pawn) && rankOf(moveTo(m), me) >= rankOf(pawn, me));
  const near = (m) => gap(moveTo(m), foe) * 8 + gap(moveTo(m), pawn);
  const step = steps.filter(fresh).sort((a, b) => near(a) - near(b))[0];
  return (p.half < 4 && step) || push || step || steps[0] || ms.find((m) => moveFrom(m) === king && safe(moveTo(m), pawn)) || ms[0];
}

// ---- Bea in a won ending (DECISIONS.md#endings)
const bare = (p, side) => !worth(p, side);
// How to finish when they have only a king, or '' if nothing is left that can: said by the side that is losing.
export function method(p, me) {
  const n = (t) => p.count[me << 3 | t];
  if (!bare(p, me ^ 1)) return '';
  if (n(QUEEN) + n(ROOK) > 1) return 'one piece guards a line, the other checks on the next, and my king has to step back to the edge.';
  if (n(QUEEN)) return 'follow my king to the edge with your queen, bring your own king up, then mate. Leave me a square until then, or it’s stalemate.';
  if (n(ROOK)) return 'fence my king in with your rook, bring your king up to face mine, then check from the side.';
  return n(PAWN) ? 'walk your king in front of your pawn, then push it.' : '';
}
export const alone = (p, me) => bare(p, me ^ 1);
// What she says when a win stands still: nothing taken and no pawn moved for a while, then the fifty-move rule coming up.
// p: the position after your move. score: for you. said: the level already said since the last capture or pawn move.
// Returns { level, text } or null. The counts are the rule's own; that you're winning is the material or the engine's score.
export function standing(p, me, score, said = 0) {
  const n = (t) => p.count[me << 3 | t], majors = n(QUEEN) + n(ROOK), only = bare(p, me ^ 1);
  if (only ? !(majors || n(PAWN)) : score < 400) return null;
  const since = (p.half + 1) >> 1, left = (100 - p.half) >> 1;
  const level = left < 1 ? 0 : left <= 5 ? 4 : left <= 10 ? 3 : left <= 20 ? 2 : since >= (only && (n(QUEEN) || majors > 1) ? 10 : 16) ? 1 : 0;
  if (level <= said) return null;
  const how = method(p, me), plan = how ? ` ${how[0].toUpperCase()}${how.slice(1)}` : n(PAWN) ? ' Push a pawn or trade a piece.' : ' Trade a piece, or win one.';
  return { level, text: (level === 1 ? `You’re winning, but that’s ${since} moves with nothing taken and no pawn moved.` : `${left} move${left === 1 ? '' : 's'} left: the game is a draw unless something is taken or a pawn moves.`) + plan };
}
// Mirror a position left to right, so a drill isn't always the same picture. No castling or en passant in these.
export const mirrored = (fen) => { const [b, ...rest] = fen.split(' '); return [b.split('/').map((r) => [...r].reverse().join('')).join('/'), ...rest].join(' '); };

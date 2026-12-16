// Spoken moves for the board and course notes.
export function spoken(san) {
  let s;
  if (san.startsWith('O-O-O')) s = 'castles queenside';
  else if (san.startsWith('O-O')) s = 'castles kingside';
  else {
    const m = /^([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([QRBN]))?/.exec(san);
    if (!m) return san;
    const names = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
    const piece = m[1] ? names[m[1]] + (m[2] ? ' ' + m[2] : '') : (m[3] ? m[2] + ' pawn' : 'pawn');
    s = `${piece}${m[3] ? ' takes ' : ' to '}${m[4]}${m[5] ? ', promotes to ' + names[m[5]] : ''}`;
  }
  if (san.endsWith('#')) s += ', checkmate'; else if (san.endsWith('+')) s += ', check';
  return s;
}

// Consume the move number and side together with the SAN. A bare square in
// prose (for example "aim at f7") is a location, not necessarily a pawn move.
const numbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const moveToken = /(?:\b(?:Against )?(\d+)(…|\.{3}|\.)\s*|(?:…|\.{3})|\b)((?:[KQRBN][a-h1-8]?x?[a-h][1-8]|[a-h](?:x[a-h])?[1-8](?:=[QRBN])?|O-O(?:-O)?)[+#]?)(?!\w)/g;
export function sayNote(text) {
  return (text || '').replace(moveToken, (token, n, dots, san) => {
    if (!n && token === san && /^[a-h][1-8]$/.test(san)) return san;
    const move = spoken(san);
    if (!n) return token === san ? move : san.startsWith('O-O') ? `Black ${move}` : `Black’s ${move}`;
    const side = dots === '.' ? 'White' : 'Black';
    const action = san.includes('x') ? `${side}’s ${move}` : san.startsWith('O-O') ? `${side} ${move}` : `${side} plays ${move}`;
    return `On move ${numbers[n] || n}, ${action}`;
  });
}

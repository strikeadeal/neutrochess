// Option C (Poster): the opponents as printed tiles instead of painted faces. The colour is the ladder room
// (front room lemon, long tables tomato, back room ink), the two letters name the player, the mark says how they play.
// Pure SVG and type: nothing to illustrate, and the same at 32 px or 200 px.
const ROOM = { pip: 0, rosa: 0, marco: 0, priya: 0, tomasz: 1, aiko: 1, ines: 1, ofori: 2, emil: 2, neutro: 2 };
const INK = [['#FFD84A', '#0F1226'], ['#FF5A36', '#0F1226'], ['#0F1226', '#FBFAF7']];
const SYM = { pip: 'Pi', rosa: 'Ro', marco: 'Ma', priya: 'Pr', tomasz: 'To', aiko: 'Ai', ofori: 'Of', neutro: 'Ne', ines: 'In', emil: 'Em' };
// one mark each, drawn in the 76–94 band: what they do at the board
const MARK = {
  pip: '<circle cx="85" cy="85" r="5"/>', // a single loose pawn
  rosa: '<path d="M74 85h22M85 74v22" stroke-width="5"/>', // trades: swaps one for one
  marco: '<path d="M73 91l8-12 6 8 8-13" stroke-width="5" fill="none"/>', // attacks early
  priya: '<path d="M85 74l10 19H75z"/>', // punishes the loose piece
  tomasz: '<path d="M74 78h22M74 86h22M74 94h22" stroke-width="3.5"/>', // patient, positional
  aiko: '<path d="M85 94V83M85 83L75 73M85 83l10-10" stroke-width="5" fill="none"/>', // the fork
  ofori: '<rect x="76" y="76" width="18" height="18"/>', // the endgame square
  neutro: '<path d="M74 74h8v8h-8zM86 74h8v8h-8zM80 80h8v8h-8zM74 86h8v8h-8zM86 86h8v8h-8z"/>', // the engine
  ines: '<path d="M76 74h18v9c0 7-5 11-9 13-4-2-9-6-9-13z"/>', // the captain: holds the line
  emil: '<path d="M74 92l2-16 5 7 4-9 4 9 5-7 2 16z"/>', // the champion
};

export function avatarSvg(o) {
  const [bg, fg] = INK[ROOM[o.id] ?? 0], rated = String(o.rating);
  return `<svg viewBox="0 0 100 100" class="tile room-${ROOM[o.id] ?? 0}" role="img" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>
    <text x="8" y="17" class="tile-num" fill="${fg}">${rated}</text>
    <text x="7" y="64" class="tile-sym" fill="${fg}">${SYM[o.id] || o.name.slice(0, 2)}</text>
    <g fill="${fg}" stroke="${fg}" stroke-linecap="square">${MARK[o.id] || ''}</g></svg>`;
}

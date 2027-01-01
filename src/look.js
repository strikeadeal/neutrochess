export const LOOK = {
  motion: { move: 170, enter: 220, swap: 200, beat: 260, turn2d: 420, turnPause: 120 },
  plan: {
    // RUNTIME. Plan mode (the Plan key): arrows and marked squares drawn on the board. Sizes in squares.
    arrow: '#ffaa00', // arrows
    arrowOpacity: 0.8,
    mark: 'rgba(235, 97, 80, 0.8)', // a marked square
    shaft: 0.22, // shaft width
    head: 0.56, // arrowhead width
    headLength: 0.46, // arrowhead length; the tip is at the target square's centre
    eraseReach: 0.45, // Erase: a tap or swipe this near (in squares) to an arrow's centre line removes it
  },
  idea: {
    // RUNTIME. What an ending's words name, drawn on the board (DECISIONS.md#endings). Each has its own shape. In squares.
    colour: '#0ce0c0', edge: '#06302b', // and an edge round it, so it shows on light and dark squares
    width: 0.075, fill: 0.16,
  },
  puzzle: {
    // RUNTIME. Puzzles (DECISIONS §22): the pace of the flow, in ms.
    firstMove: 500, // a new puzzle shows the position, then the opponent's move that set it up
    reply: 320, // after your right move lands, before the opponent's reply
    takeback: 850, // a wrong move stays on the board this long, then it's taken back
    solution: 650, // between moves when Solution plays the line
  },
  coach: {
    // RUNTIME. The coach (DECISIONS.md#coach), in ms.
    step: 900, // between moves when Show me plays the line
    patience: 6000, // how long her reply waits for the verdict on your move
  },
};

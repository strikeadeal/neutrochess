// NeutroChess look-and-feel tunables: the ONE place to adjust the 3D presentation by feel.
// Units: one board square = 1. Angles in degrees. Times in ms.
//
// Two kinds of value live here:
//  - RUNTIME values take effect on the next build (npm run build).
//  - BAKED values are used by tools/render-assets.mjs to ray-trace the piece sprites and board materials.
//    Change one, then re-run `node tools/render-assets.mjs` so the sprites match the board.

export const LOOK = {
  camera: {
    // BAKED + RUNTIME. Camera height above the board plane, as an angle from the table (90 = straight down).
    // 60 keeps the far rank of an iPhone SE at ~44x37 px (see DECISIONS.md §15). Lower = more drama, smaller far squares.
    elevation: 60,
    // RUNTIME. Camera distance in squares. Larger = longer lens = less shrinking toward the far rank.
    // 60 shrinks the far rank to ~93% of the near rank. 24 would be a "normal lens" look but costs ~6 points of tap accuracy.
    distance: 60,
    // RUNTIME. Gap (px) between the near rank and the screen edges. 0 = the near rank spans the screen; the frame bleeds off.
    nearMargin: 0,
    // RUNTIME. Where the board sits in the spare height: 0.5 = centred, 1 = against your side. Option A: lower, in
    // the thumb's reach, with the room across the table above it.
    anchor: 0.78,
  },
  sprite: {
    // BAKED. The angle the pieces are drawn from. A little lower than the board camera, so every piece keeps
    // its side profile (a pawn never reads as a bishop from above). Shadows are drawn at the camera's angle.
    elevation: 46,
    // BAKED. The window each sprite covers, in squares, around the piece's base centre: x0, x1, y0 (down), y1 (up).
    window: [-0.65, 0.65, -0.45, 0.85],
  },
  board: {
    rail: 0.42, // BAKED + RUNTIME. Frame width around the playing area, in squares.
    thickness: 0.34, // RUNTIME. Board thickness (the lit front edge), in squares.
  },
  light: {
    // BAKED. The lights move with the camera (a studio rig), so they look the same from either side of the board.
    // Key light: a large softbox over the player's left shoulder. azimuth = degrees to the left of the viewer's
    // line of sight (0 = from directly behind the player), elevation = degrees above the table.
    key: { azimuth: 40, elevation: 55, strength: 2.4 },
    fill: { azimuth: -70, elevation: 25, strength: 0.35 }, // BAKED. Weak fill from the right.
    rim: { azimuth: 205, elevation: 28, strength: 1.3 }, // BAKED. Back light that outlines pieces (black on dark squares).
    softness: 0.09, // BAKED. Shadow penumbra (bigger = softer).
  },
  material: {
    // BAKED. Lacquer: 0 = matte, 1 = mirror-like coat. Pieces.
    gloss: 0.72,
    // RUNTIME. Board sheen (the soft reflection of the light across the board), 0..1.
    boardSheen: 0.55,
    // RUNTIME. How strongly piece shadows darken the board, 0..1.
    shadow: 0.75,
    // RUNTIME. Darkening of the room around the board, 0..1.
    vignette: 0.55,
  },
  motion: {
    // RUNTIME. All piece motion. Reduced Motion replaces these with short fades.
    moveBase: 190, // a one-square move
    movePerSquare: 26, // added per square of distance (capped)
    moveMax: 360,
    hop: 0.16, // lift at mid-flight, in squares (sliding pieces)
    knightHop: 0.55, // knights jump
    selectLift: 0.10, // a selected piece hovers this high
    dragLift: 0.55, // a dragged piece is held this high
    capture: 300, // the captured piece tips over and fades
    flip: 900, // camera orbit when the board is flipped
    turn: 700, // two-player games: the camera orbit that turns the board to the player to move (3D)
    turn2d: 420, // the same in 2D: the board rotates half a turn, the pieces stay upright
    turnPause: 120, // after the moved piece lands, before the board turns (reduced motion: 450, then a fade)
    intro: 650, // pieces settle onto the board at game start
    mate: 900, // the mated king topples
    zoomMate: 0.05, // camera push-in at checkmate (fraction)
  },
  plan: {
    // RUNTIME. Plan mode (the Plan key): arrows and marked squares drawn on the board, in both views. Sizes in squares.
    arrow: '#ffaa00', // arrows
    arrowOpacity: 0.8,
    mark: 'rgba(235, 97, 80, 0.8)', // a marked square
    shaft: 0.22, // shaft width
    head: 0.56, // arrowhead width
    headLength: 0.46, // arrowhead length; the tip is at the target square's centre
    eraseReach: 0.45, // Erase: a tap or swipe this near (in squares) to an arrow's centre line removes it
  },
  puzzle: {
    // RUNTIME. Puzzles (DECISIONS §22): the pace of the flow, in ms.
    firstMove: 500, // a new puzzle shows the position, then the opponent's move that set it up
    reply: 320, // after your right move lands, before the opponent's reply
    takeback: 850, // a wrong move stays on the board this long, then it's taken back
    solution: 650, // between moves when Solution plays the line
  },
};

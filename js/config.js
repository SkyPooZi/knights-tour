(function (root) {
  'use strict';

  const KT = (root.KT = root.KT || {});

  const SIZE = 8;

  KT.CONFIG = Object.freeze({
    SIZE,
    TOTAL: SIZE * SIZE,

    KNIGHT_MOVES: Object.freeze([
      [1, -2], [2, -1], [2, 1], [1, 2],
      [-1, 2], [-2, 1], [-2, -1], [-1, -2],
    ]),

    HOP_MS: Object.freeze([0, 1000, 760, 560, 420, 310, 230, 160, 110, 70, 40]),

    gapAfterHop: (hopMs) => Math.min(140, Math.round(hopMs * 0.3)),
  });

  KT.square = Object.freeze({
    index: (col, row) => row * SIZE + col,
    col: (i) => i % SIZE,
    row: (i) => Math.floor(i / SIZE),
    name: (i) => String.fromCharCode(97 + (i % SIZE)) + (SIZE - Math.floor(i / SIZE)),
  });
})(typeof window !== 'undefined' ? window : globalThis);

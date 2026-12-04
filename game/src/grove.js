// The grove: a 5 x 5 board of letter tiles. A word is a path of adjacent tiles
// (all eight neighbours count), never reusing a tile. When a word is harvested
// its tiles bloom away and fresh letters sprout in their place; golden tiles pay
// double and thorn cells cannot be used at all.
import { GOLDEN_TILES, GRID, MAX_REGROW_TRIES, MIN_FINDABLE_WORDS, THORN_CELLS } from './config.js';
import { drawLetter } from './letters.js';
import { isPrefix, isWord } from './words.js';

/** The eight neighbour steps (rows, columns). */
const NEIGHBOURS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

function key(row, col) {
  return row * GRID + col;
}

/** One tile: its letter, whether it pays double, and whether it just sprouted. */
function makeTile(letter, golden) {
  return { letter, golden, fresh: true };
}

/** Pick `count` distinct cells at random. */
function pickCells(random, count) {
  const cells = [];
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) cells.push([row, col]);
  }
  return random.shuffle(cells).slice(0, count);
}

export function createGrove(random) {
  const state = {
    /** tiles[row][col]: a tile, or null for a thorn cell. */
    tiles: [],
    /** Cells whose letters just sprouted (for the bloom animation). */
    freshCells: [],
  };

  /** Fill every non-thorn cell with a fresh letter; thorns stay empty. */
  function growAll(thornCells) {
    const thornKeys = new Set(thornCells.map(([row, col]) => key(row, col)));
    state.tiles = [];
    for (let row = 0; row < GRID; row += 1) {
      const line = [];
      for (let col = 0; col < GRID; col += 1) {
        line.push(thornKeys.has(key(row, col)) ? null : makeTile(drawLetter(random), false));
      }
      state.tiles.push(line);
    }
    state.freshCells = [];
    // Golden tiles: two random sprouted tiles pay double.
    for (const [row, col] of pickCells(random, GOLDEN_TILES)) {
      const tile = state.tiles[row][col];
      if (tile) tile.golden = true;
    }
  }

  /** Depth-first search for every word the board offers, longest first. */
  function findAllWords() {
    const found = new Map();
    const path = [];
    const used = new Set();
    function walk(row, col, text) {
      const tile = state.tiles[row][col];
      if (!tile || used.has(key(row, col))) return;
      const next = text + tile.letter;
      if (!isPrefix(next) && !isWord(next)) return;
      used.add(key(row, col));
      path.push([row, col]);
      if (next.length >= 3 && isWord(next) && !found.has(next)) found.set(next, path.slice());
      if (next.length < 8) {
        for (const [dr, dc] of NEIGHBOURS) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID) walk(nr, nc, next);
        }
      }
      path.pop();
      used.delete(key(row, col));
    }
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) walk(row, col, '');
    }
    return [...found.entries()]
      .map(([word, cells]) => ({ word, cells }))
      .sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  }

  /** Grow a board that offers enough words to play with. */
  function regrow() {
    let words = [];
    for (let attempt = 0; attempt < MAX_REGROW_TRIES; attempt += 1) {
      const thorns = pickCells(random, THORN_CELLS);
      growAll(thorns);
      words = findAllWords();
      if (words.length >= MIN_FINDABLE_WORDS) return words;
    }
    return words;
  }

  /** The letter at a cell, or null for a thorn. */
  function letterAt(row, col) {
    const tile = state.tiles[row][col];
    return tile ? tile.letter : null;
  }

  /** Is `cells` a legal path: in bounds, adjacent steps, no repeats, no thorns? */
  function isLegalPath(cells) {
    if (cells.length < 3) return false;
    const seen = new Set();
    for (let i = 0; i < cells.length; i += 1) {
      const [row, col] = cells[i];
      if (row < 0 || row >= GRID || col < 0 || col >= GRID) return false;
      if (!state.tiles[row][col] || seen.has(key(row, col))) return false;
      seen.add(key(row, col));
      if (i > 0) {
        const [pr, pc] = cells[i - 1];
        if (Math.abs(row - pr) > 1 || Math.abs(col - pc) > 1) return false;
      }
    }
    return true;
  }

  /** The word a path spells, or '' when the path is illegal. */
  function wordOf(cells) {
    if (!isLegalPath(cells)) return '';
    return cells.map(([row, col]) => state.tiles[row][col].letter).join('');
  }

  /**
   * Harvest a word's cells: they bloom away and fresh letters sprout in place.
   * Golden tiles are re-rolled so the board keeps its count of them.
   */
  function harvest(cells) {
    const goldenBefore = state.tiles.flat().filter((t) => t && t.golden).length;
    const sprouted = [];
    for (const [row, col] of cells) {
      state.tiles[row][col] = makeTile(drawLetter(random), false);
      sprouted.push([row, col]);
    }
    state.freshCells = sprouted;
    const goldenNow = state.tiles.flat().filter((t) => t && t.golden).length;
    const missing = Math.max(0, goldenBefore - goldenNow);
    const candidates = [];
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        const tile = state.tiles[row][col];
        if (tile && !tile.golden && !sprouted.some(([r, c]) => r === row && c === col)) candidates.push([row, col]);
      }
    }
    for (const [row, col] of random.shuffle(candidates).slice(0, missing)) state.tiles[row][col].golden = true;
    return sprouted;
  }

  /** Shuffle the letters among the open cells, keeping thorns and goldens where they are. */
  function shuffleLetters() {
    const open = [];
    const letters = [];
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        const tile = state.tiles[row][col];
        if (tile) {
          open.push([row, col]);
          letters.push(tile.letter);
        }
      }
    }
    const shuffled = random.shuffle(letters);
    open.forEach(([row, col], i) => {
      state.tiles[row][col].letter = shuffled[i];
      state.tiles[row][col].fresh = true;
    });
    state.freshCells = open;
  }

  /** Clear the fresh flags once the sprout animation has had its moment. */
  function settleFresh() {
    for (const line of state.tiles) for (const tile of line) if (tile) tile.fresh = false;
    state.freshCells = [];
  }

  // Grow the first grove at once, so the title screen already shows a board.
  regrow();

  return { state, regrow, findAllWords, letterAt, isLegalPath, wordOf, harvest, shuffleLetters, settleFresh };
}

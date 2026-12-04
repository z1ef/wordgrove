// Wordgrove tuning: every number and colour in one place. The board is a fixed
// 5 x 5 grove; the layout is CSS, so no rule here depends on the screen size.
export const GRID = 5;
export const MIN_WORD = 3;
export const MAX_WORD = 8;

/** Seconds in one round, and the score that wins it. */
export const ROUND_SECONDS = 180;
export const TARGET_SCORE = 250;

/** How many golden (double-letter) tiles and thorn (blocked) cells a fresh grove holds. */
export const GOLDEN_TILES = 2;
export const THORN_CELLS = 2;

/** A findable word the grove must offer, or it is regrown. */
export const MIN_FINDABLE_WORDS = 10;
export const MAX_REGROW_TRIES = 200;

/** Streak: a valid word found within this many seconds of the last one keeps the chain. */
export const STREAK_WINDOW_SECONDS = 12;
export const STREAK_STEP = 0.25;
export const STREAK_MAX = 2.5;

/** Length bonus, by word length (3 letters pays none; longer words pay more). */
export const LENGTH_BONUS = { 3: 0, 4: 5, 5: 10, 6: 20, 7: 35, 8: 50 };

/** A hint costs this many points and then waits this long before it can be used again. */
export const HINT_COST = 15;
export const HINT_COOLDOWN_SECONDS = 10;
export const HINT_SHOW_SECONDS = 2.5;

export const PALETTE = {
  page: '#14261a',
  panel: '#1d3325',
  panelEdge: '#33503d',
  grove: '#0f1f14',
  tile: '#f4ead2',
  tileText: '#22301f',
  tilePicked: '#ffd34d',
  tileHint: '#7dd3a8',
  tileGolden: '#f2b705',
  tileThorn: '#3a4a3f',
  bloom: '#8be28b',
  text: '#f2f6ee',
  muted: '#a8bfa9',
  accent: '#ffd34d',
  danger: '#ff7a6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordgrove.best';

// The screenshot scenes behind ?shot=start|play|bloom|end. Each one plays the
// real rules forward from a fresh round with a fixed seed, steered by a simple
// autopilot (always harvest the longest word the board offers), so every frame
// is what a short game really looks like and the same seed always gives the
// same frame.
import { PHASE_OVER, PHASE_PLAY, RESULT_VALID } from './game.js';

const PLAY_WORDS = 6;
const BLOOM_WORDS = 8;
const END_WORDS = 14;
/** Seconds the autopilot pretends pass between words (keeps the streak alive). */
const WORD_GAP_SECONDS = 5;

/** Harvest the longest word the board offers, once. */
function harvestLongest(game) {
  const best = game.state.available[0];
  if (!best) return false;
  game.state.path = best.cells.map(([row, col]) => [row, col]);
  return game.submitPath() === RESULT_VALID;
}

/** Play `count` words, ticking the clock a little between them. */
function playWords(game, count) {
  for (let i = 0; i < count; i += 1) {
    if (game.state.phase !== PHASE_PLAY) break;
    if (!harvestLongest(game)) break;
    game.tick(WORD_GAP_SECONDS);
  }
}

/**
 * Set `game` to the named scene (start, play, bloom or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.startRound();
  if (name !== 'play' && name !== 'bloom' && name !== 'end') {
    game.toTitle();
    return { screen: 'title' };
  }
  if (name === 'play') {
    playWords(game, PLAY_WORDS);
    return { screen: 'play' };
  }
  if (name === 'bloom') {
    playWords(game, BLOOM_WORDS);
    // The last harvest's bloom cells are still lit: the frame catches the word
    // blooming away and the fresh letters sprouting in.
    return { screen: 'play' };
  }
  playWords(game, END_WORDS);
  // Run the clock out so the end screen is real, not staged.
  game.tick(10_000);
  return { screen: game.state.phase === PHASE_OVER ? 'over' : 'play' };
}

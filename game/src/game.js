// The round: score, streaks, hints, the clock and the word log. The grove
// owns the board; this module owns what a word is worth and when the round ends.
import {
  GRID, HINT_COOLDOWN_SECONDS, HINT_COST, HINT_SHOW_SECONDS, LENGTH_BONUS,
  MIN_WORD, ROUND_SECONDS, STREAK_MAX, STREAK_STEP, STREAK_WINDOW_SECONDS,
  TARGET_SCORE,
} from './config.js';
import { createGrove } from './grove.js';
import { letterValue } from './letters.js';
import { isWord } from './words.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_PAUSED = 'paused';
export const PHASE_OVER = 'over';

export const RESULT_NONE = 'none';
export const RESULT_VALID = 'valid';
export const RESULT_NOT_WORD = 'not-word';
export const RESULT_TOO_SHORT = 'too-short';
export const RESULT_ALREADY_FOUND = 'already-found';
export const RESULT_ILLEGAL_PATH = 'illegal-path';

/** One harvested word, as the log remembers it. */
function logEntry(word, points, cells) {
  return { word, points, cells: cells.map(([row, col]) => [row, col]) };
}

export function createGame(random) {
  const grove = createGrove(random);
  const state = {
    phase: PHASE_TITLE,
    score: 0,
    best: 0,
    target: TARGET_SCORE,
    won: false,
    timeLeft: ROUND_SECONDS,
    /** Seconds since the last valid word, for the streak chain. */
    sinceLastWord: Infinity,
    streak: 0,
    /** The path being traced right now, as [row, col] pairs. */
    path: [],
    /** Words already harvested this round. */
    found: [],
    /** The last feedback line shown under the board. */
    message: '',
    /** 'good' | 'bad' | '' — how the message is coloured. */
    messageTone: '',
    /** Cells lit by a hint, with the second they fade. */
    hintCells: [],
    hintUntil: 0,
    /** Seconds until a hint can be used again. */
    hintCooldown: 0,
    /** Cells that just bloomed (harvest animation). */
    bloomCells: [],
    /** How many words were tried, and how many of them were real. */
    tries: 0,
    validTries: 0,
    /** Longest word this round, for the end screen. */
    bestWord: null,
    /** The words the board offers right now (recomputed after every harvest). */
    available: [],
    /** Seconds the round has run, for the clock. */
    elapsed: 0,
  };

  function availableWords() {
    return grove.findAllWords();
  }

  function startRound() {
    state.score = 0;
    state.won = false;
    state.timeLeft = ROUND_SECONDS;
    state.elapsed = 0;
    state.sinceLastWord = Infinity;
    state.streak = 0;
    state.path = [];
    state.found = [];
    state.message = 'Trace letters to spell a word — 3 letters or more.';
    state.messageTone = '';
    state.hintCells = [];
    state.hintUntil = 0;
    state.hintCooldown = 0;
    state.bloomCells = [];
    state.tries = 0;
    state.validTries = 0;
    state.bestWord = null;
    state.available = grove.regrow();
    state.phase = PHASE_PLAY;
  }

  /** Score one word: letter values (golden tiles pay double) + length bonus, times the streak. */
  function scoreWord(word, cells) {
    let base = 0;
    for (let i = 0; i < cells.length; i += 1) {
      const [row, col] = cells[i];
      const tile = grove.state.tiles[row][col];
      base += letterValue(word[i]) * (tile && tile.golden ? 2 : 1);
    }
    base += LENGTH_BONUS[word.length] ?? 50;
    const multiplier = Math.min(1 + STREAK_STEP * (state.streak - 1), STREAK_MAX);
    return Math.round(base * multiplier);
  }

  /**
   * Try to harvest the traced path. Returns a result code; on success the word
   * is scored, the grove regrows the used cells and the streak advances.
   */
  function submitPath() {
    const cells = state.path.slice();
    state.path = [];
    if (cells.length < MIN_WORD) {
      state.message = 'Too short — words need at least 3 letters.';
      state.messageTone = 'bad';
      return RESULT_TOO_SHORT;
    }
    const word = grove.wordOf(cells);
    if (!word) {
      state.message = 'That path jumps — letters must touch each other.';
      state.messageTone = 'bad';
      return RESULT_ILLEGAL_PATH;
    }
    state.tries += 1;
    if (!isWord(word)) {
      state.message = `"${word}" is not in the grove's dictionary.`;
      state.messageTone = 'bad';
      return RESULT_NOT_WORD;
    }
    if (state.found.some((entry) => entry.word === word)) {
      state.message = `"${word}" already bloomed this round.`;
      state.messageTone = 'bad';
      return RESULT_ALREADY_FOUND;
    }
    state.streak = state.sinceLastWord <= STREAK_WINDOW_SECONDS ? state.streak + 1 : 1;
    state.sinceLastWord = 0;
    const points = scoreWord(word, cells);
    state.score += points;
    state.validTries += 1;
    state.found.push(logEntry(word, points, cells));
    if (!state.bestWord || points > state.bestWord.points) state.bestWord = logEntry(word, points, cells);
    state.bloomCells = grove.harvest(cells);
    state.available = grove.findAllWords();
    const chain = state.streak > 1 ? ` · streak x${(Math.min(1 + STREAK_STEP * (state.streak - 1), STREAK_MAX)).toFixed(2).replace(/0$/, '')}` : '';
    state.message = `"${word}" +${points}${chain}`;
    state.messageTone = 'good';
    if (state.score >= state.target && !state.won) {
      state.won = true;
      state.message = `Full bloom! ${state.target} points — keep growing your score.`;
    }
    return RESULT_VALID;
  }

  /** Add a cell to the traced path (mouse drag / click / keyboard). */
  function traceCell(row, col) {
    if (state.phase !== PHASE_PLAY) return false;
    if (row < 0 || row >= GRID || col < 0 || col >= GRID) return false;
    if (!grove.state.tiles[row][col]) return false;
    const last = state.path[state.path.length - 1];
    if (last && last[0] === row && last[1] === col) return false;
    if (state.path.length > 0) {
      const [pr, pc] = last;
      if (Math.abs(row - pr) > 1 || Math.abs(col - pc) > 1) return false;
      if (state.path.some(([r, c]) => r === row && c === col)) return false;
    }
    state.path.push([row, col]);
    return true;
  }

  /** Step the last tile off the traced path. */
  function untraceCell() {
    state.path.pop();
  }

  /** Drop the whole traced path without submitting it. */
  function clearPath() {
    state.path = [];
  }

  /** Show the longest word the board offers, for a few seconds, at a price. */
  function useHint(now) {
    if (state.phase !== PHASE_PLAY) return 'not-playing';
    if (state.hintCooldown > 0) return 'cooling-down';
    if (state.score < HINT_COST) return 'too-poor';
    const best = state.available[0];
    if (!best) return 'no-word';
    state.score = Math.max(0, state.score - HINT_COST);
    state.hintCells = best.cells;
    state.hintUntil = now + HINT_SHOW_SECONDS;
    state.hintCooldown = HINT_COOLDOWN_SECONDS;
    state.message = `Hint: a ${best.word.length}-letter word starts here (−${HINT_COST}).`;
    state.messageTone = '';
    return 'shown';
  }

  /** Shuffle the letters. The streak breaks; the score does not. */
  function shuffle() {
    if (state.phase !== PHASE_PLAY) return false;
    grove.shuffleLetters();
    state.streak = 0;
    state.sinceLastWord = Infinity;
    state.path = [];
    state.available = grove.findAllWords();
    state.message = 'The grove reshuffled — fresh words to find.';
    state.messageTone = '';
    return true;
  }

  /** Advance the clock and the timers by `dt` seconds. */
  function tick(dt) {
    if (state.phase !== PHASE_PLAY) return;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, ROUND_SECONDS - state.elapsed);
    state.sinceLastWord += dt;
    if (state.sinceLastWord > STREAK_WINDOW_SECONDS) state.streak = 0;
    if (state.hintCooldown > 0) state.hintCooldown = Math.max(0, state.hintCooldown - dt);
    if (state.hintUntil > 0 && state.elapsed >= state.hintUntil) {
      state.hintCells = [];
      state.hintUntil = 0;
    }
    if (state.timeLeft <= 0) {
      state.phase = PHASE_OVER;
      state.path = [];
      state.message = state.won
        ? `Full bloom! ${state.score} points in ${state.found.length} words.`
        : `${state.score} of ${state.target} — the grove needed a little more.`;
    }
  }

  function pause() {
    if (state.phase === PHASE_PLAY) state.phase = PHASE_PAUSED;
  }

  function resume() {
    if (state.phase === PHASE_PAUSED) state.phase = PHASE_PLAY;
  }

  function toTitle() {
    state.phase = PHASE_TITLE;
    state.path = [];
  }

  return {
    state, grove, startRound, submitPath, traceCell, untraceCell, clearPath,
    useHint, shuffle, tick, pause, resume, toTitle, availableWords,
  };
}

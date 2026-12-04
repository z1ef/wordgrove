// Boot and the one loop: input is read every frame, the clock advances in real
// time, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and round over.
//
// ?seed=N grows the same grove every time. ?shot=start|play|bloom|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createGame, PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE, RESULT_VALID } from './game.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const status = document.getElementById('status');
const sound = createSound();
const game = createGame(createRandom(seed));

let screen = PHASE_TITLE;
let best = readBest();
let helpOpen = false;
let dragging = false;
/** A click that follows a drag-submit must not re-add the tile to a new path. */
let suppressClick = false;
/** Keyboard cursor: the tile the arrow keys have reached. */
let focus = [2, 2];
let lastTick = performance.now();
let lastWholeSecond = -1;
let wonAnnounced = false;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

const renderer = createRenderer(app, {
  onTileDown(row, col) {
    if (screen !== PHASE_PLAY || helpOpen) return;
    dragging = true;
    game.clearPath();
    if (game.traceCell(row, col)) sound.pluck(0);
    focus = [row, col];
  },
  onTileEnter(row, col) {
    if (!dragging || screen !== PHASE_PLAY || helpOpen) return;
    if (game.traceCell(row, col)) sound.pluck(game.state.path.length);
    focus = [row, col];
  },
  onTileClick(row, col) {
    if (screen !== PHASE_PLAY || helpOpen) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    // A click without a drag toggles the tile onto the path (click-click tracing).
    if (game.traceCell(row, col)) sound.pluck(game.state.path.length);
    focus = [row, col];
  },
  onSubmit() {
    submitCurrent();
  },
  onClearPath() {
    game.clearPath();
  },
  onHint() {
    const result = game.useHint(game.state.elapsed);
    if (result === 'shown') sound.good(3);
    else if (result === 'too-poor') announce('Not enough points for a hint yet.');
    else if (result === 'cooling-down') announce('The hint is still growing back.');
  },
  onShuffle() {
    if (game.shuffle()) sound.pluck(2);
  },
  onPause() {
    if (screen === PHASE_PLAY) pauseGame();
    else if (screen === PHASE_PAUSED) resumeGame();
  },
  onToggleSound() {
    sound.toggleMute();
  },
  onHelp() {
    helpOpen = true;
  },
  onHelpClose() {
    helpOpen = false;
  },
  onStart() {
    startGame();
  },
  onResume() {
    resumeGame();
  },
  onTitle() {
    game.toTitle();
    screen = PHASE_TITLE;
    helpOpen = false;
    renderer.showTitle(best);
    announce('Wordgrove. Press Space or click Start to play.');
  },
  isMuted() {
    return sound.muted;
  },
  isHelpOpen() {
    return helpOpen;
  },
});

function startGame() {
  game.startRound();
  screen = PHASE_PLAY;
  helpOpen = false;
  dragging = false;
  wonAnnounced = false;
  lastWholeSecond = -1;
  lastTick = performance.now();
  renderer.hideOverlay();
  announce('Playing. Trace letters to spell a word.');
}

function pauseGame() {
  game.pause();
  screen = PHASE_PAUSED;
  renderer.showPaused();
  announce('Paused.');
}

function resumeGame() {
  game.resume();
  screen = PHASE_PLAY;
  lastTick = performance.now();
  renderer.hideOverlay();
  announce('Playing.');
}

function endGame() {
  screen = PHASE_OVER;
  if (game.state.score > best) {
    best = game.state.score;
    saveBest(best);
  }
  renderer.showOver(game.state, best);
  announce(`Round over. ${game.state.score} points. Best ${best}.`);
}

function submitCurrent() {
  if (screen !== PHASE_PLAY) return;
  const before = game.state.found.length;
  const result = game.submitPath();
  dragging = false;
  if (result === RESULT_VALID) {
    const entry = game.state.found[game.state.found.length - 1];
    sound.good(entry.word.length);
    if (game.state.won && !wonAnnounced) {
      wonAnnounced = true;
      sound.win();
    }
  } else if (game.state.found.length === before) {
    sound.bad();
  }
  announce(game.state.message);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTick) / 1000, 0.25);
  lastTick = now;
  if (screen === PHASE_PLAY && !helpOpen) {
    game.tick(dt);
    const whole = Math.ceil(game.state.timeLeft);
    if (whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      if (whole <= 10 && whole > 0) sound.tick();
    }
    if (game.state.phase === PHASE_OVER) endGame();
  }
  renderer.draw(game.state, game.grove.state, best, focus);
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    if (scene.screen === 'title') renderer.showTitle(best);
    else if (scene.screen === 'over') renderer.showOver(game.state, Math.max(best, game.state.score));
    else renderer.hideOverlay();
    renderer.draw(game.state, game.grove.state, Math.max(best, game.state.score), null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  renderer.showTitle(best);
  announce('Wordgrove. Press Space or click Start to play.');

  document.addEventListener('mouseup', () => {
    if (dragging && screen === PHASE_PLAY && game.state.path.length > 0) {
      submitCurrent();
      // The click that follows this mouseup must not re-add the tile.
      suppressClick = true;
    }
    dragging = false;
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Escape') {
      if (helpOpen) helpOpen = false;
      else if (screen === PHASE_PLAY) game.clearPath();
      return;
    }
    if (screen === PHASE_TITLE) {
      if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        startGame();
      }
      return;
    }
    if (screen === PHASE_OVER) {
      if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        startGame();
      }
      return;
    }
    if (key === 'p' || key === 'P') {
      if (screen === PHASE_PLAY) pauseGame();
      else if (screen === PHASE_PAUSED) resumeGame();
      return;
    }
    if (screen === PHASE_PAUSED) {
      if (key === ' ' || key === 'Enter') resumeGame();
      return;
    }
    if (helpOpen) return;
    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      const [row, col] = focus;
      const next = key === 'ArrowUp' ? [row - 1, col]
        : key === 'ArrowDown' ? [row + 1, col]
          : key === 'ArrowLeft' ? [row, col - 1] : [row, col + 1];
      if (next[0] >= 0 && next[0] < 5 && next[1] >= 0 && next[1] < 5) focus = next;
    } else if (key === ' ') {
      event.preventDefault();
      if (game.traceCell(focus[0], focus[1])) sound.pluck(game.state.path.length);
    } else if (key === 'Enter') {
      event.preventDefault();
      submitCurrent();
    } else if (key === 'Backspace') {
      event.preventDefault();
      game.untraceCell();
    } else if (key === 'h' || key === 'H') {
      renderer && game.useHint(game.state.elapsed);
    } else if (key === 's' || key === 'S') {
      game.shuffle();
    } else if (key === 'm' || key === 'M') {
      sound.toggleMute();
    }
  });

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === PHASE_PLAY) pauseGame();
  });

  requestAnimationFrame(frame);
}

// A handle for the play-test and the screenshot runner: the live game, its
// screen, and the helpers a real player would use.
window.__game = {
  game,
  get screen() {
    return screen;
  },
  start: startGame,
  submit: submitCurrent,
};

if (shot) runShot(shot);
else runGame();

// The renderer: plain DOM, no canvas. It builds the page once and then updates
// only what changed — tile letters, the traced path, the score, the clock, the
// word log and the screen panels (title / play / paused / over).
import { GRID, MIN_WORD, ROUND_SECONDS } from './config.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE } from './game.js';
import { letterValue } from './letters.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(root, callbacks) {
  const tiles = [];
  let lastRendered = '';

  const wrap = el('div', 'wrap');
  const header = el('header', 'masthead');
  header.append(el('h1', 'title', '🌿 Wordgrove'));
  header.append(el('p', 'tagline', 'Grow words in a letter grove — trace, harvest, bloom.'));
  wrap.append(header);

  const hud = el('div', 'hud');
  const scoreBox = el('div', 'stat');
  scoreBox.append(el('span', 'stat-label', 'SCORE'));
  const scoreValue = el('span', 'stat-value', '0');
  scoreBox.append(scoreValue);
  const targetBox = el('div', 'stat');
  targetBox.append(el('span', 'stat-label', 'TARGET'));
  const targetValue = el('span', 'stat-value', String(ROUND_SECONDS));
  targetBox.append(targetValue);
  const timeBox = el('div', 'stat');
  timeBox.append(el('span', 'stat-label', 'TIME'));
  const timeValue = el('span', 'stat-value', formatTime(ROUND_SECONDS));
  timeBox.append(timeValue);
  const bestBox = el('div', 'stat');
  bestBox.append(el('span', 'stat-label', 'BEST'));
  const bestValue = el('span', 'stat-value', '0');
  bestBox.append(bestValue);
  hud.append(scoreBox, targetBox, timeBox, bestBox);
  wrap.append(hud);

  const main = el('div', 'main');
  const boardSide = el('div', 'board-side');
  const board = el('div', 'board');
  board.setAttribute('role', 'grid');
  board.setAttribute('aria-label', 'Letter grove board');
  for (let row = 0; row < GRID; row += 1) {
    const line = [];
    for (let col = 0; col < GRID; col += 1) {
      const tile = el('button', 'tile', '');
      tile.type = 'button';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.addEventListener('mousedown', (event) => {
        event.preventDefault();
        callbacks.onTileDown(row, col);
      });
      tile.addEventListener('mouseenter', () => callbacks.onTileEnter(row, col));
      tile.addEventListener('click', () => callbacks.onTileClick(row, col));
      board.append(tile);
      line.push(tile);
    }
    tiles.push(line);
  }
  boardSide.append(board);

  const current = el('div', 'current');
  const currentLabel = el('span', 'current-label', 'WORD');
  const currentWord = el('span', 'current-word', '');
  current.append(currentLabel, currentWord);
  const submitButton = el('button', 'btn primary', 'Harvest ↵');
  submitButton.type = 'button';
  submitButton.addEventListener('click', () => callbacks.onSubmit());
  const clearButton = el('button', 'btn', 'Clear');
  clearButton.type = 'button';
  clearButton.addEventListener('click', () => callbacks.onClearPath());
  const buttonRow = el('div', 'btn-row');
  buttonRow.append(submitButton, clearButton);
  const message = el('p', 'message', '');
  message.setAttribute('role', 'status');
  boardSide.append(current, buttonRow, message);
  main.append(boardSide);

  const side = el('div', 'side');
  const streakBox = el('div', 'panel streak-panel');
  streakBox.append(el('h2', '', '🔥 Streak'));
  const streakValue = el('p', 'streak-value', 'No streak yet — find words quickly to multiply points.');
  streakBox.append(streakValue);
  side.append(streakBox);

  const logPanel = el('div', 'panel log-panel');
  logPanel.append(el('h2', '', '🌸 Word log'));
  const logEmpty = el('p', 'log-empty', 'No words harvested yet. Trace 3 or more touching letters.');
  const logList = el('ol', 'log-list');
  logPanel.append(logEmpty, logList);
  side.append(logPanel);

  const controls = el('div', 'panel controls-panel');
  controls.append(el('h2', '', 'Controls'));
  const hintButton = el('button', 'btn', '💡 Hint (−15)');
  hintButton.type = 'button';
  hintButton.addEventListener('click', () => callbacks.onHint());
  const shuffleButton = el('button', 'btn', '🔀 Shuffle');
  shuffleButton.type = 'button';
  shuffleButton.addEventListener('click', () => callbacks.onShuffle());
  const pauseButton = el('button', 'btn', '⏸ Pause');
  pauseButton.type = 'button';
  pauseButton.addEventListener('click', () => callbacks.onPause());
  const soundButton = el('button', 'btn', '🔊 Sound on');
  soundButton.type = 'button';
  soundButton.addEventListener('click', () => callbacks.onToggleSound());
  const helpButton = el('button', 'btn', '❓ How to play');
  helpButton.type = 'button';
  helpButton.addEventListener('click', () => callbacks.onHelp());
  controls.append(hintButton, shuffleButton, pauseButton, soundButton, helpButton);
  side.append(controls);
  main.append(side);
  wrap.append(main);

  const footer = el('footer', 'foot');
  footer.append(el('span', '', 'Mouse: drag across touching letters · Keyboard: arrows move, Space adds a letter, Enter harvests, Backspace steps back · H hint · S shuffle · P pause'));
  wrap.append(footer);

  // ---- Screens -------------------------------------------------------------
  const overlay = el('div', 'overlay');
  const card = el('div', 'card');
  const cardTitle = el('h2', 'card-title', '');
  const cardBody = el('div', 'card-body');
  const cardButtons = el('div', 'card-buttons');
  card.append(cardTitle, cardBody, cardButtons);
  overlay.append(card);
  wrap.append(overlay);
  root.append(wrap);

  const helpPanel = el('div', 'panel help-panel');
  helpPanel.innerHTML = `
    <h2>❓ How to play Wordgrove</h2>
    <p><strong>The twist:</strong> words are plants. Trace touching letters to spell a
    word and it <em>blooms</em> — its tiles vanish and fresh letters sprout in
    their place, so the board is always growing new words. Golden ★ tiles pay
    double. Thorn cells are blocked. Find words fast to build a streak
    multiplier.</p>
    <ul>
      <li><strong>Spell:</strong> drag the mouse across touching letters (or click them
      one by one), 3 letters minimum, then release — or press Harvest.</li>
      <li><strong>Score:</strong> letter values + a length bonus (4: +5, 5: +10,
      6: +20, 7: +35, 8: +50). Golden tiles double their letter.</li>
      <li><strong>Streak:</strong> a word within 12 seconds of the last one raises
      your multiplier, up to ×2.5.</li>
      <li><strong>Win:</strong> reach the target before the 3:00 clock runs out.</li>
      <li><strong>Keys:</strong> arrows move · Space adds a letter · Enter harvests ·
      Backspace steps back · Esc clears · H hint (−15) · S shuffle · P pause ·
      M mute.</li>
    </ul>
    <p class="help-note">Every grove is grown from a seed — add <code>?seed=42</code> to
    replay the same board. No install, no network, just this page.</p>`;
  const helpClose = el('button', 'btn primary', 'Back to the grove');
  helpClose.type = 'button';
  helpClose.addEventListener('click', () => callbacks.onHelpClose());
  helpPanel.append(helpClose);
  side.append(helpPanel);

  function setOverlayVisible(visible) {
    overlay.classList.toggle('hidden', !visible);
  }

  function showCard(title, bodyHtml, buttons) {
    cardTitle.textContent = title;
    cardBody.innerHTML = bodyHtml;
    cardButtons.replaceChildren();
    for (const button of buttons) cardButtons.append(button);
    setOverlayVisible(true);
  }

  function makeButton(label, primary, onClick) {
    const button = el('button', primary ? 'btn primary' : 'btn', label);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
  }

  /** Paint the whole board and HUD from `gameState` and the grove. */
  function draw(gameState, groveState, best, focus) {
    const pathKeys = new Set(gameState.path.map(([row, col]) => `${row},${col}`));
    const hintKeys = new Set(gameState.hintCells.map(([row, col]) => `${row},${col}`));
    const bloomKeys = new Set(gameState.bloomCells.map(([row, col]) => `${row},${col}`));
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        const tile = tiles[row][col];
        const cell = groveState.tiles[row][col];
        const tileKey = `${row},${col}`;
        if (!cell) {
          tile.className = 'tile thorn';
          tile.textContent = '✕';
          tile.setAttribute('aria-label', 'Thorn cell, blocked');
          tile.disabled = true;
          continue;
        }
        tile.disabled = false;
        tile.className = 'tile'
          + (pathKeys.has(tileKey) ? ' picked' : '')
          + (cell.golden ? ' golden' : '')
          + (hintKeys.has(tileKey) ? ' hinted' : '')
          + (bloomKeys.has(tileKey) ? ' blooming' : '')
          + (cell.fresh ? ' fresh' : '')
          + (focus && focus[0] === row && focus[1] === col ? ' focus' : '');
        tile.innerHTML = '';
        tile.append(el('span', 'letter', cell.letter));
        tile.append(el('span', 'value', String(letterValue(cell.letter))));
        if (cell.golden) tile.append(el('span', 'star', '★'));
        tile.setAttribute('aria-label', `Letter ${cell.letter}, worth ${letterValue(cell.letter)}${cell.golden ? ', golden, double points' : ''}`);
      }
    }

    scoreValue.textContent = String(gameState.score);
    targetValue.textContent = String(gameState.target);
    timeValue.textContent = formatTime(gameState.timeLeft);
    timeValue.parentElement.classList.toggle('urgent', gameState.timeLeft <= 30 && gameState.phase === PHASE_PLAY);
    bestValue.textContent = String(Math.max(best, gameState.score));

    const word = gameState.path.map(([row, col]) => groveState.tiles[row][col]?.letter ?? '').join('');
    currentWord.textContent = word || '—';
    currentWord.classList.toggle('ready', word.length >= MIN_WORD);
    submitButton.disabled = word.length < MIN_WORD || gameState.phase !== PHASE_PLAY;
    if (message.textContent !== gameState.message) {
      message.textContent = gameState.message;
      message.className = `message ${gameState.messageTone}`;
    }

    const streakText = gameState.streak > 1
      ? `🔥 Streak x${(1 + 0.25 * (gameState.streak - 1)).toFixed(2).replace(/0$/, '')} — ${gameState.streak} words in a row! Next word within ${Math.max(0, 12 - Math.floor(gameState.sinceLastWord))}s keeps it.`
      : gameState.streak === 1
        ? 'Streak started — find another word within 12s to multiply points.'
        : 'No streak yet — find words quickly to multiply points.';
    if (streakText !== streakValue.textContent) streakValue.textContent = streakText;

    hintButton.textContent = gameState.hintCooldown > 0
      ? `💡 Hint (${Math.ceil(gameState.hintCooldown)}s)`
      : '💡 Hint (−15)';
    hintButton.disabled = gameState.phase !== PHASE_PLAY;
    shuffleButton.disabled = gameState.phase !== PHASE_PLAY;
    pauseButton.textContent = gameState.phase === PHASE_PAUSED ? '▶ Resume' : '⏸ Pause';
    soundButton.textContent = callbacks.isMuted() ? '🔇 Sound off' : '🔊 Sound on';

    const logKey = gameState.found.map((entry) => `${entry.word}:${entry.points}`).join('|');
    if (logKey !== lastRendered) {
      lastRendered = logKey;
      logList.replaceChildren();
      for (const entry of [...gameState.found].reverse()) {
        const item = el('li', '', '');
        item.append(el('span', 'log-word', entry.word));
        item.append(el('span', 'log-points', `+${entry.points}`));
        logList.append(item);
      }
      logEmpty.classList.toggle('hidden', gameState.found.length > 0);
    }

    helpPanel.classList.toggle('open', callbacks.isHelpOpen());
    board.classList.toggle('dimmed', callbacks.isHelpOpen());
  }

  function showTitle(best) {
    showCard('🌿 Wordgrove', `
      <p><strong>Grow words in a letter grove.</strong> Trace touching letters to
      spell words — each word <em>blooms</em> away and fresh letters sprout in
      its place, so the board never runs dry.</p>
      <ul>
        <li>Drag across touching letters (or click them), 3+ letters, then release to harvest.</li>
        <li>Golden ★ tiles pay double · thorn ✕ cells are blocked.</li>
        <li>Long words pay a length bonus; fast words build a streak up to ×2.5.</li>
        <li>Reach the <strong>target score</strong>
        before the 3:00 clock runs out.</li>
        <li>Keys: arrows · Space adds · Enter harvests · Backspace steps back ·
        H hint · S shuffle · P pause.</li>
      </ul>
      <p class="card-note">Best score so far: <strong>${best}</strong></p>`, [
      makeButton('▶ Start growing', true, () => callbacks.onStart()),
      makeButton('❓ How to play', false, () => callbacks.onHelp()),
    ]);
  }

  function showPaused() {
    showCard('⏸ Paused', '<p>The grove waits. The clock is stopped.</p>', [
      makeButton('▶ Resume', true, () => callbacks.onResume()),
      makeButton('↺ Restart round', false, () => callbacks.onStart()),
      makeButton('🏠 Title', false, () => callbacks.onTitle()),
    ]);
  }

  function showOver(gameState, best) {
    const accuracy = gameState.tries === 0 ? 0 : Math.round((100 * gameState.validTries) / gameState.tries);
    const rows = gameState.found.slice(-6).reverse()
      .map((entry) => `<li><span>${entry.word}</span><span>+${entry.points}</span></li>`).join('');
    showCard(gameState.won ? '🌸 Full bloom!' : '🥀 Time’s up', `
      <p class="big-score">${gameState.score} points</p>
      <p>${gameState.won
        ? `You beat the target of ${gameState.target} — the grove is in full bloom.`
        : `The target was ${gameState.target}. The grove needed a little more.`}</p>
      <p>Words harvested: <strong>${gameState.found.length}</strong> ·
      best word: <strong>${gameState.bestWord ? `${gameState.bestWord.word} (+${gameState.bestWord.points})` : '—'}</strong> ·
      accuracy: <strong>${accuracy}%</strong> · best ever: <strong>${best}</strong></p>
      ${rows ? `<ol class="log-list">${rows}</ol>` : ''}`, [
      makeButton('↻ Play again', true, () => callbacks.onStart()),
      makeButton('🏠 Title', false, () => callbacks.onTitle()),
    ]);
  }

  function hideOverlay() {
    setOverlayVisible(false);
  }

  return { draw, showTitle, showPaused, showOver, hideOverlay };
}

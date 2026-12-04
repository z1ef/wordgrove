# wordgrove

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/z1ef/wordgrove/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/z1ef/wordgrove/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Wordgrove is a small, complete word game: a 5×5 grove of letter tiles, and you
trace touching letters to spell words. Every word you harvest *blooms* — its
tiles vanish and fresh letters sprout in their place, so the board is always
growing new words. Golden ★ tiles pay double, thorn ✕ cells are blocked, long
words pay a length bonus, and words found quickly build a streak multiplier up
to ×2.5. Reach 250 points before the 3:00 clock runs out to bring the grove
into full bloom. The dictionary holds 1,900+ everyday words, every grove is
grown from a seed (`?seed=N` replays the same board), and there is a hint
button, a shuffle, a word log, synthesized sounds and a best score.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` with any static server and
open `index.html`. Screenshots are staged with
`?shot=start|play|bloom|end&seed=7`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>

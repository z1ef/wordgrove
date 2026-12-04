// The letter bag: how often each letter sprouts, and what each letter is worth.
// Frequencies follow everyday English (common vowels and consonants sprout most);
// values follow the familiar tile-game shape (rare letters pay more).

/** One entry per letter, in A-Z order: [letter, bag count, point value]. */
export const LETTER_TABLE = [
  ['A', 9, 1], ['B', 2, 3], ['C', 2, 3], ['D', 4, 2], ['E', 12, 1],
  ['F', 2, 4], ['G', 3, 2], ['H', 2, 4], ['I', 9, 1], ['J', 1, 8],
  ['K', 1, 5], ['L', 4, 1], ['M', 2, 3], ['N', 6, 1], ['O', 8, 1],
  ['P', 2, 3], ['Q', 1, 10], ['R', 6, 1], ['S', 4, 1], ['T', 6, 1],
  ['U', 4, 1], ['V', 2, 4], ['W', 2, 4], ['X', 1, 8], ['Y', 2, 4],
  ['Z', 1, 10],
];

export const LETTER_VALUE = Object.fromEntries(LETTER_TABLE.map(([letter, , value]) => [letter, value]));

/** The bag as one long string, so drawing a letter is one random index. */
const BAG = LETTER_TABLE.map(([letter, count]) => letter.repeat(count)).join('');

/** Draw one letter from the bag with `random`. */
export function drawLetter(random) {
  return BAG[random.int(0, BAG.length)];
}

/** The point value of one letter tile. */
export function letterValue(letter) {
  return LETTER_VALUE[letter] ?? 1;
}

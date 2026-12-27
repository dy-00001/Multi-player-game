// Finds games by words, group size, length and kind. Used by the shelf on the front page and in the lobby.
import { GAMES, CATS } from './catalog.js';

// What people call these games, so a familiar name finds the right box.
const AKA = {
  island: 'catan settlers hex trading resources', ruby: 'clue cluedo detective mystery murder deduction', lines: 'sequence five in a row', town: 'monopoly property money real estate',
  rail: 'ticket to ride trains', gems: 'splendor jewels', spywords: 'codenames spies word', holdem: 'poker texas', rummy: 'gin rummy', fuse: 'exploding kittens bomb fireworks', hearts: 'black queen tricks',
  twentyone: 'blackjack 21 casino', dicey: 'yahtzee yatzy dice', battle: 'battleship battleships ships', checkers: 'draughts', flip: 'othello reversi', clash: 'uno', fourrow: 'connect 4 connect four',
  dots: 'boxes lines', ludo: 'parcheesi sorry', snakes: 'chutes and ladders', liar: 'perudo bluff dudo', trivia: 'questions general knowledge', sketch: 'pictionary skribbl draw drawing', bluff: 'balderdash fibbage lies',
  undercover: 'spyfall impostor', werewolf: 'mafia', bingo: 'housie tambola', memory: 'pairs concentration', charades: 'act acting heads up', likely: 'who would', emoji: 'guess movies' };
export const LENGTHS = { quick: ['Under 10 min', (m) => m < 10], medium: ['10 to 20 min', (m) => m >= 10 && m <= 20], long: ['Over 20 min', (m) => m > 20] };
export const SIZES = [2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20, 30, 50];

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const INDEX = new Map(GAMES.map((g) => { const name = plain(g.name), aka = plain(AKA[g.id] || ''); return [g.id, { name, known: `${name} ${aka}`.split(' '), all: `${name} ${aka} ${plain(`${g.blurb} ${CATS[g.cat]}`)}`.split(' ') }]; }));
// True when one letter is wrong, missing, extra, or swapped with its neighbor.
function close(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
// Best matches first: the name itself, then other names for it, then the description.
export function findGames({ q = '', n = 0, len = '', cat = '' } = {}) {
  const pool = GAMES.filter((g) => (!n || (n >= g.min && n <= g.max)) && (!len || LENGTHS[len][1](g.mins)) && (!cat || g.cat === cat));
  const text = plain(q), words = text.split(' ').filter(Boolean), tight = text.replaceAll(' ', '');
  if (!words.length) return pool;
  const rank = (g) => {
    const x = INDEX.get(g.id), has = (list) => words.every((w) => list.some((y) => y.startsWith(w)));
    return x.name.startsWith(text) ? 0 : has(x.name.split(' ')) || (tight.length > 2 && x.name.replaceAll(' ', '').includes(tight)) ? 1 : has(x.known) || (tight.length > 2 && x.known.join('').includes(tight)) ? 2 : has(x.all) ? 3 : 9;
  };
  const hits = pool.map((g) => [rank(g), g]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, g]) => g);
  return hits.length ? hits : pool.filter((g) => words.every((w) => w.length > 3 && INDEX.get(g.id).known.some((y) => close(w, y))));
}

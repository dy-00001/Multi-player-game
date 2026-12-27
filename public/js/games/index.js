import boards from './boards.js';
import cards from './cards.js';
import quiz from './quiz.js';
import social from './social.js';
import strategy from './strategy.js';
import classics from './classics.js';
import table from './table.js';
export const UI = { ...boards, ...cards, ...quiz, ...social, ...strategy, ...classics, ...table };

// Everything a game screen needs to draw itself for one player.
export function ctx({ me, players, team = {}, waiting = [], v, ui = {}, playing = true, over = null, demo = false }, avatar) {
  const nm = (id) => (id === me ? 'You' : players.find((p) => p.id === id)?.name ?? 'Someone');
  // c.does(id, 'has', 'have') -> "Maya has" or "You have"
  const does = (id, other, mine) => `${nm(id)} ${id === me ? mine : other}`, to = (id) => (id === me ? 'you' : nm(id));
  return { me, players, team, waiting, v, ui, playing, over, demo, nm, does, to, myTurn: playing && !over && !!waiting?.includes(me), av: (id, cls = '') => avatar(players.find((p) => p.id === id)?.avatar, cls) };
}

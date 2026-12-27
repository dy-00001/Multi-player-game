// The one list of games. Both the server and the browser import this file.
// cat: board | cards | quiz | social | action
// opts: [{ id, label, choices: [[value, label], ...] }]  (the first choice is the default)
export const CATS = { board: 'Board', cards: 'Cards & dice', quiz: 'Quiz & draw', social: 'Bluff & banter', action: 'Whole room' };

export const GAMES = [
  { id: 'trivia', name: 'Quick Quiz', cat: 'quiz', min: 2, max: 50, mins: 6, color: '#1f6fd6', dropIn: true,
    blurb: 'Four answers, one is right. Fast fingers score more.',
    opts: [{ id: 'topic', label: 'Topic', choices: [['mix', 'Mix'], ['science', 'Science'], ['world', 'World'], ['screen', 'Film & TV'], ['music', 'Music'], ['food', 'Food'], ['sport', 'Sport'], ['nature', 'Nature'], ['history', 'History'], ['odd', 'Odd facts']] },
      { id: 'n', label: 'Questions', choices: [[10, '10'], [15, '15'], [20, '20'], [5, '5']] }] },
  { id: 'sketch', name: 'Sketchy', cat: 'quiz', min: 2, max: 16, mins: 10, color: '#d4500a', dropIn: true,
    blurb: 'One draws, everyone else shouts it out in text.',
    opts: [{ id: 'turns', label: 'Turns each', choices: [[1, '1'], [2, '2'], [3, '3']] }, { id: 'secs', label: 'Drawing time', choices: [[75, '75 sec'], [50, '50 sec'], [110, '110 sec']] }] },
  { id: 'clash', name: 'Color Clash', cat: 'cards', min: 2, max: 10, mins: 8, color: '#d7263d',
    blurb: 'Match the color or the number. First empty hand wins.',
    opts: [{ id: 'deal', label: 'Cards each', choices: [[7, '7'], [5, '5 (quick)']] }] },
  { id: 'fourrow', name: 'Four in a Row', cat: 'board', min: 2, max: 20, mins: 4, color: '#1554c0', teams: true,
    blurb: 'Drop discs, line up four. Bigger groups split into two teams.' },
  { id: 'bluff', name: 'Bluffers', cat: 'social', min: 2, max: 16, mins: 9, color: '#0d8f86', dropIn: true,
    blurb: 'Invent a fake answer so good your friends pick it.',
    opts: [{ id: 'n', label: 'Rounds', choices: [[5, '5'], [8, '8'], [3, '3']] }] },
  { id: 'ludo', name: 'Ludo', cat: 'board', min: 2, max: 4, mins: 15, color: '#1b9e4b',
    blurb: 'Race your tokens home, and bump everyone else back.',
    opts: [{ id: 'tokens', label: 'Tokens', choices: [[2, '2 (quick)'], [4, '4 (classic)']] }] },
  { id: 'tug', name: 'Tug of War', cat: 'action', min: 2, max: 50, mins: 2, color: '#e0452b', teams: true,
    blurb: 'Two teams, one rope. Tap like your honor depends on it.' },
  { id: 'wyr', name: 'Would You Rather', cat: 'social', min: 2, max: 50, mins: 6, color: '#e23f7d', dropIn: true,
    blurb: 'Pick a side, then guess what everyone else picked.',
    opts: [{ id: 'n', label: 'Rounds', choices: [[8, '8'], [12, '12'], [5, '5']] }] },
  { id: 'bingo', name: 'Bingo', cat: 'action', min: 2, max: 50, mins: 6, color: '#c9304f', dropIn: true,
    blurb: 'Your own card on your own phone. The caller is built in.',
    opts: [{ id: 'goal', label: 'To win', choices: [['line', 'One line'], ['two', 'Two lines'], ['full', 'Full card']] }, { id: 'pace', label: 'Pace', choices: [[5, 'Normal'], [3, 'Fast'], [8, 'Relaxed']] }] },
  { id: 'snakes', name: 'Snakes & Ladders', cat: 'board', min: 2, max: 12, mins: 8, color: '#2f9e44',
    blurb: 'Pure luck. Climb ladders, dodge snakes, reach 100.' },
  { id: 'werewolf', name: 'Werewolf', cat: 'social', min: 5, max: 20, mins: 15, color: '#33305c',
    blurb: 'Wolves strike at night. By day, the village votes.',
    opts: [{ id: 'talk', label: 'Talk time', choices: [[120, '2 min'], [60, '1 min'], [240, '4 min']] }] },
  { id: 'undercover', name: 'Undercover', cat: 'social', min: 3, max: 20, mins: 8, color: '#5b3a29',
    blurb: 'Everyone has the same secret word. Except someone doesn\u2019t.' },
  { id: 'emoji', name: 'Emoji Riddles', cat: 'quiz', min: 2, max: 50, mins: 6, color: '#c25f00', dropIn: true,
    blurb: 'Read the emoji, type the movie, food or saying.',
    opts: [{ id: 'n', label: 'Riddles', choices: [[8, '8'], [12, '12'], [5, '5']] }] },
  { id: 'likely', name: 'Most Likely To', cat: 'social', min: 3, max: 30, mins: 6, color: '#c2388b', dropIn: true,
    blurb: 'Who would do it? Vote for a friend and match the crowd.',
    opts: [{ id: 'n', label: 'Rounds', choices: [[8, '8'], [12, '12'], [5, '5']] }] },
  { id: 'chess', name: 'Chess', cat: 'board', min: 2, max: 10, mins: 20, color: '#6b4a2f', teams: true, sides: ['White', 'Black'],
    blurb: 'The classic, one on one or as two teams taking turns.',
    opts: [{ id: 'secs', label: 'Per move', choices: [[90, '90 sec'], [30, '30 sec'], [300, '5 min']] }] },
  { id: 'liar', name: 'Liar\u2019s Dice', cat: 'cards', min: 2, max: 8, mins: 10, color: '#8c2f1b',
    blurb: 'Bid on dice you can\u2019t see. Then someone calls you a liar.',
    opts: [{ id: 'dice', label: 'Dice each', choices: [[3, '3 (quick)'], [5, '5 (classic)']] }] },
  { id: 'dots', name: 'Dots & Boxes', cat: 'board', min: 2, max: 6, mins: 6, color: '#0a7ea4',
    blurb: 'Draw a line. Close a box, keep it, and go again.',
    opts: [{ id: 'size', label: 'Grid', choices: [[4, '4 \u00d7 4'], [5, '5 \u00d7 5'], [6, '6 \u00d7 6']] }] },
  { id: 'memory', name: 'Memory Match', cat: 'cards', min: 2, max: 8, mins: 5, color: '#00857a',
    blurb: 'Flip two cards. Remember where everything was.',
    opts: [{ id: 'pairs', label: 'Pairs', choices: [[10, '10'], [15, '15'], [6, '6']] }] },
  { id: 'gofish', name: 'Go Fish', cat: 'cards', min: 2, max: 6, mins: 10, color: '#0b7fc2',
    blurb: 'Ask around for matching cards and collect sets of four.' },
  { id: 'charades', name: 'Charades', cat: 'action', min: 4, max: 30, mins: 8, color: '#b5371f', teams: true,
    blurb: 'Act it out in the same room. Your team shouts, you tap.',
    opts: [{ id: 'turns', label: 'Turns per team', choices: [[2, '2'], [3, '3'], [4, '4']] }, { id: 'secs', label: 'Turn length', choices: [[60, '60 sec'], [90, '90 sec'], [40, '40 sec']] }] },
];

export const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const defaults = (g) => Object.fromEntries((g.opts || []).map((o) => [o.id, o.choices[0][0]]));

// Snakes & Ladders board, shared so the drawing always matches the rules.
export const LADDERS = { 3: 22, 8: 30, 28: 55, 43: 62, 51: 72, 58: 77, 71: 92, 80: 99 };
export const SNAKES = { 17: 4, 34: 11, 48: 26, 64: 40, 87: 36, 93: 73, 95: 56, 98: 79 };

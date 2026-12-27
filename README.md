# Big Table

Share a link, play together. 36 strategy, party, board and card games that run in a phone browser, with no app and no account. Two people can play, and so can fifty.

## Run it

Needs Node 22.13 or newer.

```bash
npm install
npm start
```

The console prints two addresses. Open the **Wi-Fi** one on your phone, start a table, and everyone on the same Wi-Fi can scan the QR code. To play with people elsewhere, put it online (below).

## The games

| | Players |
|---|---|
| **Board**: Four in a Row (teams), Chess (teams), Ludo, Snakes & Ladders, Dots & Boxes, Sea Battle, Checkers, Flip It | 2 to 20 |
| **Strategy**: Island Builders, The Missing Ruby, Line of Five, Boom Town, Rail Rush, Gem Market, Secret Words | 2 to 20 |
| **Cards & dice**: Color Clash, Go Fish, Memory Match, Liar's Dice, Hold'em Poker, Rummy, Short Fuse, Hearts, Twenty-One, Dice Dash | 2 to 10 |
| **Quiz & draw**: Quick Quiz, Sketchy, Emoji Riddles | 2 to 50 |
| **Bluff & banter**: Bluffers, Would You Rather, Most Likely To, Undercover, Werewolf | 2 to 50 |
| **Whole room**: Tug of War (teams), Bingo, Charades (teams) | 2 to 50 |

Every game opens with an animated walkthrough. It runs the real game screen with scripted moves, so it always matches what players see. The `?` button brings it back mid-game.

Phones that lose signal rejoin their seat. If someone wanders off, a timer moves for them. If the host leaves, hosting passes on. Late arrivals can drop into most quiz and party games, and watch the others until the next one.

## Put it online

Any host that runs a Docker container and supports WebSockets works. `render.yaml` is ready for [Render](https://render.com): New > Blueprint > pick this repository.

| Setting | Meaning |
|---|---|
| `PORT` | Port to listen on (3000) |
| `DB_FILE` | Where the game log lives (`data/bigtable.db`). Keep it on a persistent disk. |
| `ADMIN_KEY` | Password for the stats endpoints. If unset, a new one is printed at every start. |

Run **one** instance. Open tables are held in memory, so a restart closes them. The game log is kept.

## The game log

Everything is recorded in one SQLite file, ready for a future dashboard. Times are Unix milliseconds.

| Table | One row per |
|---|---|
| `players` | Phone: name, character, first and last seen |
| `rooms` | Table opened |
| `visits` | Time a player spent connected to a table |
| `matches` | Game played: which, options, start, end, length, and `finished`, `abandoned` or `interrupted` |
| `match_players` | Player in a game: team, score, place, won, and real connected play time |
| `events` | Move made, in order (drawing strokes and tug-of-war taps are left out) |

Three ready-made views do the usual sums: `player_stats` (games, wins, win %, hours), `game_stats` (plays, hours, average length) and `player_game_stats` (who is best at what).

```bash
curl -H "x-admin-key: $ADMIN_KEY" https://your-site/api/stats                    # summary as JSON
curl -H "x-admin-key: $ADMIN_KEY" https://your-site/api/export/matches.csv       # any table or view, .csv or .json
```

```sql
-- Best Color Clash players with at least 5 games
SELECT name, wins, games, win_pct FROM player_game_stats WHERE game = 'clash' AND games >= 5 ORDER BY win_pct DESC;
```

A player is a browser, not a person: a new phone or cleared browser data counts as someone new. Players' names are stored, so tell people if you run this publicly.

## Add to it

- **Questions:** add lines to the files in `server/content/`. The format is explained at the top of each list.
- **A game:** add an entry to `public/shared/catalog.js`, rules in `server/games/` (the interface is described in `server/match.js`), a screen with walkthrough steps in `public/js/games/`, and box art in `public/js/covers.js`.

`npm test` plays every game at several group sizes using only the buttons the real screens offer, with people dropping out and joining midway.

// The permanent record of everything played. One SQLite file, no server to run.
// See README.md ("The game log") for what each table means and example queries.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, avatar TEXT, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL, created_by TEXT REFERENCES players(id), created_at INTEGER NOT NULL, closed_at INTEGER);
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), player_id TEXT NOT NULL REFERENCES players(id),
      joined_at INTEGER NOT NULL, left_at INTEGER);
    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), game TEXT NOT NULL, game_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'playing', options TEXT NOT NULL, player_count INTEGER NOT NULL, unit TEXT, note TEXT,
      started_at INTEGER NOT NULL, ended_at INTEGER, duration_ms INTEGER);
    CREATE TABLE IF NOT EXISTS match_players (
      match_id INTEGER NOT NULL REFERENCES matches(id), player_id TEXT NOT NULL REFERENCES players(id),
      name TEXT NOT NULL, team INTEGER, score REAL, place INTEGER, won INTEGER, play_ms INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (match_id, player_id)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY, match_id INTEGER NOT NULL REFERENCES matches(id), player_id TEXT REFERENCES players(id), at INTEGER NOT NULL, type TEXT NOT NULL, data TEXT);
    CREATE INDEX IF NOT EXISTS i_matches_game ON matches(game, started_at);
    CREATE INDEX IF NOT EXISTS i_mp_player ON match_players(player_id);
    CREATE INDEX IF NOT EXISTS i_events_match ON events(match_id);
    CREATE INDEX IF NOT EXISTS i_visits_player ON visits(player_id);

    DROP VIEW IF EXISTS player_stats;
    CREATE VIEW player_stats AS
      SELECT p.id, p.name, COALESCE(SUM(m.status = 'finished'), 0) AS games, COALESCE(SUM(mp.won), 0) AS wins,
        ROUND(100.0 * SUM(mp.won) / NULLIF(SUM(m.status = 'finished'), 0), 1) AS win_pct,
        ROUND(COALESCE(SUM(mp.play_ms), 0) / 3600000.0, 3) AS hours, COUNT(DISTINCT m.game) AS different_games, p.created_at, p.last_seen_at
      FROM players p LEFT JOIN match_players mp ON mp.player_id = p.id LEFT JOIN matches m ON m.id = mp.match_id GROUP BY p.id;
    DROP VIEW IF EXISTS game_stats;
    CREATE VIEW game_stats AS
      SELECT game, game_name, COUNT(*) AS plays, SUM(status = 'finished') AS finished,
        ROUND(AVG(player_count), 1) AS avg_players, ROUND(SUM(duration_ms) / 3600000.0, 3) AS hours, ROUND(AVG(duration_ms) / 60000.0, 1) AS avg_minutes, MAX(started_at) AS last_played_at
      FROM matches GROUP BY game;
    DROP VIEW IF EXISTS player_game_stats;
    CREATE VIEW player_game_stats AS
      SELECT mp.player_id, p.name, m.game, m.game_name, COUNT(*) AS games, SUM(mp.won) AS wins, ROUND(100.0 * SUM(mp.won) / COUNT(*), 1) AS win_pct,
        MAX(mp.score) AS best_score, ROUND(AVG(mp.score), 1) AS avg_score, ROUND(SUM(mp.play_ms) / 3600000.0, 3) AS hours
      FROM match_players mp JOIN matches m ON m.id = mp.match_id AND m.status = 'finished' JOIN players p ON p.id = mp.player_id GROUP BY mp.player_id, m.game;
  `);
  const cache = new Map();
  const q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, (s = db.prepare(sql))); return s; };
  const run = (sql, ...a) => q(sql).run(...a);

  // Anything left open by a crash or restart is closed as interrupted.
  const now = Date.now();
  run(`UPDATE matches SET status = 'interrupted', ended_at = ?, duration_ms = COALESCE((SELECT MAX(at) FROM events e WHERE e.match_id = matches.id), started_at) - started_at WHERE status = 'playing'`, now);
  run('UPDATE visits SET left_at = joined_at WHERE left_at IS NULL');
  run('UPDATE rooms SET closed_at = ? WHERE closed_at IS NULL', now);

  return {
    raw: db,
    close: () => db.close(),
    player: (p) => run(`INSERT INTO players VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, last_seen_at = excluded.last_seen_at`, p.id, p.name, p.avatar, Date.now(), Date.now()),
    openRoom: (code, by) => Number(run('INSERT INTO rooms (code, created_by, created_at) VALUES (?, ?, ?)', code, by, Date.now()).lastInsertRowid),
    closeRoom: (id) => run('UPDATE rooms SET closed_at = ? WHERE id = ?', Date.now(), id),
    enter: (room, pid) => Number(run('INSERT INTO visits (room_id, player_id, joined_at) VALUES (?, ?, ?)', room, pid, Date.now()).lastInsertRowid),
    exit: (visit) => run('UPDATE visits SET left_at = ? WHERE id = ?', Date.now(), visit),
    startMatch: (room, def, opt, n) => Number(run('INSERT INTO matches (room_id, game, game_name, options, player_count, started_at) VALUES (?, ?, ?, ?, ?, ?)', room, def.id, def.name, JSON.stringify(opt), n, Date.now()).lastInsertRowid),
    event: (match, pid, type, data) => run('INSERT INTO events (match_id, player_id, at, type, data) VALUES (?, ?, ?, ?, ?)', match, pid, Date.now(), type, data === undefined ? null : JSON.stringify(data)),
    // rows: [{ id, name, team, score, place, won, playMs }]
    endMatch(match, status, rows, { unit = null, note = null } = {}) {
      const at = Date.now();
      db.exec('BEGIN');
      try {
        run('UPDATE matches SET status = ?, ended_at = ?, duration_ms = ? - started_at, player_count = ?, unit = ?, note = ? WHERE id = ?', status, at, at, rows.length, unit, note, match);
        for (const r of rows) run('INSERT OR REPLACE INTO match_players VALUES (?, ?, ?, ?, ?, ?, ?, ?)', match, r.id, r.name, r.team ?? null, r.score ?? null, r.place ?? null, r.won == null ? null : +r.won, Math.round(r.playMs));
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    overview: () => ({
      totals: q(`SELECT (SELECT COUNT(*) FROM players) AS players, (SELECT COUNT(*) FROM rooms) AS rooms, (SELECT COUNT(*) FROM matches) AS matches,
        (SELECT ROUND(COALESCE(SUM(play_ms), 0) / 3600000.0, 3) FROM match_players) AS player_hours, (SELECT ROUND(COALESCE(SUM(duration_ms), 0) / 3600000.0, 3) FROM matches) AS table_hours`).get(),
      players: q('SELECT * FROM player_stats ORDER BY wins DESC, games DESC LIMIT 200').all(),
      games: q('SELECT * FROM game_stats ORDER BY plays DESC').all(),
      playerGames: q('SELECT * FROM player_game_stats ORDER BY wins DESC LIMIT 1000').all(),
      recent: q('SELECT * FROM matches ORDER BY id DESC LIMIT 50').all(),
    }),
    table: (name) => q(`SELECT * FROM ${name}`).iterate(),
  };
}
export const TABLES = ['players', 'rooms', 'visits', 'matches', 'match_players', 'events', 'player_stats', 'game_stats', 'player_game_stats'];

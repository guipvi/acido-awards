import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'acido.sqlite');

if (DB_PATH !== ':memory:') {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL COLLATE NOCASE UNIQUE,
  senha TEXT NOT NULL,
  foto TEXT,
  dispositivo TEXT NOT NULL UNIQUE,
  n_proposals INTEGER NOT NULL DEFAULT 0,
  n_selecions INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS awards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  user_proposal INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS awards_relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_award1 INTEGER NOT NULL REFERENCES awards(id) ON DELETE CASCADE,
  id_award2 INTEGER NOT NULL REFERENCES awards(id) ON DELETE CASCADE,
  user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  related INTEGER NOT NULL CHECK (related IN (0, 1)),
  UNIQUE (user, id_award1, id_award2)
);
CREATE INDEX IF NOT EXISTS idx_relations_pair ON awards_relations (id_award1, id_award2);
CREATE INDEX IF NOT EXISTS idx_relations_user ON awards_relations (user);

CREATE TABLE IF NOT EXISTS awards_selection (
  id_usuario INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id_award INTEGER NOT NULL REFERENCES awards(id) ON DELETE CASCADE,
  PRIMARY KEY (id_usuario, id_award)
);

CREATE TABLE IF NOT EXISTS votes (
  user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  award INTEGER NOT NULL REFERENCES awards(id) ON DELETE CASCADE,
  user_voted INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user, award, user_voted)
);
CREATE INDEX IF NOT EXISTS idx_votes_award ON votes (award);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  stage2_phase TEXT NOT NULL DEFAULT 'part1',
  stage2_part2_index INTEGER NOT NULL DEFAULT 0,
  stage2_done_at TEXT,
  stage3_continued INTEGER NOT NULL DEFAULT 0,
  stage3_finalized INTEGER NOT NULL DEFAULT 0,
  stage3_finalized_at TEXT
);

CREATE TABLE IF NOT EXISTS final_categories (
  award_id INTEGER PRIMARY KEY REFERENCES awards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  member_ids TEXT NOT NULL,
  total_votes INTEGER NOT NULL,
  rank INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tie_breaks (
  context_key TEXT PRIMARY KEY,
  chosen INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS translations (
  source TEXT NOT NULL,
  target TEXT NOT NULL,
  translated TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (source, target)
);
`);

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }
}

export function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

export function setSetting(key, value) {
  if (value === null || value === undefined) {
    db.prepare('DELETE FROM settings WHERE key = ?').run(key);
  } else {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
  }
}

export function recalcUser(userId) {
  db.prepare(
    `UPDATE users SET
       n_proposals = (SELECT COUNT(*) FROM awards WHERE user_proposal = ?),
       n_selecions = (SELECT COUNT(*) FROM awards_selection WHERE id_usuario = ?)
     WHERE id = ?`
  ).run(userId, userId, userId);
}

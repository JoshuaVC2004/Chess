const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

function createGameStore(databasePath) {
  const resolvedPath = databasePath === ':memory:' ? databasePath : path.resolve(databasePath);
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_games (
      room_code TEXT PRIMARY KEY,
      state_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const findGame = db.prepare('SELECT state_json FROM saved_games WHERE room_code = ?');
  const saveGame = db.prepare(`
    INSERT INTO saved_games (room_code, state_json, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(room_code) DO UPDATE SET
      state_json = excluded.state_json,
      updated_at = CURRENT_TIMESTAMP
  `);

  return {
    load(roomCode) {
      const row = findGame.get(roomCode);
      return row ? JSON.parse(row.state_json) : null;
    },
    save(roomCode, state) {
      saveGame.run(roomCode, JSON.stringify(state));
    },
    close() {
      db.close();
    },
  };
}

let defaultStore;

function getDefaultGameStore() {
  if (!defaultStore) {
    const databasePath = process.env.CHESS_DB_PATH ||
      path.join(__dirname, 'data', 'games.sqlite');
    defaultStore = createGameStore(databasePath);
  }

  return defaultStore;
}

module.exports = { createGameStore, getDefaultGameStore };

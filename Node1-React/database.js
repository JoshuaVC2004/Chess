//saves and loads chess games using a SQLite database file.
// It has three parts:
//   createGameStore(path) - opens a database and returns { load, save, close }
//   getDefaultGameStore() - creates the one shared store the server uses
//   module.exports        - makes both functions available to other files

const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

function createGameStore(databasePath) {
  const resolvedPath = databasePath === ':memory:' ? databasePath : path.resolve(databasePath);
  if (resolvedPath !== ':memory:') {
     // SQLite creates the database file but not the folder around it, so make the folder first.
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true }); // { recursive: true } "don't complain if it already exists".
  }
// Open the database file (SQLite creates it if it doesn't exist yet).
  const db = new Database(resolvedPath);
  // The table has one row per room:
  //   room_code  - the room's code; PRIMARY KEY means each room can only have one row
  //   state_json - the whole game state (the board and whose turn it is), stored as JSON text
  //   updated_at - when it was last saved; the database fills in the current time automatically
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_games (
      room_code TEXT PRIMARY KEY,
      state_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
 // findGame: look up a saved game by room code.
  const findGame = db.prepare('SELECT state_json FROM saved_games WHERE room_code = ?');
  //   - if the room has no row yet, INSERT a new one
  //   - if the room already has a row (a conflict on the primary key), UPDATE it instead
  const saveGame = db.prepare(`
    INSERT INTO saved_games (room_code, state_json, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(room_code) DO UPDATE SET
      state_json = excluded.state_json,
      updated_at = CURRENT_TIMESTAMP
  `);

  return {
        // Get a room's saved game. Returns the game state object, or null if the room has no saved game.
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
    // Create the store only once, then reuse it, so the server doesn't open the database file many times.
  if (!defaultStore) {
    const databasePath = process.env.CHESS_DB_PATH ||
      path.join(__dirname, 'data', 'games.sqlite');
    defaultStore = createGameStore(databasePath);
  }

  return defaultStore;
}

module.exports = { createGameStore, getDefaultGameStore };

// Every player's browser keeps a WebSocket connection open to this file.
//   1. Puts two players in the same room and gives them colors (white and black)
//   2. Loads a room's saved game from the database the first time that room is used
//   3. Checks each game update, saves it, and sends it to both players
//   4. Cleans up when a player disconnects
const { WebSocketServer } = require('ws');
const { getDefaultGameStore } = require('./database');

const PIECE_TYPES = new Set(['pawn', 'rook', 'knight', 'bishop', 'queen', 'king']);
const COLORS = new Set(['white', 'black']);

// Send a JavaScript object to one player, as JSON text.
function send(socket, message) {
  socket.send(JSON.stringify(message));
}

function isValidGameState(state) {
  return state &&
    typeof state === 'object' &&
    !Array.isArray(state) &&
    Array.isArray(state.squares) &&
    state.squares.length === 64 &&
    typeof state.whiteTurn === 'boolean' &&
    state.squares.every((piece) => piece === null || (
      piece &&
      typeof piece === 'object' &&
      !Array.isArray(piece) &&
      PIECE_TYPES.has(piece.type) &&
      COLORS.has(piece.color)
    ));
}

function handleJoin(socket, message, rooms, gameStore) {
  const roomCode = message.room;
  const username = message.username || 'Guest';

  // The room code must be a non-empty piece of text.
  if (typeof roomCode !== 'string' || roomCode.trim() === '') {
    send(socket, { type: 'error', message: 'Please enter a room code' });
    return;
  }

  // A player can only be in one room at a time.
  if (socket.roomCode) {
    send(socket, { type: 'error', message: 'You are already in a room' });
    return;
  }

  // The first person to use a room code creates the room.
  if (!rooms.has(roomCode)) {
    let state;
    try {
      state = gameStore.load(roomCode);
    } catch (error) {
      console.error('Failed to load saved game for room ' + roomCode, error);
      send(socket, { type: 'error', message: 'Unable to load the saved game for this room.' });
      return;
    }

    rooms.set(roomCode, {
      players: [],
      state,
      deletionTimer: null,
    });
  }
  const room = rooms.get(roomCode);

  if (room.deletionTimer) {
    clearTimeout(room.deletionTimer);
    room.deletionTimer = null;
  }

  if (room.players.length >= 2) {
    send(socket, { type: 'error', message: 'That room is full' });
    return;
  }

  // Give this player whichever color is not taken yet (white first).
  const taken = room.players.map((p) => p.color);
  const color = taken.includes('white') ? 'black' : 'white';

  room.players.push({ socket, username, color });
  socket.roomCode = roomCode; // remember which room this connection belongs to

  send(socket, {
    type: 'joined',
    room: roomCode,
    color,
    state: room.state,
  });

  // Two players are here, so tell both that the game can begin.
  if (room.players.length === 2) {
    const white = room.players.find((p) => p.color === 'white');
    const black = room.players.find((p) => p.color === 'black');
    room.players.forEach((p) =>
      send(p.socket, {
        type: 'start',
        white: white.username,
        black: black.username,
        state: room.state,
      })
    );
  }
}

function handleUpdate(socket, message, rooms, gameStore) {
  const room = rooms.get(socket.roomCode);
  if (!room || !room.players.some((player) => player.socket === socket)) {
    send(socket, { type: 'error', message: 'Join a room before sending game updates.' });
    return;
  }

  if (!isValidGameState(message.state)) {
    send(socket, { type: 'error', message: 'Invalid game state update.' });
    return;
  }
  // Saves the new state to the database, so the game survives a server restart.
  try {
    gameStore.save(socket.roomCode, message.state);
  } catch (error) {
    console.error('Failed to save game state for room ' + socket.roomCode, error);
    send(socket, { type: 'error', message: 'Unable to save the game state.' });
    return;
  }

  room.state = message.state;
  room.players.forEach((player) =>
    send(player.socket, { type: 'update', state: room.state })
  );
}

function setupWebSocket(server, gameStore = getDefaultGameStore()) {
  // Keep active sockets in memory; saved board state lives in SQLite.
  const rooms = new Map();
  const wss = new WebSocketServer({ server });

  wss.on('connection', (socket) => {
    console.log('A player connected');

    socket.on('message', (data) => {
      let message;
      try {
        message = JSON.parse(data.toString());
      } catch (err) {
        return; // ignore anything that isn't valid JSON
      }

      if (!message || typeof message !== 'object' || Array.isArray(message)) return;

      if (message.type === 'join') {
        handleJoin(socket, message, rooms, gameStore);
      } else if (message.type === 'update') {
        handleUpdate(socket, message, rooms, gameStore);
      }
    });

    socket.on('close', () => {
      console.log('A player disconnected');

      // Remove this player from their room and retain an empty room briefly for reconnects.
      const roomCode = socket.roomCode;
      const room = rooms.get(roomCode);
      if (!room) return;
      room.players = room.players.filter((p) => p.socket !== socket);
      if (room.players.length === 0) {
        // The room is empty. Wait 30 seconds before deleting it,
        // so a player who just refreshed the page can come back to the same room.
        // The checks inside make sure nobody rejoined, and that the room wasn't replaced, in the meantime.
        room.deletionTimer = setTimeout(() => {
          if (room.players.length === 0 && rooms.get(roomCode) === room) {
            rooms.delete(roomCode);
          }
        }, 30000);
        room.deletionTimer.unref();
      }
    });
  });
}

module.exports = setupWebSocket;
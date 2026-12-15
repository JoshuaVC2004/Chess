const { WebSocketServer } = require('ws');

// Every active game room, stored by room code.
// Example: rooms.get('abc') -> { players: [ { socket, username, color }, ... ] }
// (A Map is used instead of a plain object so a room code like "constructor" can't cause bugs.)
const rooms = new Map();

// Send a JavaScript object to one player, as JSON text.
function send(socket, message) {
  socket.send(JSON.stringify(message));
}

function handleJoin(socket, message) {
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
    rooms.set(roomCode, { players: [], state: null, deletionTimer: null }); //added state and deletionTimer -Michael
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

  send(socket, { type: 'joined', room: roomCode, color, state: room.state }); // added state so that the player can receive the current board state when joining a game

  // Two players are here, so tell both that the game can begin.
  if (room.players.length === 2) {
    const white = room.players.find((p) => p.color === 'white');
    const black = room.players.find((p) => p.color === 'black');
    room.players.forEach((p) =>
      send(p.socket, { type: 'start', white: white.username, black: black.username })
    );
  }
}

function handleUpdate(socket, message) {
  const roomCode = socket.roomCode;
  const room = rooms.get(roomCode);
  if (!room) return;

  room.state = message.state; // update the room state with the new board state
  room.players.forEach((p) => {
    send(p.socket, { type: 'update', state: room.state }); // send the updated board state to both players
  });
}

function setupWebSocket(server) {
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

      if (message.type === 'join') {
        handleJoin(socket, message);
      }
      else if (message.type === 'update') { // added this to handle board state updates from the client
        handleUpdate(socket, message);
      }
    });

    socket.on('close', () => {
      console.log('A player disconnected');

      // Remove this player from their room, and delete the room if it's empty.
      const room = rooms.get(socket.roomCode);
      if (!room) return;
      room.players = room.players.filter((p) => p.socket !== socket);
      if (room.players.length === 0) {
        //rooms.delete(socket.roomCode);
        // Instead of deleting the room immediately, set a timer to delete it after 30 seconds
        room.deletionTimer = setTimeout(() => {
          if (room.players.length === 0) {
          rooms.delete(socket.roomCode);
          }
        }, 30000);
      }
    });
  });
}

module.exports = setupWebSocket;
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { WebSocket } = require('ws');
const setupWebSocket = require('../websocket');
const { createStartingBoard, isValidMove } = require('../chess');
const { createGameStore } = require('../database');

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

function waitForMessage(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', onMessage);
      reject(new Error('Timed out waiting for ' + type));
    }, 5000);

    function onMessage(data) {
      const message = JSON.parse(data.toString());
      if (message.type === type) {
        clearTimeout(timer);
        socket.off('message', onMessage);
        resolve(message);
      }
    }

    socket.on('message', onMessage);
  });
}

function close(socket) {
  if (!socket || socket.readyState === WebSocket.CLOSED) return Promise.resolve();
  return new Promise((resolve) => {
    socket.once('close', resolve);
    socket.close();
  });
}

function startServer(gameStore) {
  const server = http.createServer();
  setupWebSocket(server, gameStore);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function stopServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

test('persists client board updates across server restarts', async (t) => {
  const databasePath = path.join(os.tmpdir(), 'chess-' + randomUUID() + '.sqlite');
  let gameStore = createGameStore(databasePath);
  let server = await startServer(gameStore);
  const sockets = [];

  t.after(async () => {
    await Promise.all(sockets.map(close));
    if (server.listening) await stopServer(server);
    gameStore.close();
    for (const suffix of ['', '-wal', '-shm']) {
      const filePath = databasePath + suffix;
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  });

  let url = 'ws://127.0.0.1:' + server.address().port;
  const white = await connect(url);
  const black = await connect(url);
  sockets.push(white, black);

  const starts = [waitForMessage(white, 'start'), waitForMessage(black, 'start')];
  white.send(JSON.stringify({ type: 'join', room: 'reconnect-test', username: 'white' }));
  black.send(JSON.stringify({ type: 'join', room: 'reconnect-test', username: 'black' }));
  await Promise.all(starts);

  const squares = createStartingBoard();
  assert.equal(isValidMove(squares, 52, 28), false);
  squares[28] = squares[52];
  squares[52] = null;
  const state = { squares, whiteTurn: false };
  const updates = [waitForMessage(white, 'update'), waitForMessage(black, 'update')];
  white.send(JSON.stringify({ type: 'update', room: 'reconnect-test', state }));
  const [whiteUpdate, blackUpdate] = await Promise.all(updates);
  assert.equal(whiteUpdate.state.whiteTurn, false);
  assert.deepEqual(blackUpdate.state.squares[28], { type: 'pawn', color: 'white' });

  await Promise.all([close(white), close(black)]);
  await stopServer(server);
  gameStore.close();

  gameStore = createGameStore(databasePath);
  server = await startServer(gameStore);
  url = 'ws://127.0.0.1:' + server.address().port;
  const reconnectedWhite = await connect(url);
  const reconnectedBlack = await connect(url);
  sockets.push(reconnectedWhite, reconnectedBlack);

  const joined = [
    waitForMessage(reconnectedWhite, 'joined'),
    waitForMessage(reconnectedBlack, 'joined'),
  ];
  const restarted = [
    waitForMessage(reconnectedWhite, 'start'),
    waitForMessage(reconnectedBlack, 'start'),
  ];
  reconnectedWhite.send(JSON.stringify({
    type: 'join',
    room: 'reconnect-test',
    username: 'white again',
  }));
  reconnectedBlack.send(JSON.stringify({
    type: 'join',
    room: 'reconnect-test',
    username: 'black again',
  }));

  const joinedStates = await Promise.all(joined);
  const startStates = await Promise.all(restarted);
  assert.equal(joinedStates[0].state.whiteTurn, false);
  assert.deepEqual(startStates[1].state.squares[28], { type: 'pawn', color: 'white' });
});

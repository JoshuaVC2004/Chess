const test = require('node:test');
const assert = require('node:assert/strict');
const { createStartingBoard, isValidMove } = require('../chess');

test('creates the standard starting position', () => {
  const board = createStartingBoard();

  assert.equal(board.length, 64);
  assert.deepEqual(board[0], { type: 'rook', color: 'black' });
  assert.deepEqual(board[12], { type: 'pawn', color: 'black' });
  assert.deepEqual(board[52], { type: 'pawn', color: 'white' });
  assert.deepEqual(board[60], { type: 'king', color: 'white' });
});

test('allows an initial pawn advance but blocks occupied paths', () => {
  const board = createStartingBoard();

  assert.equal(isValidMove(board, 52, 36), true);
  assert.equal(isValidMove(board, 52, 44), true);
  assert.equal(isValidMove(board, 52, 28), false);
  assert.equal(isValidMove(board, 56, 40), false);
});

test('allows knight moves over pieces and rejects invalid geometry', () => {
  const board = createStartingBoard();

  assert.equal(isValidMove(board, 57, 42), true);
  assert.equal(isValidMove(board, 57, 41), false);
});

test('allows captures and prevents sliding through pieces', () => {
  const board = createStartingBoard();
  board[43] = { type: 'pawn', color: 'white' };
  board[36] = { type: 'pawn', color: 'black' };

  assert.equal(isValidMove(board, 43, 36), true);
  assert.equal(isValidMove(board, 56, 40), false);
});

test('validates rook, bishop, queen, and king movement', () => {
  const board = Array(64).fill(null);
  board[27] = { type: 'rook', color: 'white' };
  assert.equal(isValidMove(board, 27, 31), true);
  assert.equal(isValidMove(board, 27, 45), false);

  board[27] = { type: 'bishop', color: 'white' };
  assert.equal(isValidMove(board, 27, 45), true);
  assert.equal(isValidMove(board, 27, 31), false);

  board[27] = { type: 'queen', color: 'white' };
  assert.equal(isValidMove(board, 27, 31), true);
  assert.equal(isValidMove(board, 27, 45), true);

  board[27] = { type: 'king', color: 'white' };
  assert.equal(isValidMove(board, 27, 28), true);
  assert.equal(isValidMove(board, 27, 29), false);
});

test('rejects moves outside the board and capturing a friendly piece', () => {
  const board = createStartingBoard();

  assert.equal(isValidMove(board, 52, 44), true);
  assert.equal(isValidMove(board, 52, 51), false);
  assert.equal(isValidMove(board, -1, 0), false);
  assert.equal(isValidMove(board, 0, 64), false);
});

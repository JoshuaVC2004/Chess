const BOARD_SIZE = 8;
const BACK_RANK = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

function createPiece(type, color, xCoord, yCoord) {
  return { type, color, xCoord, yCoord };
}

const pieces = [
  ...Array.from({ length: BOARD_SIZE }, (_, x) => createPiece('pawn', 'black', x, 1)),
  ...BACK_RANK.map((type, x) => createPiece(type, 'black', x, 0)),
  ...Array.from({ length: BOARD_SIZE }, (_, x) => createPiece('pawn', 'white', x, 6)),
  ...BACK_RANK.map((type, x) => createPiece(type, 'white', x, 7)),
];

function createStartingBoard() {
  const board = Array(BOARD_SIZE * BOARD_SIZE).fill(null);

  for (const piece of pieces) {
    board[piece.yCoord * BOARD_SIZE + piece.xCoord] = { type: piece.type, color: piece.color };
  }

  return board;
}

function isValidMove(board, from, to) {
  if (!Array.isArray(board) || board.length !== BOARD_SIZE * BOARD_SIZE ||
      !Number.isInteger(from) || from < 0 || from >= board.length ||
      !Number.isInteger(to) || to < 0 || to >= board.length || from === to) {
    return false;
  }

  const piece = board[from];
  const target = board[to];
  if (!piece || (target && target.color === piece.color)) {
    return false;
  }

  const fromX = from % BOARD_SIZE;
  const fromY = Math.floor(from / BOARD_SIZE);
  const toX = to % BOARD_SIZE;
  const toY = Math.floor(to / BOARD_SIZE);
  const dx = toX - fromX;
  const dy = toY - fromY;

  if (piece.type === 'pawn') {
    const direction = piece.color === 'white' ? -1 : 1;
    const startingRank = piece.color === 'white' ? 6 : 1;

    if (dx === 0 && !target) {
      if (dy === direction) return true;
      if (fromY === startingRank && dy === 2 * direction) {
        return board[(fromY + direction) * BOARD_SIZE + fromX] === null;
      }
    }

    return Math.abs(dx) === 1 && dy === direction && Boolean(target);
  }

  if (piece.type === 'knight') {
    return (Math.abs(dx) === 2 && Math.abs(dy) === 1) ||
      (Math.abs(dx) === 1 && Math.abs(dy) === 2);
  }

  let canMove = false;
  if (piece.type === 'rook') {
    canMove = dx === 0 || dy === 0;
  } else if (piece.type === 'bishop') {
    canMove = Math.abs(dx) === Math.abs(dy);
  } else if (piece.type === 'queen') {
    canMove = dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy);
  } else if (piece.type === 'king') {
    return Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
  }

  if (!canMove) return false;

  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  let x = fromX + stepX;
  let y = fromY + stepY;
  while (x !== toX || y !== toY) {
    if (board[y * BOARD_SIZE + x]) return false;
    x += stepX;
    y += stepY;
  }

  return true;
}

module.exports = { createStartingBoard, isValidMove };

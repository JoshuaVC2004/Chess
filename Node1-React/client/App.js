// Chess board - built from the React tic-tac-toe tutorial structure
// https://react.dev/learn/tutorial-tic-tac-toe
import { useState, useEffect } from 'react'; //added useEffect due to a huge error
import useMultiplayer from './useMultiplayer';

/*
  The board is stored as a flat array of 64 squares (just like the 9-square array in tic-tac-toe).
  Index 0 is the top-left square (a8) and index 63 is the bottom-right square (h1),
  which is how the board looks from White's side:

      a  b  c  d  e  f  g  h
  8   0  1  2  3  4  5  6  7
  7   8  9 10 11 12 13 14 15
  ...
  1  56 57 58 59 60 61 62 63

  Nothing is placed on the squares yet (every value is null)
*/
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']; // columns, left to right
const BOARD_SIZE = 8;

const  PIECE_IMAGES = {
pawn: '/images/chessPawn.png',
rook: '/images/chessRook.png',
knight:'/images/chessKnight.png',
bishop:'/images/chessBishop.png',
queen:'/images/chessQueen.png',
king: '/images/chessKing.png',
};

function createStartingBoard() {
  // start with 64 empty squares
  const board = Array(BOARD_SIZE * BOARD_SIZE).fill(null);
/*
  // the order of pieces on the back row, left to right
  const backRank = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  // go through the 8 columns, one at a time
  for (let col = 0; col < BOARD_SIZE; col++) {
    board[col] = { type: backRank[col], color: 'black' };   // black back row
   board[8 + col] = { type: 'pawn', color: 'black' };          // black pawns
board[48 + col] = { type: 'pawn', color: 'white' };           // white pawns
board[56 + col] = { type: backRank[col], color: 'white' };    // white back row
  }
*/
  for (const piece of pieces) { // I think something like this will work better for automating the moving of pieces
    board[piece.yCoord * BOARD_SIZE + piece.xCoord] = piece;
  }
  console.log(board);
  return board;
}


// Convert an index (0-63) into the chess name of the square, e.g. 0 -> "a8", 28 -> "e5", 63 -> "h1"
function squareName(i) {
  const row = Math.floor(i / BOARD_SIZE); // 0 = top row
  const col = i % BOARD_SIZE;             // 0 = left column
  return FILES[col] + (BOARD_SIZE - row); // top row is rank 8
}

/*
  Square is the same idea as in tic-tac-toe: it receives its value and an onSquareClick function.
  New props:
    isLight    - true for light squares, false for dark squares (the checkerboard pattern)
    isSelected - true if this square is the one currently clicked
    rankLabel / fileLabel - the 1-8 / a-h coordinates, shown only along the left and bottom edges
*/
function Square({ value, isLight, isSelected, rankLabel, fileLabel, onSquareClick }) {
  let className = 'square ' + (isLight ? 'light' : 'dark');
  if (isSelected) {
    className += ' selected';
  }
  return (
    <button className={className} onClick={onSquareClick}>
  {value && (
    <img
      className={'piece ' + value.color}
      src={PIECE_IMAGES[value.type]}
      alt={value.color + ' ' + value.type}
    />
  )}
      {rankLabel && <span className="coord rank">{rankLabel}</span>}
      {fileLabel && <span className="coord file">{fileLabel}</span>}
    </button>
  );
}

function Board({ squares, selected, onSquareClick }) {
  /*
    Array.from({ length: 8 }, (_, row) => ...) creates 8 rows,
    and the inner one creates 8 squares per row.
  */
  const rows = Array.from({ length: BOARD_SIZE }, (_, row) => {
    const rowSquares = Array.from({ length: BOARD_SIZE }, (_, col) => {
      const i = row * BOARD_SIZE + col; // convert (row, col) into the flat array index

      // Checkerboard pattern: a square is light when row + col is even.
      // (a8 at row 0, col 0 is a light square - and a1 is dark, as on a real board.)
      const isLight = (row + col) % 2 === 0;

      return (
        <Square
          key={i}
          value={squares[i]}
          isLight={isLight}
          isSelected={selected === i}
          rankLabel={col === 0 ? BOARD_SIZE - row : null}          // rank numbers on the left edge
          fileLabel={row === BOARD_SIZE - 1 ? FILES[col] : null}   // file letters on the bottom edge
          onSquareClick={() => onSquareClick(i)}
        />
      );
    });

    return (
      <div className="board-row" key={row}>
        {rowSquares}
      </div>
    );
  });

  return <div className="board">{rows}</div>;
}

// The "export default" tells index.js file to use the Game component as the top-level component
export default function Game() {
  // Reads the username that the login form added to the address bar.
  // window.location.search is the part of the URL starting at the "?", e.g. "?username=Josh"
  const params = new URLSearchParams(window.location.search);
  // .get('username') returns "Josh".
  const username = params.get('username') || 'Guest';
  const room = params.get('room');
  const { color, players, connection, error, sendMessage, serverState } = useMultiplayer(room, username);
    
  // 64 empty squares. (Michael added setSquares)
  const [squares, setSquares] = useState(createStartingBoard());
  // Which square (0-63) is currently selected, or null if none.
  const [selected, setSelected] = useState(null);
  // Whose turn it is
  const [whiteTurn, setWhiteTurn] = useState(true); //true if it's white's turn

  // entirely added by Michael, should carry over server state from multiplayer into here so that both players see board updates
  useEffect(() => { // had to look up useEffect, did the rest myself except for the serverState at the end which was autofilled but seems to work -Michael
    if (serverState) {
      setSquares(serverState.squares);
      setWhiteTurn(serverState.whiteTurn);
    }
  }, [serverState]);

  // Clicking the selected square again un-selects it.
  function handleSquareClick(i) {
    //setSelected(selected === i ? null : i);
    // if no square is selected, select the clicked square if it has a piece of the right color
    if (selected === null) {
      const whoseTurn = whiteTurn ? 'white' : 'black'; // I got the idea to use this ? 'white' : 'black' from AI, but the rest was fairly easy to write myself -Michael
      if (room && color !== whoseTurn) {
        return; // had to add this in later to make sure the same player couldn't move for black and white, even though forcing the teams to take turns did work
      }
      if (squares[i] && squares[i].color === whoseTurn) {
        setSelected(i);
      }
      return;
    }
    // if you click on the selected square again, unselect it
    if (selected === i) {
      setSelected(null);
      return;
    }
    // if you click on one of your pieces after having another of your own selected, select new one
    if (squares[i] && squares[i].color === squares[selected].color) {
      setSelected(i);
      return;
    }

    const pieceToMove = squares[selected];
    const newX = i % BOARD_SIZE;
    const newY = Math.floor(i / BOARD_SIZE);

    if (checkIfValid(pieceToMove, newX, newY, squares)) {
      const newSquares = squares.slice();
      //pieceToMove.xCoord = newX;
      //pieceToMove.yCoord = newY;
      newSquares[i] = { ...pieceToMove, xCoord: newX, yCoord: newY }; // had to add the ...pieceToMove to make sure the piece type and color were preserved when moving pieces
      //newSquares[i] = pieceToMove;
      newSquares[selected] = null;
      setSquares(newSquares);
      setSelected(null);
      setWhiteTurn(!whiteTurn);

      // send the updated board state to the server so that the other player can see it
      if (room) {
        sendMessage({ type: 'update', room, state: { squares: newSquares, whiteTurn: !whiteTurn } });
      }
    }
  }

  const status = selected === null
    ? 'Click a square'
    : 'Selected square: ' + squareName(selected);
let multiplayerStatus;
if (!room) {
  multiplayerStatus = 'No room code, so you are playing offline';
} else if (connection === 'connecting') {
  multiplayerStatus = 'Connecting...';
} else if (connection === 'waiting') {
  multiplayerStatus = 'You are ' + color + '. Waiting for an opponent...';
} else if (connection === 'playing') {
  multiplayerStatus = 'You are ' + color + '. ' + players.white + ' (white) vs ' + players.black + ' (black)';
} else if (connection === 'error') {
  multiplayerStatus = 'Error: ' + error;
} else {
  multiplayerStatus = 'Disconnected from the server';
}
  return (
    <div className="game">
      <div className="game-board">
          <div className="player">Playing as: {username}</div>
          <div className="multiplayer-status">{multiplayerStatus}</div>
        <div className="status">{status}</div>
        <Board squares={squares} selected={selected} onSquareClick={handleSquareClick} />
      </div>
    </div>
  );
}

// Piece objects added by Michael

function createPiece(type, color, xCoord, yCoord) {
  this.type = type;
  this.color = color;
  this.xCoord = xCoord;
  this.yCoord = yCoord;
}

const pieces = [
// originally these all were set up as "const colorPiece = new createPiece()" but I realized
// we can just create and delete copies of the pieces rather than keeping track of them all
// Black pieces
new createPiece('pawn', 'black', 0, 1),
new createPiece('pawn', 'black', 1, 1),
new createPiece('pawn', 'black', 2, 1),
new createPiece('pawn', 'black', 3, 1),
new createPiece('pawn', 'black', 4, 1), // set back to 6
new createPiece('pawn', 'black', 5, 1),
new createPiece('pawn', 'black', 6, 1),
new createPiece('pawn', 'black', 7, 1),

new createPiece('rook', 'black', 0, 0),
new createPiece('rook', 'black', 7, 0),
new createPiece('knight', 'black', 1, 0),
new createPiece('knight', 'black', 6, 0),
new createPiece('bishop', 'black', 2, 0),
new createPiece('bishop', 'black', 5, 0),
new createPiece('queen', 'black', 3, 0),
new createPiece('king', 'black', 4, 0),

// White pieces
new createPiece('pawn', 'white', 0, 6),
new createPiece('pawn', 'white', 1, 6),
new createPiece('pawn', 'white', 2, 6),
new createPiece('pawn', 'white', 3, 6),
new createPiece('pawn', 'white', 4, 6),
new createPiece('pawn', 'white', 5, 6),
new createPiece('pawn', 'white', 6, 6),
new createPiece('pawn', 'white', 7, 6),

new createPiece('rook', 'white', 0, 7),
new createPiece('rook', 'white', 7, 7),
new createPiece('knight', 'white', 1, 7),
new createPiece('knight', 'white', 6, 7),
new createPiece('bishop', 'white', 2, 7),
new createPiece('bishop', 'white', 5, 7),
new createPiece('queen', 'white', 3, 7),
new createPiece('king', 'white', 4, 7),
];

// Prototype for function that checks validity of attempted moves

function checkIfValid(piece, toX, toY, squares) { //originally was going to check validity AND cast moves, changed to just check validity for simplicity -Michael
  let moveIsValid = false;
  
  const type = piece.type;
  const color = piece.color;
  const fromX = piece.xCoord;
  const fromY = piece.yCoord;

  const target = squares[toY * BOARD_SIZE + toX];

  if (type === 'pawn') {
    if (color === 'white') {
      if (fromX === toX && fromY === toY + 1) { // pawn standard move
        moveIsValid = target === null;
      }
      if (fromX === toX && fromY === toY + 2 && fromY === 6) { // pawn 2 space move
        moveIsValid = (target === null) && checkPathIsClear(fromX, fromY, toX, toY, squares);
      }
      //moveIsValid = (fromX === toX && fromY === toY + 1) && target === null;
      if ((fromX === toX + 1 || fromX === toX - 1) && (fromY === toY + 1)) { // pawn capture
        moveIsValid = target !== null;
      }
    }
    if (color === 'black') {
      if (fromX === toX && fromY === toY - 1) { // pawn standard move
        moveIsValid = target === null;
      }
      if (fromX === toX && fromY === toY - 2 && fromY === 1) { // pawn 2 space move
        moveIsValid = (target === null) && checkPathIsClear(fromX, fromY, toX, toY, squares);
      }
      //moveIsValid = (fromX === toX && fromY === toY - 1) && target === null;
      if ((fromX === toX + 1 || fromX === toX - 1) && (fromY === toY - 1)) { // pawn capture
        moveIsValid = target !== null;
      }
    }
  }
  if (type === 'rook') {
    moveIsValid = (fromX === toX || fromY === toY) && checkPathIsClear(fromX, fromY, toX, toY, squares);
  }
  if (type === 'knight') {
    moveIsValid = ((Math.abs(fromX - toX) === 2 && Math.abs(fromY - toY) === 1) ||
        (Math.abs(fromX - toX) === 1 && Math.abs(fromY - toY) === 2));
  }
  
  if (type === 'bishop') {
    moveIsValid = (Math.abs(fromX - toX) === Math.abs(fromY - toY)) && checkPathIsClear(fromX, fromY, toX, toY, squares);
  }
  if (type === 'queen') {
    moveIsValid = (fromX === toX || fromY === toY || Math.abs(fromX - toX) === Math.abs(fromY - toY))  && checkPathIsClear(fromX, fromY, toX, toY, squares);
  }
  if (type === 'king') {
    moveIsValid = (Math.abs(fromX - toX) <= 1 && Math.abs(fromY - toY) <= 1);
  }
  return moveIsValid;
}

function checkPathIsClear(curX, curY, targetX, targetY, squares) {
  // Implementation for checking if the path between two squares is clear
  let xDir = Math.sign(targetX - curX); // was going to use an if/else chain to assign the directions to -1/0/1 but this autofilled and is better
  let yDir = Math.sign(targetY - curY);
  
  let x = curX + xDir;
  let y = curY + yDir;

  while (x !== targetX || y !== targetY) {
    if (squares[y * BOARD_SIZE + x] !== null) {
      return false; // path is blocked
    }
    x += xDir;
    y += yDir;
  }
  return true; // path verified clear
}
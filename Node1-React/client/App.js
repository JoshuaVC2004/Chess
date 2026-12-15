// Chess board - built from the React tic-tac-toe tutorial structure
// https://react.dev/learn/tutorial-tic-tac-toe
import { useEffect, useState } from 'react';
import useMultiplayer from './useMultiplayer';
import chess from '../chess';

const { createStartingBoard, isValidMove } = chess;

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
// Lookup table: piece type -> image file in public/images.
// Square uses this to pick which picture to draw. Black and white pieces share the same
// image; the CSS class "piece black" is what darkens the black ones.
const  PIECE_IMAGES = {
pawn: '/images/chessPawn.png',
rook: '/images/chessRook.png',
knight:'/images/chessKnight.png',
bishop:'/images/chessBishop.png',
queen:'/images/chessQueen.png',
king: '/images/chessKing.png',
};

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
  const username = params.get('username') || 'Guest'; // fall back to "Guest" if opened without logging in
  const room = params.get('room');   // null if there is no room code (offline mode)
   // ---------- 2. Multiplayer connection ----------
  // The hook opens the WebSocket, joins the room, and gives us back:
  //   color       - 'white' or 'black' (assigned by the server)
  //   players     - the two usernames, once both players are in
  //   connection  - 'connecting' | 'waiting' | 'playing' | 'error' | 'closed'
  //   error       - an error message from the server (e.g. "That room is full")
  //   serverState - the latest game state the server sent us (the opponent's move)
  //   sendMessage - function that sends a message to the server
  const { color, players, connection, error, serverState, sendMessage } = useMultiplayer(room, username);
  const [squares, setSquares] = useState(createStartingBoard);
  const [whiteTurn, setWhiteTurn] = useState(true);
  const turn = whiteTurn ? 'white' : 'black';
  // Which square (0-63) is currently selected, or null if none.
  const [selected, setSelected] = useState(null);
  const [moveStatus, setMoveStatus] = useState('');
// Runs every time serverState changes, i.e. when the server sends a new game state.
  // Copy it into our own state so our board matches the opponent's, and clear any selection.
  useEffect(() => {
    if (serverState) {
      setSquares(serverState.squares);
      setWhiteTurn(serverState.whiteTurn);
      setSelected(null);
      setMoveStatus('');
    }
  }, [serverState]);

  function handleSquareClick(i) {
    if (room && !color) {
      setMoveStatus('Wait until you are connected to the room.');
      return;
    }

    if (selected === null) {
      const piece = squares[i];
      if (!piece) {
        setMoveStatus('Select a piece to move.');
      } else if (piece.color !== turn) {
        setMoveStatus('It is ' + turn + '\'s turn.');
      } else if (room && color !== turn) {
        setMoveStatus('You can only move your assigned color.');
      } else {
        setSelected(i);
        setMoveStatus('');
      }
      return;
    }

    if (selected === i) {
      setSelected(null);
      setMoveStatus('');
      return;
    }
// clicked another of our own pieces, so switch the selection to that piece.
    const clickedPiece = squares[i];
    if (clickedPiece && clickedPiece.color === turn && (!room || clickedPiece.color === color)) {
      setSelected(i);
      setMoveStatus('');
      return;
    }

    if (!isValidMove(squares, selected, i)) {
      setMoveStatus('That is not a valid move.');
      return;
    }

    const nextSquares = squares.slice();
    nextSquares[i] = nextSquares[selected];
    nextSquares[selected] = null;
    const nextWhiteTurn = !whiteTurn;
// In a multiplayer room, send the new board and turn to the server so the opponent's screen updates.
    // sendMessage reports failure (for example, a dropped connection); if so we stop, so our board
    // never gets ahead of the opponent's.
    if (room && !sendMessage({
      type: 'update',
      room,
      state: { squares: nextSquares, whiteTurn: nextWhiteTurn },
    })) {
      setMoveStatus('Unable to send the update. Check your connection.');
      return;
    }

    setSquares(nextSquares);
    setWhiteTurn(nextWhiteTurn);
    setSelected(null);
    setMoveStatus('');
  }

  const status = moveStatus || (selected === null
    ? turn.charAt(0).toUpperCase() + turn.slice(1) + ' to move'
    : 'Selected square: ' + squareName(selected));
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

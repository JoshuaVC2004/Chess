import { useState, useEffect, useRef } from 'react';

// Connects to the game server, joins a room, and reports what's happening.
export default function useMultiplayer(room, username) {
  const [color, setColor] = useState(null);       // 'white' or 'black', once the server assigns it
  const [players, setPlayers] = useState(null);   // { white: 'Josh', black: 'Sam' } once the game starts
  const [connection, setConnection] = useState('connecting'); // connecting | waiting | playing | closed | error
  const [error, setError] = useState(null);
  const socketRef = useRef(null); // holds the socket so other code (like sending moves) can reach it later

  const [serverState, setServerState] = useState(null); // holds the server state for syncing game data between users, as my current version just allows singleplayer

  useEffect(() => {
    if (!room) return; // no room code in the URL, so there's nothing to connect to

    // "wss" is the secure version, needed when the site is served over https (like on Render).
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(protocol + '://' + window.location.host);
    socketRef.current = socket;

    // StrictMode runs this effect twice in development. "active" lets us
    // ignore anything that comes from the first, discarded connection.
    let active = true;

    socket.onopen = () => {
      if (!active) return;
      socket.send(JSON.stringify({ type: 'join', room, username }));
    };

    socket.onmessage = (event) => {
      if (!active) return;
      const message = JSON.parse(event.data);

      if (message.type === 'joined') {
        setColor(message.color);
        setConnection('waiting');
        if (message.state) { // should reload the game state if the player loses connection or refreshes the page
          setServerState(message.state);
        }
      } else if (message.type === 'start') {
        setPlayers({ white: message.white, black: message.black });
        setConnection('playing');
        if (message.state) { // should reload the game state if the player loses connection or refreshes the page
          setServerState(message.state);
        }
      } else if (message.type === 'update') {
        setServerState(message.state);
      } else if (message.type === 'error') {
        setError(message.message);
        setConnection('error');
      }
    };

    socket.onclose = () => {
      if (!active) return;
      // keeps an error message on screen instead of replacing it with "closed"
      setConnection((previous) => (previous === 'error' ? previous : 'closed'));
    };

    // Cleanup: runs when the page closes or the effect re-runs.
    return () => {
      active = false;
      socket.close();
    };
  }, [room, username]);

  //send moves 
  function sendMessage(message) {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  return { color, players, connection, error, sendMessage, serverState }; // added serverState so that states can be sent and received by each player
}
import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const subRegex =
  /if \(mode === 'ONLINE' && roomCode\) subscribeToScrabblePush\(roomCode, mySeat\);\n\s*sendTurnNotification\('Bone & Tile', 'Turn alerts are active\.', 'scrabble-test'\);/g;

if (subRegex.test(text)) {
  text = text.replace(
    subRegex,
    `if (mode === 'ONLINE' && roomCode) {\n` +
      `          const res = await subscribeToScrabblePush(roomCode, mySeat);\n` +
      `          if (!res.ok) showToast(\`Push failed: \${res.reason}\`);\n` +
      `        }\n` +
      `        sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');`
  );
  console.log('[ok]   ScrabbleScreen.tsx :: awaited push registration with error toast');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: push registration already awaited');
}

if (!text.includes('visibilitychange')) {
  const anchor = '  // Subscribe to Realtime updates while in an online room';
  if (!text.includes(anchor)) throw new Error('Could not find Realtime subscription anchor');

  const autoSyncBlock =
`  // Auto-register push subscription for this room & auto-sync board on mobile app resume
  useEffect(() => {
    if (mode !== 'ONLINE' || !roomCode) return;
    if (notifyEnabled && 'Notification' in window && Notification.permission === 'granted') {
      subscribeToScrabblePush(roomCode, mySeat);
    }
    const handleResume = () => {
      if (document.visibilityState !== 'visible') return;
      fetchScrabbleRoom(roomCode).then((res) => {
        if (res.data) {
          setRoomVersion((prevVer) => {
            if (res.data!.version >= prevVer) {
              setGameState(res.data!.state);
              return res.data!.version;
            }
            return prevVer;
          });
        }
      });
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [mode, roomCode, mySeat, notifyEnabled]);

`;
  text = text.replace(anchor, autoSyncBlock + anchor);
  console.log('[ok]   ScrabbleScreen.tsx :: added auto-push on room entry & auto-sync on resume');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: visibilitychange auto-sync already present');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');

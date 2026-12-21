import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

if (!text.includes("from '../utils/scrabblePush'")) {
  text = text.replace(
    "import { isSupabaseConfigured } from '../lib/supabaseClient';",
    "import { isSupabaseConfigured } from '../lib/supabaseClient';\n" +
      "import { subscribeToScrabblePush, unsubscribeFromScrabblePush, triggerScrabblePush } from '../utils/scrabblePush';"
  );
  console.log('[ok]   ScrabbleScreen.tsx :: imported scrabblePush helpers');
}

if (!text.includes('unsubscribeFromScrabblePush(')) {
  text = text.replace(
    `    if (notifyEnabled) {\n      setNotifyEnabled(false);\n      showToast('Turn alerts muted.');\n      return;\n    }`,
    `    if (notifyEnabled) {\n      setNotifyEnabled(false);\n      if (mode === 'ONLINE' && roomCode) unsubscribeFromScrabblePush(roomCode, mySeat);\n      showToast('Turn alerts muted.');\n      return;\n    }`
  );
  text = text.replaceAll(
    `sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');`,
    `if (mode === 'ONLINE' && roomCode) subscribeToScrabblePush(roomCode, mySeat);\n        sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');`
  );
  console.log('[ok]   ScrabbleScreen.tsx :: wired push subscribe/unsubscribe to bell toggle');
}

if (!text.includes('triggerScrabblePush(')) {
  const commitAnchor =
`    if (res.data) {
      setGameState(res.data.state);
      setRoomVersion(res.data.version);
      if (notice) showToast(notice);
      return;
    }`;
  if (!text.includes(commitAnchor)) throw new Error('Could not find commitNextState anchor');

  const commitReplacement =
`    if (res.data) {
      setGameState(res.data.state);
      setRoomVersion(res.data.version);
      const targetSeat: 0 | 1 = mySeat === 0 ? 1 : 0;
      const last = res.data.state.lastMove;
      const pushTitle =
        res.data.state.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn';
      const pushBody =
        last && last.score > 0
          ? \`\${last.playerName} played \${last.words.join(', ')} (+\${last.score})\`
          : notice || 'Your opponent made a move.';
      triggerScrabblePush(roomCode, targetSeat, pushTitle, pushBody);
      if (notice) showToast(notice);
      return;
    }`;
  text = text.replace(commitAnchor, commitReplacement);
  console.log('[ok]   ScrabbleScreen.tsx :: wired push trigger on turn commit');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');

import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

// 1. Add ServiceWorker-backed sendTurnNotification helper right after playTurnChime
if (!text.includes('async function sendTurnNotification')) {
  const anchor = `function playTurnChime() {`;
  if (!text.includes(anchor)) throw new Error('Could not find playTurnChime anchor');

  const helper =
`async function sendTurnNotification(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }
  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await navigator.serviceWorker.getRegistration('/sw.js')) ||
        (await navigator.serviceWorker.register('/sw.js'));
      await navigator.serviceWorker.ready;
      await reg.showNotification(title, { body, tag });
      return;
    }
  } catch {
    // fall through to desktop Notification constructor
  }
  try {
    new Notification(title, { body, tag });
  } catch {
    // ignore restricted contexts
  }
}

`;
  text = text.replace(anchor, helper + anchor);
  console.log('[ok]   ScrabbleScreen.tsx :: added ServiceWorker sendTurnNotification helper');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: sendTurnNotification already present');
}

// 2. Register /sw.js quietly on mount and fire a test ping when enabling alerts
const oldToggle =
`    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
      showToast('Turn alerts enabled.');
      return;
    }`;

const newToggle =
`    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
      showToast('Turn alerts enabled.');
      sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');
      return;
    }`;

if (text.includes(oldToggle)) {
  text = text.replace(oldToggle, newToggle);
  console.log('[ok]   ScrabbleScreen.tsx :: added test ping on bell enable');
}

const oldGranted =
`      if (perm === 'granted') {
        setNotifyEnabled(true);
        showToast('Turn alerts enabled.');
      } else {`;

const newGranted =
`      if (perm === 'granted') {
        setNotifyEnabled(true);
        showToast('Turn alerts enabled.');
        sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');
      } else {`;

if (text.includes(oldGranted)) {
  text = text.replace(oldGranted, newGranted);
  console.log('[ok]   ScrabbleScreen.tsx :: added test ping on permission grant');
}

// 3. Swap direct new Notification(...) call in turn listener to sendTurnNotification(...)
const oldNotifyCall =
`      if (notifyEnabled && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(
            gameState.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn',
            { body: summary, tag: \`scrabble-\${roomCode}\` }
          );
        } catch {
          // ignore notification constructor errors on restricted mobile contexts
        }
      }`;

const newNotifyCall =
`      if (notifyEnabled) {
        sendTurnNotification(
          gameState.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn',
          summary,
          \`scrabble-\${roomCode}\`
        );
      }`;

if (text.includes(oldNotifyCall)) {
  text = text.replace(oldNotifyCall, newNotifyCall);
  console.log('[ok]   ScrabbleScreen.tsx :: routed turn alerts through ServiceWorker');
} else if (!text.includes('sendTurnNotification(')) {
  throw new Error('Could not find old Notification call in ScrabbleScreen.tsx');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');

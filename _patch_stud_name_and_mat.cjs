const fs = require('fs');

let src = fs.readFileSync('src/components/BoneStudScreen.tsx', 'utf8');

// 1. Persist playerName in localStorage
const nameStateAnchor = "const [playerName, setPlayerName] = useState<string>('Traveler');";
if (!src.includes(nameStateAnchor)) {
  throw new Error('Could not anchor playerName state in BoneStudScreen.tsx');
}
src = src.replace(
  nameStateAnchor,
  `const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('bone_stud_alias') || '';
    } catch {
      return '';
    }
  });`
);

// 2. Save alias on connect & allow live name updates in the staging room
const connectAnchor = `    const cleanCode = code.trim().toUpperCase();
    const cleanName = playerName.trim() || (isHost ? 'Host' : 'Traveler');`;
if (!src.includes(connectAnchor)) {
  throw new Error('Could not anchor connectToRoom in BoneStudScreen.tsx');
}
src = src.replace(
  connectAnchor,
  `    const cleanCode = code.trim().toUpperCase();
    const cleanName = playerName.trim() || (isHost ? 'Host' : 'Traveler');
    try {
      localStorage.setItem('bone_stud_alias', cleanName);
    } catch {}`
);

// 3. Put a dedicated Display Name input directly inside the 2-4 Player Link panel
const lobbyPanelRegex = /<div className="mt-3 flex items-center justify-center gap-2">[\s\S]*?<\/div>\s*<div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">/;
if (!lobbyPanelRegex.test(src)) {
  throw new Error('Could not anchor Lobby header block in BoneStudScreen.tsx');
}
src = src.replace(
  lobbyPanelRegex,
  `<div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">`
);

const onlineBoxAnchor = `<div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => connectToRoom(generateRoomCode(), true)}`;
if (!src.includes(onlineBoxAnchor)) {
  throw new Error('Could not anchor 2-4 Player Link button block in BoneStudScreen.tsx');
}
src = src.replace(
  onlineBoxAnchor,
  `<div className="mt-3 space-y-2">
                    <div>
                      <label className="block text-[9px] uppercase tracking-[0.2em] text-[#cbb89d] mb-1">
                        Your Table Name
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        placeholder="Enter your name..."
                        value={playerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPlayerName(val);
                          try {
                            localStorage.setItem('bone_stud_alias', val);
                          } catch {}
                        }}
                        className="w-full bg-[#090506] border border-[#6e5238] px-2.5 py-1.5 text-xs text-[#fef0c7] placeholder-[#6f5d5f] focus:outline-none focus:border-[#f4d78b]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => connectToRoom(generateRoomCode(), true)}`
);

// 4. Also allow updating your name inside the Online Staging Room before Host deals
const stagingHeaderAnchor = `<div className="mt-4 grid grid-cols-2 gap-2 text-left">`;
if (!src.includes(stagingHeaderAnchor)) {
  throw new Error('Could not anchor Staging Room grid in BoneStudScreen.tsx');
}
src = src.replace(
  stagingHeaderAnchor,
  `<div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">
                  Name:
                </span>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="Enter your name..."
                  value={playerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlayerName(val);
                    try {
                      localStorage.setItem('bone_stud_alias', val);
                    } catch {}
                    if (channelRef.current) {
                      channelRef.current.track({
                        name: val.trim() || (mySeat === 0 ? 'Host' : 'Traveler'),
                        joinedAt:
                          onlineOccupants.find((o) => o.clientId === clientIdRef.current)
                            ?.joinedAt || Date.now(),
                      });
                    }
                  }}
                  className="w-44 bg-[#090506] border border-[#6e5238] px-2.5 py-1 text-xs text-[#fef0c7] text-center focus:outline-none focus:border-[#f4d78b]"
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-left">`
);

// 5. Replace low-res stretched cover playmat with crisp tiled wood/cloth + fine woven baize & brass filigree
const playmatRegex = /\{\/\* Recessed Mahogany & Crimson Baize Oval Table Backdrop \*\/\}[\s\S]*?<\/div>\s*<\/div>/;
if (!playmatRegex.test(src)) {
  throw new Error('Could not anchor Playmat Backdrop block in BoneStudScreen.tsx');
}

src = src.replace(
  playmatRegex,
  `{/* Recessed Mahogany & High-Density Crimson Baize Oval Table */}
          <div
            style={{
              backgroundImage: \`linear-gradient(180deg, rgba(28,15,10,0.74) 0%, rgba(14,7,5,0.88) 100%), url(\${BASE}assets/text/wood.jpg)\`,
              backgroundRepeat: 'repeat',
              backgroundSize: '240px 240px',
            }}
            className="pointer-events-none absolute inset-x-10 inset-y-4 rounded-[140px] border-[6px] border-[#523522] shadow-[inset_0_0_55px_rgba(0,0,0,0.96),0_20px_50px_rgba(0,0,0,0.95)]"
          >
            {/* Outer Brass Rail Inlay */}
            <div className="absolute inset-[3px] rounded-[134px] border border-[#d4aa6a]/35" />

            {/* Crisp Tiled Crimson Baize Felt */}
            <div
              style={{
                backgroundImage: \`
                  radial-gradient(ellipse at 50% 48%, rgba(114,18,22,0.58) 0%, rgba(46,8,10,0.86) 64%, rgba(14,3,4,0.97) 100%),
                  repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 4px),
                  repeating-linear-gradient(-45deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 4px),
                  url(\${BASE}assets/text/cloth.jpg)
                \`,
                backgroundRepeat: 'no-repeat, repeat, repeat, repeat',
                backgroundSize: '100% 100%, 8px 8px, 8px 8px, 160px 160px',
              }}
              className="absolute inset-4 rounded-[124px] border-2 border-[#c49a5c]/75 shadow-[inset_0_0_50px_rgba(0,0,0,0.94)] overflow-hidden flex items-center justify-center"
            >
              {/* Inner Double Gold-Leaf Betting Line */}
              <div className="absolute inset-3 rounded-[112px] border border-[#e2be7d]/30" />
              <div className="absolute inset-[18px] rounded-[106px] border border-dashed border-[#c49a5c]/25" />

              {/* Subtle Centerpiece Pentagram Watermark */}
              <img
                src={\`\${BASE}assets/text/pentagram.png\`}
                alt=""
                draggable={false}
                className="w-72 h-72 object-contain opacity-[0.08]"
                style={{ mixBlendMode: 'screen' }}
              />
            </div>
          </div>`
);

fs.writeFileSync('src/components/BoneStudScreen.tsx', src, 'utf8');
console.log('Added multiplayer name inputs and high-density tiled baize/mahogany playmat.');

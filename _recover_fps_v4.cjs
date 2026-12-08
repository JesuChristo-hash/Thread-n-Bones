const fs = require('fs');
const vm = require('vm');
const cp = require('child_process');

const TARGET = 'src/components/FirstPersonTestScreen.tsx';
const vfs = new Map();
const norm = (p) => String(p).replace(/^\.\//, '');

const fakeFs = {
  ...fs,
  readFileSync(p, enc) {
    const np = norm(p);
    if (np === TARGET) return fs.readFileSync(p, enc);
    if (!vfs.has(np)) {
      vfs.set(np, cp.execFileSync('git', ['show', `HEAD:${np}`], { encoding: 'utf8' }));
    }
    return vfs.get(np);
  },
  writeFileSync(p, data, enc) {
    const np = norm(p);
    if (np === TARGET) return fs.writeFileSync(p, data, enc);
    vfs.set(np, String(data));
  },
};

const replayOrder = [
  '_patch_mega_combat_range.cjs',
  '_patch_combat_range_v2.cjs',
  '_patch_story_reset_and_modal.cjs',
  '_patch_arclance_overhaul.cjs',
  '_patch_arclance_v2.cjs',
  '_patch_arclance_perspective.cjs',
  '_patch_arclance_detail.cjs',
  '_patch_arclance_v3.cjs',
];

for (const script of replayOrder) {
  const code = fs.readFileSync(script, 'utf8');
  vm.runInNewContext(code, {
    require: (m) => (m === 'fs' ? fakeFs : require(m)),
    console: { log: () => {}, warn: console.warn, error: console.error },
    process,
    Buffer,
    __filename: script,
    __dirname: process.cwd(),
  });
  console.log(`REPLAYED: ${script}`);
}

// Apply v4 fireMegaWeapon update using exact string boundaries (no greedy regex)
let src = fs.readFileSync(TARGET, 'utf8');
const startMarker = '    // Tactile camera muzzle climb (smoothly recovered in tick loop)';
const endMarker = '      life: 1.15,\n    });';
const sIdx = src.indexOf(startMarker);
if (sIdx === -1) throw new Error('v4 startMarker not found in FirstPersonTestScreen.tsx');
const eIdx = src.indexOf(endMarker, sIdx);
if (eIdx === -1) throw new Error('v4 endMarker not found in FirstPersonTestScreen.tsx');

const replacement = `    // Lock shot elevation to player's exact crosshair pitch BEFORE applying recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.024;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.065, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: clamp spawn if flush against a wall or enemy
    let spawnDist = 1.05;
    for (let s = 1; s <= 4; s++) {
      const testD = (1.05 * s) / 4;
      const frac = testD / 1.05;
      const testX = cam.x + dirX * testD + rightX * (0.0982 * frac);
      const testY = cam.y + dirY * testD + rightY * (0.0982 * frac);
      const tgx = Math.floor(testX);
      const tgy = Math.floor(testY);
      const blocked =
        tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
      if (blocked) {
        spawnDist = Math.max(0.18, testD - 0.14);
        break;
      }
      const nearEnemy = megaEnemiesRef.current.some(
        (en) => en.state !== 'DEAD' && Math.hypot(en.x - testX, en.y - testY) < 0.58
      );
      if (nearEnemy) {
        spawnDist = Math.max(0.24, testD - 0.12);
        break;
      }
    }

    const dRatio = spawnDist / 1.05;
    const sx = cam.x + dirX * spawnDist + rightX * (0.0982 * dRatio);
    const sy = cam.y + dirY * spawnDist + rightY * (0.0982 * dRatio);
    const sz = eyeZ + aimPitch * spawnDist - 0.0815 * dRatio;
    const range = 8.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + aimPitch * range;
    const hLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 26.0;
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - sx) / hLen) * speed,
      vy: ((ty - sy) / hLen) * speed,
      vz: ((tz - sz) / hLen) * speed,
      life: 1.15,
    });`;

src = src.slice(0, sIdx) + replacement + src.slice(eIdx + endMarker.length);
fs.writeFileSync(TARGET, src, 'utf8');
console.log('OK: FirstPersonTestScreen.tsx restored & updated to v4');

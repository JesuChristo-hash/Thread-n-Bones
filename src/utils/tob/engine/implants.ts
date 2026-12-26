/**
 * Caverns of Tob engine: cybernetics and Becoming Nooks.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getCyberneticLicenseCost, getUsedLicensePoints } from '../tobArtifacts';
import { syncActorDynamicAnatomy } from '../tobBuilds';
import type { CyberneticId, TobGameState, TobItem } from './model';
import { MAP_H, MAP_W, cloneForMutation, idxOf, inBounds, owIdxOf, pushLog, recordChronicleMilestone } from './core';
import { CYBERNETIC_DEFS } from './defs';
import { ITEM_TEMPLATES } from './itemTemplates';
import { applyClairvoyanceToFov, computeFov, getInstalledCybernetics, getStateFovRadius, hasCybernetic } from './stats';
import { createItemFromTemplate } from './items';

// ============================================================================
// Phase 2.3: Becoming Nooks, Campfire Cooking, Liquid Pouring, & Recoiler
// ============================================================================
export function ensureBecomingNook(state: TobGameState): void {
  if (state.viewMode !== 'local' || !state.tiles || state.tiles.length === 0) return;
  const owTileNow = state.overworld?.[owIdxOf(state.owX, state.owY)];
  const isSettlementCenter =
    owTileNow?.biome === 'settlement' && (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1;
  const qualifies =
    state.depth >= 1 ||
    isSettlementCenter ||
    state.zoneName.includes('Oakhaven') ||
    state.zoneName.includes('Ruins');
  if (!qualifies) return;
  if (state.tiles.some((t) => t.isBecomingNook)) return;

  const px = state.player.x;
  const py = state.player.y;
  let bestIdx = -1;
  let bestScore = Infinity;

  for (let y = 2; y < MAP_H - 2; y++) {
    for (let x = 2; x < MAP_W - 2; x++) {
      const i = idxOf(x, y);
      const t = state.tiles[i];
      if (t.kind !== 'floor' || t.liquid || (t.fireTurns ?? 0) > 0) continue;
      if (x === px && y === py) continue;
      if (state.enemies.some((e) => e.x === x && e.y === y)) continue;
      const dist = Math.hypot(x - px, y - py);
      if (dist < 2.5) continue;
      const targetDist = state.zoneName.includes('Oakhaven') ? 5 : 10;
      const score = Math.abs(dist - targetDist);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  if (bestIdx !== -1) {
    state.tiles[bestIdx].isBecomingNook = true;
  }
}

export function isAdjacentToBecomingNook(state: TobGameState): boolean {
  if (state.viewMode !== 'local') return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = state.player.x + dx;
      const ty = state.player.y + dy;
      if (!inBounds(tx, ty)) continue;
      if (state.tiles[idxOf(tx, ty)]?.isBecomingNook) return true;
    }
  }
  return false;
}

export function performInstallCybernetic(
  prev: TobGameState,
  cyberId: CyberneticId,
  fromItemId?: string
): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  const state = cloneForMutation(prev);

  if (state.player.genotype !== 'truekin') {
    pushLog(
      state,
      'The Becoming Nook chimes politely: "Aristocrat genome not detected. Mutated tissue rejected."',
      'system'
    );
    return state;
  }

  if (hasCybernetic(state.player, cyberId)) {
    pushLog(state, `${CYBERNETIC_DEFS[cyberId].name} is already integrated into your frame.`, 'info');
    return state;
  }

  const installedNow = getInstalledCybernetics(state.player);
  const licenseMax = state.player.licenseTier ?? 4;
  const licenseUsed = getUsedLicensePoints(installedNow);
  const licenseNeed = getCyberneticLicenseCost(cyberId);
  if (licenseUsed + licenseNeed > licenseMax) {
    pushLog(
      state,
      `Insufficient License Tier (${licenseUsed}/${licenseMax}; ${CYBERNETIC_DEFS[cyberId].name} requires ${licenseNeed}). Redeem a Cybernetic Credit Wedge at this Nook.`,
      'system'
    );
    return state;
  }

  if (fromItemId) {
    const wedge = state.player.inventory.find((i) => i.id === fromItemId && i.cyberneticId === cyberId);
    if (!wedge) return state;
    state.player.inventory = state.player.inventory.filter((i) => i.id !== fromItemId);
  } else {
    const cost = 30;
    if (state.player.waterDrams < cost) {
      pushLog(state, `Clinic fabrication requires ${cost} drams of fresh water (or bring a looted Implant wedge).`, 'water');
      return state;
    }
    state.player.waterDrams -= cost;
  }

  const installed = getInstalledCybernetics(state.player);
  installed.push(cyberId);
  state.player.installedCybernetics = installed;
  if (!state.player.cybernetic) state.player.cybernetic = cyberId;

  if (cyberId === 'biodynamic_power_plant') {
    state.player.maxHp += 6;
    state.player.hp += 6;
    state.player.quickness = Math.max(state.player.quickness, 115);
  }

  const syncRes = syncActorDynamicAnatomy(state.player);
  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  applyClairvoyanceToFov(state);

  pushLog(
    state,
    `Becoming Nook surgical needles hum — ${CYBERNETIC_DEFS[cyberId].name} installed! (${CYBERNETIC_DEFS[cyberId].summary})`,
    'mutation'
  );
  if (syncRes.addedLabels.length > 0) {
    pushLog(state, `Chassis expansion online: +${syncRes.addedLabels.join(', ')}!`, 'mutation');
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BECOMING!', color: '#38bdf8' });
  recordChronicleMilestone(
    state,
    'becoming',
    `Installed ${CYBERNETIC_DEFS[cyberId].name}`,
    CYBERNETIC_DEFS[cyberId].summary,
    `cyber:${cyberId}`
  );
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 13.3: Safely extract an installed cybernetic at a Becoming Nook, reclaiming it as a wedge and syncing anatomy. */
export function performUninstallCybernetic(
  prev: TobGameState,
  cyberId: CyberneticId
): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  if (prev.player.genotype !== 'truekin' || !hasCybernetic(prev.player, cyberId)) return prev;

  const state = cloneForMutation(prev);
  const remaining = getInstalledCybernetics(state.player).filter((id) => id !== cyberId);
  state.player.installedCybernetics = remaining;
  state.player.cybernetic = remaining[0] ?? null;

  if (cyberId === 'biodynamic_power_plant') {
    state.player.maxHp = Math.max(10, state.player.maxHp - 6);
    state.player.hp = Math.min(state.player.hp, state.player.maxHp);
    state.player.quickness = Math.max(100, state.player.quickness - 15);
  }

  const syncRes = syncActorDynamicAnatomy(state.player);
  const wedgeTpl = ITEM_TEMPLATES.find((t) => t.cyberneticId === cyberId);
  const reclaimed: TobItem = wedgeTpl
    ? createItemFromTemplate(state, wedgeTpl)
    : {
        id: `item-${state.nextId++}`,
        name: `Implant: ${CYBERNETIC_DEFS[cyberId].name}`,
        kind: 'relic',
        cyberneticId: cyberId,
        glyph: '+',
        color: '#67e8f9',
        valueDrams: 36,
        description: `True Kin cybernetic wedge. Install at a Becoming Nook [N]: ${CYBERNETIC_DEFS[cyberId].summary}`,
      };
  state.player.inventory.push(reclaimed);

  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  applyClairvoyanceToFov(state);

  pushLog(
    state,
    `Becoming Nook extracts ${CYBERNETIC_DEFS[cyberId].name} intact and returns the wedge to your pack (${getUsedLicensePoints(remaining)}/${state.player.licenseTier ?? 4} License).`,
    'system'
  );
  if (syncRes.returnedItems.length > 0) {
    pushLog(
      state,
      `Detached rack gear returned to pack: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
      'info'
    );
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'EXTRACTED', color: '#94a3b8' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performRedeemCreditWedge(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  const wedge = prev.player.inventory.find((i) => i.id === itemId && i.isCreditWedge);
  if (!wedge) return prev;

  const state = cloneForMutation(prev);
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.player.licenseTier = (state.player.licenseTier ?? 4) + 2;
  pushLog(
    state,
    `Becoming Nook accepts the Cybernetic Credit Wedge! License Tier expanded to ${state.player.licenseTier}.`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LICENSE +2', color: '#22d3ee' });
  state.pendingAudio.push('mutation');
  return state;
}

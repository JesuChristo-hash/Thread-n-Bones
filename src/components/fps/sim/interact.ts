import { ChiptuneAudio, playSound } from '../../../audio/ChiptuneAudio';
import { toggleNachtRadio } from '../../../utils/nachtMode';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY } from '../fpsGeo';
import { buyDoor, buyFromWall, buyPerk, useBox, useForge } from './interactNacht';
import { useTerminal } from './interactTerminal';

/** What E does to the thing under the sight. */
export function interact(game: FpsGame) {
  const {
    activateShrine, interactTargetRef, modalPausedRef, nachtCoopRef, nachtSessionRef, sendCoopIntent,
    setOfferingEntity, showWhisper, simRef, triggerBulkheadOrExit,
  } = game;

  const tgt = interactTargetRef.current;
  if (!tgt || modalPausedRef.current) return;
  if (tgt.kind === 'ENTITY') {
    setOfferingEntity(tgt.entity);
    try {
      playSound('draw');
    } catch {}
  } else if (tgt.kind === 'SHRINE') {
    activateShrine(tgt.shrine);
  } else if (tgt.kind === 'BARRIER') {
    // Barriers are reinforced by holding [E] (handled in the 60 FPS loop)
    return;
  } else if (tgt.kind === 'NACHT_DOOR') {
    buyDoor(game, { tgt });
  } else if (tgt.kind === 'NACHT_WALLBUY') {
    buyFromWall(game, { tgt });
  } else if (tgt.kind === 'NACHT_BOX') {
    useBox(game);
  } else if (tgt.kind === 'NACHT_PERK') {
    buyPerk(game, { tgt });
  } else if (tgt.kind === 'NACHT_PAP') {
    useForge(game);
  } else if (tgt.kind === 'NACHT_RADIO') {
    const ns = nachtSessionRef.current;
    const on = toggleNachtRadio(ns);
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playNachtRadioToggle?.(on);
      if (on) {
        ChiptuneAudio.playNachtRadio?.(0.9);
      } else {
        ChiptuneAudio.playNachtBunker?.(1.1);
      }
    } catch {}
    showWhisper(on ? 'SIGNAL 115 // RADIO ONLINE' : 'SIGNAL 115 // RADIO MUTED', 1800, 'DEFAULT');
    const cCfgRad = nachtCoopRef.current;
    if (cCfgRad && cCfgRad.mode === 'COOP' && !cCfgRad.isHost) {
      sendCoopIntent({ type: 'TOGGLE_RADIO', senderId: cCfgRad.playerId });
    }
    return;
  } else if (tgt.kind === 'TERMINAL') {
    useTerminal(game, { tgt });
  } else if (tgt.kind === 'EXIT') {
    triggerBulkheadOrExit(tgt.bulkhead);
  }
}

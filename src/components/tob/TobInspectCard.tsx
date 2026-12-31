/**
 * Caverns of Tob: the Look and hover card.
 */
import { getCreatureLore, getItemLore, getItemProvenance } from '../../utils/tob/tobLore';
import {
  CYBERNETIC_DEFS, type DominationStatus, LIQUID_DEFS, MARKED_BLOW_NOTE, MUTATION_DEFS, type TileCell, type TobActor,
  type TobGameState, type TobItem, bearsSeal, describePersonalGrudge, describeTile, getActorAV, getActorDV, getActorWeapons,
  getFactionDisplayName, getLiftOdds, getLiftRefusal, getMentalArmor, getPersonalGrudgeDays, getRoutineOf, getStrikeTurn,
  GAS_DEFS, GAS_LOOK, getGasKind, getThreatRating, getVentNotice, getWoundNote, isAtWork, isCherub, isHostileToPlayer, isOpenDoorway,
} from '../../utils/tobEngine';
import { formatDice } from '../TobActionBar';
import { ActorPortrait, ItemSprite, LIQUID_COLORS, ModalPixelIcon, renderGearComparison } from './tobScreenShared';

interface TobInspectCardProps {
  inspectCardSide: 'left' | 'right';
  dominationStatus: DominationStatus | null;
  inspectCardData: { x: number; y: number; tile: TileCell; actor: TobActor | null; items: TobItem[]; isVis: boolean; };
  game: TobGameState;
  p: TobActor;
  kc: (action: string) => string;
  itemBlurb: (it: TobItem) => string;
  terrainLoreAt: (x: number, y: number) => string;
}

export function TobInspectCard({ inspectCardSide, dominationStatus, inspectCardData, game, p, kc, itemBlurb, terrainLoreAt }: TobInspectCardProps) {
  return (
    <div
      data-testid="tob-inspect-card"
      className={`pointer-events-none absolute z-10 w-[264px] overflow-hidden bg-[#061216]/95 border border-[#2d6270] p-2.5 text-[11px] shadow-lg space-y-1.5 ${
                inspectCardSide === 'left' ? 'left-2.5' : 'right-2.5'
              } ${
                // The domination banner owns the top-left corner while piloting.
                inspectCardSide === 'left' && dominationStatus ? 'top-[136px] max-h-[calc(100%-146px)]' : 'top-2.5 max-h-[calc(100%-20px)]'
              }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#183842] pb-1">
        <span className="min-w-0 break-words font-bold tracking-wider text-[#5eead4] uppercase leading-tight">
          {inspectCardData.actor
            ? inspectCardData.actor.name
            : inspectCardData.items[0]
              ? inspectCardData.items[0].unidentified
                ? inspectCardData.items[0].unidentifiedName || 'Strange Artifact'
                : inspectCardData.items[0].name
              : inspectCardData.tile.isBecomingNook
                ? 'Becoming Nook'
              : inspectCardData.tile.kind === 'shrine'
                ? 'Sultan Shrine'
              : inspectCardData.tile.kind === 'furniture'
                ? describeTile(game, inspectCardData.x, inspectCardData.y).split(' — ')[0]
              : inspectCardData.tile.kind === 'vault_door'
                ? `Chrome Vault Door (${inspectCardData.tile.wallHp ?? 28}/${inspectCardData.tile.maxWallHp ?? 28})`
              : inspectCardData.tile.kind === 'door'
                ? 'Stone Doorway'
              : inspectCardData.tile.kind === 'wall'
                ? `${(inspectCardData.tile.material ?? 'stone').toUpperCase()} Wall (${inspectCardData.tile.wallHp ?? 24}/${inspectCardData.tile.maxWallHp ?? 24})`
              : isOpenDoorway(inspectCardData.tile)
                ? 'Open Doorway'
              : (inspectCardData.tile.iceTurns ?? 0) > 0
                ? `Frozen Ice (${inspectCardData.tile.iceTurns}t)`
              : inspectCardData.tile.liquid
                ? inspectCardData.tile.liquid.kind === 'brackish_water'
                  ? bearsSeal(game)
                    ? 'Brackish Water — runs fresh as you draw it'
                    : p.mutations.includes('brine_gills')
                    ? 'Brackish Water — your gills can drink it'
                    : 'Brackish Water — undrinkable'
                  : LIQUID_DEFS[inspectCardData.tile.liquid.kind]?.label ?? 'Pool'
                : (({
                    floor: 'Ground',
                    rubble: 'Rubble',
                    pillar: 'Pillar',
                    stairs_down: 'Way Down',
                    stairs_up: game.depth === 0 ? 'Surface Ridge' : 'Way Up',
                  } as Record<string, string>)[inspectCardData.tile.kind] ?? 'Ground')}
        </span>
        <span className="shrink-0 text-[10px] text-[#7fa4ad]">
          {inspectCardData.x},{inspectCardData.y}
        </span>
      </div>

      {inspectCardData.actor && (() => {
        const a = inspectCardData.actor;
        const hostile = !a.isFollower && isHostileToPlayer(game, a);
        const calmMerchant = !!a.isMerchant && !hostile;
        const threat = getThreatRating(game, a);
        const hpPct = Math.max(0, Math.min(100, Math.round((a.hp / Math.max(1, a.maxHp)) * 100)));
        // Phase 22: a Qud-style dossier. Attitude is what they will do to you; the role says why.
        const rep = a.faction === 'player' ? 0 : game.factionRep[a.faction] ?? 0;
        const attitude = hostile ? 'Hostile' : a.isFollower || rep >= 50 ? 'Friendly' : 'Neutral';
        const attitudeColor = hostile ? '#f87171' : attitude === 'Friendly' ? '#38bdf8' : '#fde047';
        const role = a.isDormantBody
          ? 'your empty body'
          : a.isFollower && a.beguiled
            ? 'thrall'
            : a.isFollower
              ? 'companion'
              : calmMerchant
                ? 'water-keeper'
                : hostile && a.provoked
                  ? 'provoked'
                  : a.isBoss
                    ? 'boss'
                    : a.isLegendary
                      ? 'legendary'
                      : '';
        const factionName = a.faction === 'player' ? 'Your retinue' : getFactionDisplayName(a.faction, game.sultans);
        const swings = getActorWeapons(a).slice(0, 2).map((w) => `${w.name} ${formatDice(w)}`);
        const worn = a.bodyParts
          .filter((bp) => !bp.severed && bp.equipped && bp.equipped.kind !== 'weapon' && !bp.grantedByCyberneticId)
          .map((bp) => `${bp.equipped!.name}${bp.equipped!.rusted ? ' (rusted)' : ''}`);
        const wornText = worn.length > 3 ? `${worn.slice(0, 3).join(', ')} +${worn.length - 3}` : worn.join(', ');
        const mutations = (a.mutations ?? []).map((m) => MUTATION_DEFS[m]?.name ?? m);
        const implants = Array.from(new Set([...(a.installedCybernetics ?? []), ...(a.cybernetic ? [a.cybernetic] : [])])).map(
          (c) => CYBERNETIC_DEFS[c]?.name ?? c
        );
        const severed = a.bodyParts.filter((bp) => bp.severed).map((bp) => bp.label);
        const featureRow = (label: string, text: string, color: string) =>
          text ? (
            <div className="text-[10px] leading-snug">
              <span className="text-[#5e8a94] uppercase tracking-wide">{label} </span>
              <span style={{ color }}>{text}</span>
            </div>
          ) : null;
        return (
          <div className="space-y-1">
            <div className="flex items-start gap-2">
              <div className="bg-[#040b0e] border border-[#1f444f] p-1 shrink-0" data-testid="tob-inspect-portrait">
                <ActorPortrait actor={a} size={56} />
              </div>
              <div className="flex-1 min-w-0 space-y-0.5 text-[10px]">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-bold uppercase" style={{ color: attitudeColor }}>
                    {attitude}
                  </span>
                  {role && <span className="text-[#9ec2cb] italic">{role}</span>}
                </div>
                <div className="text-[#cbd5e1] leading-tight">{factionName}</div>
                {threat && (
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[#5e8a94] uppercase tracking-wide">Difficulty</span>
                    <strong className="uppercase" style={{ color: threat.color }}>
                      {threat.label}
                    </strong>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-1 text-[#9ec2cb]">
                  <span>Lv {a.level}</span>
                  <span>
                    HP <strong className="text-white">{a.hp}/{a.maxHp}</strong>
                  </span>
                </div>
              </div>
            </div>
            <div className="w-full h-1.5 bg-[#1b0c0e] border border-[#2c4e57]">
              <div
                className="h-full"
                style={{
                  width: `${hpPct}%`,
                  backgroundColor: a.isFollower || calmMerchant ? '#38bdf8' : hpPct > 40 ? '#f59e0b' : '#ef4444',
                }}
              />
            </div>
            <div className="flex items-center gap-2.5 text-[10px] text-[#92b8c2]">
              <span>AV <strong className="text-[#5eead4]">{getActorAV(a)}</strong></span>
              <span>DV <strong className="text-[#4ade80]">{getActorDV(a)}</strong></span>
              <span>MA <strong className="text-[#c084fc]">{getMentalArmor(a)}</strong></span>
              <span className="ml-auto">T <strong className="text-[#e4f1f3]">{a.temp ?? 25}°</strong></span>
            </div>
            <div className="space-y-0.5 border-t border-[#183942] pt-1">
              {featureRow('Wields', swings.join(' · ') || a.naturalWeapon.name, '#e4f1f3')}
              {(a.rangedRange ?? 0) > 0 && featureRow('Shoots', `${a.bolt?.name ?? 'bolts'} to ${a.rangedRange} tiles`, '#fdba74')}
              {featureRow('Beware', getWoundNote(a.name), '#fca5a5')}
              {(a.isGuardian || isCherub(a)) && featureRow('Marks', MARKED_BLOW_NOTE, '#fca5a5')}
              {featureRow('Grudge', describePersonalGrudge(getPersonalGrudgeDays(game, a)), '#fdba74')}
              {featureRow('Wears', wornText, '#cbd5e1')}
              {featureRow('Mutations', mutations.join(', '), '#e879f9')}
              {featureRow('Implants', implants.join(', '), '#67e8f9')}
              {featureRow('Severed', severed.join(', '), '#fca5a5')}
              {(() => {
                // Quirk batch 6: what they are about, and the odds of a lift, all render-safe.
                const about = a.asleep
                  ? 'Asleep'
                  : isAtWork(game, a)
                    ? 'At work, head down'
                    : hostile && !a.isBoss
                      ? a.aiState === 'hunting' || a.hp < a.maxHp ? 'Has seen you' : 'Has not noticed you'
                      : getRoutineOf(game, a) === 'sleep'
                        ? 'Bound for bed'
                        : '';
                const lift = getLiftRefusal(game, a) ? '' : `lift ${Math.round(getLiftOdds(game, a) * 100)}% [${kc('=')}]`;
                return featureRow('Aware', [about, lift].filter(Boolean).join(' · '), '#a5f3fc');
              })()}
            </div>
            <div className="text-[10px] italic text-[#9ec2cb] border-t border-[#183942] pt-1.5 mt-1 leading-snug">
              {getCreatureLore(a.name, a.faction, a.isMerchant)}
            </div>
            {a.isFollower && a.aiRole !== 'decoy' && (
              <div className="text-[10px] text-[#38bdf8]">[{kc("'")}] health and gear · [{kc(';')}] follow / hold / yield</div>
            )}
            {(Boolean(a.windup) || (a.teeth ?? 0) > 0 || (a.burnTurns ?? 0) > 0 || (a.freezeTurns ?? 0) > 0 || (a.stunTurns ?? 0) > 0 || (a.cleavePenalty ?? 0) > 0 || (a.poisonTurns ?? 0) > 0 || a.bleedTurns > 0 || (a.sprintTurns ?? 0) > 0 || (a.forceBubbleTurns ?? 0) > 0 || (a.phaseTurns ?? 0) > 0 || (a.maPenalty ?? 0) > 0) && (
              <div className="flex flex-wrap gap-1">
                {(a.teeth ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#2a1030] text-[#f0abfc] text-[9px]" title="Set harder than its kind by the deep: better aim, deeper blows, more health">DEEP-SET +{a.teeth} PV</span>}
                {(a.burnTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#3b150c] text-[#fed7aa] text-[9px]">BURN {a.burnTurns}t</span>}
                {(a.freezeTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#0c2c38] text-[#cffafe] text-[9px]">FROZEN {a.freezeTurns}t</span>}
                {a.windup && (() => { const left = Math.max(1, getStrikeTurn(a.windup) - game.turn + 1); return <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#3b0d0d] text-[#fde047] text-[9px] font-bold">{left > 1 ? `STRIKES IN ${left} MOVES: STEP AWAY` : 'WINDING UP: STEP AWAY'}</span>; })()}
                {(a.stunTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#362c0b] text-[#fde047] text-[9px]">STUN {a.stunTurns}t</span>}
                {(a.cleavePenalty ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#3b190c] text-[#fdba74] text-[9px]">-{a.cleavePenalty} AV</span>}
                {(a.poisonTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#1b2e0f] text-[#d9f99d] text-[9px]">POISON {a.poisonTurns}t</span>}
                {a.bleedTurns > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#3b1116] text-[#fecaca] text-[9px]">BLEED {a.bleedTurns}t</span>}
                {(a.sprintTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#0f2a1a] text-[#86efac] text-[9px]">SPRINT {a.sprintTurns}t</span>}
                {(a.forceBubbleTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#0c2238] text-[#93c5fd] text-[9px]">BUBBLE {a.forceBubbleTurns}t</span>}
                {(a.phaseTurns ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#26113a] text-[#e9d5ff] text-[9px]">PHASED {a.phaseTurns}t</span>}
                {(a.maPenalty ?? 0) > 0 && <span data-combat-label="inspect-pill" className="whitespace-nowrap shrink-0 px-1 bg-[#2a1033] text-[#f0abfc] text-[9px]">-{a.maPenalty} MA</span>}
              </div>
            )}
          </div>
        );
      })()}

      {inspectCardData.items.length > 0 && (
        <div className="space-y-1 border-t border-[#16313a] pt-1">
          {inspectCardData.items.slice(0, 2).map((it) => (
            <div key={it.id} className="text-[10px]">
              <div className="font-bold flex items-center gap-1.5" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                <ItemSprite item={it} size={18} />
                {it.important && <span className="text-[#fde047] shrink-0">★</span>}
                <span className="truncate">{it.unidentified ? `? ${it.unidentifiedName || 'Artifact'}` : it.name}</span>
                {it.locked && <span className="px-1 border border-[#fb923c]/70 text-[9px] text-[#fdba74] shrink-0">LOCK</span>}
                <span className="text-[#38bdf8] ml-auto shrink-0">({it.valueDrams}$)</span>
              </div>
              {it.note && <div className="text-[9px] italic text-[#99f6e4] mt-0.5">Note: {it.note}</div>}
              {!it.unidentified && renderGearComparison(it, p)}
              {!it.unidentified && (() => {
                const prov = getItemProvenance(it, game.sultans);
                return (
                  <div className="text-[9px] text-[#7ca6b2] leading-snug mt-0.5 space-y-0.5 border-t border-[#143038] pt-0.5">
                    <div className="text-[#94a3b8] uppercase tracking-wide">{prov.material} · {prov.era}</div>
                    <div className="italic">{it.bookExcerpt || getItemLore(it.name, itemBlurb(it))}</div>
                    <div className="text-[#cbd5e1]">{prov.makersMark}</div>
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
      )}

      {!inspectCardData.actor && inspectCardData.items.length === 0 && (
        <div className="text-[10px] italic text-[#9ec2cb] leading-snug">
          {terrainLoreAt(inspectCardData.x, inspectCardData.y)}
        </div>
      )}

      {inspectCardData.tile.feature === 'tombstone' && (
        <div
          className="flex items-start gap-2 border border-[#334155] bg-[#040a0d] p-2 text-[10px] text-[#cbd5e1]"
          data-tombstone-epitaph="1"
        >
          <ModalPixelIcon id="tombstone" size={28} />
          <div className="leading-snug font-mono">
            {inspectCardData.tile.epitaph ?? 'In memory of an unnamed pilgrim.'}
          </div>
        </div>
      )}

      {inspectCardData.tile.isBecomingNook && (
        <div className="text-[10px] text-[#67e8f9]">
          <strong>BECOMING NOOK:</strong> Chrome surgical pod for True Kin cybernetics. Stand adjacent &amp; press <strong>[N]</strong>.
        </div>
      )}

      {inspectCardData.tile.kind === 'shrine' && (() => {
        const s = game.sultans?.[inspectCardData.tile.shrineSultanIdx ?? 0];
        return s ? (
          <div className="text-[10px] text-[#fde68a]">
            Shrine of <strong>{s.name} {s.epithet}</strong> ({s.era}).{' '}
            {inspectCardData.tile.shrineInspected ? 'Read.' : 'Bump to inspect.'}
          </div>
        ) : null;
      })()}

      {(() => {
        const ventNotice = getVentNotice(game, inspectCardData.x, inspectCardData.y);
        const vortexHere = (game.vortices || []).find(
          (v) => v.x === inspectCardData.x && v.y === inspectCardData.y
        );
        const hasHaz =
          (inspectCardData.tile.fireTurns ?? 0) > 0 ||
          (inspectCardData.tile.steamTurns ?? 0) > 0 ||
          (inspectCardData.tile.mistTurns ?? 0) > 0 ||
          (inspectCardData.tile.normalityTurns ?? 0) > 0 ||
          (inspectCardData.tile.forceWallTurns ?? 0) > 0 ||
          (inspectCardData.tile.gasTurns ?? 0) > 0 ||
          Boolean(inspectCardData.tile.liquid) ||
          Boolean(vortexHere) ||
          Boolean(ventNotice);
        if (!hasHaz) return null;
        return (
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {(inspectCardData.tile.fireTurns ?? 0) > 0 && (
              <span className="text-[#fb923c] font-bold">BURNING ({inspectCardData.tile.fireTurns}t)</span>
            )}
            {(inspectCardData.tile.steamTurns ?? 0) > 0 && (
              <span className="text-[#e2e8f0] font-bold">STEAM ({inspectCardData.tile.steamTurns}t)</span>
            )}
            {(inspectCardData.tile.mistTurns ?? 0) > 0 && (
              <span className="text-[#fb923c] font-bold">RUST MIST ({inspectCardData.tile.mistTurns}t)</span>
            )}
            {(inspectCardData.tile.normalityTurns ?? 0) > 0 && (
              <span className="text-[#cbd5e1] font-bold">NORMALITY ({inspectCardData.tile.normalityTurns}t)</span>
            )}
            {(inspectCardData.tile.forceWallTurns ?? 0) > 0 && (
              <span className="text-[#22d3ee] font-bold">FORCE WALL ({inspectCardData.tile.forceWallTurns}t)</span>
            )}
            {(inspectCardData.tile.gasTurns ?? 0) > 0 && (
              <>
                <span className="font-bold uppercase" style={{ color: GAS_DEFS[getGasKind(inspectCardData.tile)!].color }}>
                  {GAS_DEFS[getGasKind(inspectCardData.tile)!].name} ({inspectCardData.tile.gasTurns}t)
                </span>
                <span className="basis-full text-[#9fb8be]">{GAS_LOOK[getGasKind(inspectCardData.tile)!]}</span>
              </>
            )}
            {ventNotice && <span className="text-[#fdba74] font-bold">{ventNotice}</span>}
            {vortexHere && (
              <span className="text-[#e879f9] font-bold">VORTEX (-D{vortexHere.targetDepth}, {vortexHere.turnsLeft}t)</span>
            )}
            {inspectCardData.tile.liquid && (() => {
              const lq = inspectCardData.tile.liquid;
              const def = LIQUID_DEFS[lq.kind];
              const verdict =
                lq.kind === 'brackish_water'
                  ? bearsSeal(game)
                    ? 'fresh once drawn'
                    : p.mutations.includes('brine_gills')
                    ? 'drinkable with gills'
                    : 'undrinkable'
                  : lq.kind === 'water'
                    ? inspectCardData.tile.civicWater
                      ? 'town water'
                      : 'fresh, drinkable'
                    : 'not water';
              return (
                <span className="uppercase" style={{ color: LIQUID_COLORS[lq.kind] }}>
                  {def?.label ?? lq.kind} · {lq.drams} dr ·{' '}
                  <strong className={lq.kind === 'brackish_water' ? 'text-[#fca5a5]' : lq.kind === 'water' ? 'text-[#86efac]' : ''}>
                    {verdict}
                  </strong>
                </span>
              );
            })()}
          </div>
        );
      })()}
    </div>
  );
}

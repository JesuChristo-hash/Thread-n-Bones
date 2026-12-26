/**
 * Caverns of Tob: character creation, mode to summary.
 */
import React, { useEffect, useRef } from 'react';
import { Menu } from 'lucide-react';
import { DIORAMA_H, DIORAMA_W, STARTING_VILLAGE_DIORAMAS, buildStartingRepPreview } from '../../utils/tob/tobDiorama';
import { FUGITIVE_BLURB, FUGITIVE_BODY, FUGITIVE_LOCKED, FUGITIVE_NAME } from '../../utils/tob/tobFugitive';
import {
  LOCAL_TILE_H,
  LOCAL_TILE_W,
  drawLocalTileOnCanvas,
  localArtSeedFromString,
} from '../../utils/tob/tobLocalTiles';
import { getMutationLore } from '../../utils/tob/tobLore';
import { readTobUnlocks } from '../../utils/tob/tobUnlocks';
import {
  type SkillId, SKILL_DEFS, SKILL_MAX_HP, type Attributes, CALLING_DEFS, CASTE_DEFS, CHARACTER_PRESETS, CHARGEN_ATTR_MAX, CHARGEN_ATTR_POOL,
  CYBERNETIC_DEFS, type CallingId, type CasteId, type CharacterBuildConfig, DEFECT_DEFS, type DefectId,
  type Genotype, MORPHOTYPE_DEFS, MUTATION_COSTS, MUTATION_DEFS, type Morphotype, type MutationId,
  PLAY_MODE_DEFS, type PlayMode, STARTING_VILLAGE_DEFS, type StartingVillageId, type TobSaveMeta,
  getChargenAttrBase, getChargenAttrFloor, getChargenAttrSpent, getChargenStepCost, getCyberneticLicenseCost, getMutationBudget,
  getMutationSpend, getStartingPackDisplayItems, getTobSaveMeta, makeBaseAttrs,
} from '../../utils/tobEngine';
import { ALL_CYBERNETICS, ALL_MUTATIONS, type CcRow, KeyHint, PilgrimPortrait } from './tobScreenShared';

function BiomeDioramaCanvas({ village }: { village: StartingVillageId }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const spec = STARTING_VILLAGE_DIORAMAS[village];
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#040a0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const seed = localArtSeedFromString(`diorama:${village}`);
    for (let y = 0; y < DIORAMA_H; y++) {
      for (let x = 0; x < DIORAMA_W; x++) {
        drawLocalTileOnCanvas(ctx, {
          tiles: spec.tiles,
          x,
          y,
          cols: DIORAMA_W,
          rows: DIORAMA_H,
          px: x * LOCAL_TILE_W,
          py: y * LOCAL_TILE_H,
          tileW: LOCAL_TILE_W,
          tileH: LOCAL_TILE_H,
          biome: spec.biome,
          depth: 0,
          isVisible: true,
          artSeed: seed,
        });
      }
    }
  }, [village, spec]);
  return (
    <canvas
      ref={ref}
      width={DIORAMA_W * LOCAL_TILE_W}
      height={DIORAMA_H * LOCAL_TILE_H}
      data-biome-diorama={village}
      className="w-full h-auto border border-[#244e59] bg-[#040a0c] block"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

interface TobCharacterCreationProps {
  build: CharacterBuildConfig;
  setBuild: React.Dispatch<React.SetStateAction<CharacterBuildConfig>>;
  ccStep: 'summary' | 'mode' | 'genotype' | 'calling' | 'attributes' | 'mutations' | 'location';
  setCcStep: React.Dispatch<React.SetStateAction<'summary' | 'mode' | 'genotype' | 'calling' | 'attributes' | 'mutations' | 'location'>>;
  startRunWithBuild: (cfg: CharacterBuildConfig) => void;
  ccCursorByStep: Partial<Record<string, number>>;
  setCcCursorByStep: React.Dispatch<React.SetStateAction<Partial<Record<string, number>>>>;
  ccKeyRef: React.RefObject<((e: KeyboardEvent) => boolean) | null>;
  setSaveMeta: React.Dispatch<React.SetStateAction<TobSaveMeta | null>>;
  setPhase: React.Dispatch<React.SetStateAction<'TITLE' | 'CHARGEN' | 'PLAYING'>>;
}

export function TobCharacterCreation({
  build, setBuild, ccStep, setCcStep, startRunWithBuild, ccCursorByStep, setCcCursorByStep, ccKeyRef,
  setSaveMeta, setPhase,
}: TobCharacterCreationProps) {
    const playMode: PlayMode = build.playMode ?? 'classic';
    const morphotype: Morphotype = build.genotype === 'truekin' ? 'standard' : build.morphotype ?? 'standard';
    const calling: CallingId = build.calling ?? 'warden';
    const caste: CasteId = build.caste ?? 'praetorian';
    const village: StartingVillageId = build.startingVillage ?? 'oakhaven';
    const defects: DefectId[] = build.genotype === 'truekin' ? [] : build.defects ?? [];
    const unstableGenome = build.genotype === 'truekin' ? 0 : build.unstableGenome ?? 0;
    const baseAttrs = build.attrs ?? makeBaseAttrs(build.genotype);

    const attrBase = getChargenAttrBase(build.genotype);
    const attrSpent = getChargenAttrSpent(build.genotype, baseAttrs);
    const attrRemaining = CHARGEN_ATTR_POOL - attrSpent;

    const mutBudget = getMutationBudget(morphotype, defects);
    const mutSpent = getMutationSpend(build.mutations, unstableGenome);
    const mutRemaining = mutBudget - mutSpent;

    const roleBonuses =
      build.genotype === 'truekin' ? CASTE_DEFS[caste].attrBonuses : CALLING_DEFS[calling].attrBonuses;

    const finalAttrs: Attributes = {
      str: baseAttrs.str + (roleBonuses.str ?? 0),
      agi: baseAttrs.agi + (roleBonuses.agi ?? 0),
      tou: baseAttrs.tou + (roleBonuses.tou ?? 0),
      int: baseAttrs.int + (roleBonuses.int ?? 0),
      wil: baseAttrs.wil + (roleBonuses.wil ?? 0),
      ego: baseAttrs.ego + (roleBonuses.ego ?? 0) + (morphotype === 'esper' ? 2 : 0),
    };
    const previewHp =
      34 +
      Math.floor((finalAttrs.tou - 16) / 2) * 3 +
      (build.genotype === 'truekin' && build.cybernetic === 'biodynamic_power_plant' ? 6 : 0) +
      (build.genotype === 'truekin' ? CASTE_DEFS[caste] : CALLING_DEFS[calling]).startingSkills.reduce((n, id) => n + (SKILL_MAX_HP[id] ?? 0), 0) +
      (build.genotype !== 'truekin' && build.mutations.includes('mule_spine') ? 4 : 0);

    const setGenotype = (g: Genotype) => {
      setBuild((prev) => ({
        ...prev,
        genotype: g,
        morphotype: g === 'truekin' ? 'standard' : prev.morphotype ?? 'standard',
        attrs: makeBaseAttrs(g, { str: 2, agi: 2, tou: 2, int: 1, wil: 1, ego: 2 }),
        cybernetic: g === 'truekin' ? prev.cybernetic || 'night_vision' : null,
        defects: g === 'truekin' ? [] : prev.defects ?? [],
        unstableGenome: g === 'truekin' ? 0 : prev.unstableGenome ?? 0,
      }));
    };

    const setMorphotype = (m: Morphotype) => {
      setBuild((prev) => {
        const filtered = prev.mutations.filter((mid) => {
          const cat = MUTATION_DEFS[mid].category;
          if (m === 'chimera') return cat === 'physical';
          if (m === 'esper') return cat === 'mental';
          return true;
        });
        return { ...prev, morphotype: m, mutations: filtered };
      });
    };

    const adjustAttr = (k: keyof Attributes, delta: number) => {
      setBuild((prev) => {
        const cur = prev.attrs ?? makeBaseAttrs(prev.genotype);
        const curVal = cur[k];
        if (delta > 0) {
          if (curVal >= CHARGEN_ATTR_MAX) return prev;
          const stepCost = getChargenStepCost(prev.genotype, curVal);
          const rem = CHARGEN_ATTR_POOL - getChargenAttrSpent(prev.genotype, cur);
          if (rem < stepCost) return prev;
          return { ...prev, attrs: { ...cur, [k]: curVal + 1 } };
        } else {
          if (curVal <= getChargenAttrFloor(prev.genotype)) return prev;
          return { ...prev, attrs: { ...cur, [k]: curVal - 1 } };
        }
      });
    };

    const toggleMutation = (id: MutationId) => {
      setBuild((prev) => {
        const curMorph = prev.morphotype ?? 'standard';
        const def = MUTATION_DEFS[id];
        if (curMorph === 'chimera' && def.category !== 'physical') return prev;
        if (curMorph === 'esper' && def.category !== 'mental') return prev;
        const has = prev.mutations.includes(id);
        if (has) return { ...prev, mutations: prev.mutations.filter((m) => m !== id) };
        const budget = getMutationBudget(curMorph, prev.defects ?? []);
        const spent = getMutationSpend(prev.mutations, prev.unstableGenome ?? 0);
        const cost = MUTATION_COSTS[id] ?? 4;
        if (spent + cost > budget) return prev;
        return { ...prev, mutations: [...prev.mutations, id] };
      });
    };

    const toggleDefect = (id: DefectId) => {
      setBuild((prev) => {
        const cur = prev.defects ?? [];
        if (cur.includes(id)) {
          const nextDefects = cur.filter((d) => d !== id);
          const nextBudget = getMutationBudget(prev.morphotype ?? 'standard', nextDefects);
          let nextMuts = [...prev.mutations];
          let nextUnstable = prev.unstableGenome ?? 0;
          while (getMutationSpend(nextMuts, nextUnstable) > nextBudget) {
            if (nextUnstable > 0) nextUnstable -= 1;
            else if (nextMuts.length > 0) nextMuts.pop();
            else break;
          }
          return { ...prev, defects: nextDefects, mutations: nextMuts, unstableGenome: nextUnstable };
        }
        return { ...prev, defects: [id] };
      });
    };

    const adjustUnstable = (delta: number) => {
      setBuild((prev) => {
        const cur = prev.unstableGenome ?? 0;
        const next = Math.max(0, Math.min(3, cur + delta));
        if (next === cur) return prev;
        if (delta > 0) {
          const budget = getMutationBudget(prev.morphotype ?? 'standard', prev.defects ?? []);
          const spent = getMutationSpend(prev.mutations, cur);
          if (spent + 3 > budget) return prev;
        }
        return { ...prev, unstableGenome: next };
      });
    

  };

    const ready =
      attrRemaining >= 0 &&
      (build.genotype === 'truekin'
        ? Boolean(build.cybernetic)
        : mutRemaining >= 0 && (build.mutations.length > 0 || unstableGenome > 0));
    const notReadyReason =
      attrRemaining < 0
        ? `Attributes are ${-attrRemaining} point${attrRemaining === -1 ? '' : 's'} over budget`
        : build.genotype === 'truekin'
          ? 'Choose a starting implant'
          : mutRemaining < 0
            ? `Mutations are ${-mutRemaining} point${mutRemaining === -1 ? '' : 's'} over budget`
            : 'Pick at least 1 mutation';

    const CC_STEPS: Array<{ id: typeof ccStep; num: string; label: string; title: string }> = [
      { id: 'mode', num: '1', label: 'Mode', title: 'Choose Game Mode' },
      { id: 'genotype', num: '2', label: 'Genotype', title: 'Choose Genotype' },
      {
        id: 'calling',
        num: '3',
        label: build.genotype === 'truekin' ? 'Caste' : 'Calling',
        title: build.genotype === 'truekin' ? 'Choose Arcology Caste' : 'Choose Calling',
      },
      { id: 'attributes', num: '4', label: 'Attributes', title: 'Allocate Attributes' },
      {
        id: 'mutations',
        num: '5',
        label: build.genotype === 'truekin' ? 'Cybernetics' : 'Mutations',
        title: build.genotype === 'truekin' ? 'Choose Starting Implant' : 'Choose Mutations',
      },
      { id: 'location', num: '6', label: 'Location', title: 'Choose Starting Location' },
      { id: 'summary', num: '7', label: 'Summary', title: 'Pilgrim Chronicle' },
    ];
    const stepIdx = CC_STEPS.findIndex((s) => s.id === ccStep);
    const goPrev = () => {
      if (stepIdx > 0) setCcStep(CC_STEPS[stepIdx - 1].id);
    };
    const goNext = () => {
      if (stepIdx < CC_STEPS.length - 1) setCcStep(CC_STEPS[stepIdx + 1].id);
    };
    const embark = () => {
      if (ready) startRunWithBuild({ ...build, attrs: baseAttrs });
    };
    const attrKeys: Array<{ key: keyof Attributes; label: string; desc: string }> = [
      { key: 'str', label: 'Strength', desc: 'Governs melee penetration (PV), melee damage, carry capacity, and breaking obstacles.' },
      { key: 'agi', label: 'Agility', desc: 'Governs Dodge Value (DV), accuracy, how deep short blades go, and the Acrobatics and Archery trees.' },
      { key: 'tou', label: 'Toughness', desc: 'Governs Maximum HP and natural endurance. Sold low, every level gives fewer hit points, as few as 2.' },
      { key: 'int', label: 'Intelligence', desc: 'Governs artifact Examination, the Physic and Tinkering trees, and skill points. Sold low, some levels give no skill point at all.' },
      { key: 'wil', label: 'Willpower', desc: 'Governs mental armor (MA), healing, the Resolve tree, and how fast powers and skill actions come back. Under 16 they rest longer.' },
      { key: 'ego', label: 'Ego', desc: 'Governs mental mutations, barter prices, and the Persuasion tree. Sold low, mental mutations weaken.' },
    ];
    const namesOf = (ids: SkillId[]) => ids.map((id) => SKILL_DEFS[id].name).join(', ');
    const fmtBonuses = (b: Partial<Attributes>) =>
      (Object.entries(b) as Array<[keyof Attributes, number]>)
        .filter(([, v]) => v)
        .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}`)
        .join('  ');
    const fmtMod = (v: number) => {
      const m = Math.floor((v - 16) / 2);
      return m >= 0 ? `+${m}` : `${m}`;
    };
    const originLabel =
      build.genotype === 'truekin'
        ? `True Kin ${CASTE_DEFS[caste].name}`
        : `${MORPHOTYPE_DEFS[morphotype].name} ${CALLING_DEFS[calling].name}`;

    // ---- Row model for the active step (one list renderer drives every step) ----
    const rows: CcRow[] = [];
    if (ccStep === 'mode') {
      rows.push({ key: 'h-mode', kind: 'header', label: 'Game Mode' });
      for (const pm of ['classic', 'roleplay', 'wander', 'daily'] as PlayMode[]) {
        const def = PLAY_MODE_DEFS[pm];
        rows.push({
          key: `mode-${pm}`,
          kind: 'option',
          marker: 'radio',
          label: def.name,
          blurb: def.summary,
          selected: playMode === pm,
          advance: true,
          onActivate: () => setBuild((prev) => ({ ...prev, playMode: pm })),
          inspect: { title: def.name, subtitle: 'Play Mode', body: def.summary },
        });
      }
      const fugitiveOpen = readTobUnlocks().fugitiveUnlocked;
      rows.push({ key: 'h-origin', kind: 'header', label: 'Origin' });
      rows.push({
        key: 'origin-fugitive',
        kind: 'option',
        marker: 'check',
        accent: '#a78bfa',
        label: FUGITIVE_NAME,
        blurb: fugitiveOpen ? FUGITIVE_BLURB : FUGITIVE_LOCKED,
        selected: fugitiveOpen && Boolean(build.fugitive),
        disabled: !fugitiveOpen,
        onActivate: () => fugitiveOpen && setBuild((prev) => ({ ...prev, fugitive: !prev.fugitive })),
        inspect: { title: FUGITIVE_NAME, subtitle: 'Origin · any build', body: fugitiveOpen ? FUGITIVE_BODY : FUGITIVE_LOCKED },
      });
      rows.push({ key: 'h-pre', kind: 'header', label: 'Pregenerated Pilgrims' });
      for (const pr of CHARACTER_PRESETS) {
        rows.push({
          key: `pre-${pr.id}`,
          kind: 'action',
          label: pr.title,
          blurb: pr.subtitle,
          right: <span className="text-[#5e8089]">jump to summary &rsaquo;</span>,
          onActivate: () => {
            setBuild({ ...pr.build, playMode, customSeed: build.customSeed, fugitive: build.fugitive });
            setCcStep('summary');
          },
          inspect: { title: pr.title, subtitle: 'Pregenerated Pilgrim', body: pr.subtitle },
        });
      }
    } else if (ccStep === 'genotype') {
      rows.push({ key: 'h-geno', kind: 'header', label: 'Genotype' });
      rows.push({
        key: 'geno-mutant',
        kind: 'option',
        marker: 'radio',
        accent: '#f0abfc',
        label: 'Mutated Human',
        blurb: 'Spend Mutation Points on physical & mental mutations, defects, and Unstable Genome.',
        right: <span className="text-[#c084fc]">16 base</span>,
        selected: build.genotype === 'mutant',
        onActivate: () => setGenotype('mutant'),
        inspect: {
          title: 'Mutated Human',
          subtitle: 'Genotype · 16 base attributes',
          body: 'Access to Physical & Mental Mutations, Defects, Unstable Genome, and Rapid Advancements.',
        },
      });
      rows.push({
        key: 'geno-truekin',
        kind: 'option',
        marker: 'radio',
        accent: '#67e8f9',
        label: 'True Kin',
        blurb: 'Start with a cybernetic implant and expand your chrome frame at Becoming Nooks.',
        right: <span className="text-[#38bdf8]">18 base</span>,
        selected: build.genotype === 'truekin',
        advance: true,
        onActivate: () => setGenotype('truekin'),
        inspect: {
          title: 'True Kin',
          subtitle: 'Genotype · 18 base attributes',
          body: 'Arcology aristocrats who install cybernetic implants at Becoming Nooks using License Tiers & Credit Wedges.',
        },
      });
      if (build.genotype === 'mutant') {
        rows.push({ key: 'h-morph', kind: 'header', label: 'Morphotype' });
        for (const m of ['standard', 'chimera', 'esper'] as Morphotype[]) {
          const def = MORPHOTYPE_DEFS[m];
          rows.push({
            key: `morph-${m}`,
            kind: 'option',
            marker: 'radio',
            accent: '#f0abfc',
            label: def.name,
            blurb: def.summary,
            selected: morphotype === m,
            advance: true,
            onActivate: () => setMorphotype(m),
            inspect: { title: def.name, subtitle: 'Morphotype', body: def.summary },
          });
        }
      }
    } else if (ccStep === 'calling') {
      if (build.genotype === 'truekin') {
        rows.push({ key: 'h-caste', kind: 'header', label: 'Arcology Caste' });
        for (const cid of Object.keys(CASTE_DEFS) as CasteId[]) {
          const def = CASTE_DEFS[cid];
          rows.push({
            key: `caste-${cid}`,
            kind: 'option',
            marker: 'radio',
            accent: '#67e8f9',
            label: def.name,
            blurb: def.summary,
            right: <span className="text-[#4ade80]">{fmtBonuses(def.attrBonuses)}</span>,
            selected: caste === cid,
            advance: true,
            onActivate: () => setBuild((prev) => ({ ...prev, caste: cid })),
            inspect: { title: def.name, subtitle: `True Kin Caste · ${fmtBonuses(def.attrBonuses)}`, body: def.summary, meta: `Knows ${namesOf(def.startingSkills)}. Gear: ${def.gearSummary}. Pack: ${getStartingPackDisplayItems(cid, village).join(', ')}.` },
          });
        }
      } else {
        rows.push({ key: 'h-calling', kind: 'header', label: 'Calling' });
        for (const cid of Object.keys(CALLING_DEFS) as CallingId[]) {
          const def = CALLING_DEFS[cid];
          rows.push({
            key: `calling-${cid}`,
            kind: 'option',
            marker: 'radio',
            label: def.name,
            blurb: def.summary,
            right: <span className="text-[#4ade80]">{fmtBonuses(def.attrBonuses)}</span>,
            selected: calling === cid,
            advance: true,
            onActivate: () => setBuild((prev) => ({ ...prev, calling: cid })),
            inspect: { title: def.name, subtitle: `Mutant Calling · ${fmtBonuses(def.attrBonuses)}`, body: def.summary, meta: `Knows ${namesOf(def.startingSkills)}. Gear: ${def.gearSummary}. Pack: ${getStartingPackDisplayItems(cid, village).join(', ')}.` },
          });
        }
      }
    } else if (ccStep === 'attributes') {
      rows.push({
        key: 'h-attr',
        kind: 'header',
        label: 'Attributes',
        right: (
          <span className={attrRemaining > 0 ? 'text-[#fde047]' : 'text-[#5e8089]'}>
            Points remaining: {attrRemaining} / {CHARGEN_ATTR_POOL}
          </span>
        ),
      });
      const attrFloor = getChargenAttrFloor(build.genotype);
      const pipCount = Math.max(1, CHARGEN_ATTR_MAX - attrFloor);
      for (const { key, label, desc } of attrKeys) {
        const baseVal = baseAttrs[key];
        const finalVal = finalAttrs[key];
        const bonus = finalVal - baseVal;
        const stepCost = getChargenStepCost(build.genotype, baseVal);
        const canInc = baseVal < CHARGEN_ATTR_MAX && attrRemaining >= stepCost;
        const canDec = baseVal > attrFloor;
        rows.push({
          key: `attr-${key}`,
          kind: 'adjust',
          label,
          onAdjust: (d) => adjustAttr(key, d),
          right: (
            <span className="flex items-center gap-3">
              <span className="flex gap-[2px]" aria-hidden>
                {Array.from({ length: pipCount }, (_, i) => (
                  <span
                    key={i}
                    className={`w-[6px] h-[10px] ${i < baseVal - attrFloor ? (baseVal < attrBase ? 'bg-[#f87171]' : 'bg-[#5eead4]') : 'bg-[#12282e]'}`}
                  />
                ))}
              </span>
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!canDec}
                  onClick={(e) => {
                    e.stopPropagation();
                    adjustAttr(key, -1);
                  }}
                  className="w-5 text-[#9ec2cb] hover:text-white disabled:opacity-25 cursor-pointer"
                >
                  &lsaquo;
                </button>
                <span className="w-6 text-center text-sm font-bold text-[#fde047]">{finalVal}</span>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!canInc}
                  onClick={(e) => {
                    e.stopPropagation();
                    adjustAttr(key, 1);
                  }}
                  className="w-5 text-[#9ec2cb] hover:text-white disabled:opacity-25 cursor-pointer"
                >
                  &rsaquo;
                </button>
              </span>
              <span className={`w-7 text-right ${fmtMod(finalVal).startsWith('-') ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{fmtMod(finalVal)}</span>
              <span className="w-12 text-right text-[10px] text-[#67e8f9]">{bonus ? `+${bonus} bns` : ''}</span>
              <span className="w-10 text-right text-[10px] text-[#7fa4ad]">
                {baseVal < CHARGEN_ATTR_MAX ? `${stepCost}pt` : 'max'}
              </span>
            </span>
          ),
          inspect: {
            title: `${label} ${finalVal}`,
            subtitle: `Modifier ${fmtMod(finalVal)} · Base ${baseVal}${bonus ? ` · +${bonus} from ${build.genotype === 'truekin' ? 'caste' : 'calling'}` : ''}`,
            body: desc,
            meta:
              baseVal < CHARGEN_ATTR_MAX
                ? `Next point costs ${stepCost}. Raise with → / lower with ←. Below ${attrBase}, each step down gives a point back.`
                : 'Already at the creation cap.',
          },
        });
      }
    } else if (ccStep === 'mutations') {
      if (build.genotype === 'mutant') {
        rows.push({
          key: 'h-mut',
          kind: 'header',
          label: `Mutations · ${MORPHOTYPE_DEFS[morphotype].name}`,
          right: (
            <span className={mutRemaining > 0 ? 'text-[#fde047]' : 'text-[#5e8089]'}>
              Points remaining: {mutRemaining} / {mutBudget}
            </span>
          ),
        });
        rows.push({
          key: 'unstable',
          kind: 'adjust',
          accent: '#f0abfc',
          label: 'Unstable Genome',
          onAdjust: adjustUnstable,
          onActivate: () => adjustUnstable(unstableGenome >= 3 || mutRemaining < 3 ? -unstableGenome : 1),
          right: (
            <span className="flex items-center gap-1.5">
              <span className="text-[#9ec2cb]">&lsaquo;</span>
              <span className="w-4 text-center font-bold text-[#fde047]">{unstableGenome}</span>
              <span className="text-[#9ec2cb]">&rsaquo;</span>
              <span className="w-10 text-right text-[#fde047]">3 ea</span>
            </span>
          ),
          inspect: {
            title: 'Unstable Genome',
            subtitle: '3 pts / stack · max 3 stacks',
            body: 'Each stack grants a chance on level-up to spontaneously manifest a random new mutation.',
            meta: '← / → to add or remove stacks.',
          },
        });
        for (const cat of ['physical', 'mental'] as const) {
          const ids = ALL_MUTATIONS.filter((id) => MUTATION_DEFS[id].category === cat);
          if (ids.length === 0) continue;
          const catLocked =
            (morphotype === 'chimera' && cat !== 'physical') || (morphotype === 'esper' && cat !== 'mental');
          rows.push({
            key: `h-${cat}`,
            kind: 'header',
            label: `${cat === 'physical' ? 'Physical' : 'Mental'} Mutations${catLocked ? ' · locked by morphotype' : ''}`,
          });
          for (const id of ids) {
            const def = MUTATION_DEFS[id];
            const cost = MUTATION_COSTS[id] ?? 4;
            const picked = build.mutations.includes(id);
            const cantAfford = !picked && mutRemaining < cost;
            rows.push({
              key: `mut-${id}`,
              kind: 'option',
              marker: 'check',
              accent: '#f0abfc',
              label: def.name,
              tag: def.active ? 'A' : 'P',
              selected: picked,
              disabled: catLocked || cantAfford,
              right: <span className="text-[#fde047]">{cost}</span>,
              onActivate: () => toggleMutation(id),
              inspect: {
                title: def.name,
                subtitle: `${def.category} · ${def.active ? 'active' : 'passive'} · ${cost} pts`,
                body: `${def.summary} ${getMutationLore(def.name)}`,
                meta: catLocked
                  ? `${MORPHOTYPE_DEFS[morphotype].name} pilgrims cannot take ${cat} mutations.`
                  : cantAfford
                    ? `Needs ${cost} points; ${mutRemaining} remaining.`
                    : undefined,
              },
            });
          }
        }
        rows.push({ key: 'h-def', kind: 'header', label: 'Defects · max 1 · refunds points' });
        for (const did of Object.keys(DEFECT_DEFS) as DefectId[]) {
          const def = DEFECT_DEFS[did];
          rows.push({
            key: `def-${did}`,
            kind: 'option',
            marker: 'check',
            accent: '#f87171',
            label: def.name,
            selected: defects.includes(did),
            right: <span className="text-[#4ade80]">+{def.refundPts}</span>,
            onActivate: () => toggleDefect(did),
            inspect: { title: def.name, subtitle: `Defect · +${def.refundPts} mutation pts`, body: def.summary },
          });
        }
      } else {
        rows.push({ key: 'h-cyber', kind: 'header', label: 'Starting Implant' });
        for (const id of ALL_CYBERNETICS) {
          const def = CYBERNETIC_DEFS[id];
          rows.push({
            key: `cyb-${id}`,
            kind: 'option',
            marker: 'radio',
            accent: '#67e8f9',
            label: def.name,
            selected: build.cybernetic === id,
            advance: true,
            right: <span className="uppercase text-[#94a3b8]">{def.slot}</span>,
            onActivate: () => setBuild((prev) => ({ ...prev, cybernetic: id })),
            inspect: {
              title: def.name,
              subtitle: `Slot: ${def.slot} · License cost ${getCyberneticLicenseCost(id)}`,
              body: def.summary,
            },
          });
        }
      }
    } else if (ccStep === 'location') {
      rows.push({ key: 'h-loc', kind: 'header', label: 'Starting Settlement' });
      for (const vid of Object.keys(STARTING_VILLAGE_DEFS) as StartingVillageId[]) {
        const def = STARTING_VILLAGE_DEFS[vid];
        rows.push({
          key: `loc-${vid}`,
          kind: 'option',
          marker: 'radio',
          label: def.name,
          blurb: def.summary,
          selected: village === vid,
          advance: true,
          onActivate: () => setBuild((prev) => ({ ...prev, startingVillage: vid })),
          inspect: { title: def.name, subtitle: 'Starting Village', body: def.summary },
        });
      }
    } else if (ccStep === 'summary') {
      rows.push({ key: 'h-id', kind: 'header', label: 'Identity' });
      rows.push({
        key: 'in-name',
        kind: 'input',
        label: 'Name',
        inputValue: build.name,
        placeholder: 'Pilgrim of Tob',
        onInput: (v) => setBuild((prev) => ({ ...prev, name: v })),
        inspect: { title: 'Name', subtitle: 'Identity', body: 'What the chronicles will call you. Enter to edit, Enter again to confirm.' },
      });
      rows.push({
        key: 'in-seed',
        kind: 'input',
        label: 'World Seed',
        inputValue: build.customSeed ?? '',
        placeholder: 'auto-random',
        onInput: (v) => setBuild((prev) => ({ ...prev, customSeed: v })),
        inspect: {
          title: 'World Seed',
          subtitle: 'Optional',
          body: 'Leave blank for a fresh world. Share a seed to walk the same salt wastes as another pilgrim.',
        },
      });
      rows.push({ key: 'h-go', kind: 'header', label: 'Begin' });
      rows.push({
        key: 'embark',
        kind: 'action',
        accent: '#4ade80',
        label: ready ? `Embark for ${STARTING_VILLAGE_DEFS[village].name}` : notReadyReason,
        disabled: !ready,
        onActivate: embark,
        inspect: {
          title: 'Embark',
          subtitle: originLabel,
          body: ready
            ? `Leave the architect and wake in ${STARTING_VILLAGE_DEFS[village].name}.`
            : `${notReadyReason} before embarking.`,
        },
      });
    }

    const selectable = rows.map((r, i) => (r.kind === 'header' ? -1 : i)).filter((i) => i >= 0);
    const storedCursor = ccCursorByStep[ccStep];
    const defaultCursor = rows.findIndex((r) => r.kind !== 'header' && r.selected);
    let cursor = storedCursor ?? (defaultCursor >= 0 ? defaultCursor : selectable[0] ?? 0);
    if (!selectable.includes(cursor)) {
      cursor = selectable.find((i) => i >= cursor) ?? selectable[selectable.length - 1] ?? 0;
    }
    const cursorRow: CcRow | undefined = rows[cursor];
    const setCursor = (i: number) => setCcCursorByStep((prev) => ({ ...prev, [ccStep]: i }));
    const moveCursor = (d: number) => {
      const pos = selectable.indexOf(cursor);
      if (pos < 0 || selectable.length === 0) return;
      const next = selectable[(pos + d + selectable.length) % selectable.length];
      setCursor(next);
    };
    const activateRow = (row: CcRow | undefined, viaEnter: boolean) => {
      if (!row || row.kind === 'header') return;
      if (row.kind === 'input') {
        document.getElementById(`cc-input-${row.key}`)?.focus();
        return;
      }
      if (row.disabled || !row.onActivate) return;
      row.onActivate();
      if (viaEnter && row.advance) goNext();
    };

    ccKeyRef.current = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) {
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') {
          (tgt as HTMLInputElement).blur();
          return true;
        }
        return false;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      switch (e.key) {
        case 'ArrowUp':
        case '8':
          moveCursor(-1);
          return true;
        case 'ArrowDown':
        case '2':
          moveCursor(1);
          return true;
        case 'Home':
          if (selectable.length) setCursor(selectable[0]);
          return true;
        case 'End':
          if (selectable.length) setCursor(selectable[selectable.length - 1]);
          return true;
        case 'PageUp':
          moveCursor(-5);
          return true;
        case 'PageDown':
          moveCursor(5);
          return true;
        case 'ArrowLeft':
        case '4':
          cursorRow?.onAdjust?.(-1);
          return true;
        case 'ArrowRight':
        case '6':
          cursorRow?.onAdjust?.(1);
          return true;
        case ' ':
          activateRow(cursorRow, false);
          return true;
        case 'Enter':
          activateRow(cursorRow, true);
          return true;
        case 'Tab':
          if (e.shiftKey) goPrev();
          else goNext();
          return true;
        case 'Backspace':
          goPrev();
          return true;
        case 'Escape':
          if (stepIdx > 0) goPrev();
          else {
            setSaveMeta(getTobSaveMeta());
            setPhase('TITLE');
          }
          return true;
        case 'e':
        case 'E':
          if (ccStep === 'summary') {
            embark();
            return true;
          }
          return false;
        default:
          return false;
      }
    };

    const inspect = cursorRow?.inspect;
    const previewVillage: StartingVillageId =
      ccStep === 'location' && cursorRow?.key.startsWith('loc-')
        ? (cursorRow.key.slice(4) as StartingVillageId)
        : village;
    const repPreview = buildStartingRepPreview({
      playMode,
      genotype: build.genotype,
      caste,
      defects,
      fugitive: Boolean(build.fugitive),
    });

    return (
      <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col px-4 py-3 select-none overflow-hidden gap-2.5">
        {/* Header: title, step rail, main menu */}
        <div className="flex items-center justify-between gap-3 border-b border-[#234c57] pb-2 shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <span className="text-sm font-bold tracking-[0.2em] text-[#fde047] shrink-0">PILGRIM ARCHITECT</span>
            <span className="text-[#2f6370]">::</span>
            <span className="text-sm font-bold uppercase tracking-[0.14em] text-[#5eead4] truncate">
              {CC_STEPS[stepIdx].title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSaveMeta(getTobSaveMeta());
              setPhase('TITLE');
            }}
            className="px-2.5 py-1 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-[11px] uppercase tracking-wider text-[#e4f1f3] flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Menu className="w-3.5 h-3.5" /> Main Menu
          </button>
        </div>

        <div className="flex items-center gap-0 shrink-0 text-[11px] uppercase tracking-wider">
          {CC_STEPS.map((st, idx) => {
            const active = idx === stepIdx;
            const passed = idx < stepIdx;
            return (
              <React.Fragment key={st.id}>
                {idx > 0 && <span className={`w-5 h-px ${passed || active ? 'bg-[#2f6370]' : 'bg-[#16313a]'}`} />}
                <button
                  type="button"
                  onClick={() => setCcStep(st.id)}
                  className={`px-2 py-0.5 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#13303a] border-[#5eead4] text-[#ccfbf1] font-bold'
                      : passed
                        ? 'bg-[#0b1f24] border-[#26525e] text-[#9ec2cb] hover:border-[#5eead4]/70'
                        : 'bg-[#081317] border-[#19353d] text-[#5e8089] hover:border-[#2f6370]'
                  }`}
                >
                  {st.num} {st.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Main split: option list | inspect + build sheet */}
        <div className="flex-1 min-h-0 flex gap-3 overflow-hidden">
          <div className="flex-1 min-w-0 bg-[#081519] border border-[#20454f] flex flex-col min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto py-1.5">
              {rows.map((row, i) => {
                if (row.kind === 'header') {
                  return (
                    <div
                      key={row.key}
                      className={`flex items-center justify-between px-3 pt-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7fa4ad] ${
                        i > 0 ? 'mt-1 border-t border-[#13292f]' : ''
                      }`}
                    >
                      <span>{row.label}</span>
                      {row.right && <span className="normal-case tracking-normal">{row.right}</span>}
                    </div>
                  );
                }
                const isCursor = i === cursor;
                const accent = row.accent ?? '#5eead4';
                const marker =
                  row.marker === 'radio' ? (row.selected ? '(•)' : '( )') : row.marker === 'check' ? (row.selected ? '[■]' : '[ ]') : '';
                return (
                  <div
                    key={row.key}
                    data-cc-cursor={isCursor ? '1' : undefined}
                    // Not onMouseEnter: that also fires when a list appears under a resting pointer.
                    onMouseMove={isCursor ? undefined : () => setCursor(i)}
                    onClick={() => activateRow(row, false)}
                    onDoubleClick={() => activateRow(row, true)}
                    className={`relative flex items-start gap-2 px-3 py-1 cursor-pointer border-l-2 ${
                      isCursor ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                    } ${row.disabled ? 'opacity-45' : ''}`}
                  >
                    <span className={`w-3 shrink-0 text-xs ${isCursor ? 'text-[#fde047]' : 'text-transparent'}`}>›</span>
                    {marker && (
                      <span className="w-7 shrink-0 text-xs" style={{ color: row.selected ? accent : '#3b6570' }}>
                        {marker}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-bold"
                          style={{
                            color:
                              row.selected || (row.kind === 'action' && row.accent)
                                ? accent
                                : isCursor
                                  ? '#ecfeff'
                                  : '#b7d6de',
                            minWidth: row.kind === 'input' ? '6.5rem' : undefined,
                          }}
                        >
                          {row.label}
                        </span>
                        {row.tag && (
                          <span className="text-[9px] px-1 border border-[#3b2a52] text-[#c084fc]">{row.tag}</span>
                        )}
                        {row.kind === 'input' && (
                          <input
                            id={`cc-input-${row.key}`}
                            type="text"
                            value={row.inputValue ?? ''}
                            placeholder={row.placeholder}
                            onChange={(e) => row.onInput?.(e.target.value)}
                            onFocus={(e) => {
                              setCursor(i);
                              e.currentTarget.select();
                            }}
                            className="flex-1 min-w-0 px-2 py-0.5 bg-[#061013] border border-[#244e59] text-xs text-[#fde047] placeholder:text-[#3b6570] focus:outline-none focus:border-[#5eead4]"
                          />
                        )}
                        {row.right && row.kind !== 'input' && (
                          <span className="ml-auto shrink-0 text-[11px] pl-3">{row.right}</span>
                        )}
                      </div>
                      {row.blurb && (
                        <div className={`text-[11px] leading-snug mt-0.5 ${isCursor ? 'text-[#a9c8d0]' : 'text-[#6f939b]'}`}>
                          {row.blurb}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {ccStep === 'location' && (
                <div className="mx-3 mt-3 p-3 border border-[#1f424c] bg-[#0a171c] flex items-start gap-3">
                  <div className="w-[264px] shrink-0 space-y-1">
                    <BiomeDioramaCanvas village={previewVillage} />
                    <div className="text-[9px] text-[#7fa4ad] text-center truncate">
                      {STARTING_VILLAGE_DIORAMAS[previewVillage].subtitle}
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-bold text-[#fde047]">
                      {STARTING_VILLAGE_DEFS[previewVillage].name}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-[#5eead4]">
                      {STARTING_VILLAGE_DIORAMAS[previewVillage].subtitle}
                    </div>
                    <div className="text-xs leading-relaxed text-[#b7d6de]">
                      {STARTING_VILLAGE_DEFS[previewVillage].summary}
                    </div>
                  </div>
                </div>
              )}

              {ccStep === 'summary' && (() => {
                const roleId = build.genotype === 'truekin' ? caste : calling;
                const packItems = getStartingPackDisplayItems(roleId, village);
                return (
                <div className="mx-3 mt-3 p-3 border border-[#1f424c] bg-[#0a171c] space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="w-[176px] shrink-0 space-y-1">
                      <BiomeDioramaCanvas village={previewVillage} />
                      <div className="text-[9px] text-[#7fa4ad] text-center truncate">
                        {STARTING_VILLAGE_DIORAMAS[previewVillage].subtitle}
                      </div>
                    </div>
                    <div className="text-xs leading-relaxed text-[#b7d6de] min-w-0">
                      <span className="text-[#fde047] font-bold">{build.name || 'Pilgrim of Tob'}</span>, a{' '}
                      <span className="text-[#e4f1f3]">{originLabel}</span>, sets out from{' '}
                      <span className="text-[#5eead4]">{STARTING_VILLAGE_DEFS[village].name}</span> under the{' '}
                      <span className="text-[#5eead4]">{PLAY_MODE_DEFS[playMode].name}</span> covenant.{' '}
                      {build.genotype === 'truekin' ? (
                        <>
                          Their chrome frame carries{' '}
                          <span className="text-[#67e8f9]">
                            {build.cybernetic ? CYBERNETIC_DEFS[build.cybernetic].name : 'no implant'}
                          </span>
                          .
                        </>
                      ) : (
                        <>
                          Their blood carries{' '}
                          <span className="text-[#f0abfc]">
                            {build.mutations.length > 0 ? build.mutations.map((m) => MUTATION_DEFS[m].name).join(', ') : 'nothing yet'}
                          </span>
                          {unstableGenome > 0 && <span className="text-[#fde047]"> and an unstable genome (x{unstableGenome})</span>}
                          {defects.length > 0 && (
                            <span className="text-[#fca5a5]">, marred by {defects.map((d) => DEFECT_DEFS[d].name).join(', ')}</span>
                          )}
                          .
                        </>
                      )}
                      {build.fugitive && <span className="text-[#c4b5fd]"> The ledger has them down as an error.</span>}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#183842]" data-starting-pack="1">
                    <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#5eead4] mb-1">
                      Starting Pack ({packItems.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {packItems.map((label, idx) => (
                        <span
                          key={`${idx}-${label}`}
                          className="px-1.5 py-0.5 border border-[#264e5a] bg-[#061013] text-[10px] text-[#cfe3e8] whitespace-nowrap"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>
          </div>

          <div className="w-[340px] shrink-0 flex flex-col gap-3 min-h-0">
            {/* Inspect: always follows the cursor */}
            <div className="bg-[#081519] border border-[#20454f] p-2.5 flex flex-col gap-1 min-h-[120px] overflow-y-auto">
              <div className="text-[10px] uppercase tracking-[0.16em] text-[#7fa4ad] border-b border-[#1b3d47] pb-1">
                Description
              </div>
              {inspect ? (
                <>
                  <div className="text-sm font-bold text-[#fde047]">{inspect.title}</div>
                  {inspect.subtitle && (
                    <div className="text-[10px] uppercase tracking-wider text-[#5eead4]">{inspect.subtitle}</div>
                  )}
                  <div className="text-xs leading-relaxed text-[#cfe3e8]">{inspect.body}</div>
                  {inspect.meta && <div className="text-[11px] text-[#fbbf24] mt-1">{inspect.meta}</div>}
                </>
              ) : (
                <div className="text-xs text-[#7fa4ad] italic">Nothing under the cursor.</div>
              )}
            </div>

            {/* Live build sheet */}
            <div className="flex-1 min-h-0 bg-[#081519] border border-[#20454f] p-2.5 flex flex-col gap-1.5 overflow-y-auto text-[11px]">
              <div className="flex items-start justify-between gap-2 border-b border-[#1b3d47] pb-1">
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#5eead4] font-bold shrink-0">Build Sheet</span>
                <span className="text-[#fde047] font-bold text-right break-words leading-tight min-w-0">{build.name || 'Pilgrim of Tob'}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-[#040b0e] border border-[#244e59] p-1 shrink-0" title="Live portrait">
                  <PilgrimPortrait
                    actor={{
                      genotype: build.genotype,
                      calling,
                      caste,
                      cybernetic: build.genotype === 'truekin' ? build.cybernetic : null,
                    }}
                    size={56}
                  />
                </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Origin</span><span>{originLabel}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Mode</span><span className="text-[#fde047]">{PLAY_MODE_DEFS[playMode].name}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Start</span><span>{STARTING_VILLAGE_DEFS[village].name}</span></div>
              </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {attrKeys.map(({ key }) => (
                  <div
                    key={key}
                    className={`px-1.5 py-1 border text-center ${
                      cursorRow?.key === `attr-${key}` ? 'border-[#fde047] bg-[#16301f]/40' : 'border-[#19353d] bg-[#061013]'
                    }`}
                  >
                    <div className="text-[9px] uppercase text-[#7fa4ad]">{key}</div>
                    <div className="text-sm font-bold text-[#fde047] leading-tight">{finalAttrs[key]}</div>
                    <div className={`text-[10px] ${fmtMod(finalAttrs[key]).startsWith('-') ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{fmtMod(finalAttrs[key])}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <div className="flex justify-between"><span className="text-[#7fa4ad]">HP</span><span className="text-[#f87171] font-bold">{previewHp}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Carry</span><span>{Math.max(60, finalAttrs.str * 15) + (build.genotype !== 'truekin' && build.mutations.includes('mule_spine') ? 75 : 0)}#</span></div>
                <div className="flex justify-between">
                  <span className="text-[#7fa4ad]">Attr pts</span>
                  <span className={attrRemaining > 0 ? 'text-[#4ade80] font-bold' : 'text-[#5e8089]'}>{attrRemaining}</span>
                </div>
                {build.genotype === 'mutant' && (
                  <div className="flex justify-between">
                    <span className="text-[#7fa4ad]">Mut pts</span>
                    <span className={mutRemaining > 0 ? 'text-[#f0abfc] font-bold' : 'text-[#5e8089]'}>{mutRemaining}</span>
                  </div>
                )}
              </div>
              <div>
                <span className="text-[#7fa4ad]">Knows </span>
                {namesOf((build.genotype === 'truekin' ? CASTE_DEFS[caste] : CALLING_DEFS[calling]).startingSkills)}
              </div>
              <div className="grid grid-cols-2 gap-1 pt-0.5" data-rep-preview="1">
                {repPreview.highlights.map((h) => (
                  <div
                    key={h.faction}
                    className="flex items-center justify-between px-1.5 py-0.5 border border-[#19353d] bg-[#061013] text-[9px]"
                  >
                    <span className="text-[#8cb0b8] truncate">{h.reason}</span>
                    <span className={`font-bold shrink-0 ${h.value > 0 ? 'text-[#4ade80]' : h.value < 0 ? 'text-[#f87171]' : 'text-[#94a3b8]'}`}>
                      {h.value > 0 ? `+${h.value}` : h.value}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                {build.genotype === 'truekin' ? (
                  build.cybernetic ? (
                    <span className="px-1.5 py-0.5 bg-[#0c2633] border border-[#38bdf8]/70 text-[#67e8f9]">
                      {CYBERNETIC_DEFS[build.cybernetic].name}
                    </span>
                  ) : (
                    <span className="text-[#5e8089] italic">No implant</span>
                  )
                ) : (
                  <>
                    {build.mutations.map((m) => (
                      <span key={m} className="px-1.5 py-0.5 bg-[#1f1333] border border-[#a855f7]/70 text-[#f0abfc]">
                        {MUTATION_DEFS[m].name}
                      </span>
                    ))}
                    {unstableGenome > 0 && (
                      <span className="px-1.5 py-0.5 bg-[#29153b] border border-[#c084fc]/70 text-[#fde047]">
                        Unstable x{unstableGenome}
                      </span>
                    )}
                    {defects.map((d) => (
                      <span key={d} className="px-1.5 py-0.5 bg-[#2e1015] border border-[#f87171]/70 text-[#fca5a5]">
                        {DEFECT_DEFS[d].name}
                      </span>
                    ))}
                    {build.mutations.length === 0 && unstableGenome === 0 && (
                      <span className="text-[#5e8089] italic">No mutations yet</span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: key legend + nav */}
        <div className="border-t border-[#234c57] pt-2 flex items-center justify-between gap-4 shrink-0 text-[11px]">
          <div className="flex items-center gap-3 flex-wrap min-w-0">
            <KeyHint k="↑↓">Move</KeyHint>
            <KeyHint k="Space">Select</KeyHint>
            <KeyHint k="Enter">Select &amp; next</KeyHint>
            {rows.some((r) => r.onAdjust) && <KeyHint k="←→">Adjust</KeyHint>}
            <KeyHint k="Tab">Next step</KeyHint>
            <KeyHint k="Esc">Back</KeyHint>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={goPrev}
              className="px-3 py-1.5 border border-[#26525e] bg-[#0a1c22] hover:bg-[#13303a] disabled:opacity-35 font-bold uppercase tracking-wider text-[#cfe3e8] cursor-pointer"
            >
              &lsaquo; Back
            </button>
            {stepIdx < CC_STEPS.length - 1 && (
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-1.5 border border-[#5eead4] bg-[#0e2a30] hover:bg-[#16404a] font-bold uppercase tracking-wider text-[#ccfbf1] cursor-pointer"
              >
                Next &rsaquo;
              </button>
            )}
            <button
              type="button"
              disabled={!ready}
              onClick={embark}
              title={ready ? undefined : notReadyReason}
              className={`px-4 py-1.5 border font-bold uppercase tracking-[0.16em] transition-colors ${
                ready
                  ? 'bg-[#113022] hover:bg-[#194732] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                  : 'bg-[#0a171b] border-[#23454f] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              Embark
            </button>
          </div>
        </div>
      </div>
    );
}

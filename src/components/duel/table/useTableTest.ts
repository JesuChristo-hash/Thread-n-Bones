import { useEffect, useRef, useState } from 'react';
import { ALL_CARD_LOOKUP, cloneCard, type CardDef, type Totem } from '../../../data/gameData';
import { generateActMap, type ActMapData } from '../../../data/mapGenerator';
import { TABLE_TEST } from './tableTest';

const DECK = ['Stoat', 'Bullfrog', 'Wolf', 'Cat', 'Warren', 'Sparrow', 'Wolf', 'Stoat', 'Bullfrog', 'Cat'];
const EFFIGY: Totem = { head: 'Canine', body: 'Airborne' };

interface Game {
  setActMap: (map: ActMapData) => void;
  actMapRef: React.RefObject<ActMapData | null>;
  setCurrentStageName: (name: string) => void;
  setStage: (stage: number) => void;
  setRunStats: (change: (prev: any) => any) => void;
  setActiveTotem: (totem: Totem) => void;
  setTotalOverkillDamage: (oz: number) => void;
  pendingJarTierRef: React.RefObject<1 | 2 | 3>;
  setScale: (scale: number) => void;
  startNextDuel: (boss?: any, deck?: CardDef[], totem?: Totem | null, more?: any) => void;
}

/** Every duel is on the new table (the test panel can still put the old one beside it); `?table=<act>` goes straight into one. */
export function useTableTest(game: Game) {
  const { duel } = TABLE_TEST;
  const [isNewTable, setIsNewTable] = useState(true);
  const [isLaid, setIsLaid] = useState(false);
  const hasBegun = useRef(false);

  useEffect(() => {
    if (!duel) return;
    const map = generateActMap(duel.act, duel.boss ?? undefined, DECK.length, { seed: `table-${duel.act}` });
    game.setActMap(map);
    game.actMapRef.current = map;
    game.setCurrentStageName(map.actTitle);
    game.setStage(duel.act);
    game.setRunStats((prev) => ({ ...prev, bossesDefeated: duel.act - 1, finalBossesDefeated: duel.laps }));
    if (duel.dolls) game.setActiveTotem(EFFIGY);
    game.setTotalOverkillDamage(duel.oz);
    game.pendingJarTierRef.current = duel.oz >= 50 ? 3 : duel.oz >= 20 ? 2 : 1;
    setIsLaid(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A render later, so the duel begins from everything set above
  useEffect(() => {
    if (!isLaid || !duel || hasBegun.current) return;
    hasBegun.current = true;
    const deck = DECK.filter((name) => ALL_CARD_LOOKUP[name]).map((name) => cloneCard(ALL_CARD_LOOKUP[name]));
    game.startNextDuel(duel.boss ?? false, deck, duel.dolls ? EFFIGY : null, duel.boss ? { isDevSandboxBoss: true } : { forceEnemyTotem: duel.dolls === 2 });
    if (duel.lead) game.setScale(Math.min(duel.lead, 4 + duel.laps * 5));
  }, [isLaid]); // eslint-disable-line react-hooks/exhaustive-deps

  return { isNewTable, setIsNewTable };
}

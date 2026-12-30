/**
 * The new duel table can be tried on its own address, by whoever may open the Dev Menu (`hasDevAccess`):
 *   ?table                                  the whole game as it is, every duel on the new table
 *   ?table=3                                straight into a duel of that act (1 to 4)
 *   &boss=weaver|zealot|begotten|ossifex    against a boss
 *   &dolls=0|1|2                            poppets out: none, yours, both
 *   &oz=34                                  ounces in the jar (20 and 50 bring the larger jars)
 *   &laps=0|1|2                             Ossifexes beaten: the Runnel then runs to +5, +10, +15
 *   &lead=4                                 where the Runnel stands at the start: one blow from winning, say
 * A duel begun this way belongs to no run: nothing is saved and a saved run is not touched.
 */
import { hasDevAccess } from '../../../utils/devAccess';

export type TestBoss = 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord';
export const TEST_BOSSES: Record<string, TestBoss> = { weaver: 'The Weaver', zealot: 'Zealot', begotten: 'The Begotten', ossifex: 'BoneLord' };

export interface TableTest {
  act: number;
  boss: TestBoss | null;
  dolls: 0 | 1 | 2;
  oz: number;
  laps: 0 | 1 | 2;
  lead: number;
}

const between = (raw: string | null, low: number, high: number, other: number) => {
  const n = raw === null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.max(low, Math.min(high, Math.round(n))) : other;
};

export const readTableTest = (search: string): { isOn: boolean; duel: TableTest | null } => {
  const q = new URLSearchParams(search);
  if (!q.has('table')) return { isOn: false, duel: null };
  const act = between(q.get('table'), 1, 4, 0);
  if (!act) return { isOn: true, duel: null };
  return {
    isOn: true,
    duel: {
      act,
      boss: TEST_BOSSES[q.get('boss') ?? ''] ?? null,
      dolls: between(q.get('dolls'), 0, 2, 2) as 0 | 1 | 2,
      oz: between(q.get('oz'), 0, 400, 9),
      laps: between(q.get('laps'), 0, 2, 0) as 0 | 1 | 2,
      lead: between(q.get('lead'), -4, 14, 0),
    },
  };
};

/** Read once: the address does not change while the game is up */
export const TABLE_TEST: { isOn: boolean; duel: TableTest | null } = (() => {
  try {
    const asked = readTableTest(window.location.search);
    return asked.isOn && hasDevAccess() ? asked : { isOn: false, duel: null };
  } catch {
    return { isOn: false, duel: null };
  }
})();

import React, { useState } from 'react';
import { TABLE_TEST, TEST_BOSSES } from './tableTest';

const ROW = 'flex flex-wrap items-center gap-1';
const chip = (isOn: boolean) =>
  `px-1.5 py-0.5 border rounded-[2px] cursor-pointer ${isOn ? 'border-[#b0523f] bg-[#3a0f0c] text-[#f6dcc0]' : 'border-[#3a2b20] bg-[#120d0a] text-[#b79f80] hover:border-[#7a5832]'}`;

/** Only on the test address: which duel to lay on the new table, and the old look to hold it against */
export const TableTestPanel: React.FC<{ isNewTable: boolean; onLook: (isNew: boolean) => void; onPour: (oz: number) => void }> = ({ isNewTable, onLook, onPour }) => {
  const [isOpen, setIsOpen] = useState(false);
  const now = TABLE_TEST.duel;
  const [pick, setPick] = useState({
    table: now?.act ?? 1,
    boss: Object.keys(TEST_BOSSES).find((key) => TEST_BOSSES[key] === now?.boss) ?? '',
    dolls: now?.dolls ?? 2,
    oz: now?.oz ?? 9,
    laps: now?.laps ?? 0,
    lead: (now?.lead || '') as number | '',
  });
  const row = (label: string, key: keyof typeof pick, options: [string | number, string][]) => (
    <div className={ROW}>
      <span className="w-14 text-[#8f7a60]">{label}</span>
      {options.map(([value, name]) => <button key={value} type="button" className={chip(pick[key] === value)} onClick={() => setPick({ ...pick, [key]: value })}>{name}</button>)}
    </div>
  );
  const lay = () => {
    const query = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(pick)) {
      if (value === '') query.delete(key);
      else query.set(key, String(value));
    }
    window.location.search = query.toString();
  };
  return (
    <div className="fixed left-2 bottom-2 z-[90] flex flex-col items-start gap-1.5 font-mono text-[11.5px] select-none">
      {isOpen && (
        <div className="flex flex-col gap-1.5 p-2.5 max-w-[340px] border border-[#5a3a28] rounded-[3px] bg-[#0b0807]/95 shadow-[0_8px_24px_#000]">
          {row('Act', 'table', [1, 2, 3, 4].map((n) => [n, String(n)]))}
          {row('Foe', 'boss', [['', 'Ordinary'], ['zealot', 'Zealot'], ['weaver', 'Weaver'], ['begotten', 'Begotten'], ['ossifex', 'Ossifex']])}
          {row('Poppets', 'dolls', [[0, 'None'], [1, 'Yours'], [2, 'Both']])}
          {row('Jar', 'oz', [[0, 'Empty'], [9, '9'], [34, '34'], [96, '96']])}
          {row('Runnel', 'laps', [[0, '+5'], [1, '+10'], [2, '+15']])}
          {row('Lead', 'lead', [['', 'None'], [4, 'One blow from winning']])}
          <div className={ROW}>
            <span className="w-14 text-[#8f7a60]">Pour in</span>
            {[1, 5, 15].map((oz) => <button key={oz} type="button" className={chip(false)} onClick={() => onPour(oz)}>+{oz} oz</button>)}
          </div>
          <button type="button" className={`${chip(true)} self-stretch py-1`} onClick={lay}>Lay this table</button>
          <span className="text-[#8f7a60]">Your saved run is not touched.</span>
        </div>
      )}
      <div className={ROW}>
        <button type="button" className={chip(isOpen)} onClick={() => setIsOpen(!isOpen)}>Table</button>
        <button type="button" className={chip(false)} onClick={() => onLook(!isNewTable)}>{isNewTable ? 'Old look' : 'New look'}</button>
      </div>
    </div>
  );
};

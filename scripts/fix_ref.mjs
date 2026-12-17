import fs from 'node:fs';
const lt = String.fromCharCode(60);
const p = 'src/components/ScrabbleScreen.tsx';
const fixed = fs.readFileSync(p, 'utf8').replace(
  'useRef>(new Map())',
  `useRef${lt}Map${lt}number, { x: number; y: number }>>(new Map())`
);
fs.writeFileSync(p, fixed, 'utf8');

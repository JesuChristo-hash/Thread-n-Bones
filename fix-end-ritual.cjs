const fs = require('fs');
const p = 'src/App.tsx';
let s = fs.readFileSync(p, 'utf8');
const re = /(const handleEndRitual = \(\) => \{[\s\S]*?)try \{\s*localStorage\.removeItem\(RUN_SAVE_KEY\);\s*\} catch \(_\) \{\}/;
if (!re.test(s)) { console.error('Anchor not found, nothing changed.'); process.exit(1); }
s = s.replace(re, '$1clearRunSave();');
fs.writeFileSync(p, s);
console.log('handleEndRitual now calls clearRunSave().');

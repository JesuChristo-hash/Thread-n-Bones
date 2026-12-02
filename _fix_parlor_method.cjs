const fs = require('fs');

let ts = fs.readFileSync('src/audio/ChiptuneAudio.ts', 'utf8');

const brokenNeedle = `    this.playParlor(fadeTime = 1.2) {`;
const startIdx = ts.indexOf(brokenNeedle);
if (startIdx === -1) {
  throw new Error('Could not find mis-inserted playParlor block');
}

const endMarker = `      fadeTime
    );
  },

  playCabin(`;
const endIdx = ts.indexOf(endMarker, startIdx);
if (endIdx === -1) {
  throw new Error('Could not find end of mis-inserted playParlor block');
}

// Restore the original `this.playCabin(` call
ts = ts.slice(0, startIdx) + '    this.playCabin(' + ts.slice(endIdx + endMarker.length);

// Insert `playParlor` cleanly right before the actual `playCabin(fadeTime` method definition
const defMatch = ts.match(/\n  playCabin\s*\(/);
if (!defMatch || defMatch.index === undefined) {
  throw new Error('Could not locate playCabin method definition');
}

const cleanMethod = `
  playParlor(fadeTime = 1.2) {
    this.transitionToSample(
      'parlor',
      'assets/audio/parlor_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.44, 0.32, 950);
        const bassNotes = [110.0, 87.31, 123.47, 82.41];
        const chords = [
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [246.94, 293.66, 349.23, 440.0],
          [164.81, 207.65, 246.94, 311.13],
        ];
        this.scheduleLoop(inst, 0.7, 32, (step, when) => {
          const bar = Math.floor(step / 8);
          const sub = step % 8;
          if (sub % 2 === 0) {
            this.playPluck(bassNotes[bar], inst.bus, 0.65, 0.16, when);
          }
          if (sub === 0) {
            this.playSynthPiano(chords[bar], echo, 2.4, 0.14, when);
          }
          if (sub === 3 || sub === 6) {
            const notes = chords[bar];
            this.playMusicBox(notes[sub % notes.length] * 2, echo, 1.8, 0.08, when);
          }
        });
      },
      fadeTime
    );
  },
`;

ts = ts.slice(0, defMatch.index) + cleanMethod + ts.slice(defMatch.index);
fs.writeFileSync('src/audio/ChiptuneAudio.ts', ts, 'utf8');
console.log('Moved playParlor() to the ChiptuneAudio method definitions.');

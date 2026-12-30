// @ts-nocheck
// The page the duel is drawn on: its styles and its words. It lives in a shadow root, so neither touches the game's own.
// The game scales one 1280 x 720 stage to the window, so sizes here are in container units (cqw, cqh), never vw or vh.
export const PAGE = `<style>
:host{color-scheme:dark;position:fixed;inset:0;display:block}*{box-sizing:border-box;min-width:0}
#page{position:absolute;inset:0;container-type:size;margin:0;background:#0b0a09;color:#d9cdb4;font:17px/1.5 "IM Fell English",Georgia,serif;display:grid;align-content:center;justify-items:center;overflow:hidden}
#stage,form{width:min(100cqw,calc((100cqh - 76px)*16/9))}
#stage{position:relative;aspect-ratio:16/9;overflow:hidden;background:#0b0a09 url(/assets/howdah/bg.webp) center/cover}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#gl{touch-action:pan-x}#ecg{pointer-events:none}
h1{font-weight:400;font-size:clamp(20px,2.6cqw,34px);line-height:1.05;margin:0;position:absolute;left:2.4%;top:3.5%;text-shadow:0 1px 8px #000}
#say{position:absolute;left:2.4%;bottom:13%;margin:0;max-width:34%;text-shadow:0 1px 8px #000,0 0 3px #000;color:#c9b48e}
#call{position:absolute;right:27.5%;top:3.2%;width:24%;margin:0;text-align:right;line-height:1.15;font-size:clamp(17px,2cqw,30px);color:#ffd98f;text-shadow:0 1px 10px #000,0 0 4px #000;pointer-events:none}#call.warn{color:#ff9a63}.big #call{right:51%}.big #aim{top:86%}
#aim{position:absolute;right:2.4%;top:38%;margin:0;max-width:17%;text-align:right;line-height:1.25;color:#c9b48e;text-shadow:0 1px 8px #000,0 0 3px #000;pointer-events:none}
.tag{position:absolute;transform:translate(-50%,-50%);text-align:center;line-height:1.1;font-size:clamp(14px,1.25cqw,19px);color:#f3e4c4;text-shadow:0 0 5px #000,0 0 5px #000,0 1px 8px #000;pointer-events:none;opacity:0;transition:opacity .15s;white-space:nowrap}.tag.on{opacity:1}.tag small{display:block;font-size:.8em;color:#e0a06c}
.card{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;text-align:center;background:radial-gradient(ellipse at center,#0b0a09e0 35%,#0b0a0970);padding:3%}.card[hidden]{display:none}.card h2{font-weight:400;font-size:clamp(24px,3.4cqw,46px);margin:0;line-height:1.1}.card p,.card li{margin:0;max-width:62ch;color:#cdbd9c;line-height:1.4}.card ol{margin:0;padding:0;list-style:none;display:grid;gap:5px;text-align:left}.card ol b{font-weight:400;color:#ffd98f}
.pick{display:flex;gap:22px;flex-wrap:wrap;justify-content:center}.pick button{border:1px solid #6d5a40;padding:12px 20px;max-width:300px;line-height:1.3;color:#cdbd9c}.pick button b{display:block;font-weight:400;font-size:1.35em;color:#ffd98f}.pick button:hover{border-color:#d9a35a}
#paused{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);margin:0;font-size:clamp(18px,2cqw,28px);color:#ffd98f;text-shadow:0 0 8px #000;pointer-events:none}
#adv{position:absolute;left:2.4%;bottom:3.2%;margin:0;max-width:33%;line-height:1.25;font-size:clamp(16px,1.55cqw,24px);color:#ffe2a8;text-shadow:0 1px 8px #000,0 0 4px #000;pointer-events:none}
.tag i{display:block;font-style:normal;font-size:.8em;color:#cdbd9c}
#lesson{position:absolute;left:50%;bottom:2.5%;transform:translateX(-50%);width:min(66%,860px);padding:14px 22px 12px;text-align:center;background:radial-gradient(ellipse at center,#0b0a09f0 35%,#0b0a0900 71%);z-index:2}#lesson[hidden]{display:none}#lesson p{margin:0;font-size:20px;line-height:1.3;color:#f3e4c4;text-shadow:0 1px 6px #000}#lesson p+p{color:#ffd98f}#lesson div{display:flex;justify-content:center;gap:26px;align-items:baseline;color:#a8987a}#lesson button{padding:0 8px}#lnext{color:#ffd98f;font-size:1.15em}
#ring{position:absolute;border-radius:50%;pointer-events:none;border:2px solid #ffd98f;box-shadow:0 0 22px #ffb45a,inset 0 0 22px #ffb45a88;transform:translate(-50%,-50%);animation:ring 1.3s ease-in-out infinite alternate}#ring[hidden]{display:none}@keyframes ring{from{opacity:.35}to{opacity:1}}@media(prefers-reduced-motion:reduce){#ring{animation:none}}
.lit{outline:2px solid #ffd98f;outline-offset:4px;box-shadow:0 0 18px #ffb45a88}
.book{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:9px 16px;text-align:left;margin:0;line-height:1.24;font-size:16px;max-width:1080px}#help{background:#0b0a09f2}.book dt{color:#ffd98f}.book dd{margin:0;color:#cdbd9c;max-width:58ch}
.stat{min-width:6.6em}.stat:nth-of-type(1){min-width:8em}#run{min-width:6em}#markb{min-width:4.6em}#corner{position:absolute;right:2.4%;bottom:1.5%;display:flex;gap:20px;font-size:16px;color:#c9b48e;text-shadow:0 1px 6px #000,0 0 3px #000}#corner button{min-height:36px}
#due{position:absolute;right:27.5%;top:8.4%;width:24%;height:4px;pointer-events:none}#due[hidden]{display:none}#due i{display:block;height:100%;margin-left:auto;background:#ff9a63;box-shadow:0 0 10px #000,0 0 6px #ff7a3a}.big #due{right:51%}#run.on{color:#ffdf9e;border-color:#ffdf9e}#run.no{opacity:.5}#due.late{height:9px;margin-top:-2.5px}#due.late i{background:#fff3cf;box-shadow:0 0 10px #000,0 0 20px #ffd98f}form button.off{opacity:.35}#endt:empty{display:none}#endt{color:#ffd98f}.pick button[hidden]{display:none}.no-heart [data-j=heart],.no-run [data-j=run],.no-crew [data-j=crew],.no-fine [data-j=fine]{display:none!important}#rungs{display:flex;flex-wrap:wrap;gap:4px 20px;justify-content:center}#rungs button:disabled{border-color:transparent}.nudge{animation:nudge .45s ease-out}@keyframes nudge{30%{transform:scale(1.07);color:#fff}}@media(prefers-reduced-motion:reduce){.nudge{animation:none;text-decoration:underline}}
.stat span{color:#a8987a}button:disabled{opacity:.45;cursor:default}#fire.on{color:#ffdf9e;border-color:#ffdf9e}
form{width:auto;display:flex;gap:18px;align-items:center;justify-content:center;padding:10px 0;font-size:16.5px;white-space:nowrap}
label{display:flex;gap:12px;align-items:center;min-height:44px}output{min-width:4em}
input{appearance:none;background:none;width:120px;height:44px;cursor:pointer}
input::-webkit-slider-runnable-track{height:3px;background:#5b4732}input::-moz-range-track{height:3px;background:#5b4732}
input::-webkit-slider-thumb{appearance:none;width:15px;height:15px;margin-top:-6px;border-radius:50%;background:#b3301f}input::-moz-range-thumb{width:15px;height:15px;border:0;border-radius:50%;background:#b3301f}
button{font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid #6d5a40;min-height:44px;padding:0 4px;cursor:pointer}:focus-visible{outline:2px solid #d9a35a;outline-offset:3px}
#crew{position:absolute;left:2.4%;top:12%;display:grid;gap:1px;justify-items:start}#crew button{border:0;display:flex;align-items:baseline;gap:9px;min-height:30px;padding:0 6px 0 0;text-shadow:0 1px 6px #000,0 0 3px #000}#crew i{width:9px;height:9px;border-radius:50%;align-self:center;box-shadow:0 0 8px currentColor}#crew b{font-weight:400}#crew span{color:#a8987a;font-size:15px}#crew [aria-pressed=true] b{color:#ffdf9e;border-bottom:1px solid}
</style><div id="page">
<div id="stage"><canvas id="gl" role="img" aria-label="A colossal beast of waxy tallow. Through her skin you can see her heart, lungs, gut, crop, throat, leg muscle and bone plates, joined by arteries."></canvas><canvas id="ecg" aria-hidden="true"></canvas>
<h1>Mother Tallow</h1><div id="crew" data-j="crew" role="group" aria-label="Her crew"></div><p id="call" role="status"></p><div id="due" aria-hidden="true" hidden><i></i></div><p id="aim"></p><p id="say" role="status"></p><div id="tags" aria-hidden="true"></div><p id="paused" hidden>Paused. You can still give orders.</p>
<div id="corner"><button type="button" id="helpb">Help (H)</button><button type="button" id="mute">Sound on (M)</button><button type="button" id="leave">Leave</button></div><div id="ring" hidden></div><p id="adv"></p>
<div id="lesson" hidden role="status"><p id="l1"></p><p id="l2"></p><div><button type="button" id="lnext">Go on</button><span id="lnum"></span><button type="button" id="lskip">Skip to the fight</button></div></div>
<div class="card" id="start"><h2>You are inside. You cannot see out.</h2>
<p>You run Mother Tallow’s body. A lookout in the howdah on her back sees the enemy, aims, and shouts what is coming. Work together, or the ash takes you both.</p>
<div class="pick"><button type="button" id="teach"><b></b><span></span></button></div><div id="rungs"></div>
<p>Or, if you know it all, pick a lookout and fight the real beast:</p><div class="pick" id="who"></div></div>
<div class="card" id="help" hidden><h2>What does what</h2><dl class="book">
<dt data-j="heart">Heart</dt><dd data-j="heart">Her pace. Drag it up to gain on the ash, which comes faster all the time. Drag it down to bleed less, to steady the sight, and to make the beat easier to hit. Too fast for too long tears it.</dd>
<dt data-j="run">Running</dt><dd data-j="run">Press R to run, and R again to ease off. It outruns any close blow, though not spit, and leaves the ash behind. It burns her breath, starves the gut and shakes the sight. On a torn leg she stumbles.</dd>
<dt>Gut</dt><dd>Your gun. It must fill before you can fire, and it fills with her blood. Pell fills it fastest. A second pair of hands helps, a third hardly does.</dd>
<dt>Throat</dt><dd>The barrel. Keep it open and empty when you fire.</dd>
<dt>Lungs</dt><dd>Breath. Hurt or shut, she slows, loads badly and tires sooner.</dd>
<dt>Leg</dt><dd>Running. Hurt or shut, she slows. Ruined, she falls.</dd>
<dt data-j="crew">Crop</dt><dd data-j="crew">Makes blood while someone is inside. When her blood runs thin she slows and loads slowly.</dd>
<dt data-j="crew">Spine</dt><dd data-j="crew">The way up. Someone there wakes a stunned lookout, and holds the sight steadier at a run or on a fast heart. They get knocked down with the lookout.</dd>
<dt>Shutting</dt><dd>Click an organ to shut it. A blow on a shut organ does nothing. Shut it in the last second, when the line under the shout flares, and the foe reels much longer. A shut wound hardly bleeds. After ten seconds it goes numb and starts to die.</dd>
<dt data-j="crew">Crew</dt><dd data-j="crew">Click a name, then an organ. They mend whatever they are in. In a sound organ they help it: the leg runs faster, the lungs win breath back sooner, the heart is easier to fire on. Wen mends fastest, Idda swims fastest.</dd>
<dt data-j="fine">The lookout</dt><dd data-j="fine">Press Q to tell them where to aim. The marks close in as they steady, and glow when the shot will land. Then they keep to the hole they made: the first shot tears the hide, the next go in deep.</dd>
<dt data-j="fine">Breaking a blow</dt><dd data-j="fine">While it gathers itself, a shot on the beat into what it strikes with stops it. The leg for a ram, the throat for a bite, the lungs for spit, the heart when it rears.</dd>
<dt data-j="fine">The lens</dt><dd data-j="fine">Click it to aim yourself, and click again to fire. Move away and the lookout takes over, on the spot you left.</dd>
<dt>Winning</dt><dd>Stop its heart, bleed it out, or cripple its leg and let the ash have it. Its throat and lungs are softer: torn, they take away its spit and bite, or tire it so it strikes less.</dd></dl>
<div class="pick"><button type="button" id="helpx"><b>Back to it</b></button></div></div>
<div class="card" id="end" hidden><h2 id="endh"></h2><p id="endt"></p><p id="endp"></p><div class="pick" id="again"><button type="button" id="onward"><b></b><span></span></button><button type="button" id="retry"><b>Fight it again</b><span>The same foe, straight away.</span></button><button type="button" id="relearn"><b>Show me again</b><span>The few steps before this fight, then the fight.</span></button></div></div></div>
<form><label data-j="heart">Heart <input id="bpm" type="range" min="40" max="150" value="72"><output id="bpmo"></output></label>
<div class="stat"><span>Blood</span> <output id="bloodo"></output></div><div class="stat" data-j="run"><span>Breath</span> <output id="breatho"></output></div><div class="stat"><span>Ash</span> <output id="asho"></output></div>
<button type="button" id="fire">Fire (F)</button><button type="button" id="run" data-j="run">Run (R)</button><button type="button" id="markb" data-j="fine">Aim at (Q)</button><button type="button" id="sightb" data-j="fine">Aim myself (A)</button><button type="button" id="pause">Pause (Space)</button></form>
</div>`;

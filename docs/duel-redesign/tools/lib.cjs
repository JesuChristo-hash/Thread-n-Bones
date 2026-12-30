// Opens the game in Playwright past its title: open({door, lite, vp, store}) gives {b: browser, p: page}
const {chromium}=require('playwright');
exports.labels={campfire:'Campfire',altar:'Sigil Altar',anvil:'Transmutation',flock:'Zealot Flock',carving:'Tribe Carving',cost:'Cost Bargain',choice:'Card Choice',bonelord:'Bone Altar',mycologist:'Mycologist',goobert:'Begotten Event',cave:'Cave Trial',totem:'Woodcarver',items:'Surplus Cache'};
const HOLD=()=>{};
exports.open=async({lite=false,vp={width:1366,height:768},store={},touch=false,reduced=false,init=null,route=null,door='begin'}={})=>{const b=await chromium.launch({args:['--use-angle='+(process.env.ANGLE||(process.platform==='win32'?'d3d11':'swiftshader')),'--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});
const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e).slice(0,200)));p.on('console',m=>m.type()==='error'&&p.errs.push(m.text().slice(0,200)));
await p.addInitScript(([l,s])=>{localStorage.setItem('thread_bones_lite_mode',String(l));if(!sessionStorage.getItem('flags')){sessionStorage.setItem('flags','1');localStorage.setItem('sacrificial_scales_tutorial_done','true')}for(const k in s)if(localStorage.getItem(k)===null)localStorage.setItem(k,s[k])},[lite,store]);
if(route)await route(p);if(init)await p.addInitScript(init);
await p.goto((process.env.GAME_URL||'http://localhost:3000')+'/?dev=1');await p.waitForFunction(()=>document.querySelector('.title-screen')?.dataset.phase==='title',null,{timeout:60000});
await p.waitForTimeout(300);await p.keyboard.press('Space');await p.waitForTimeout(900);
for(let i=0;i<5;i++){await p.mouse.click(vp.width/2,8);await p.waitForTimeout(70)}
await p.click(`[data-door=${door}]`);if(door!=='begin'){await p.waitForSelector('[data-map-screen]',{timeout:20000});return{b,p}}await p.getByText('DEV TOOLS').first().waitFor({timeout:15000});await p.waitForTimeout(2900);return{b,p}};
exports.dev=async(p)=>{await p.getByText('DEV TOOLS').first().click({force:true});await p.waitForTimeout(350)};
exports.go=async(p,id)=>{await exports.dev(p);await p.getByRole('button',{name:exports.labels[id],exact:true}).click()};

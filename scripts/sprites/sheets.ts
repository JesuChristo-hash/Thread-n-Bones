/**
 * The page behind scripts/export-tob-sprites.mjs: draws every Tob sprite with the game's own art files.
 * It reads the actor, tile and emblem lists from those files, so a new one shows up by itself.
 */
import * as A from '../../src/utils/tob/tobActorSprites';
import * as L from '../../src/utils/tob/tobLocalTiles';
import * as O from '../../src/utils/tob/tobOverworldArt';
type Cell={name:string;draw:(c:any)=>void};type Group={title:string;cells:Cell[]};
const mk=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const AW=18,AH=22,TW=22,TH=26,OW=48;
// ---- actors
const base=(id:any):Cell=>({name:id,draw:c=>{const d=A.ACTOR_SPRITES[id as A.ActorSpriteId];const p:any={0:A.ACTOR_INK_COLOR,...d.palette};p[5]??=p[4];
 for(const r of A.buildActorPortraitRects({spriteId:id,grid:[...d.grid],palette:p,alpha:1,scanlines:false,cacheKey:id})){c.globalAlpha=1;c.fillStyle=r.fill;c.fillRect(r.x,r.y,1,1)}}});
const act=(name:string,a:any):Cell=>({name,draw:c=>A.drawActorSpriteOnCanvas(c,a,0,0,AW,AH+1)});
const ids=Object.keys(A.ACTOR_SPRITES);
const mut={id:'player',isPlayer:true,genotype:'mutant',calling:'pilgrim'};
const by=(p:string)=>ids.filter(i=>i.startsWith(p)).map(base);
const actors:Group[]=[
 {title:'PLAYER - CALLINGS & CASTES',cells:by('player_')},{title:'TOWNSFOLK & ROAD',cells:by('npc_')},{title:'CREATURES',cells:by('enemy_')},{title:'BOSSES & SPECIAL',cells:[...by('boss_'),...by('special_')]},
 {title:'LEGENDARY (crown over the sprite)',cells:[act('legendary crown',{name:'Cave Rat',isLegendary:true})]},
 {title:'STATUS TINTS (palette swaps only)',cells:([['hit','hitFlash'],['frozen','freezeTurns'],['burning','burnTurns'],['phased','phaseTurns'],['dormant','isDormantBody'],['fugue clone','isTemporalClone'],['glowcrust','glowcrust']] as any).map(([n,k]:any)=>act(n,{...mut,[k]:1}))}];
// ---- local tiles
const errs:string[]=[];
const tile=(name:string,t:any,o:any={}):Cell=>({name,draw:c=>{const nb=o.nb??(()=>({kind:'floor',glyphVariant:0}));const tiles:any[]=[];
 for(let y=0;y<3;y++)for(let x=0;x<3;x++)tiles.push(x==1&&y==1?{glyphVariant:0,...t}:{glyphVariant:0,...nb(x,y)});
 const p:any={tiles,x:1,y:1,cols:3,rows:3,biome:o.biome??'salt_dunes',depth:o.depth??0,isVisible:true,artSeed:7,isBossSanctumWall:o.sanctum};
 if(o.v!==undefined){let ok=false;for(let g=0;g<4000;g++){tiles[4].glyphVariant=g;if(L.resolveLocalTileDescriptor(p).variant===o.v){ok=true;break}}if(!ok)errs.push(name+' variant '+o.v)}
 L.drawLocalTileOnCanvas(c,{...p,px:0,py:0,tileW:TW,tileH:TH});
 if(o.open)L.drawOpenDoorwayOnCanvas(c,tiles,1,1,3,3,0,0,TW,TH,true)}});
const nbMask=(m:number,on:any)=>(x:number,y:number)=>{const N=!!(m&1),E=!!(m&2),S=!!(m&4),W=!!(m&8);
 const hit=x==1?(y==0?N:S):y==1?(x==0?W:E):(y==0?N:S)&&(x==0?W:E);return hit?on:{kind:'floor'}};
const mn=(m:number)=>m?[...'NESW'].filter((_,i)=>m&(1<<i)).join(''):'alone';
const m16=(label:string,t:any,o:any={})=>[...Array(16).keys()].map(m=>tile(`${label} ${mn(m)}`,t,{...o,nb:nbMask(m,t),v:o.v}));
const places=[...L.ALL_BIOMES_ART.map(b=>({n:b as string,o:{biome:b} as any})),{n:'underground 1-2',o:{depth:1}},{n:'underground 3+',o:{depth:3}}];
const indoor=['bed','table','shelf','hearth','workbench'],cont=L.CONTAINER_SPRITE_IDS as string[];
const floorFeat=['witchwood_tree','glowcap_patch','brine_crust','flotsam','heat_vent','rust_vent'];
const furn=[...new Set([...(L.FURNITURE_SPRITE_IDS as string[]),...cont])];
const wallNb=(v:boolean)=>(x:number,y:number)=>(v?x==1:y==1)?{kind:'wall'}:{kind:'floor'};
const doors:Cell[]=[];for(const [n,t] of [['door',{kind:'door'}],['vault door',{kind:'vault_door'}],['hut door',{kind:'door',feature:'hut_door'}]] as any)for(const v of [false,true])doors.push(tile(`${n} ${v?'vert':'horiz'}`,t,{nb:wallNb(v)}));
for(const v of [false,true])doors.push(tile(`open door ${v?'vert':'horiz'}`,{kind:'floor',feature:'hut_door',openDoor:true},{nb:wallNb(v),open:true,v:0}));
const range=(n:number)=>[...Array(n).keys()];
const F={kind:'floor'};
const tiles:Group[]=[
 ...places.map(p=>({title:'GROUND - '+p.n,cells:range(16).map(v=>tile(`v${v}`,F,{...p.o,v}))})),
 ...places.map(p=>({title:'WALL - '+p.n+' (letters = sides that join)',cells:m16('',{kind:'wall'},{...p.o,v:0})})),
 {title:'WALL - salt',cells:m16('',{kind:'wall',material:'salt'},{depth:1,v:0})},{title:'WALL - chrome',cells:m16('',{kind:'wall',material:'chrome'},{depth:1,v:0})},
 {title:'WALL - Cherub sanctum',cells:m16('',{kind:'wall'},{depth:5,sanctum:true,v:0})},
 {title:'HUT WALL',cells:m16('',{kind:'wall',feature:'hut_wall'},{v:0})},{title:'FENCE',cells:m16('',{kind:'wall',feature:'fence'})},{title:'HEDGE',cells:m16('',{kind:'wall',feature:'hedge'},{v:0})},
 {title:'DOORS',cells:doors},
 {title:'FURNITURE & MACHINES',cells:furn.filter(f=>!cont.includes(f)).map(f=>tile(f,{kind:'furniture',feature:f},{v:0}))},
 {title:'CONTAINERS',cells:cont.flatMap(f=>[tile(f+' shut',{kind:'furniture',feature:f},{v:0}),tile(f+' open',{kind:'furniture',feature:f,container:{opened:true}},{v:0})])},
 {title:'PLANTS, SCRAP & VENTS',cells:floorFeat.flatMap(f=>[0,1].map(v=>tile(`${f} ${v+1}`,{...F,feature:f},{v})))},
 {title:'LANDMARKS & STAIRS',cells:[tile('shrine',{kind:'shrine'}),tile('shrine, read',{kind:'shrine',shrineInspected:true}),tile('becoming nook',{...F,isBecomingNook:true}),tile('ascension pylon',{...F,isAscensionPylon:true}),tile('old cistern',{kind:'stairs_down',feature:'old_cistern'}),tile('stairs down',{kind:'stairs_down'}),tile('stairs up',{kind:'stairs_up'})]},
 {title:'PILLARS & RUBBLE',cells:[...range(4).map(v=>tile(`pillar ${v+1}`,{kind:'pillar'},{v})),...range(3).map(v=>tile(`rubble ${v+1}`,{kind:'rubble'},{v}))]},
 {title:'PATH, HUT FLOOR & FURROW',cells:['path','hut_floor','furrow'].flatMap(f=>range(4).map(v=>tile(`${f} ${v+1}`,{...F,feature:f},{v})))},
 {title:'CROPS',cells:range(16).map(v=>tile(`v${v}`,{...F,feature:'crop'},{v}))},
 {title:'FIRE, STEAM, MIST, ICE, ASH',cells:[tile('fire',{...F,fireTurns:3},{v:0}),...[0,1].map(v=>tile(`steam ${v+1}`,{...F,steamTurns:3},{v})),...[0,1].map(v=>tile(`rust mist ${v+1}`,{...F,mistTurns:3},{v})),tile('ice',{...F,iceTurns:3},{v:0}),...[0,1,2].map(v=>tile(`scorched ${v+1}`,{...F,scorched:true},{v}))]},
 ...L.ALL_LIQUID_KINDS_ART.map(k=>({title:'LIQUID - '+k,cells:m16('',{...F,liquid:{kind:k,drams:9}},{v:0})})),
 {title:'LIQUID - town cistern (kerbed water)',cells:m16('',{...F,civicWater:true,liquid:{kind:'water',drams:9}},{v:0})}];
// ---- items: sprite is by category, tint is the item's own colour
const tint:any={weapon:'#cbd5e1',armor:'#a8a29e',waterskin:'#38bdf8'};
const items:Group[]=[{title:'GROUND ITEMS (one shape per category; main colour changes per item)',cells:Object.keys(L.GROUND_ITEM_SPRITES).map(k=>({name:k,draw:(c:any)=>{
 const flag:any={
  axe:{kind:'weapon',weaponClass:'axe'},
  dagger:{kind:'weapon',weaponClass:'short_blade'},
  cudgel:{kind:'weapon',weaponClass:'cudgel'},
  pickaxe:{kind:'weapon',isPickaxe:true},
  helmet:{kind:'armor',slot:'head'},
  mask:{kind:'armor',slot:'face'},
  cloak:{kind:'armor',slot:'back'},
  gloves:{kind:'armor',slot:'hand'},
  boots:{kind:'armor',slot:'feet'},
  floating:{kind:'armor',slot:'floating'},
  tonic:{kind:'consumable',tonicKind:'salve'},
  book:{kind:'consumable',isBook:true},
  datadisk:{kind:'consumable',dataDiskRecipeId:'thermal_grenade'},
  gadget:{kind:'consumable',gadgetKind:'force_bracelet'},
  spray:{kind:'consumable',isSprayABrain:true},
  gem:{kind:'relic',isTradeGood:true},
  credit_wedge:{kind:'relic',isCreditWedge:true},
  writ:{kind:'consumable',isRepWrit:true},
  scrap:{kind:'relic',salvageOddment:true},
  corpse:{kind:'consumable',corpse:{name:'x',diedTurn:0,level:1,maxHp:10}},
  unidentified:{unidentified:true},
  recoiler:{recoilerKind:'x'},
  implant:{cyberneticId:'x'},
  ingredient:{ingredientKind:'x'},
  grenade:{grenadeKind:'x'},
  ranged:{isRanged:true},
 }[k]??{};
 const it={kind:k,color:tint[k]??'#5eead4',...flag};const got=L.resolveGroundItemSpriteKey(it);if(got!==k)errs.push('item '+k+' -> '+got);L.drawLocalGroundItemOnCanvas(c,it,0,0,TW,TH)}}))}];
// ---- overworld
const ow=(name:string,center:any,seed:number,m=-1):Cell=>({name,draw:c=>{const n=m<0?1:3;const ts:any[]=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const mid=n==1||(x==1&&y==1);const on=!mid&&(nbMask(m,center)(x,y) as any)===center;ts.push({x,y,visited:true,...(mid||on?center:{biome:'salt_dunes'})})}
 const cv=mk(OW*n,OW*n);O.drawOverworldTerrain(cv.getContext('2d')!,{tiles:ts,cols:n,rows:n,width:OW*n,height:OW*n,seed});c.drawImage(cv,n==1?0:-OW,n==1?0:-OW)}});
const over:Group[]=[{title:'WORLD MAP - TERRAIN (4 variants each)',cells:L.ALL_BIOMES_ART.filter(b=>!['river','mountains','settlement'].includes(b)).flatMap(b=>range(4).map(i=>ow(`${b} ${i+1}`,{biome:b},101+i*977)))},
 ...['mountains','river'].map(b=>({title:`WORLD MAP - ${b} (letters = sides that join)`,cells:range(16).map(m=>ow(mn(m),{biome:b},4242,m))})),
 {title:'WORLD MAP - TOWNS, LANDMARKS & SITES',cells:[...Object.keys(O.SETTLEMENT_EMBLEMS).map(s=>ow(s,{biome:'settlement',settlementId:s},5)),...Object.keys(O.LANDMARK_EMBLEMS).map(s=>ow(s,{biome:'salt_dunes',landmarkId:s},5)),ow('sultan site',{biome:'salt_dunes',historicSiteSultanIdx:0,historicSiteRevealed:true},5)]}];
function raw(file:string,groups:Group[],w:number,h:number,cols:number){const rows=groups.reduce((n,g)=>n+Math.ceil(g.cells.length/cols),0);const cv=mk(cols*w,rows*h),ctx=cv.getContext('2d')!;ctx.imageSmoothingEnabled=false;const map:any[]=[];let r=0;let blank=0;
 for(const g of groups){g.cells.forEach((c,i)=>{const one=mk(w,h),o=one.getContext('2d')!;c.draw(o);if(!o.getImageData(0,0,w,h).data.some((v,i)=>i%4==3&&v))errs.push('blank '+g.title+' '+c.name);const x=(i%cols)*w,y=(r+Math.floor(i/cols))*h;ctx.drawImage(one,x,y);map.push({group:g.title.replace(/ \(.*/,''),name:c.name.trim(),x,y,w,h})});r+=Math.ceil(g.cells.length/cols)}
 return {file,png:cv.toDataURL('image/png').split(',')[1],map,size:[cv.width,cv.height]}}
function labelled(file:string,title:string,groups:Group[],w:number,h:number,sc:number,cols:number,cw:number){const ch=h*sc+30,pad=24;let H=70;for(const g of groups)H+=34+Math.ceil(g.cells.length/cols)*ch+10;const cv=mk(pad*2+cols*cw,H),c=cv.getContext('2d')!;c.fillStyle='#17262c';c.fillRect(0,0,cv.width,H);c.fillStyle='#fde047';c.font='bold 24px "DejaVu Sans Mono",monospace';c.fillText(title,pad,42);let y=70;
 for(const g of groups){c.fillStyle='#5eead4';c.font='bold 16px "DejaVu Sans Mono",monospace';c.fillText(g.title,pad,y+20);y+=34;g.cells.forEach((s,i)=>{const one=mk(w,h);s.draw(one.getContext('2d'));const x=pad+(i%cols)*cw,yy=y+Math.floor(i/cols)*ch;c.imageSmoothingEnabled=false;c.drawImage(one,x+Math.floor((cw-w*sc)/2),yy,w*sc,h*sc);c.fillStyle='#d6e2e4';c.textAlign='center';let n=s.name.trim().replace(/^(enemy|npc|player|boss|special)_/,'');let f=13;do{c.font=f+'px "DejaVu Sans Mono",monospace';f--}while(c.measureText(n).width>cw-6&&f>8);c.fillText(n,x+cw/2,yy+h*sc+17);c.textAlign='left'});y+=Math.ceil(g.cells.length/cols)*ch+10}
 return {file,png:cv.toDataURL('image/png').split(',')[1],size:[cv.width,cv.height]}}
(window as any).go=()=>({errs,out:[raw('actors',actors,AW,AH,16),raw('tiles',tiles,TW,TH,16),raw('items',items,TW,TH,16),raw('worldmap',over,OW,OW,16),
 labelled('labelled_1_actors','CAVERNS OF TOB - ACTORS (4x)',actors,AW,AH,4,10,150),labelled('labelled_2_tiles_and_items','CAVERNS OF TOB - LOCAL TILES & GROUND ITEMS (3x)',[...items,...tiles],TW,TH,3,16,100),labelled('labelled_3_worldmap','CAVERNS OF TOB - WORLD MAP (2x)',over,OW,OW,2,8,170)]});

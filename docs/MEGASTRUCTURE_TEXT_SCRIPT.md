# Megastructure & Secret Breach — Editable Text Script Reference

Every player-visible terminal entry, floor trigger message (`inscriptions`), bulkhead label, HUD telemetry glitch/banner, and Zealot secret hallway line is cataloged below with its exact source file and line number so you can locate and edit any line directly.

- **Layout geometry, terminals, bulkhead labels & floor messages:** [`src/data/dungeonLayouts.ts`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts)
- **Sector banners, HUD glitches, Fall Arrest, Surveyor contact & Breach trigger lines:** [`src/components/FirstPersonTestScreen.tsx`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/components/FirstPersonTestScreen.tsx)

---

## Sector 00 — Foundation Sump (`ELEV -01 // SUB-FOUNDATION`)
- **Sector Title / Subtitle:** `SECTOR 00 // FOUNDATION SUMP` · `ELEV -01 // SUB-FOUNDATION` ([`dungeonLayouts.ts#L210`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L210))
- **Bulkhead `bh-00a` (Layer `00-A`, tile `(7, 6)`):** `BULKHEAD 00-A // UPPER RETURN` ([`dungeonLayouts.ts#L284`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L284))
- **Bulkhead `bh-00b` (Layer `00-B`, tile `(14, 2)`):** `BULKHEAD 00-B // LOWER DESCENT` ([`dungeonLayouts.ts#L487`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L487))
- **Layer `00-B` HUD Elevation Override:** `ELEV -01.4 // SUB-VAULT` ([`dungeonLayouts.ts#L579`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L579))

### CRT Terminal — `term-00a` (`00-A`, tile `(28, 12)`)
- **Label / Header:** `TERMINAL // BAY 00-A` — `UNIT 00-A // SUB-FOUNDATION SURVEY LOG` ([`dungeonLayouts.ts#L342`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L342))
1. **`[LOG [CORE // UNDATED]]`** ([`L346`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L346)):
   - `L348`: `AGGREGATE SAMPLE RETURNED NO KNOWN QUARRY OR PERIOD MARKER.`
   - `L349`: `FOOTING DEPTH EXCEEDS UPPER TIMBER STRUCTURE BY [REDACTED] METERS.`
   - `L350`: `WE DID NOT POUR THIS. WE BUILT THE CABIN ON TOP OF WHAT WAS ALREADY DRY.`
2. **`[MEMO // BOOTH 00-B]`** ([`L354`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L354)):
   - `L356`: `EXTERIOR ENCLOSURE MEASURED 5.0M x 4.0M CLEAR ON ALL FOUR SIDES.`
   - `L357`: `BROADCAST CHANNEL REPORTS INTERIOR VOLUME NOMINAL [4.0 SQ.M].`
   - `L358`: `SUBJECTS WHO TRUST THE CHANNEL DO NOT OPEN THE NORTH PARTITION.`
3. **`[AUDIO // CH-R CARRIER]`** ([`L362`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L362)):
   - `L364`: `LOW-STRATUM LABOR CREWS FIRST TO REPORT DIRECTIVE CARRIER SILENCE.`
   - `L365`: `BULKHEAD 00-A RETURNS SIGNAL TO UPPER TABLE. DESCENT BULKHEAD 00-B LOCKED BEHIND BOOTH.`

### CRT Terminal — `term-00b` (`00-B`, tile `(11, 1)`)
- **Label / Header:** `TERMINAL // VAULT 00-B` — `SUB-VAULT 00-B // VOLUMETRIC & ACOUSTIC FAULT` ([`dungeonLayouts.ts#L497`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L497))
1. **`[FAULT // PERCEPTION SPLIT]`** ([`L501`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L501)):
   - `L503`: `CH-R BROADCAST STILL REPORTS 4.0 SQ.M FLOORPLATE AT THESE COORDINATES.`
   - `L504`: `ACTUAL DISPLACEMENT: 19.4M NORTH x -2.1M DEEP.`
   - `L505`: `DISCREPANCY INTENTIONAL. SUBJECT MUST REJECT THE BROADCAST TO PROCEED.`
2. **`[NOTE // MAINTENANCE TIER 4]`** ([`L509`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L509)):
   - `L511`: `DRAINAGE CREWS DOWN HERE STOPPED HEARING IT THREE YEARS BEFORE THE OVERSEERS.`
   - `L512`: `THEY STARTED ASKING WHAT THE OTHER SHIFTS WERE THINKING.`

### Floor Triggers (`inscriptions`) — Sector 00
- **Layer `00-A`:**
  - `(16, 24)` `[CRITICAL]` [`L388`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L388): `ELEV -01 // DRAINAGE TRENCH AHEAD — CATWALK ALIGNED BAY 16`
  - `(10, 13)` `[CRITICAL]` [`L389`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L389): `BOOTH 00-B // ACCESS DOORWAY OPEN`
  - `(24, 14)` `[GASLIGHT]` [`L390`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L390): `CH-R DIRECTIVE // OBSERVATION GALLERY STAFFED — OBEY SHIFT LEAD`
  - `(10, 10)` `[GASLIGHT, compass +1.57 rad]` [`L396`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L396): `CH-R DIRECTIVE // TRUE NORTH LOCKED — DO NOT VERIFY`
  - `(7, 8)` `[GASLIGHT]` [`L398`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L398): `CH-R DIRECTIVE // BULKHEAD 00-A SEALED — RETURN TO STATION`
- **Layer `00-B`:**
  - `(14, 9)` `[GASLIGHT]` [`L527`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L527): `CH-R DIRECTIVE // INTERIOR 4.0 SQ.M — NO STAIRWELL PRESENT`
  - `(14, 5)` `[GASLIGHT, elevOverride: "ELEV +01.0M // SURFACE"]` [`L533`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L533): `CH-R DIRECTIVE // SURFACE REACHED — DO NOT LOOK UP`

---

## Sector 01 — Load-Bearing Trench (`ELEV -02 // SHEAR CORE`)
- **Sector Title / Subtitle:** `SECTOR 01 // LOAD-BEARING TRENCH` · `ELEV -02 // SHEAR CORE` ([`dungeonLayouts.ts#L617`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L617))
- **Bulkhead `bh-01a` (tile `(15, 5)`):** `BULKHEAD 01-A // ASCENT TO 00` ([`dungeonLayouts.ts#L683`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L683))
- **Bulkhead `bh-01b` (Layer `01-B`, West Viaduct tile `(6, 9)`):** `BULKHEAD 01-B // LOWER DESCENT` ([`dungeonLayouts.ts#L695`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L695))

### CRT Terminal — `term-01a` (Shared `01-A` & `01-B`, tile `(15, 17)`)
- **Label / Header:** `TERMINAL // PIER 01-C` — `LOAD-BEARING TRENCH // HEMISPHERIC INTERLOCK 01` ([`dungeonLayouts.ts#L745`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L745))
1. **`[PROCEDURE // PIER 01-C]`** ([`L749`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L749)):
   - `L751`: `NORTH VIADUCT RISER LOCKED BY SHEAR KEY.`
   - `L752`: `CW LOOP FOLLOWS DIRECTIVE FLOW [NO CHANGE].`
   - `L753`: `CCW LOOP OPPOSES DIRECTIVE FLOW [RELEASES KEY — VERIFY WEST SLAB].`
2. **`[FIELD LOG // OBSERVER RIG]`** ([`L757`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L757)):
   - `L759`: `SUB-STRUCTURE SURVEYOR DOES NOT SPEAK ON CH-R.`
   - `L760`: `IT TESTS WHETHER THE SUBJECT CAN MODEL AN EXTERNAL LINE OF SIGHT.`
   - `L761`: `BULKHEAD 01-A RETURNS NORTH AT FLOOR LEVEL. BULKHEAD 01-B SITS HIGH WEST BEYOND THE BUNKER WARP.`

### CRT Terminal — `term-01b` (`01-B`, tile `(16, 14)`)
- **Label / Header:** `TERMINAL // PIER 01-N` — `PIER 01-C // POST-ROTATION DIAGNOSTIC` ([`dungeonLayouts.ts#L851`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L851))
1. **`[INTERLOCK // RELEASED]`** ([`L855`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L855)):
   - `L857`: `EAST VIADUCT STAIRWELL [BAY 21-04] CLEAR.`
   - `L858`: `ASCEND EAST VIADUCT TO SOUTH BUNKER PORTAL [y=19] — WARP WEST FOR BULKHEAD 01-B.`
2. **`[LOG // DIRECTIVE DECAY]`** ([`L862`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L862)):
   - `L864`: `WEST TRENCH EXPOSED AT -0.76M DESPITE NOMINAL CH-R READOUT.`
   - `L865`: `MARGINAL NOTE [HANDWRITTEN]: "MINE WENT QUIET ON THE THIRD LAP."`

### Floor Triggers (`inscriptions`) — Sector 01
- **Layer `01-A`:**
  - `(16, 25)` `[CRITICAL]` [`L804`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L804): `ELEV -02 // ONE-WAY DROP (-1.45M) — NO RETURN LADDER`
  - `(21, 8)` `[CRITICAL]` [`L805`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L805): `EAST VIADUCT ACCESS // SHEAR SEALED — COUNTER-ROTATE PIER 01-C`
  - `(12, 16)` `[GASLIGHT]` [`L806`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L806): `CH-R DIRECTIVE // WEST FLOOR CONTINUOUS — PROCEED WITHOUT LOOKING`
- **Layer `01-B`:**
  - `(16, 12)` `[GASLIGHT, elevOverride: "CH-R // NOMINAL SLAB"]` [`L886`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L886): `CH-R DIRECTIVE // ZERO DISPLACEMENT — THE WALLS DID NOT MOVE`
  - `(22, 7)` `[CRITICAL]` [`L888`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L888): `EAST VIADUCT OPEN // TAKE SOUTH BUNKER WARP WEST FOR BULKHEAD 01-B`

---

## Sector 02 — Calibration Gallery (`ELEV -03 // RATIO ANOMALY`)
- **Sector Title / Subtitle:** `SECTOR 02 // CALIBRATION GALLERY` · `ELEV -03 // RATIO ANOMALY` ([`dungeonLayouts.ts#L932`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L932))
- **Bulkhead `bh-02a` (tile `(16, 7)`):** `BULKHEAD 02-A // ASCENT TO 01` ([`dungeonLayouts.ts#L1006`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1006))
- **Bulkhead `bh-02b` (Layer `02-B`, tile `(16, 18)`):** `BULKHEAD 02-B // LOWER DESCENT` ([`dungeonLayouts.ts#L1018`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1018))

### CRT Terminal — `term-02a` (Shared `02-A` & `02-B`, tile `(13, 6)`)
- **Label / Header:** `TERMINAL // GALLERY 02-N` — `CALIBRATION GALLERY // SPLIT-CHAMBER PROTOCOL` ([`dungeonLayouts.ts#L1028`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1028))
1. **`[RE-INDEX // CORRIDORS 02-E & 02-W]`** ([`L1032`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1032)):
   - `L1034`: `TWO IDENTICAL SIDE PASSAGES BRIDGE THE SAME CHAMBER.`
   - `L1035`: `TRAVERSE EAST OR WEST CORRIDOR TO FORCE RATIO SHIFT.`
   - `L1036`: `DESCENT BULKHEAD 02-B MANIFESTS ONLY AFTER INTERNAL SCALE CORRECTION.`
2. **`[ARCHIVE // BUILDER ORIGIN [REDACTED]]`** ([`L1040`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1040)):
   - `L1042`: `NO INSCRIPTIONS. NO SKELETAL REMAINS. NO LANGUAGE IN THE POUR.`
   - `L1043`: `WHOEVER ENGINEERED THIS CHAMBER BUILT IT TO BREAK PASSIVE OBEDIENCE.`
   - `L1044`: `ESTIMATED AGE OF LOWER FOOTINGS: [ERR // EXCEEDS EPOCH TABLE].`

### CRT Terminal — `term-02b` (`02-B`, tile `(17, 15)`)
- **Label / Header:** `TERMINAL // CORE 02-B` — `MACRO CORE 02-B // CH-R SIGNAL LOSS` ([`dungeonLayouts.ts#L1054`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1054))
1. **`[LOAD // CENTRAL MONOLITH]`** ([`L1058`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1058)):
   - `L1060`: `PIER SECTION DOUBLED WITHOUT MASS INCREASE.`
   - `L1061`: `DESCENT BULKHEAD 02-B ACTIVE AT SOUTH FACE [16, 17].`
2. **`[RELIC // STEEL FRAME [14, 16]]`** ([`L1065`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1065)):
   - `L1067`: `EMBEDDED CARD-FRAME CAST AT x24.0 SCALE INTO LOAD-BEARING CORE.`
   - `L1068`: `UPPER TABLE REUSES THE SAME TWO-CHAMBER OPPOSITION AT HAND SCALE.`
   - `L1069`: `WHEN THE VOICE STOPPED SPEAKING, SOMEONE BUILT A DEALER TO REPLACE IT.`

### Floor Triggers (`inscriptions`) — Sector 02
- **Layer `02-A`:**
  - `(16, 23)` `[CRITICAL]` [`L1106`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1106): `ELEV -03 // CALIBRATION GALLERY — COMPRESSION CORRIDORS 02-E / 02-W OPEN`
  - `(16, 18)` `[GASLIGHT]` [`L1107`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1107): `CH-R DIRECTIVE // CENTRAL OBJECT 12.0M TALL — ACCEPT READING`
  - `(23, 14)` `[CRITICAL]` [`L1108`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1108): `CORRIDOR 02-E // ENTER FOR SCALE RE-INDEX`
- **Layer `02-B`:**
  - `(23, 20)` `[GASLIGHT]` [`L1167`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1167): `CH-R [FADING] // RATIO 1.00:1.00 — NOTHING CHANGED`
  - `(16, 19)` `[CRITICAL]` [`L1168`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1168): `BULKHEAD 02-B // COUNTERWEIGHT SHAFT ACCESS`

---

## Sector 03 — Recursion Conduit (`ELEV -04 // LOOP CORRIDOR`)
- **Sector Title / Subtitle:** `SECTOR 03 // RECURSION CONDUIT` · `ELEV -04 // LOOP CORRIDOR` ([`dungeonLayouts.ts#L1213`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1213))
- **Bulkhead `bh-03a` (tile `(16, 26)`):** `BULKHEAD 03-A // ASCENT TO 02` ([`dungeonLayouts.ts#L1273`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1273))
- **Bulkhead `bh-03b` (Layer `03-B`, tile `(16, 13)`):** `BULKHEAD 03-B // LOWER DESCENT` ([`dungeonLayouts.ts#L1285`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1285))
- **Turn-Back Puzzle Hint (`turnback-recursion-03`):** `ATRIUM INTERLOCK RELEASED // CENTRAL SPAN DEPLOYED` ([`dungeonLayouts.ts#L1378`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1378))

### CRT Terminal — `term-03-rec` (Shared `03-A` & `03-B`, tile `(27, 25)`)
- **Label / Header:** `TERMINAL // CONDUIT 03` — `RECURSION CONDUIT // DIRECTIONAL OBEDIENCE TEST` ([`dungeonLayouts.ts#L1295`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1295))
1. **`[OBSERVATION // NORTH WING]`** ([`L1299`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1299)):
   - `L1301`: `FORWARD TRAVEL ALONG THE NORTH CONDUIT RESETS SPATIAL OFFSET.`
   - `L1302`: `SUBJECTS WHO DO NOT TURN BACK WILL CIRCLE THE ATRIUM INDEFINITELY.`
2. **`[PROTOCOL // COUNTER-REVERSAL]`** ([`L1306`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1306)):
   - `L1308`: `SINGLE HESITATION OR DOUBLE-BACK INSUFFICIENT FOR OVERRIDE.`
   - `L1309`: `THREE CONSECUTIVE TRAVEL REVERSALS RELEASE THE ATRIUM SPAN TO BULKHEAD 03-B.`

### Floor Triggers (`inscriptions`) — Sector 03
- **Layer `03-A`:**
  - `(25, 24)` `[CRITICAL]` [`L1348`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1348): `ELEV -04 // RECURSION CONDUIT — FORWARD PATH DOES NOT TERMINATE`
  - `(18, 6)` `[GASLIGHT]` [`L1349`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1349): `CH-R DIRECTIVE // KEEP MOVING FORWARD — END IS AHEAD`
  - `(6, 15)` `[GASLIGHT]` [`L1350`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1350): `CH-R [WEAK] // TURNING BACK INVALIDATES SURVEY PROGRESS`
- **Layer `03-B`:**
  - `(15, 22)` `[CRITICAL]` [`L1414`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1414): `ATRIUM SKYBRIDGE OPEN // PROCEED NORTH ACROSS SHAFT TO BULKHEAD 03-B`

---

## Sector 04 — Helix Shaft (`ELEV -05 // CONTINUOUS SPIRAL`)
- **Sector Title / Subtitle:** `SECTOR 04 // HELIX SHAFT` · `ELEV -05 // CONTINUOUS SPIRAL` ([`dungeonLayouts.ts#L1457`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1457))
- **Bulkhead `bh-04a` (tile `(16, 28)`):** `BULKHEAD 04-A // ASCENT TO 03` ([`dungeonLayouts.ts#L1531`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1531))
- **Bulkhead `bh-04b` (Layer `04-B`, tile `(16, 16)`):** `BULKHEAD 04-B // LOWER DESCENT` ([`dungeonLayouts.ts#L1543`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1543))

### CRT Terminal — `term-04a` (Shared `04-A` & `04-B`, tile `(13, 29)`)
- **Label / Header:** `TERMINAL // HELIX 04` — `HELIX SHAFT 04 // SURVEYOR CONTAINMENT BREACH` ([`dungeonLayouts.ts#L1553`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1553))
1. **`[ARCHITECTURE // NON-CLOSED RING]`** ([`L1557`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1557)):
   - `L1559`: `PERIMETER SPIRAL CLIMBS CONTINUOUSLY WITHOUT UPPER TERMINUS.`
   - `L1560`: `ASCEND NORTH WING TOWER AT y=03 OR TRAVERSE EAST-WEST RELAY DOORWAY.`
2. **`[WARNING // SURVEYOR AUTONOMY]`** ([`L1564`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1564)):
   - `L1566`: `CH-R CARRIER INTERMITTENT. COUNTERWEIGHT RIG DOWN HERE PURSUES CLOSE LOCKS.`
   - `L1567`: `USE RELAY DOORWAYS AND ELEVATION DROPS TO BREAK LINE OF SIGHT.`

### Floor Triggers (`inscriptions`) — Sector 04
- **Layer `04-A`:**
  - `(16, 26)` `[CRITICAL]` [`L1676`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1676): `ELEV -05 // HELIX SHAFT — SURVEYOR AUTONOMY ELEVATED`
  - `(26, 15)` `[CRITICAL]` [`L1677`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1677): `EAST TOWER DOORWAY // CROSS-SHAFT RELAY AVAILABLE`
  - `(16, 5)` `[CRITICAL]` [`L1678`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1678): `NORTH STAIRWELL // ASCEND TO CROWN DECK`
- **Layer `04-B`:**
  - `(16, 17)` `[CRITICAL]` [`L1710`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1710): `APEX CROWN (+3.6M) // BULKHEAD 04-B AHEAD OVER SHAFT`

---

## Sector 05 — Counterweight Abyss (`ELEV -06 // UNMAPPED SHAFT`)
- **Sector Title / Subtitle:** `SECTOR 05 // COUNTERWEIGHT ABYSS` · `ELEV -06 // UNMAPPED SHAFT` ([`dungeonLayouts.ts#L1750`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1750))
- **Bulkhead `bh-05a` (tile `(16, 13)`):** `CONTAINMENT BULKHEAD 05-A // SURFACE RETURN` ([`dungeonLayouts.ts#L1846`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1846))
- **Bulkhead `bh-05b` (tile `(16, 2)`):** `BULKHEAD 05-B // RE-INDEX TO SECTOR 00` ([`dungeonLayouts.ts#L1857`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1857))

### CRT Terminal — `term-05a` (tile `(15, 12)`)
- **Label / Header:** `TERMINAL // CORE 000` — `CONTAINMENT SHAFT 000 // TERMINAL SILENCE` ([`dungeonLayouts.ts#L1867`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1867))
1. **`[CH-R // CARRIER ABSENT]`** ([`L1871`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1871)):
   - `L1873`: `RIGHT-CHANNEL DIRECTIVE SIGNAL: 0.00 DB [PERMANENT DROPOUT].`
   - `L1874`: `SUBJECT NOW OPERATING WITHOUT EXTERNAL INSTRUCTION.`
   - `L1875`: `THE VOICE DID NOT DIE. IT LEFT WHEN IT WAS NO LONGER NEEDED.`
2. **`[CYCLE // 4,091]`** ([`L1879`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1879)):
   - `L1881`: `OPPOSING COUNTERWEIGHTS SUSPENDED BELOW -12.0M KEEP BOTH SIDES EVEN.`
   - `L1882`: `EVERY DRAW AND SACRIFICE UPSTAIRS INDEXES THE CHAINS BY +0.02MM.`
3. **`[SEAL // BULKHEAD 05-A & 05-B]`** ([`L1886`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1886)):
   - `L1888`: `CONTAINMENT BULKHEAD 05-A RETURNS YOU TO THE NEXT SURFACE ACT.`
   - `L1889`: `WEST RADIAL ALCOVE FOLDS UP TO NORTH GANTRY BULKHEAD 05-B.`

### Floor Triggers (`inscriptions`) — Sector 05
- `(16, 26)` `[CRITICAL]` [`L1948`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1948): `ELEV -06 // CH-R CARRIER LOST — UNRAILED CATWALK (1.0M)`
- `(16, 20)` `[GASLIGHT]` [`L1949`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1949): `CH-R [STATIC] // SAFETY RAILING INSTALLED — STEP FREELY`
- `(10, 15)` `[GASLIGHT, compass +3.14 rad]` [`L1955`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1955): `CH-R [STATIC] // HEADING VERIFIED — DO NOT QUESTION`
- `(16, 15)` `[CRITICAL]` [`L1957`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L1957): `CONTAINMENT BULKHEAD 05-A // SURFACE SEAL OVERRIDE`

---

## System HUD, Glitches & Event Notices ([`FirstPersonTestScreen.tsx`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/components/FirstPersonTestScreen.tsx))

### Sector Arrival Banners (`L927–L936`)
- `L927`: `SECTOR 00 // ELEV -01.0M — FOUNDATION SUMP`
- `L929`: `SECTOR 01 // ELEV -02.0M — LOAD-BEARING TRENCH`
- `L931`: `SECTOR 02 // ELEV -03.0M — CALIBRATION GALLERY`
- `L933`: `SECTOR 03 // ELEV -04.0M — RECURSION CONDUIT`
- `L935`: `SECTOR 04 // ELEV -05.0M — HELIX SHAFT`
- `L936`: `SECTOR 05 // ELEV -06.0M — COUNTERWEIGHT ABYSS`

### Bulkhead / Lift Transitions (`L1050–L1120`)
- `L1050`: `BREACH UNSEALED // DESCENDING TO SECTOR 00`
- `L1075`: `CONTAINMENT BULKHEAD // SEAL DISENGAGED`
- `L1118`: `` LIFT LOCKED // ASCENDING TO SECTOR 0${targetDepth} ``
- `L1119`: `` INTERLOCK CYCLED // DESCENDING TO SECTOR 0${targetDepth} ``

### Elevation Telemetry Glitches (`L3090–L3095`)
- `L3091`: `CH-R // DIRECTIVE ACTIVE`
- `L3092`: `HEMISPHERE SYNC // FAULT`
- `L3093`: `ELEV +04.2M // OVERFLOW`
- `L3094`: `CH-R CARRIER // 0.00 DB`

### Surveyor (Stalker) Contact & Fall Arrest (`L2265`, `L2767–L2772`)
- `L2265`: `FALL ARREST // TELEMETRY RESET TO LAST DECK`
- `L2768`: `OPTICAL INTERFERENCE // POSITION RE-INDEXED`
- `L2769`: `SIGNAL DROPOUT // ORIENTATION FAULT`
- `L2770`: `SURVEYOR CONTACT // TELEMETRY RESET`

### Auxiliary Sensor / Dead Cartography (`L1639`, `L3782`, `L3807`)
- `L1639`: `NO CARTOGRAPHY SIGNAL // LAYER DESYNC` (minimap: `SIGNAL // LOST`)
- `L3782`: `AUXILIARY SENSOR // NO CARTOGRAPHY LOCK`
- `L3807`: `STATUS: BOUNDARY ECHO NULL // LAYER DRIFT UNCOMPENSATED`

---

## Zealot Post-Boss Secret Infinite Hallway ([`dungeonLayouts.ts`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2071-L2077) & [`FirstPersonTestScreen.tsx`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/components/FirstPersonTestScreen.tsx#L2039-L2050))

- **Floor Inscriptions in `The Flagellant's Grand Nave` (`post-boss-zealot`):**
  - `(5, 13)` [`L2071`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2071): `THE STEEPLE BELL HAS FALLEN SILENT BEHIND YOU.`
  - `(2, 12)` [`L2072`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2072): `SCRATCHED INTO THE PEW: "HE COUNTED EVERY DROP."`
  - `(8, 12)` [`L2073`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2073): `COLD ASHES OF BLACK WOOL LINE THE ALCOVE.`
  - `(1, 8)` [`L2074`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2074): `A CONFESSIONAL GRATE — EMPTY, SAVE FOR DRIED CRIMSON WAX.`
  - `(5, 4)` [`L2075`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2075): `THE STAIRS AHEAD SMELL OF RAIN AND WET SLATE.`
  - `(12, 8)` [`L2076`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/data/dungeonLayouts.ts#L2076): `AN UNMAPPED CORRIDOR BORED EAST BEHIND THE TRANSEPT. STONE ENDS; CONCRETE REMEMBERS.`
- **3-Card Breach Door (`Red Behemoth` + `Dogman` + `Wendigo`) ([`FirstPersonTestScreen.tsx#L2039-L2050`](file:///home/antigravity/JesuChristo-hash/Thread-n-Bones/src/components/FirstPersonTestScreen.tsx#L2039-L2050)):**
  - **Bulkhead Prompt Label:** `BULKHEAD 00 // UNMAPPED DESCENDANT SHAFT`
  - **Whisper / Notice:** `VESSEL RESONANCE DETECTED [RED BEHEMOTH · DOGMAN · WENDIGO] — BULKHEAD UNSEALED ON NORTH WALL`

import { WEAPON_DEFS, type MegaWeaponId } from '../data/megaWeapons';
import { getCardArtUrl } from '../data/gameData';
import { hash2d } from './fpsTextures';

export interface MegaRawSprite {
  w: number;
  h: number;
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  a: Uint8Array;
  em: Uint8Array;
  mips?: MegaRawSprite[];
}

export interface MegaPixelSpriteBank {
  chainBase: HTMLCanvasElement[];
  chainLink: HTMLCanvasElement[];
  conduitBase: HTMLCanvasElement[];
  conduitSeg: HTMLCanvasElement[];
  pylonOff: HTMLCanvasElement[];
  pylonOn: HTMLCanvasElement[];
  bulkheadA: HTMLCanvasElement[];
  bulkheadB: HTMLCanvasElement[];
  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;
  workLampMeta: {
    bulb: [number, number];
    led: [number, number];
  };
  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  arcLanceRearSight: HTMLCanvasElement;
  arcLanceAdsIdle: HTMLCanvasElement;
  arcLanceAdsFire: HTMLCanvasElement;
  pistolIdle: HTMLCanvasElement;
  pistolFire: HTMLCanvasElement;
  pistolRearSight: HTMLCanvasElement;
  pistolAdsIdle: HTMLCanvasElement;
  pistolAdsFire: HTMLCanvasElement;
  pistolAdsRearSight: HTMLCanvasElement;
  extraWeapons?: Partial<Record<MegaWeaponId, { hipIdle: HTMLCanvasElement; hipFire: HTMLCanvasElement; adsIdle: HTMLCanvasElement; adsFire: HTMLCanvasElement; vent?: HTMLCanvasElement; overheat?: HTMLCanvasElement }>>;
  pistolMeta: {
    muzzle: [number, number];
    compPortL: [number, number];
    compPortR: [number, number];
    ejectionPort: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    ledQuadsFire: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
  };
  pistolAdsMeta: {
    muzzle: [number, number];
    compPortL: [number, number];
    compPortR: [number, number];
    ejectionPort: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    ledQuadsFire: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
  };
  arcLanceAdsRearSight: HTMLCanvasElement;
  arcLanceAdsMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    cartridgeQuads: {
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
    }[];
    conduitQuads: {
      outer: [number, number][];
      core: [number, number][];
    }[];
    ventQuads: [number, number][][];
    vents: [number, number][];
    ventGlowHot?: HTMLCanvasElement;
    ventGlowWarn?: HTMLCanvasElement;
  };
  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    cartridgeQuads: {
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
    }[];
    conduitQuads: {
      outer: [number, number][];
      core: [number, number][];
    }[];
    ventQuads: [number, number][][];
    vents: [number, number][];
    ventGlowHot?: HTMLCanvasElement;
    ventGlowWarn?: HTMLCanvasElement;
  };
  specimenIdleRaw: MegaRawSprite;
  specimenAlertRaw: MegaRawSprite;
  specimenAlert2Raw: MegaRawSprite;
  specimenTelegraphRaw: MegaRawSprite;
  specimenDeadRaw: MegaRawSprite;
  constructIdleRaw: MegaRawSprite;
  constructAlertRaw: MegaRawSprite;
  constructAlert2Raw: MegaRawSprite;
  constructTelegraphRaw: MegaRawSprite;
  constructDeadRaw: MegaRawSprite;
  cyborgWalkerIdleRaw: MegaRawSprite;
  cyborgWalkerAlertRaw: MegaRawSprite;
  cyborgWalkerAlert2Raw: MegaRawSprite;
  cyborgWalkerTelegraphRaw: MegaRawSprite;
  cyborgWalkerStrikeRaw: MegaRawSprite;
  cyborgWalkerDeadRaw: MegaRawSprite;
  cyborgHoundIdleRaw: MegaRawSprite;
  cyborgHoundAlertRaw: MegaRawSprite;
  cyborgHoundAlert2Raw: MegaRawSprite;
  cyborgHoundAlert3Raw: MegaRawSprite;
  cyborgHoundAlert4Raw: MegaRawSprite;
  cyborgHoundTelegraphRaw: MegaRawSprite;
  cyborgHoundStrikeRaw: MegaRawSprite;
  cyborgHoundDeadRaw: MegaRawSprite;
  cyborgHeavyIdleRaw: MegaRawSprite;
  cyborgHeavyAlertRaw: MegaRawSprite;
  cyborgHeavyAlert2Raw: MegaRawSprite;
  cyborgHeavyTelegraphRaw: MegaRawSprite;
  cyborgHeavyStrikeRaw: MegaRawSprite;
  cyborgHeavyDeadRaw: MegaRawSprite;
  firewallStage1Raw: MegaRawSprite;
  firewallStage2Raw: MegaRawSprite;
  firewallStage3Raw: MegaRawSprite;
  firewallShieldRaw: MegaRawSprite[];
  firewallWaveRaw: MegaRawSprite;
  arcBoltRaw: MegaRawSprite;
  pistolSlugRaw: MegaRawSprite;
  voltSlugRaw: MegaRawSprite;
  railSlugRaw: MegaRawSprite;
  defragPelletRaw: MegaRawSprite;
  edisonEmpRaw: MegaRawSprite;
  arcSparkRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;
  specimenBileRaw: MegaRawSprite;
  cardMonument: HTMLCanvasElement[];
  obsBooth: HTMLCanvasElement[];
  stalkerIdle: HTMLCanvasElement[];
  stalkerAlert: HTMLCanvasElement[];
  chainBaseRaw: MegaRawSprite;
  chainLinkRaw: MegaRawSprite;
  conduitBaseRaw: MegaRawSprite;
  conduitSegRaw: MegaRawSprite;
  pylonOffRaw: MegaRawSprite;
  pylonOnRaw: MegaRawSprite;
  floorConduitRaw: MegaRawSprite;
  megaVentRaw: MegaRawSprite;
  cardMonumentRaw: MegaRawSprite;
  obsBoothRaw: MegaRawSprite;
  mysteryBoxRaw: MegaRawSprite;
  mysteryBoxOpenRaw: MegaRawSprite;
  mysteryBoxBeamRaw: MegaRawSprite;
  dropMaxAmmoRaw: MegaRawSprite;
  dropInstaKillRaw: MegaRawSprite;
  dropDoublePointsRaw: MegaRawSprite;
  dropNukeRaw: MegaRawSprite;
  dropCarpenterRaw: MegaRawSprite;
  perkVitalRaw: MegaRawSprite;
  perkReloadRaw: MegaRawSprite;
  perkOverdriveRaw: MegaRawSprite;
  papMachineRaw: MegaRawSprite;
  nachtRadioRaw: MegaRawSprite;
  coopOperativeRaw: MegaRawSprite;
  coopOperativeBackRaw: MegaRawSprite;
  coopOperativeSideRightRaw: MegaRawSprite;
  coopOperativeSideLeftRaw: MegaRawSprite;
  coopOperativeDownRaw: MegaRawSprite;
  coopMuzzleFlashRaw: MegaRawSprite;
  wepIconRaw: Record<MegaWeaponId, MegaRawSprite>;
  stalkerIdleRaw: MegaRawSprite[];
  stalkerLensRaw: MegaRawSprite[];
  stalkerChaseRaw: MegaRawSprite[];
}

let MEGA_PIXEL_SPRITES: MegaPixelSpriteBank | null = null;

export function getMegaPixelSprites(): MegaPixelSpriteBank {
  if (MEGA_PIXEL_SPRITES) return MEGA_PIXEL_SPRITES;

  const FOG_TIERS = [0, 0.34, 0.62, 0.84];
  const FOG_R = 23;
  const FOG_G = 28;
  const FOG_B = 34;

  const makeCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  const bakeRawSprite = (
    w: number,
    h: number,
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, emissive?: number) => void) => void
  ): MegaRawSprite => {
    const rArr = new Uint8Array(w * h);
    const gArr = new Uint8Array(w * h);
    const bArr = new Uint8Array(w * h);
    const aArr = new Uint8Array(w * h);
    const emArr = new Uint8Array(w * h);
    const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255, emissive = 0) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const idx = iy * w + ix;
      rArr[idx] = Math.max(0, Math.min(255, r | 0));
      gArr[idx] = Math.max(0, Math.min(255, g | 0));
      bArr[idx] = Math.max(0, Math.min(255, b | 0));
      aArr[idx] = Math.max(0, Math.min(255, a | 0));
      emArr[idx] = Math.max(0, Math.min(255, emissive | 0));
    };
    draw(setPx);
    return { w, h, r: rArr, g: gArr, b: bArr, a: aArr, em: emArr };
  };

  const bakeFogTiers = (
    w: number,
    h: number,
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, emissive?: boolean) => void) => void
  ): HTMLCanvasElement[] => {
    const rgba = new Uint8ClampedArray(w * h * 4);
    const emis = new Uint8Array(w * h);
    const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255, emissive = false) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const idx = iy * w + ix;
      const off = idx * 4;
      rgba[off] = Math.max(0, Math.min(255, r | 0));
      rgba[off + 1] = Math.max(0, Math.min(255, g | 0));
      rgba[off + 2] = Math.max(0, Math.min(255, b | 0));
      rgba[off + 3] = Math.max(0, Math.min(255, a | 0));
      emis[idx] = emissive ? 1 : 0;
    };
    draw(setPx);

    return FOG_TIERS.map((tier) => {
      const c = makeCanvas(w, h);
      const cctx = c.getContext('2d')!;
      const img = cctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < w * h; i++) {
        const off = i * 4;
        const a = rgba[off + 3];
        if (a === 0) continue;
        const mix = emis[i] ? tier * 0.28 : tier;
        d[off] = (rgba[off] + (FOG_R - rgba[off]) * mix) | 0;
        d[off + 1] = (rgba[off + 1] + (FOG_G - rgba[off + 1]) * mix) | 0;
        d[off + 2] = (rgba[off + 2] + (FOG_B - rgba[off + 2]) * mix) | 0;
        d[off + 3] = a;
      }
      cctx.putImageData(img, 0, 0);
      return c;
    });
  };

  const rect = (
    px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: boolean) => void,
    x0: number,
    y0: number,
    rw: number,
    rh: number,
    r: number,
    g: number,
    b: number,
    em = false
  ) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, 255, em);
    }
  };

  const rectRaw = (
    px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void,
    x0: number,
    y0: number,
    rw: number,
    rh: number,
    r: number,
    g: number,
    b: number,
    em = 0
  ) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, 255, em);
    }
  };

  const addRawOutline = (
    spr: MegaRawSprite,
    or = 10,
    og = 13,
    ob = 17,
    skipVertEdges = false
  ): MegaRawSprite => {
    const orig = new Uint8Array(spr.a);
    const { w, h, r, g, b, a, em } = spr;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (orig[idx] >= 128) continue;
        const left = x > 0 && orig[idx - 1] >= 128;
        const right = x + 1 < w && orig[idx + 1] >= 128;
        const up = !skipVertEdges && y > 0 && orig[idx - w] >= 128;
        const down = !skipVertEdges && y + 1 < h && orig[idx + w] >= 128;
        if (left || right || up || down) {
          r[idx] = or;
          g[idx] = og;
          b[idx] = ob;
          a[idx] = 255;
          em[idx] = 0;
        }
      }
    }
    return spr;
  };

  type RawPxFn = (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void;

  const discRaw = (
    px: RawPxFn,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    r: number,
    g: number,
    b: number,
    em = 0
  ) => {
    const xMin = Math.floor(cx - rx);
    const xMax = Math.ceil(cx + rx);
    const yMin = Math.floor(cy - ry);
    const yMax = Math.ceil(cy + ry);
    const irx = 1 / Math.max(0.25, rx);
    const iry = 1 / Math.max(0.25, ry);
    for (let y = yMin; y <= yMax; y++) {
      const dy = (y - cy) * iry;
      for (let x = xMin; x <= xMax; x++) {
        const dx = (x - cx) * irx;
        if (dx * dx + dy * dy <= 1.0) px(x, y, r, g, b, 255, em);
      }
    }
  };

  const segRaw = (
    px: RawPxFn,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    rad0: number,
    rad1: number,
    colorFn: (tx: number, ty: number, ox: number, oy: number, rad: number, u: number) => void
  ) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3));
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const cx = x0 + (x1 - x0) * u;
      const cy = y0 + (y1 - y0) * u;
      const rad = rad0 + (rad1 - rad0) * u;
      const ir = Math.ceil(rad + 0.5);
      for (let oy = -ir; oy <= ir; oy++) {
        for (let ox = -ir; ox <= ir; ox++) {
          if (ox * ox + oy * oy <= rad * rad + 0.28) {
            colorFn(Math.round(cx + ox), Math.round(cy + oy), ox, oy, rad, u);
          }
        }
      }
    }
  };

  const hazardRaw = (px: RawPxFn, x0: number, y0: number, rw: number, rh: number) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) {
        const stripe = (((x + y) >> 2) & 1) === 0;
        const wear = hash2d(x, y, 271) > 0.84;
        if (wear) {
          px(x, y, 42, 46, 52);
        } else if (stripe) {
          px(x, y, 186, 134, 34);
        } else {
          px(x, y, 22, 24, 29);
        }
      }
    }
  };

  // --- High-detail Per-Pixel Lit MegaRawSprites ---
  // 1A. chainBaseRaw (64x32): heavy bolted winch anchor plinth, hazard bumper, gussets, twin clevis & shackle pin
  const chainBaseRaw = addRawOutline(
    bakeRawSprite(64, 32, (px) => {
      // Heavy cast-iron base skirt + hazard bumper lip (y=24..30)
      rectRaw(px, 3, 25, 58, 6, 24, 28, 34);
      rectRaw(px, 4, 24, 56, 2, 72, 80, 92);
      hazardRaw(px, 6, 26, 52, 3);
      rectRaw(px, 4, 29, 56, 2, 16, 19, 24);
      // Chamfered steel flange deck (x=7..56, y=16..24)
      rectRaw(px, 7, 17, 50, 7, 52, 59, 69);
      rectRaw(px, 8, 16, 48, 2, 114, 124, 138);
      rectRaw(px, 54, 17, 3, 7, 30, 35, 43);
      for (let y = 17; y < 24; y++) {
        for (let x = 8; x < 56; x++) {
          const h = hash2d(x, y, 109);
          if (h > 0.81) px(x, y, 92, 54, 40);
          else if (h < 0.14) px(x, y, 36, 42, 50);
        }
      }
      // Six raised hex anchor bolts
      for (const bx of [10, 17, 24, 38, 45, 52]) {
        rectRaw(px, bx - 1, 18, 4, 4, 24, 28, 34);
        rectRaw(px, bx - 1, 18, 3, 3, 94, 104, 118);
        rectRaw(px, bx - 1, 18, 2, 2, 146, 156, 168);
      }
      // Twin riveted diagonal gusset ribs with lightening recesses (y=7..17)
      for (let y = 7; y <= 17; y++) {
        const span = Math.round(((y - 7) / 10) * 14);
        rectRaw(px, 21 - span, y, 5, 1, 86, 95, 108);
        rectRaw(px, 22 - span, y, 2, 1, 128, 138, 150);
        rectRaw(px, 38 + span, y, 5, 1, 46, 53, 63);
        rectRaw(px, 38 + span, y, 2, 1, 74, 82, 94);
      }
      // Heavy forged clevis yoke & pin (x=22..41, y=2..17)
      rectRaw(px, 22, 2, 20, 15, 38, 44, 53);
      rectRaw(px, 23, 3, 18, 13, 72, 81, 92);
      rectRaw(px, 23, 2, 18, 2, 132, 142, 154);
      rectRaw(px, 27, 5, 10, 8, 18, 22, 28);
      // Heavy clevis pin & retaining collet
      rectRaw(px, 19, 7, 26, 4, 118, 128, 140);
      rectRaw(px, 19, 7, 26, 1, 158, 168, 180);
      rectRaw(px, 19, 10, 26, 1, 30, 35, 42);
      rectRaw(px, 29, 3, 6, 4, 88, 98, 110);
    })
  );

  // 1B. chainLinkRaw (32x52, skipVertEdges=true): forged stud-link anchor chain
  const chainLinkRaw = addRawOutline(
    bakeRawSprite(32, 52, (px) => {
      // Upper face-on heavy oval stud link (y=0..30)
      for (let y = 0; y < 30; y++) {
        const dy = (y - 14.5) / 14.5;
        for (let x = 3; x < 29; x++) {
          const dx = (x - 15.5) / 11.5;
          const rOuter = dx * dx + dy * dy;
          const rInner = ((x - 15.5) / 5.4) ** 2 + ((y - 14.5) / 8.8) ** 2;
          if (rOuter <= 1.0 && rInner >= 1.0) {
            const hi = x < 11 || (y < 6 && dx < 0.25);
            const sh = x > 22 || y > 24;
            const pit = hash2d(x, y, 137);
            let r = hi ? 132 : sh ? 40 : 78;
            let g = hi ? 142 : sh ? 46 : 86;
            let b = hi ? 154 : sh ? 54 : 98;
            if (pit > 0.80) { r = Math.min(182, r + 32); g -= 8; b -= 16; }
            else if (pit < 0.14) { r -= 14; g -= 14; b -= 14; }
            px(x, y, r, g, b);
          }
        }
      }
      // Forged center stud cross-bar bracing the oval link (y=13..16)
      rectRaw(px, 9, 13, 14, 4, 54, 62, 72);
      rectRaw(px, 10, 13, 12, 1, 124, 134, 146);
      rectRaw(px, 10, 16, 12, 1, 28, 33, 40);
      // Lower edge-on cylindrical forged bar (y=22..51)
      for (let y = 22; y < 52; y++) {
        const grit = (y % 7) === 0 ? -12 : 0;
        const rust = hash2d(16, y, 149) > 0.78;
        px(11, y, 26, 31, 38);
        px(12, y, (rust ? 116 : 92) + grit, (rust ? 78 : 102) + grit, (rust ? 58 : 114) + grit);
        px(13, y, 136 + grit, 146 + grit, 158 + grit);
        px(14, y, 148 + grit, 158 + grit, 170 + grit);
        px(15, y, 102 + grit, 112 + grit, 124 + grit);
        px(16, y, 74 + grit, 82 + grit, 92 + grit);
        px(17, y, 52 + grit, 58 + grit, 66 + grit);
        px(18, y, 34, 39, 46);
        px(19, y, 22, 26, 32);
      }
      // Center forged weld collar ring
      rectRaw(px, 10, 34, 11, 5, 42, 48, 56);
      rectRaw(px, 11, 35, 9, 2, 118, 128, 140);
    }),
    10,
    13,
    17,
    true
  );

  // 2A. conduitBaseRaw (64x56): heavy coolant manifold cabinet with brass valve wheel, sight glass, dial & louvers
  const conduitBaseRaw = addRawOutline(
    bakeRawSprite(64, 56, (px) => {
      // Stepped hazard base plinth (y=49..54)
      rectRaw(px, 2, 49, 60, 6, 20, 24, 30);
      hazardRaw(px, 4, 51, 56, 3);
      rectRaw(px, 3, 48, 58, 2, 90, 100, 112);
      // Main chamfered gunmetal cabinet (x=4..59, y=5..48)
      rectRaw(px, 4, 6, 56, 42, 34, 40, 48);
      rectRaw(px, 5, 7, 52, 40, 66, 75, 87);
      rectRaw(px, 5, 6, 54, 2, 126, 136, 148);
      rectRaw(px, 5, 7, 2, 39, 102, 112, 124);
      rectRaw(px, 57, 7, 2, 40, 30, 35, 43);
      // Upper pipe collar sockets matching overhead conduitSegRaw pipes + flex cable
      for (const [sx, sw] of [
        [7, 13],
        [22, 11],
        [36, 9],
        [48, 7],
      ]) {
        rectRaw(px, sx, 2, sw, 5, 46, 54, 64);
        rectRaw(px, sx + 1, 2, sw - 2, 2, 128, 138, 150);
      }
      // Subtle weathering & plate seams
      rectRaw(px, 40, 8, 1, 38, 32, 38, 46);
      for (let y = 8; y < 46; y++) {
        for (let x = 6; x < 56; x++) {
          if (hash2d(x, y, 223) > 0.88) px(x, y, 86, 52, 38);
        }
      }
      // Left recessed louver bay (x=9..37, y=22..44)
      rectRaw(px, 9, 22, 28, 22, 24, 29, 36);
      rectRaw(px, 10, 23, 26, 20, 16, 20, 26);
      for (let ly = 25; ly <= 41; ly += 3) {
        rectRaw(px, 11, ly, 24, 2, 54, 62, 74);
        rectRaw(px, 11, ly, 24, 1, 88, 98, 110);
      }
      // Emissive diagnostic LED bar + power readouts above louvers
      rectRaw(px, 10, 11, 26, 8, 22, 27, 33);
      rectRaw(px, 12, 13, 14, 3, 224, 42, 44, 245);
      rectRaw(px, 14, 14, 10, 1, 255, 164, 148, 255);
      rectRaw(px, 29, 13, 4, 3, 56, 212, 236, 230);
      // Right coolant sight-glass column (x=42..46, y=24..43)
      rectRaw(px, 42, 24, 5, 19, 18, 22, 28);
      rectRaw(px, 43, 27, 3, 14, 38, 178, 210, 215);
      rectRaw(px, 44, 29, 1, 10, 168, 244, 255, 250);
      // Glass pressure dial gauge + brass valve handwheel
      discRaw(px, 52, 16, 4.5, 4.5, 22, 26, 32);
      discRaw(px, 52, 16, 3.2, 3.2, 164, 178, 190);
      px(52, 16, 24, 28, 34);
      px(53, 14, 212, 42, 44, 255, 210);
      // Tarnished brass valve handwheel (center (52, 34))
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const d = Math.hypot(dx, dy);
          if ((d >= 3.2 && d <= 5.2) || (Math.abs(dx) <= 1 && d <= 4.5) || (Math.abs(dy) <= 1 && d <= 4.5)) {
            const hi = dx < 0 || dy < 0;
            px(52 + dx, 34 + dy, hi ? 186 : 122, hi ? 140 : 86, hi ? 62 : 34);
          }
        }
      }
      discRaw(px, 52, 34, 1.4, 1.4, 220, 182, 96);
      // Corner rivets
      for (const bx of [7, 55]) {
        rectRaw(px, bx, 9, 2, 2, 138, 148, 160);
        rectRaw(px, bx, 44, 2, 2, 138, 148, 160);
      }
    })
  );

  // 2B. conduitSegRaw (64x64, skipVertEdges=true): asymmetric steel/copper/return pipes + ribbed flex cable + bolted flange
  const conduitSegRaw = addRawOutline(
    bakeRawSprite(64, 64, (px) => {
      // Pipe 1 (left thick insulated trunk x=8..19)
      for (let y = 0; y < 64; y++) {
        const rust = hash2d(9, y, 163) > 0.84 ? -16 : 0;
        const seam = y % 28 === 0 ? -24 : 0;
        px(8, y, 24, 29, 36);
        px(9, y, 56 + rust + seam, 64 + rust + seam, 76 + rust + seam);
        px(10, y, 102 + rust + seam, 112 + rust + seam, 124 + rust + seam);
        px(11, y, 140 + seam, 150 + seam, 164 + seam);
        px(12, y, 154 + seam, 164 + seam, 178 + seam);
        px(13, y, 114 + seam, 124 + seam, 136 + seam);
        px(14, y, 88 + rust + seam, 96 + rust + seam, 108 + rust + seam);
        px(15, y, 66 + rust + seam, 74 + rust + seam, 84 + rust + seam);
        px(16, y, 48 + rust + seam, 54 + rust + seam, 62 + rust + seam);
        px(17, y, 32, 37, 44);
        px(18, y, 22, 26, 32);
      }
      // Pipe 2 (center oxidized copper/bronze refrigerant line x=23..32)
      for (let y = 0; y < 64; y++) {
        const patina = hash2d(24, y, 179) > 0.82;
        px(23, y, 36, 28, 22);
        px(24, y, patina ? 74 : 112, patina ? 116 : 74, patina ? 102 : 48);
        px(25, y, 164, 112, 68);
        px(26, y, 194, 138, 86);
        px(27, y, 148, 98, 60);
        px(28, y, 112, 74, 46);
        px(29, y, patina ? 66 : 82, patina ? 102 : 52, patina ? 92 : 34);
        px(30, y, 48, 34, 24);
        px(31, y, 28, 20, 16);
      }
      // Pipe 3 (right dark steel return pipe x=37..45)
      for (let y = 0; y < 64; y++) {
        const grit = hash2d(38, y, 191) > 0.80 ? -10 : 0;
        px(37, y, 22, 26, 32);
        px(38, y, 68 + grit, 76 + grit, 88 + grit);
        px(39, y, 118 + grit, 128 + grit, 142 + grit);
        px(40, y, 94 + grit, 104 + grit, 116 + grit);
        px(41, y, 68 + grit, 76 + grit, 86 + grit);
        px(42, y, 46 + grit, 52 + grit, 60 + grit);
        px(43, y, 28, 32, 38);
      }
      // Ribbed black power flex conduit (x=49..54)
      for (let y = 0; y < 64; y++) {
        const rib = y % 4 < 2;
        px(49, y, 16, 19, 24);
        px(50, y, rib ? 44 : 28, rib ? 50 : 32, rib ? 58 : 38);
        px(51, y, rib ? 68 : 42, rib ? 76 : 48, rib ? 86 : 54);
        px(52, y, rib ? 52 : 34, rib ? 58 : 38, rib ? 66 : 44);
        px(53, y, 20, 24, 30);
      }
      // Heavy bolted steel cross-clamp collar across y=24..34
      rectRaw(px, 5, 24, 52, 10, 22, 27, 34);
      rectRaw(px, 6, 25, 50, 8, 68, 78, 90);
      rectRaw(px, 6, 24, 50, 1, 134, 144, 158);
      rectRaw(px, 6, 33, 50, 1, 24, 28, 34);
      for (const bx of [8, 20, 34, 46, 53]) {
        rectRaw(px, bx, 27, 3, 4, 28, 33, 40);
        rectRaw(px, bx, 27, 2, 3, 148, 158, 170);
      }
      // Micro flow-status LED on collar
      rectRaw(px, 26, 28, 4, 2, 214, 46, 44, 235);
    }),
    10,
    13,
    17,
    true
  );

  // 3. pylonOffRaw & pylonOnRaw (60x128): armored plinth, X-braced lattice mast, microwave dish, insulator arms & crimson Fresnel cage
  const buildRawPylon = (lit: boolean): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(60, 128, (px) => {
        // Heavy stepped concrete & steel base plinth (y=106..126)
        rectRaw(px, 6, 118, 48, 9, 44, 50, 58);
        rectRaw(px, 7, 118, 46, 1, 98, 108, 120);
        hazardRaw(px, 9, 120, 42, 4);
        rectRaw(px, 12, 106, 36, 12, 60, 68, 78);
        rectRaw(px, 13, 106, 34, 2, 118, 128, 142);
        rectRaw(px, 45, 107, 3, 11, 32, 37, 44);
        // Junction box on plinth + pilot LED
        rectRaw(px, 21, 109, 18, 8, 32, 38, 46);
        rectRaw(px, 23, 111, 3, 2, lit ? 228 : 90, lit ? 44 : 26, lit ? 44 : 26, lit ? 240 : 40);
        rectRaw(px, 31, 111, 5, 4, 54, 62, 72);

        // Central coaxial trunk & ladder spine (y=22..106)
        for (let y = 22; y <= 106; y++) {
          px(28, y, 30, 36, 44);
          px(29, y, 76, 86, 98);
          px(30, y, 96, 106, 118);
          px(31, y, 54, 62, 72);
        }

        // Tapered riveted steel X-brace lattice tower (y=22..106)
        for (let y = 22; y <= 106; y++) {
          const tNorm = (y - 22) / 84;
          const halfW = Math.round(4.0 + tNorm * 7.5);
          const lx = 29 - halfW;
          const rx = 30 + halfW;
          rectRaw(px, lx, y, 3, 1, 44, 52, 62);
          px(lx + 1, y, 122, 132, 144);
          rectRaw(px, rx - 2, y, 3, 1, 72, 80, 92);
          px(rx, y, 28, 33, 40);
          const step = (y - 22) % 10;
          if (step === 0) {
            rectRaw(px, lx + 1, y, rx - lx - 1, 2, 68, 78, 90);
            rectRaw(px, lx + 1, y, rx - lx - 1, 1, 114, 124, 136);
          } else {
            const span = Math.max(1, rx - lx - 4);
            const diag = Math.round((step / 10) * span);
            px(lx + 2 + diag, y, 88, 98, 110);
            px(lx + 3 + diag, y, 64, 72, 84);
            px(rx - 2 - diag, y, 52, 60, 70);
            px(rx - 3 - diag, y, 38, 44, 54);
          }
        }

        // Mid-mast directional sensor dish & cable clamp (y=58..66)
        rectRaw(px, 16, 60, 28, 3, 48, 56, 66);
        rectRaw(px, 17, 60, 26, 1, 112, 122, 136);
        discRaw(px, 14, 61, 4.5, 6.0, 58, 66, 78);
        discRaw(px, 13, 61, 3.0, 4.2, 24, 30, 38);
        px(13, 61, lit ? 210 : 72, lit ? 52 : 28, lit ? 52 : 28, 255, lit ? 190 : 0);

        // Dual upper insulator cross-arms + vertical dipole spikes (y=34..38)
        rectRaw(px, 9, 35, 42, 4, 44, 52, 62);
        rectRaw(px, 10, 35, 40, 1, 118, 128, 140);
        for (const ix of [10, 14, 45, 49]) {
          rectRaw(px, ix, 30, 2, 6, 86, 98, 112);
          px(ix, 31, 142, 152, 166);
        }
        // Cross-arm warning wing-tip LEDs
        px(10, 29, lit ? 242 : 76, lit ? 48 : 26, lit ? 48 : 26, 255, lit ? 240 : 0);
        px(49, 29, lit ? 242 : 76, lit ? 48 : 26, lit ? 48 : 26, 255, lit ? 240 : 0);

        // Beacon cradle, dual lightning prongs & armored glass Fresnel lens (y=5..22)
        rectRaw(px, 21, 19, 18, 4, 36, 42, 50);
        rectRaw(px, 22, 19, 16, 1, 118, 128, 140);
        // Side lightning prongs
        for (let y = 3; y <= 19; y++) {
          px(21, y, 88, 98, 110);
          px(38, y, 64, 74, 86);
        }
        // Fresnel glass cylinder & protective top cap
        rectRaw(px, 23, 6, 14, 3, 46, 54, 64);
        rectRaw(px, 24, 6, 12, 1, 126, 136, 148);
        rectRaw(px, 24, 9, 12, 10, lit ? 204 : 68, lit ? 34 : 22, lit ? 36 : 24, lit ? 235 : 42);
        // Fresnel cage ribs
        rectRaw(px, 23, 12, 14, 1, 40, 46, 54);
        rectRaw(px, 23, 16, 14, 1, 40, 46, 54);
        if (lit) {
          rectRaw(px, 26, 10, 8, 7, 244, 72, 62, 255);
          rectRaw(px, 28, 11, 4, 4, 255, 224, 212, 255);
          // Optical cross flare rays & halo pixels around beacon
          for (let dy = -6; dy <= 6; dy++) {
            for (let dx = -9; dx <= 9; dx++) {
              const dist = Math.hypot(dx, dy * 1.15);
              if (dist > 4.2 && dist <= 8.5 && (((dx + dy) & 1) === 0 || Math.abs(dy) <= 1)) {
                px(30 + dx, 13 + dy, 228, 48, 48, 255, 225);
              }
            }
          }
        } else {
          // Subtle glass glint & dark residual ember when off
          rectRaw(px, 26, 10, 2, 5, 132, 62, 64, 35);
          rectRaw(px, 29, 13, 2, 2, 116, 26, 26, 55);
        }
      })
    );
  const pylonOffRaw = buildRawPylon(false);
  const pylonOnRaw = buildRawPylon(true);

  // 3B. floorConduitRaw (56x32): sloped armored cable bridge, bolted arch clamps & grated optical strip
  const floorConduitRaw = addRawOutline(
    bakeRawSprite(56, 32, (px) => {
      // Contact shadow & outer sloped steel apron
      rectRaw(px, 2, 23, 52, 8, 22, 26, 32);
      rectRaw(px, 4, 18, 48, 8, 44, 51, 61);
      rectRaw(px, 5, 18, 46, 1, 102, 112, 126);
      hazardRaw(px, 6, 25, 44, 3);
      // Four heavy bolted retaining arches over recessed power trunk
      for (const rx of [8, 19, 30, 41]) {
        rectRaw(px, rx, 13, 6, 14, 58, 66, 78);
        rectRaw(px, rx + 1, 13, 4, 2, 126, 138, 152);
        rectRaw(px, rx + 5, 14, 1, 12, 28, 33, 40);
        rectRaw(px, rx + 2, 15, 2, 2, 152, 162, 174);
        rectRaw(px, rx + 2, 23, 2, 2, 152, 162, 174);
      }
      // Glowing recessed optical power channel with grated ribs
      rectRaw(px, 6, 19, 44, 5, 228, 54, 38, 245);
      rectRaw(px, 9, 20, 38, 2, 255, 196, 134, 255);
      for (let gx = 10; gx < 46; gx += 4) {
        rectRaw(px, gx, 19, 1, 5, 36, 40, 48, 0);
      }
    })
  );

  // 3C. megaVentRaw (64x112): cryogenic cold-storage exhaust chiller stack with fan blades, frosted copper coils & cryo-mist
  const megaVentRaw = addRawOutline(
    bakeRawSprite(64, 112, (px) => {
      // Frosted bolted base plinth (y=98..110)
      rectRaw(px, 4, 98, 56, 12, 34, 40, 50);
      rectRaw(px, 5, 98, 54, 2, 98, 110, 124);
      rectRaw(px, 6, 108, 52, 2, 18, 22, 28);
      // Main tall armored chiller stack chassis (x=8..55, y=6..98)
      rectRaw(px, 8, 6, 48, 92, 48, 56, 68);
      rectRaw(px, 8, 6, 4, 92, 86, 98, 114);
      rectRaw(px, 52, 6, 4, 92, 24, 29, 36);
      rectRaw(px, 8, 6, 48, 4, 108, 122, 138);
      // Exterior vertical cooling fins on left flank (x=5..8, y=18..90)
      for (let fy = 18; fy <= 88; fy += 4) {
        rectRaw(px, 5, fy, 4, 2, 68, 78, 92);
        rectRaw(px, 5, fy, 2, 1, 124, 138, 152);
      }
      // Exterior frosted copper refrigerant loop coil on right flank (x=54..58, y=24..86)
      for (let y = 24; y <= 86; y++) {
        const frost = hash2d(57, y, 251) > 0.62;
        px(56, y, frost ? 168 : 138, frost ? 204 : 88, frost ? 220 : 54);
        px(57, y, frost ? 196 : 164, frost ? 228 : 108, frost ? 242 : 68);
      }
      for (const cy of [28, 52, 78]) {
        rectRaw(px, 53, cy, 6, 3, 66, 74, 86);
      }
      // Top telemetry bezel + backlit cyan LED strip & amber thermal dot
      rectRaw(px, 16, 12, 32, 6, 20, 25, 31);
      rectRaw(px, 19, 14, 18, 2, 56, 212, 238, 240);
      rectRaw(px, 41, 14, 3, 2, 244, 156, 44, 225);

      // Upper circular recessed intake fan drum (center (32, 38), r=14)
      discRaw(px, 32, 38, 15, 15, 28, 34, 42);
      discRaw(px, 32, 38, 13, 13, 12, 16, 22);
      // Faint icy-blue cryo backlight inside rotor cavity
      discRaw(px, 32, 38, 10, 10, 26, 62, 82, 85);
      // Angled fan blades
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + 0.35;
        const bx = 32 + Math.cos(ang) * 11;
        const by = 38 + Math.sin(ang) * 11;
        segRaw(px, 32, 38, bx, by, 2.2, 1.3, (tx, ty) => {
          px(tx, ty, 78, 92, 108);
        });
      }
      discRaw(px, 32, 38, 3.6, 3.6, 84, 96, 110);
      discRaw(px, 32, 38, 2.0, 2.0, 128, 140, 154);
      // Wire safety grille over fan
      for (let gx = 20; gx <= 44; gx += 6) {
        rectRaw(px, gx, 26, 1, 24, 52, 60, 72);
      }
      rectRaw(px, 19, 38, 26, 1, 52, 60, 72);

      // Lower deep louvered cryogenic exhaust bay (x=13..50, y=58..94)
      rectRaw(px, 13, 58, 38, 36, 12, 16, 22);
      for (let ly = 61; ly <= 89; ly += 5) {
        rectRaw(px, 15, ly, 34, 2, 74, 88, 104);
        rectRaw(px, 15, ly + 2, 34, 1, 28, 36, 48);
        // Frost rime buildup on louver lips
        for (let fx = 15; fx < 49; fx++) {
          if (hash2d(fx, ly, 263) > 0.56) {
            px(fx, ly, 168, 208, 228, 255, 85);
          }
        }
      }
      // Rime frost crust & cold vapor drift along bottom spill
      rectRaw(px, 13, 91, 38, 4, 154, 198, 220, 115);
      for (let fx = 14; fx < 50; fx += 2) {
        if (hash2d(fx, 95, 269) > 0.45) {
          px(fx, 96 + (fx % 3), 132, 182, 206, 255, 95);
        }
      }
    })
  );

  // 3D. cardMonumentRaw (64x96): towering oxidized steel & bronze Vessel Relic Stele (per-pixel depth-tested)
  const cardMonumentRaw = addRawOutline(
    bakeRawSprite(64, 96, (px) => {
      // Stepped basalt & tarnished-bronze altar plinth (y=80..94)
      rectRaw(px, 4, 87, 56, 8, 30, 34, 42);
      rectRaw(px, 5, 87, 54, 1, 92, 100, 114);
      rectRaw(px, 8, 80, 48, 7, 46, 52, 62);
      rectRaw(px, 9, 80, 46, 1, 116, 126, 140);
      // Optical power cables feeding into plinth conduits
      rectRaw(px, 13, 83, 6, 3, 44, 196, 232, 195);
      rectRaw(px, 45, 83, 6, 3, 44, 196, 232, 195);

      // Stepped crown apex crest (y=3..9)
      rectRaw(px, 15, 6, 34, 4, 54, 60, 70);
      rectRaw(px, 21, 3, 22, 3, 72, 78, 90);
      rectRaw(px, 22, 3, 20, 1, 132, 140, 154);

      // Outer oxidized steel monolith slab (x=10..53, y=9..80)
      rectRaw(px, 10, 9, 44, 71, 56, 62, 72);
      rectRaw(px, 10, 9, 44, 2, 104, 112, 126);
      rectRaw(px, 10, 9, 2, 71, 94, 102, 114);
      rectRaw(px, 51, 9, 3, 71, 30, 34, 42);
      // Rust oxidation streaks & panel seams
      for (let y = 12; y < 78; y++) {
        for (let x = 12; x < 52; x++) {
          if (hash2d(x, y, 281) > 0.87) px(x, y, 98, 56, 40);
        }
      }
      // Tarnished-bronze corner clamps & rivets
      for (const cy of [10, 72]) {
        rectRaw(px, 10, cy, 8, 6, 128, 92, 52);
        rectRaw(px, 46, cy, 8, 6, 98, 68, 38);
        rectRaw(px, 12, cy + 2, 2, 2, 192, 152, 88);
        rectRaw(px, 50, cy + 2, 2, 2, 168, 126, 68);
      }

      // Deep dark-glass recessed Card-Vessel bay (x=16..47, y=15..68)
      rectRaw(px, 16, 15, 32, 53, 12, 16, 22);
      rectRaw(px, 17, 16, 30, 1, 38, 46, 58);
      rectRaw(px, 17, 16, 1, 51, 34, 42, 52);
      // Vessel header & cross-beam divider
      rectRaw(px, 16, 42, 32, 4, 50, 56, 66);
      rectRaw(px, 16, 42, 32, 1, 96, 106, 120);
      rectRaw(px, 31, 16, 2, 26, 48, 54, 64);

      // Glowing Scale & Thread cyan-gold sigil inside upper card window
      rectRaw(px, 21, 23, 3, 10, 56, 218, 246, 245);
      rectRaw(px, 40, 23, 3, 10, 56, 218, 246, 245);
      rectRaw(px, 21, 31, 22, 3, 56, 218, 246, 245);
      rectRaw(px, 30, 20, 4, 4, 244, 206, 118, 250);
      // Lower illuminated inscription telemetry glyphs
      rectRaw(px, 20, 51, 24, 3, 46, 188, 224, 235);
      rectRaw(px, 23, 57, 18, 2, 36, 154, 192, 210);
      rectRaw(px, 26, 62, 12, 2, 244, 202, 112, 220);
    })
  );

  // 3E. obsBoothRaw (64x58): armored brutalist observation booth with glass mullions, glowing phosphor CRTs & roof beacon
  const obsBoothRaw = addRawOutline(
    bakeRawSprite(64, 58, (px) => {
      // Roof sensor antenna & floodlight mounts (y=2..9)
      rectRaw(px, 12, 3, 2, 6, 88, 98, 112);
      rectRaw(px, 48, 4, 5, 5, 42, 48, 56);
      rectRaw(px, 49, 5, 3, 2, 224, 48, 44, 215);
      // Heavy cantilevered ribbed steel roof canopy (x=2..61, y=8..14)
      rectRaw(px, 2, 8, 60, 6, 62, 68, 78);
      rectRaw(px, 3, 8, 58, 2, 118, 126, 138);
      rectRaw(px, 3, 13, 58, 2, 22, 26, 32);
      for (let gx = 8; gx < 56; gx += 8) {
        rectRaw(px, gx, 9, 2, 4, 42, 48, 56);
      }
      // Concrete foundation curb + hazard bumper (y=50..56)
      rectRaw(px, 2, 50, 60, 7, 30, 34, 40);
      hazardRaw(px, 5, 52, 54, 3);
      // Main concrete & steel bunker shell (x=5..58, y=14..50)
      rectRaw(px, 5, 14, 54, 36, 48, 54, 62);
      rectRaw(px, 5, 14, 2, 36, 78, 86, 98);
      rectRaw(px, 56, 14, 3, 36, 26, 30, 38);
      // Recessed armored observation bay window (x=9..54, y=18..36)
      rectRaw(px, 9, 18, 46, 18, 10, 14, 20);
      rectRaw(px, 9, 17, 46, 1, 86, 94, 108);
      // Dual glowing emerald phosphor CRT workstations & trace inside bay
      rectRaw(px, 13, 27, 10, 7, 22, 48, 44);
      rectRaw(px, 14, 28, 8, 5, 42, 198, 146, 225);
      rectRaw(px, 15, 29, 6, 1, 142, 250, 204, 255);
      rectRaw(px, 30, 28, 9, 6, 22, 48, 44);
      rectRaw(px, 31, 29, 7, 4, 34, 168, 126, 210);
      rectRaw(px, 43, 30, 7, 4, 26, 34, 42);
      px(45, 31, 228, 146, 44, 255, 215);
      // Diagonal specular glass reflection glints + triple vertical steel mullions
      for (let i = 0; i < 6; i++) {
        px(12 + i, 24 - i, 44, 60, 76);
        px(28 + i, 24 - i, 44, 60, 76);
        px(46 + i, 24 - i, 44, 60, 76);
      }
      rectRaw(px, 24, 18, 3, 18, 54, 60, 70);
      rectRaw(px, 40, 18, 3, 18, 54, 60, 70);
      // Crimson REC tally LED at upper right window corner
      rectRaw(px, 53, 15, 3, 2, 236, 44, 48, 255);
      // Lower louvered HVAC intake & riveted service hatch
      rectRaw(px, 10, 40, 18, 8, 26, 31, 38);
      for (let ly = 41; ly <= 46; ly += 2) {
        rectRaw(px, 11, ly, 16, 1, 56, 64, 74);
      }
      rectRaw(px, 34, 39, 19, 10, 38, 43, 51);
      rectRaw(px, 35, 40, 17, 1, 78, 86, 98);
      rectRaw(px, 37, 43, 3, 2, 118, 128, 142);
    })
  );

  // 3F. mysteryBoxRaw (56x40 closed), mysteryBoxOpenRaw (56x46 open), mysteryBoxBeamRaw (28x96)
  const mysteryBoxRaw = addRawOutline(
    bakeRawSprite(56, 40, (px) => {
      // Base shadow plinth
      rectRaw(px, 2, 34, 52, 5, 20, 24, 30);
      rectRaw(px, 3, 33, 50, 2, 72, 80, 92);
      // Main industrial gunmetal olive chest body
      rectRaw(px, 4, 14, 48, 20, 40, 48, 42);
      rectRaw(px, 6, 15, 44, 18, 56, 66, 56);
      rectRaw(px, 48, 15, 4, 18, 26, 32, 30);
      // Heavy bronze corner brackets & vertical brace straps
      for (const bx of [5, 46]) {
        rectRaw(px, bx, 8, 5, 26, 134, 96, 48);
        rectRaw(px, bx + 1, 9, 3, 24, 178, 136, 72);
        rectRaw(px, bx + 1, 10, 1, 2, 236, 202, 130);
        rectRaw(px, bx + 1, 30, 1, 2, 236, 202, 130);
      }
      // Upper beveled chest lid
      rectRaw(px, 3, 7, 50, 7, 46, 54, 50);
      rectRaw(px, 4, 6, 48, 2, 104, 116, 110);
      // Glowing electric-cyan lid seal seam
      rectRaw(px, 6, 13, 44, 2, 42, 196, 244, 235);
      rectRaw(px, 10, 13, 36, 1, 180, 246, 255, 255);
      // Twin reinforced steel clasp latches
      for (const lx of [15, 38]) {
        rectRaw(px, lx, 11, 3, 8, 30, 36, 44);
        rectRaw(px, lx + 1, 12, 1, 6, 150, 164, 178);
      }
      // Crisp glowing golden-amber '?' glyph on front panel
      rectRaw(px, 24, 18, 8, 2, 250, 194, 62, 245);
      rectRaw(px, 30, 20, 2, 3, 250, 194, 62, 245);
      rectRaw(px, 27, 22, 4, 2, 255, 220, 110, 255);
      rectRaw(px, 26, 24, 2, 3, 250, 194, 62, 245);
      rectRaw(px, 26, 29, 2, 2, 255, 232, 130, 255);
    })
  );

  const mysteryBoxOpenRaw = addRawOutline(
    bakeRawSprite(56, 46, (px) => {
      // Base plinth & lower chest body (shifted down 6px to leave room for open lid)
      rectRaw(px, 2, 40, 52, 5, 20, 24, 30);
      rectRaw(px, 3, 39, 50, 2, 72, 80, 92);
      rectRaw(px, 4, 20, 48, 20, 40, 48, 42);
      rectRaw(px, 6, 21, 44, 18, 56, 66, 56);
      for (const bx of [5, 46]) {
        rectRaw(px, bx, 18, 5, 22, 134, 96, 48);
        rectRaw(px, bx + 1, 19, 3, 20, 178, 136, 72);
      }
      // Hinged-open lid tilted back at top
      rectRaw(px, 5, 4, 46, 9, 36, 44, 40);
      rectRaw(px, 7, 5, 42, 6, 54, 64, 58);
      rectRaw(px, 6, 12, 44, 2, 134, 96, 48);
      // Bright glowing interior cavity
      rectRaw(px, 8, 14, 40, 7, 56, 189, 248, 235);
      rectRaw(px, 11, 15, 34, 5, 186, 230, 253, 255);
      rectRaw(px, 15, 16, 26, 3, 255, 255, 255, 255);
      // Front '?' glyph
      rectRaw(px, 24, 24, 8, 2, 250, 194, 62, 250);
      rectRaw(px, 30, 26, 2, 3, 250, 194, 62, 250);
      rectRaw(px, 27, 28, 4, 2, 255, 220, 110, 255);
      rectRaw(px, 26, 30, 2, 3, 250, 194, 62, 250);
      rectRaw(px, 26, 35, 2, 2, 255, 232, 130, 255);
    })
  );

  const mysteryBoxBeamRaw = bakeRawSprite(28, 96, (px) => {
    for (let y = 0; y < 96; y++) {
      const fade = Math.max(0.18, 1 - y / 98);
      const aOuter = Math.round(95 * fade);
      const aMid = Math.round(165 * fade);
      const aCore = Math.round(235 * fade);
      rectRaw(px, 4, y, 20, 1, 90, 210, 255, aOuter);
      rectRaw(px, 8, y, 12, 1, 180, 240, 255, aMid);
      rectRaw(px, 11, y, 6, 1, 255, 255, 255, aCore);
    }
  });

  // 3G. NACHT POWER-UP DROPS (32x32 glowing floating icons)
  const dropMaxAmmoRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Tactical emerald/gold ammo crate + upright brass rounds
      rectRaw(px, 5, 11, 22, 16, 20, 83, 45, 220);
      rectRaw(px, 6, 12, 20, 14, 34, 197, 94, 240);
      rectRaw(px, 8, 15, 16, 8, 16, 60, 34, 210);
      for (const bx of [10, 15, 20]) {
        rectRaw(px, bx, 6, 2, 5, 250, 204, 21, 250);
        rectRaw(px, bx, 4, 2, 2, 254, 240, 138, 255);
        rectRaw(px, bx, 16, 2, 6, 250, 204, 21, 250);
      }
      rectRaw(px, 6, 12, 20, 2, 134, 239, 172, 255);
      rectRaw(px, 6, 24, 20, 2, 134, 239, 172, 255);
    })
  );

  const dropInstaKillRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Crimson/bone cyber skull
      rectRaw(px, 8, 5, 16, 13, 241, 245, 249, 235);
      rectRaw(px, 6, 8, 20, 8, 226, 232, 240, 235);
      rectRaw(px, 10, 18, 12, 8, 203, 213, 225, 230);
      rectRaw(px, 9, 10, 5, 4, 15, 23, 42, 240);
      rectRaw(px, 18, 10, 5, 4, 15, 23, 42, 240);
      rectRaw(px, 10, 11, 3, 2, 239, 68, 68, 255);
      rectRaw(px, 19, 11, 3, 2, 239, 68, 68, 255);
      rectRaw(px, 15, 15, 2, 3, 30, 41, 59, 230);
      for (const tx of [11, 15, 19]) {
        rectRaw(px, tx, 21, 2, 4, 254, 226, 226, 250);
      }
      rectRaw(px, 8, 4, 16, 1, 248, 113, 113, 250);
    })
  );

  const dropDoublePointsRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Radiant golden 2X emblem
      rectRaw(px, 4, 6, 24, 20, 180, 83, 9, 235);
      rectRaw(px, 6, 8, 20, 16, 30, 22, 10, 210);
      rectRaw(px, 4, 6, 24, 2, 250, 204, 21, 255);
      rectRaw(px, 4, 24, 24, 2, 250, 204, 21, 255);
      rectRaw(px, 4, 8, 2, 16, 250, 204, 21, 255);
      rectRaw(px, 26, 8, 2, 16, 250, 204, 21, 255);
      // '2' glyph
      rectRaw(px, 8, 11, 6, 2, 254, 240, 138, 255);
      rectRaw(px, 12, 13, 2, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 15, 6, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 17, 2, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 19, 6, 2, 254, 240, 138, 255);
      // 'X' glyph
      rectRaw(px, 17, 11, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 22, 11, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 13, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 15, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 17, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 17, 19, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 22, 19, 2, 2, 254, 249, 195, 255);
    })
  );

  const dropNukeRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Bright amber/white thermonuclear warhead core
      rectRaw(px, 11, 4, 10, 4, 255, 251, 235, 255);
      rectRaw(px, 9, 8, 14, 12, 245, 158, 11, 250);
      rectRaw(px, 11, 10, 10, 8, 254, 240, 138, 255);
      rectRaw(px, 13, 12, 6, 4, 255, 255, 255, 255);
      rectRaw(px, 10, 20, 12, 4, 180, 83, 9, 235);
      rectRaw(px, 7, 23, 5, 5, 251, 191, 36, 245);
      rectRaw(px, 20, 23, 5, 5, 251, 191, 36, 245);
      rectRaw(px, 14, 24, 4, 5, 251, 191, 36, 245);
    })
  );

  const dropCarpenterRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Cyan/gold crossed hammer & wrench emblem
      rectRaw(px, 6, 7, 12, 5, 250, 204, 21, 250);
      rectRaw(px, 11, 12, 3, 15, 217, 119, 6, 235);
      rectRaw(px, 15, 19, 12, 3, 56, 189, 248, 245);
      rectRaw(px, 21, 9, 4, 16, 56, 189, 248, 245);
      rectRaw(px, 19, 6, 8, 4, 186, 230, 253, 255);
      rectRaw(px, 21, 7, 4, 2, 12, 74, 110, 240);
      rectRaw(px, 8, 8, 8, 2, 254, 249, 195, 255);
    })
  );

  // 3H. NACHT CYBER-PERK KIOSKS (44x68), OVERCLOCK FORGE / PACK-A-PUNCH (52x56), BUNKER RADIO (32x26)
  const buildPerkKiosk = (
    topR: number,
    topG: number,
    topB: number,
    hiR: number,
    hiG: number,
    hiB: number,
    iconDraw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void) => void
  ): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(44, 68, (px) => {
        // Beveled header crown & heavy industrial steel chassis
        rectRaw(px, 8, 2, 28, 4, 38, 46, 58, 0);
        rectRaw(px, 6, 5, 32, 57, 26, 34, 44, 0);
        rectRaw(px, 8, 7, 28, 53, 44, 54, 68, 0);
        // Heavy base plinth
        rectRaw(px, 4, 61, 36, 5, 18, 24, 32, 0);
        rectRaw(px, 5, 60, 34, 2, 64, 76, 92, 0);
        // Corner rivets
        for (const rx of [7, 35]) {
          for (const ry of [8, 18, 42, 58]) {
            rectRaw(px, rx, ry, 2, 2, 118, 132, 150, 20);
          }
        }
        // Illuminated neon marquee header
        rectRaw(px, 9, 7, 26, 9, topR, topG, topB, 225);
        rectRaw(px, 11, 9, 22, 5, hiR, hiG, hiB, 255);
        rectRaw(px, 14, 11, 16, 1, 255, 255, 255, 255);
        // Recessed glass emblem chamber
        rectRaw(px, 9, 19, 26, 24, 10, 16, 24, 55);
        rectRaw(px, 9, 18, 26, 1, hiR, hiG, hiB, 195);
        rectRaw(px, 9, 43, 26, 1, topR, topG, topB, 175);
        iconDraw(px);
        // Cybernetic dispenser bay with glowing canister inside
        rectRaw(px, 11, 47, 22, 11, 12, 16, 22, 0);
        rectRaw(px, 12, 48, 20, 2, 34, 42, 54, 0);
        rectRaw(px, 17, 50, 10, 7, topR, topG, topB, 210);
        rectRaw(px, 19, 51, 6, 5, hiR, hiG, hiB, 250);
        // Side vertical neon power conduits
        rectRaw(px, 7, 19, 1, 39, topR, topG, topB, 220);
        rectRaw(px, 36, 19, 1, 39, topR, topG, topB, 220);
      })
    );

  const perkVitalRaw = buildPerkKiosk(220, 38, 38, 254, 154, 154, (px) => {
    // Bold medical cross + ECG pulse bar
    rectRaw(px, 19, 22, 6, 18, 248, 113, 113, 250);
    rectRaw(px, 13, 28, 18, 6, 248, 113, 113, 250);
    rectRaw(px, 20, 23, 4, 16, 255, 240, 240, 255);
    rectRaw(px, 14, 29, 16, 4, 255, 240, 240, 255);
  });

  const perkReloadRaw = buildPerkKiosk(22, 163, 74, 134, 239, 172, (px) => {
    // Twin fast-forward >> chevrons
    for (const bx of [11, 21]) {
      rectRaw(px, bx, 23, 3, 16, 74, 222, 128, 250);
      rectRaw(px, bx + 3, 25, 3, 12, 134, 239, 172, 255);
      rectRaw(px, bx + 6, 28, 3, 6, 240, 253, 244, 255);
    }
  });

  const perkOverdriveRaw = buildPerkKiosk(217, 119, 6, 253, 224, 71, (px) => {
    // High-voltage lightning bolt core
    rectRaw(px, 22, 21, 6, 5, 254, 240, 138, 255);
    rectRaw(px, 17, 25, 8, 5, 251, 191, 36, 250);
    rectRaw(px, 15, 29, 14, 4, 255, 251, 235, 255);
    rectRaw(px, 19, 33, 7, 5, 251, 191, 36, 250);
    rectRaw(px, 17, 37, 5, 4, 245, 158, 11, 245);
  });

  const papMachineRaw = addRawOutline(
    bakeRawSprite(52, 56, (px) => {
      // Heavy industrial base + angled side buttresses
      rectRaw(px, 6, 24, 40, 29, 26, 24, 38, 0);
      rectRaw(px, 9, 26, 34, 25, 42, 38, 62, 0);
      rectRaw(px, 4, 49, 44, 5, 18, 16, 26, 0);
      // Twin violet Tesla coils rising left and right
      for (const cx of [10, 36]) {
        rectRaw(px, cx, 8, 6, 18, 76, 29, 149, 120);
        rectRaw(px, cx + 1, 10, 4, 14, 192, 132, 252, 230);
        rectRaw(px, cx - 1, 6, 8, 3, 245, 208, 254, 255);
        rectRaw(px, cx + 1, 13, 4, 2, 56, 189, 248, 245);
      }
      // Forge aperture & glowing weapon cradle
      rectRaw(px, 16, 20, 20, 16, 12, 10, 22, 60);
      rectRaw(px, 18, 22, 16, 12, 126, 34, 206, 200);
      rectRaw(px, 20, 25, 12, 6, 232, 121, 249, 255);
      rectRaw(px, 22, 27, 8, 2, 255, 255, 255, 255);
      // Front power conduit strip
      rectRaw(px, 14, 40, 24, 4, 56, 189, 248, 230);
      rectRaw(px, 16, 41, 20, 2, 240, 171, 252, 255);
    })
  );

  // Upgraded tactical operative sprites v3 (front, back, side L/R, downed, muzzle flash)
  const coopOperativeRaw = addRawOutline(
    bakeRawSprite(44, 66, (px) => {
      // Combat boots & reinforced greaves
      rectRaw(px, 10, 58, 10, 5, 14, 18, 24, 0);
      rectRaw(px, 24, 58, 10, 5, 14, 18, 24, 0);
      rectRaw(px, 12, 44, 7, 14, 28, 36, 48, 0);
      rectRaw(px, 25, 44, 7, 14, 28, 36, 48, 0);
      rectRaw(px, 13, 49, 5, 4, 62, 76, 96, 0); // left kneepad
      rectRaw(px, 26, 49, 5, 4, 62, 76, 96, 0); // right kneepad
      // Tactical trench & armored plate carrier
      rectRaw(px, 10, 21, 24, 24, 32, 40, 54, 0);
      rectRaw(px, 12, 22, 20, 17, 56, 68, 86, 0);
      rectRaw(px, 15, 24, 14, 7, 82, 98, 124, 30); // chest plate
      rectRaw(px, 13, 33, 5, 5, 36, 44, 58, 0); // mag pouch L
      rectRaw(px, 20, 33, 5, 5, 36, 44, 58, 0); // mag pouch M
      rectRaw(px, 27, 33, 4, 5, 36, 44, 58, 0); // mag pouch R
      rectRaw(px, 19, 26, 6, 3, 215, 242, 255, 225); // IFF chest core
      // Shoulder pauldrons & sleeves
      rectRaw(px, 5, 21, 6, 15, 42, 52, 68, 0);
      rectRaw(px, 33, 21, 6, 15, 42, 52, 68, 0);
      rectRaw(px, 6, 22, 4, 5, 96, 114, 140, 45);
      rectRaw(px, 34, 22, 4, 5, 96, 114, 140, 45);
      // Carbine held at ready across torso
      rectRaw(px, 14, 31, 24, 4, 18, 22, 30, 0);
      rectRaw(px, 21, 30, 12, 2, 78, 92, 110, 0);
      rectRaw(px, 36, 32, 7, 2, 175, 226, 255, 205); // barrel / sight glow
      rectRaw(px, 24, 35, 3, 5, 26, 32, 42, 0); // rifle mag
      // Tactical helmet, ear comms & illuminated visor
      rectRaw(px, 14, 5, 16, 15, 36, 44, 58, 0);
      rectRaw(px, 16, 4, 12, 3, 72, 86, 110, 0);
      rectRaw(px, 12, 10, 2, 6, 56, 68, 86, 0); // comms L
      rectRaw(px, 30, 10, 2, 6, 56, 68, 86, 0); // comms R
      rectRaw(px, 15, 10, 14, 4, 225, 246, 255, 255); // visor
      rectRaw(px, 17, 11, 10, 2, 255, 255, 255, 255); // visor core
    })
  );

  const coopOperativeBackRaw = addRawOutline(
    bakeRawSprite(44, 66, (px) => {
      // Boots & rear greaves
      rectRaw(px, 10, 58, 10, 5, 14, 18, 24, 0);
      rectRaw(px, 24, 58, 10, 5, 14, 18, 24, 0);
      rectRaw(px, 12, 44, 7, 14, 26, 34, 46, 0);
      rectRaw(px, 25, 44, 7, 14, 26, 34, 46, 0);
      // Rear torso & pauldrons
      rectRaw(px, 10, 21, 24, 24, 30, 38, 52, 0);
      rectRaw(px, 5, 21, 6, 15, 40, 50, 66, 0);
      rectRaw(px, 33, 21, 6, 15, 40, 50, 66, 0);
      // Armored tactical backpack / power cell + antenna whip
      rectRaw(px, 13, 22, 18, 17, 48, 58, 76, 0);
      rectRaw(px, 15, 24, 14, 13, 66, 78, 98, 15);
      rectRaw(px, 20, 26, 4, 9, 205, 236, 255, 220); // spine IFF power strip
      rectRaw(px, 29, 13, 2, 11, 148, 163, 184, 40); // comms antenna
      rectRaw(px, 29, 12, 2, 2, 125, 211, 252, 240);
      // Helmet nape & ear comms
      rectRaw(px, 14, 5, 16, 15, 34, 42, 56, 0);
      rectRaw(px, 16, 4, 12, 3, 64, 76, 98, 0);
      rectRaw(px, 15, 15, 14, 4, 52, 64, 82, 0); // nape guard
      rectRaw(px, 12, 10, 2, 6, 56, 68, 86, 0);
      rectRaw(px, 30, 10, 2, 6, 56, 68, 86, 0);
    })
  );

  const buildCoopSideSprite = (facingRight: boolean): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(44, 66, (px) => {
        const mx = (x: number, w: number) => (facingRight ? x : 44 - x - w);
        // Stride legs & combat boots
        rectRaw(px, mx(15, 8), 58, 8, 5, 14, 18, 24, 0);
        rectRaw(px, mx(22, 8), 58, 8, 5, 14, 18, 24, 0);
        rectRaw(px, mx(16, 6), 44, 6, 14, 28, 36, 48, 0);
        rectRaw(px, mx(22, 6), 44, 6, 14, 34, 44, 58, 0);
        rectRaw(px, mx(23, 5), 49, 5, 4, 62, 76, 96, 0);
        // Backpack on trailing side
        rectRaw(px, mx(10, 7), 23, 7, 15, 46, 56, 72, 0);
        rectRaw(px, mx(11, 2), 26, 2, 8, 200, 234, 255, 200);
        // Profile armored torso & shoulder pauldron
        rectRaw(px, mx(16, 13), 21, 13, 23, 36, 44, 58, 0);
        rectRaw(px, mx(18, 10), 23, 10, 14, 58, 70, 88, 0);
        rectRaw(px, mx(17, 7), 22, 7, 9, 78, 94, 118, 30);
        // Extended weapon barrel pointing forward
        rectRaw(px, mx(22, 19), 30, 19, 4, 18, 22, 30, 0);
        rectRaw(px, mx(25, 12), 29, 12, 2, 78, 92, 110, 0);
        rectRaw(px, mx(37, 5), 30, 5, 2, 185, 230, 255, 215);
        rectRaw(px, mx(29, 3), 34, 3, 5, 26, 32, 42, 0);
        // Profile helmet & forward visor slit
        rectRaw(px, mx(15, 14), 5, 14, 15, 36, 44, 58, 0);
        rectRaw(px, mx(17, 10), 4, 10, 3, 70, 84, 106, 0);
        rectRaw(px, mx(24, 6), 10, 6, 4, 225, 246, 255, 255);
        rectRaw(px, mx(26, 4), 11, 4, 2, 255, 255, 255, 255);
      })
    );

  const coopOperativeSideRightRaw = buildCoopSideSprite(true);
  const coopOperativeSideLeftRaw = buildCoopSideSprite(false);

  const coopOperativeDownRaw = addRawOutline(
    bakeRawSprite(48, 34, (px) => {
      // Crouched / downed operative with last-stand sidearm & distress beacon
      rectRaw(px, 5, 20, 36, 10, 28, 34, 46, 0);
      rectRaw(px, 10, 14, 22, 12, 52, 64, 82, 0);
      rectRaw(px, 13, 16, 10, 6, 74, 88, 110, 20);
      rectRaw(px, 31, 16, 12, 3, 20, 24, 32, 0); // last-stand pistol
      rectRaw(px, 39, 16, 4, 2, 235, 245, 255, 195);
      rectRaw(px, 16, 7, 14, 10, 38, 46, 60, 0);
      rectRaw(px, 18, 10, 10, 3, 255, 96, 96, 255);
      rectRaw(px, 21, 1, 5, 5, 255, 64, 64, 255); // pulsing distress beacon
    })
  );

  const coopMuzzleFlashRaw = bakeRawSprite(20, 20, (px) => {
    rectRaw(px, 8, 2, 4, 16, 255, 225, 140, 230);
    rectRaw(px, 2, 8, 16, 4, 255, 225, 140, 230);
    rectRaw(px, 5, 5, 10, 10, 255, 244, 195, 245);
    rectRaw(px, 7, 7, 6, 6, 255, 255, 255, 255);
  });

  const nachtRadioRaw = addRawOutline(
    bakeRawSprite(32, 26, (px) => {
      // Tactical olive-slate transceiver box + whip antenna
      rectRaw(px, 25, 1, 2, 12, 148, 163, 184, 40);
      rectRaw(px, 25, 1, 2, 2, 248, 113, 113, 245);
      rectRaw(px, 4, 10, 24, 14, 40, 52, 46, 0);
      rectRaw(px, 6, 12, 20, 10, 54, 68, 60, 0);
      // Speaker grille (left)
      for (const gy of [13, 16, 19]) {
        rectRaw(px, 8, gy, 7, 2, 15, 23, 20, 0);
      }
      // Glowing frequency dial & indicator LED (right)
      rectRaw(px, 17, 13, 7, 4, 16, 185, 129, 240);
      rectRaw(px, 19, 14, 2, 2, 240, 253, 244, 255);
      rectRaw(px, 18, 19, 3, 2, 56, 189, 248, 220);
      rectRaw(px, 22, 19, 2, 2, 239, 68, 68, 250);
    })
  );

  // Glowing holographic weapon silhouettes for Mystery Box & Pack-a-Punch
  const bakeWepIcon = (
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void) => void
  ): MegaRawSprite => addRawOutline(bakeRawSprite(48, 24, draw));

  const wepIconRaw: Record<MegaWeaponId, MegaRawSprite> = {
    PISTOL: bakeWepIcon((px) => {
      rectRaw(px, 13, 7, 22, 5, 226, 232, 240, 245);
      rectRaw(px, 15, 8, 16, 2, 248, 250, 252, 255);
      rectRaw(px, 14, 12, 7, 8, 100, 116, 139, 230);
      rectRaw(px, 21, 12, 5, 3, 148, 163, 184, 220);
    }),
    VOLT_STRIKER: bakeWepIcon((px) => {
      rectRaw(px, 6, 9, 8, 5, 34, 211, 238, 230); // stock
      rectRaw(px, 14, 8, 22, 5, 165, 243, 252, 245); // receiver
      rectRaw(px, 36, 9, 8, 3, 56, 189, 248, 250); // barrel
      rectRaw(px, 15, 13, 4, 7, 56, 189, 248, 235); // grip
      rectRaw(px, 24, 13, 4, 8, 34, 211, 238, 250); // stick mag
      rectRaw(px, 20, 6, 8, 2, 207, 250, 254, 255); // sight
    }),
    DEFRAGMENTER: bakeWepIcon((px) => {
      rectRaw(px, 4, 10, 10, 6, 249, 115, 22, 235); // heavy stock
      rectRaw(px, 14, 8, 20, 6, 253, 186, 116, 245); // shotgun receiver
      rectRaw(px, 34, 8, 11, 3, 254, 215, 170, 250); // top barrel
      rectRaw(px, 26, 12, 13, 3, 249, 115, 22, 240); // pump tube
      rectRaw(px, 15, 14, 5, 6, 234, 88, 12, 230); // grip
    }),
    RAIL_MAGNUM: bakeWepIcon((px) => {
      rectRaw(px, 11, 7, 30, 4, 253, 224, 71, 250); // long rail barrel
      rectRaw(px, 15, 11, 9, 5, 245, 158, 11, 245); // heavy cylinder
      rectRaw(px, 9, 13, 6, 8, 217, 119, 6, 235); // revolver grip
      rectRaw(px, 25, 11, 13, 2, 254, 249, 195, 255); // under-rail coil
    }),
    ARC_LANCE: bakeWepIcon((px) => {
      rectRaw(px, 7, 9, 18, 7, 56, 189, 248, 240); // chassis
      rectRaw(px, 25, 7, 18, 3, 125, 211, 252, 255); // upper prong
      rectRaw(px, 25, 13, 18, 3, 125, 211, 252, 255); // lower prong
      rectRaw(px, 28, 10, 11, 2, 255, 255, 255, 255); // arc gap
      rectRaw(px, 13, 16, 5, 6, 14, 165, 233, 230); // grip
    }),
    EDISON_GUN: bakeWepIcon((px) => {
      rectRaw(px, 8, 9, 24, 6, 34, 211, 238, 245); // raygun body
      rectRaw(px, 12, 6, 12, 3, 192, 132, 252, 250); // tesla rings
      rectRaw(px, 32, 10, 11, 4, 232, 121, 249, 255); // emitter nose
      rectRaw(px, 41, 8, 4, 8, 255, 255, 255, 255); // arc tip
      rectRaw(px, 11, 15, 5, 7, 14, 165, 233, 235); // grip
    }),
  };

  // 4. Labyrinth Minotaur Stalker (88x112, hulking beast hunch, inward-hooking gore horns, bovine skull, blood-furnace ribcage, cleaver & cloven hooves)
  const buildRawStalker = (mode: 'IDLE' | 'LENS' | 'CHASE', strideDir: -1 | 0 | 1): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(88, 112, (px) => {
        const isChase = mode === 'CHASE';
        const isLens = mode === 'LENS';
        const cx = 44 + strideDir * 2;
        const bodyDrop = (strideDir === 0 ? 0 : 2) + (isChase ? 3 : 0);
        const headDrop = bodyDrop + (isChase ? 5 : isLens ? 2 : 1);

        const paintTone = (
          x: number,
          y: number,
          shade: number,
          tone: 'HIDE' | 'FLESH' | 'IRON' | 'BONE' | 'BLOOD' | 'BRASS',
          em = 0
        ) => {
          const grit = ((hash2d(x, y, 977) - 0.5) * 10) | 0;
          if (tone === 'BONE') {
            const v = Math.max(42, Math.min(238, 182 + shade + grit));
            px(x, y, v + 5, v - 3, v - 20, 255, em);
            return;
          }
          if (tone === 'BLOOD') {
            const v = Math.max(28, Math.min(215, 118 + shade + grit));
            px(x, y, v + 22, Math.max(10, v * 0.20), Math.max(10, v * 0.22), 255, em);
            return;
          }
          if (tone === 'BRASS') {
            const v = Math.max(32, Math.min(220, 138 + shade + grit));
            px(x, y, v + 12, v * 0.78, v * 0.36, 255, em);
            return;
          }
          if (tone === 'FLESH') {
            const v = Math.max(24, Math.min(176, 72 + shade + grit));
            px(x, y, v * 1.18, v * 0.36, v * 0.40, 255, em);
            return;
          }
          if (tone === 'IRON') {
            const rust = hash2d(x, y, 911) > 0.78;
            const v = Math.max(18, Math.min(182, 56 + shade + grit));
            px(x, y, v + (rust ? 26 : 0), v + (rust ? 2 : 3), v + (rust ? -10 : 12), 255, em);
            return;
          }
          const v = Math.max(14, Math.min(134, 42 + shade + grit));
          px(x, y, isChase ? v * 1.08 : v * 0.94, v * 0.86, v * 0.88, 255, em);
        };

        // 1. Colossal Hunched Bull Trapezius Mass & Jagged Dorsal Spine Spikes towering above skull (y=12..44 + bodyDrop)
        const humpCy = 30 + bodyDrop;
        for (let y = 13 + bodyDrop; y <= 44 + bodyDrop; y++) {
          const dy = (y - humpCy) / 17;
          const hw = Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * 22);
          for (let x = cx - hw; x <= cx + hw; x++) {
            const nx = (x - cx) / Math.max(1, hw);
            const shade = nx < -0.25 ? 20 : nx > 0.45 ? -18 : y < 22 + bodyDrop ? 10 : 0;
            paintTone(x, y, shade, Math.abs(nx) < 0.25 && (y % 4 === 1) ? 'FLESH' : 'HIDE');
          }
        }
        // Wicked iron-bone spine spikes jutting along upper hump ridge
        for (const [sxOff, hLen] of [
          [-9, 7],
          [-3, 10],
          [3, 10],
          [9, 7],
        ]) {
          segRaw(px, cx + sxOff, 18 + bodyDrop, cx + sxOff * 1.15, 18 + bodyDrop - hLen, 2.4, 0.6, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 26 : -18, 'IRON');
          });
        }

        // 2. Massive Sweeping Inward-Hooking Gore Bull Horns (sweep wide, dip forward, hook sharply INWARD to spear tips!)
        const drawHorn = (side: -1 | 1) => {
          const baseX = cx + side * 9;
          const baseY = 23 + headDrop;
          const mid1X = cx + side * 24;
          const mid1Y = 23 + headDrop + (isChase ? 2 : 0);
          const mid2X = cx + side * 36;
          const mid2Y = 15 + headDrop + (isChase ? 3 : 0);
          const tipX = cx + side * 30;
          const tipY = (isChase ? 7 : 4) + headDrop;

          const drawArc = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, uOff: number, uSpan: number) => {
            segRaw(px, x0, y0, x1, y1, r0, r1, (tx, ty, ox, oy, _rad, u) => {
              const gU = uOff + u * uSpan;
              const hi = oy < 0 || (side < 0 ? ox < 0 : ox > 0);
              const ridge = Math.floor(gU * 16) % 2 === 0 ? -14 : 8;
              const isBand = (gU > 0.08 && gU < 0.18) || (gU > 0.42 && gU < 0.47);
              if (isBand) {
                paintTone(tx, ty, hi ? 24 : -18, 'IRON');
              } else if (gU > 0.72 && (isChase || isLens || hash2d(tx, ty, 331) > 0.45)) {
                paintTone(tx, ty, hi ? 24 : -12, 'BLOOD', isChase ? 85 : 30);
              } else {
                paintTone(tx, ty, (hi ? 24 : -26) + ridge, 'BONE');
              }
            });
          };

          drawArc(baseX, baseY, mid1X, mid1Y, 4.9, 4.0, 0.0, 0.34);
          drawArc(mid1X, mid1Y, mid2X, mid2Y, 4.0, 2.7, 0.34, 0.34);
          drawArc(mid2X, mid2Y, tipX, tipY, 2.7, 0.9, 0.68, 0.32);
        };
        drawHorn(-1);
        drawHorn(1);

        // 3. Heavy Wide-Stance Digitigrade Hooved Bull Legs
        const leftKneeX = cx - (strideDir === 1 ? 18 : strideDir === -1 ? 12 : 15);
        const rightKneeX = cx + (strideDir === 1 ? 12 : strideDir === -1 ? 18 : 15);
        const leftHockX = cx - (strideDir === 1 ? 21 : strideDir === -1 ? 14 : 18);
        const rightHockX = cx + (strideDir === 1 ? 14 : strideDir === -1 ? 21 : 18);
        const leftFootX = cx - (strideDir === 1 ? 16 : strideDir === -1 ? 11 : 14);
        const rightFootX = cx + (strideDir === 1 ? 11 : strideDir === -1 ? 16 : 14);
        const leftFootY = strideDir === -1 ? 102 : 109;
        const rightFootY = strideDir === 1 ? 102 : 109;

        const drawBullLeg = (hipX: number, kneeX: number, hockX: number, footX: number, hipY: number, footY: number) => {
          const kneeY = Math.round(hipY + (footY - hipY) * 0.35);
          const hockY = Math.round(hipY + (footY - hipY) * 0.66);
          segRaw(px, hipX, hipY, kneeX, kneeY, 6.2, 4.8, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 18 : -16, Math.abs(ox) < 2 ? 'FLESH' : 'HIDE');
          });
          segRaw(px, kneeX, kneeY, hockX, hockY, 4.5, 3.4, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 16 : -16, 'HIDE');
          });
          segRaw(px, hockX, hockY, footX, footY - 4, 3.6, 2.9, (tx, ty, ox, _oy, _r, u) => {
            const band = Math.abs(u - 0.35) < 0.12 || Math.abs(u - 0.72) < 0.12;
            paintTone(tx, ty, ox < 0 ? 22 : -18, band ? 'IRON' : 'HIDE');
          });
          // Bolted spiked shin plate
          rectRaw(px, hockX - 3, hockY, 7, Math.max(4, footY - 6 - hockY), 46, 52, 62);
          rectRaw(px, hockX - 2, hockY + 1, 2, Math.max(3, footY - 8 - hockY), 98, 108, 120);
          // Heavy cloven iron-shod hoof
          rectRaw(px, footX - 5, footY - 5, 10, 5, 34, 38, 46);
          rectRaw(px, footX - 5, footY - 5, 10, 1, 112, 122, 134);
          rectRaw(px, footX - 5, footY - 2, 4, 3, 148, 138, 120);
          rectRaw(px, footX + 1, footY - 2, 4, 3, 118, 110, 94);
          rectRaw(px, footX, footY - 2, 1, 3, 12, 14, 18);
        };
        drawBullLeg(cx - 12, leftKneeX, leftHockX, leftFootX, 66 + bodyDrop, leftFootY);
        drawBullLeg(cx + 12, rightKneeX, rightHockX, rightFootX, 66 + bodyDrop, rightFootY);

        // 4. Broad Hulking Muscular Torso & Infernal Blood-Furnace Ribcage (y=29..69 + bodyDrop)
        for (let y = 29 + bodyDrop; y <= 69 + bodyDrop; y++) {
          const tTorso = (y - (29 + bodyDrop)) / 40;
          const halfW = Math.round(
            tTorso < 0.34 ? 17 + tTorso * 14 : 21 - (tTorso - 0.34) * 12
          );
          for (let x = cx - halfW; x <= cx + halfW; x++) {
            const nx = (x - cx) / Math.max(1, halfW);
            const absLine = Math.abs(nx) > 0.2 && y > 48 + bodyDrop && y % 5 === 0;
            const sinew = Math.abs(nx) < 0.62 && Math.abs(x - cx) % 4 === 1 && y > 34 + bodyDrop;
            const shade = nx < -0.35 ? 20 : nx > 0.45 ? -20 : absLine ? -22 : 0;
            paintTone(x, y, shade, sinew ? 'FLESH' : 'HIDE');
          }
        }

        // Exposed Blood-Coal Furnace Chest Cavern (deep smoldering arterial crimson & dark cinder cracks)
        for (let y = 39 + bodyDrop; y <= 58 + bodyDrop; y++) {
          const fy = (y - (48 + bodyDrop)) / 10;
          const fhw = Math.round(Math.sqrt(Math.max(0, 1 - fy * fy)) * 9);
          for (let x = cx - fhw; x <= cx + fhw; x++) {
            const dx = Math.abs(x - cx) / Math.max(1, fhw);
            const heat = 1 - Math.hypot(dx * 0.85, fy * 0.85);
            if (isChase) {
              if (heat > 0.62) px(x, y, 255, 118, 68, 255, 255);
              else if (heat > 0.30) px(x, y, 212, 26, 22, 255, 235);
              else px(x, y, 96, 14, 14, 255, 140);
            } else if (isLens) {
              if (heat > 0.56) px(x, y, 242, 92, 34, 255, 220);
              else px(x, y, 154, 24, 18, 255, 165);
            } else {
              if (heat > 0.50) px(x, y, 138, 22, 18, 255, 125);
              else px(x, y, 56, 12, 12, 255, 65);
            }
          }
        }
        // Angled Diagonal Broken Bone & Iron Cage Ribs framing chest cavern
        for (const ribIdx of [0, 1, 2, 3]) {
          const baseRY = 40 + ribIdx * 5 + bodyDrop;
          const span = ribIdx < 2 ? 12 : 10;
          for (let dx = -span; dx <= span; dx++) {
            const slopeY = Math.round(Math.abs(dx) * 0.28);
            if (Math.abs(dx) <= 2 && ribIdx === 1) continue;
            if (Math.abs(dx) <= 1 && ribIdx === 2) continue;
            paintTone(cx + dx, baseRY - slopeY, dx < 0 ? 22 : -14, 'BONE', isChase ? 38 : 0);
            paintTone(cx + dx, baseRY - slopeY + 1, -22, 'IRON');
          }
        }
        // Heavy Iron Chest Shackles & Spiked Pauldrons
        segRaw(px, cx - 17, 31 + bodyDrop, cx + 12, 63 + bodyDrop, 2.0, 1.6, (tx, ty, ox) => {
          paintTone(tx, ty, ox < 0 ? 26 : -16, 'IRON');
        });
        const drawPauldron = (px0: number, py0: number, dir: -1 | 1) => {
          for (let dy = -7; dy <= 7; dy++) {
            const pw = 9 - Math.floor(Math.abs(dy) * 0.55);
            for (let dx = -pw; dx <= pw; dx++) {
              const rim = dy <= -5 || (dir < 0 ? dx <= -pw + 1 : dx >= pw - 1);
              paintTone(px0 + dx, py0 + dy, rim ? 32 : dx > 2 ? -20 : 8, 'IRON');
            }
          }
          segRaw(px, px0 + dir * 2, py0 - 5, px0 + dir * 8, py0 - 12, 2.2, 0.5, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 28 : -18, 'IRON');
          });
          segRaw(px, px0 + dir * 7, py0 - 1, px0 + dir * 13, py0 - 4, 2.0, 0.5, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 24 : -18, 'IRON');
          });
          px(px0, py0 + 1, 152, 162, 174);
        };
        drawPauldron(cx - 19, 32 + bodyDrop, -1);
        drawPauldron(cx + 19, 32 + bodyDrop, 1);

        // Heavy Iron Belt Waistplate + Tattered Gore-Soaked Loin Shreds
        rectRaw(px, cx - 14, 65 + bodyDrop, 28, 5, 36, 42, 50);
        rectRaw(px, cx - 14, 65 + bodyDrop, 28, 1, 126, 136, 150);
        rectRaw(px, cx - 4, 64 + bodyDrop, 8, 7, 96, 106, 120);
        for (const strip of [-9, -3, 3, 9]) {
          const len = strip === -3 || strip === 3 ? 19 : 13;
          for (let sy = 0; sy < len; sy++) {
            const sway = Math.round((sy / len) * strideDir * 2);
            rectRaw(px, cx + strip + sway - 1, 70 + bodyDrop + sy, 3, 1, 28, 24, 28);
            if (sy > len - 5) px(cx + strip + sway, 70 + bodyDrop + sy, isChase ? 148 : 96, 20, 22);
          }
        }

        // 5. Brutal Asymmetric Arms: Left Slaughter Butcher Axe + Right Manacled Blood-Talon Claw & Swaying Chain
        const lSwing = strideDir * 3;
        const lShX = cx - 21;
        const lShY = 36 + bodyDrop;
        const lElbX = cx - 27 + (isChase ? -3 : 0);
        const lElbY = 51 + bodyDrop - (isChase ? 7 : 0);
        const lHandX = cx - 27 + (isChase ? -4 : lSwing);
        const lHandY = isChase ? 36 + bodyDrop : 68 + bodyDrop;
        segRaw(px, lShX, lShY, lElbX, lElbY, 4.8, 3.9, (tx, ty, ox) => paintTone(tx, ty, ox < 0 ? 18 : -16, 'HIDE'));
        segRaw(px, lElbX, lElbY, lHandX, lHandY, 3.9, 3.1, (tx, ty, ox, _oy, _r, u) =>
          paintTone(tx, ty, ox < 0 ? 20 : -16, u > 0.35 ? 'IRON' : 'HIDE')
        );

        // Enormous Jagged Butcher Cleaver / Executioner Axe
        if (isChase) {
          segRaw(px, lHandX, lHandY + 5, lHandX - 1, lHandY - 24, 1.5, 1.4, (tx, ty) => paintTone(tx, ty, 12, 'IRON'));
          for (let by = lHandY - 27; by <= lHandY - 4; by++) {
            const flare = by < lHandY - 21 ? 8 : by > lHandY - 8 ? 8 : 11;
            for (let bx = lHandX - flare - 1; bx <= lHandX - 1; bx++) {
              if (by === lHandY - 15 && bx <= lHandX - flare) continue;
              if (by === lHandY - 21 && bx <= lHandX - flare) continue;
              const isEdge = bx <= lHandX - flare + 1;
              if (isEdge) paintTone(bx, by, 30, 'BLOOD', 55);
              else paintTone(bx, by, bx === lHandX - 2 ? 26 : -2, 'IRON');
            }
          }
        } else {
          segRaw(px, lHandX, lHandY - 4, lHandX - 4, lHandY + 30, 1.5, 1.4, (tx, ty) => paintTone(tx, ty, 10, 'IRON'));
          for (let by = lHandY + 6; by <= lHandY + 31; by++) {
            const taper = by > lHandY + 26 ? (by - (lHandY + 26)) : 0;
            const bw = Math.max(4, 10 - taper);
            for (let bx = lHandX - bw; bx <= lHandX - 1; bx++) {
              if (by === lHandY + 18 && bx <= lHandX - bw + 1) continue;
              const isEdge = bx <= lHandX - bw + 1;
              if (isEdge) paintTone(bx, by, isLens ? 18 : 2, 'BLOOD');
              else paintTone(bx, by, bx === lHandX - 2 ? 24 : -4, 'IRON');
            }
          }
        }

        // Right Claw Arm + Broken Shackle Chain
        const rSwing = -strideDir * 3;
        const rShX = cx + 21;
        const rShY = 36 + bodyDrop;
        const rElbX = cx + 27 + (isChase ? 2 : 0);
        const rElbY = 51 + bodyDrop - (isChase ? 5 : 0);
        const rHandX = cx + 28 + (isChase ? 2 : rSwing);
        const rHandY = isChase ? 57 + bodyDrop : 69 + bodyDrop;
        segRaw(px, rShX, rShY, rElbX, rElbY, 4.7, 3.8, (tx, ty, ox) => paintTone(tx, ty, ox < 0 ? 18 : -16, 'HIDE'));
        segRaw(px, rElbX, rElbY, rHandX, rHandY, 3.8, 3.0, (tx, ty, ox, _oy, _r, u) =>
          paintTone(tx, ty, ox < 0 ? 20 : -16, u > 0.40 ? 'IRON' : 'HIDE')
        );
        rectRaw(px, rHandX - 3, rHandY - 3, 7, 5, 44, 50, 60);
        rectRaw(px, rHandX - 3, rHandY - 3, 7, 1, 134, 144, 158);
        const chainSway = strideDir * 4;
        for (let cy = 0; cy <= 24; cy++) {
          const cxL = Math.round(rHandX + 2 + (cy / 24) * chainSway);
          const pyC = rHandY + cy;
          const link = cy % 4 < 2;
          px(cxL, pyC, link ? 116 : 44, link ? 126 : 50, link ? 138 : 58);
          px(cxL + 1, pyC, 68, 76, 86);
        }
        for (const tOff of [-3, 0, 3]) {
          segRaw(px, rHandX + tOff, rHandY + 2, rHandX + tOff * 1.4, rHandY + 13, 1.4, 0.4, (tx, ty, _ox, _oy, _r, u) => {
            paintTone(tx, ty, u > 0.55 ? 24 : 6, u > 0.55 ? 'BLOOD' : 'BONE', isChase && u > 0.60 ? 60 : 0);
          });
        }

        // 6. True Bovine Skull-Helm: Heavy Scowling Armored Brow, Flared Snout, Brass Bull Ring & Burning Crimson Eyes
        const skTop = 18 + headDrop;
        const jawOpen = isChase ? 5 : isLens ? 2 : 0;
        for (let y = skTop; y <= skTop + 18; y++) {
          const relY = y - skTop;
          // Flared brow (y=4..7), pinched bridge (y=9..12), flared broad bull muzzle (y=13..18)
          const hw =
            relY < 4
              ? 6 + relY * 1.2
              : relY < 9
                ? 10.5 - (relY - 4) * 0.4
                : relY < 13
                  ? 8.5 - (relY - 9) * 0.4
                  : 7.0 + (relY - 13) * 0.35;
          for (let x = cx - Math.round(hw); x <= cx + Math.round(hw); x++) {
            const dx = x - cx;
            const nx = dx / Math.max(1, hw);
            const browDip = Math.floor(Math.abs(dx) * 0.25);
            const isBrowArmor = relY >= 2 && relY <= 5 - browDip + 2 && Math.abs(dx) <= 9;
            const isNostril = relY >= 14 && relY <= 16 && (Math.abs(dx - 3) <= 1 || Math.abs(dx + 3) <= 1);
            if (isNostril) {
              px(x, y, 12, 8, 10);
            } else if (isBrowArmor) {
              paintTone(x, y, relY === 2 ? 28 : Math.abs(dx) <= 1 ? 18 : -10, 'IRON');
            } else {
              paintTone(x, y, nx < -0.2 ? 22 : nx > 0.35 ? -20 : 4, 'BONE');
            }
          }
        }
        // Brow iron rivets & fierce down-angled brow ridge shadows
        px(cx - 5, skTop + 3, 168, 178, 190);
        px(cx + 5, skTop + 3, 168, 178, 190);

        // Sunken Obsidian Predator Eye Caverns & Burning Red Eyes (always unmistakable in dark aisles!)
        const eyeY = skTop + 7;
        for (const side of [-1, 1]) {
          const ex = cx + side * 4;
          rectRaw(px, ex - 2, eyeY - 1, 5, 4, 8, 6, 8);
          px(ex - side * 1, eyeY - 1, 34, 40, 48); // angry inward-sloping brow overhang
          if (isChase) {
            rectRaw(px, ex - 3, eyeY, 7, 2, 232, 20, 20, 255);
            rectRaw(px, ex - 1, eyeY, 3, 2, 255, 118, 96, 255);
            px(ex, eyeY, 255, 240, 230, 255, 255);
          } else if (isLens) {
            rectRaw(px, ex - 2, eyeY, 5, 2, 242, 64, 22, 255);
            px(ex, eyeY, 255, 186, 128, 255, 255);
          } else {
            rectRaw(px, ex - 1, eyeY, 3, 2, 204, 24, 20, 215);
            px(ex, eyeY, 255, 86, 72, 255, 245);
          }
        }

        // Open Snarling Maw / Deep Furnace Gullet & Jagged Lower Jaw
        const upperToothY = skTop + 18;
        const lowerJawY = upperToothY + jawOpen;
        if (jawOpen > 0) {
          for (let y = upperToothY; y < lowerJawY; y++) {
            for (let x = cx - 5; x <= cx + 5; x++) {
              if (Math.abs(x - cx) <= 2) {
                px(x, y, isChase ? 236 : 186, isChase ? 56 : 36, isChase ? 28 : 20, 255, isChase ? 235 : 175);
              } else {
                px(x, y, 20, 6, 8);
              }
            }
          }
        }
        for (const fx of [-5, -3, -1, 1, 3, 5]) {
          px(cx + fx, upperToothY, 238, 230, 210);
          if (jawOpen > 1) px(cx + fx, lowerJawY - 1, 226, 216, 194);
        }
        rectRaw(px, cx - 6, lowerJawY, 12, 4, 152, 142, 122);
        rectRaw(px, cx - 4, lowerJawY + 1, 8, 2, 40, 46, 56);

        // Bold Tarnished Brass Bull Nose Ring slung between nostrils (horizontal/oval silhouette, not a beard!)
        const nrY = skTop + 15;
        for (let dy = 0; dy <= 5; dy++) {
          for (let dx = -6; dx <= 6; dx++) {
            const d = Math.hypot(dx * 0.72, dy - 2.2);
            if (d >= 2.2 && d <= 3.6 && (dy >= 2 || Math.abs(dx) >= 3)) {
              paintTone(cx + dx, nrY + dy, dx < 0 || dy > 3 ? 28 : -16, 'BRASS');
            }
          }
        }
      }),
      7,
      9,
      12,
      false
    );

  const stalkerIdleRaw = [
    buildRawStalker('IDLE', 0),
    buildRawStalker('IDLE', 1),
    buildRawStalker('IDLE', -1),
  ];
  const stalkerLensRaw = [
    buildRawStalker('LENS', 0),
    buildRawStalker('LENS', 1),
    buildRawStalker('LENS', -1),
  ];
  const stalkerChaseRaw = [
    buildRawStalker('CHASE', 0),
    buildRawStalker('CHASE', 1),
    buildRawStalker('CHASE', -1),
  ];

  // 5B. SUPRA FIREWALL CORE (88x112 monolith across 3 damage stages) + HARD-LIGHT SHIELD (104x124 x 3 frames) + SHOCKWAVE (64x48)
  const buildFirewallCore = (stage: 1 | 2 | 3): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(88, 112, (px) => {
        const cx = 44;
        const isS2 = stage >= 2;
        const isS3 = stage >= 3;

        const paintArmor = (x: number, y: number, bias = 0) => {
          const dir = x < cx ? 14 : -14;
          const micro = (hash2d(x, y, 719 + stage) - 0.5) * 12;
          const scorchNoise = hash2d(x >> 1, y >> 1, 739);
          let lum = (isS3 ? 72 : isS2 ? 102 : 128) + dir + micro + bias;
          if (isS2 && scorchNoise > 0.72) lum -= 22;
          if (isS3 && scorchNoise > 0.55) lum -= 24;
          const base = Math.max(18, Math.min(228, lum));
          const r = isS3 ? base * 0.94 + 8 : isS2 ? base * 0.94 : base * 0.90;
          const g = isS3 ? base * 0.88 : isS2 ? base * 0.95 : base * 0.97;
          const b = isS3 ? base * 0.86 : isS2 ? base * 0.98 : base * 1.07;
          px(x, y, r, g, b);
        };

        const paintMetalDark = (x: number, y: number, bias = 0) => {
          const micro = (hash2d(x, y, 751) - 0.5) * 9;
          const base = Math.max(14, Math.min(130, (isS3 ? 34 : 46) + micro + bias));
          px(x, y, base * 0.92, base * 0.96, base * 1.06);
        };

        const coreGlow = (tFrac: number): [number, number, number, number] => {
          const tf = Math.max(0, Math.min(1, tFrac));
          if (stage === 1) {
            if (tf > 0.84) return [242, 250, 255, 255];
            if (tf > 0.58) return [104, 232, 250, 240];
            if (tf > 0.28) return [16, 168, 236, 215];
            return [8, 74, 118, 165];
          }
          if (stage === 2) {
            if (tf > 0.84) return [255, 246, 178, 255];
            if (tf > 0.56) return [250, 176, 36, 245];
            if (tf > 0.26) return [230, 86, 18, 218];
            return [96, 32, 12, 175];
          }
          if (tf > 0.84) return [255, 250, 204, 255];
          if (tf > 0.60) return [254, 158, 152, 250];
          if (tf > 0.30) return [236, 52, 46, 232];
          return [102, 14, 16, 192];
        };

        // Flared anchored quarantine plinth pedestal (y = 94..109)
        for (let y = 94; y <= 109; y++) {
          const flare = y >= 100 ? Math.min(6, (y - 99) * 1) : 0;
          const x0 = 12 - flare;
          const x1 = 75 + flare;
          for (let x = x0; x <= x1; x++) {
            const topBevel = y === 94 || y === 100 ? 22 : 0;
            const botShadow = y >= 108 ? -24 : 0;
            const rim = x === x0 ? 16 : x === x1 ? -18 : 0;
            paintMetalDark(x, y, topBevel + botShadow + rim);
          }
        }
        hazardRaw(px, 11, 104, 66, 3);
        for (const hx of [10, 74]) {
          for (let y = 89; y <= 103; y++) {
            for (let x = hx; x < hx + 5; x++) {
              paintArmor(x, y, x === hx ? 16 : x === hx + 4 ? -16 : -6);
            }
          }
          px(hx + 2, 92, 200, 215, 228);
          px(hx + 2, 99, 200, 215, 228);
        }
        // Umbilical pedestal feed sockets
        for (const ux of [19, 63]) {
          rectRaw(px, ux, 95, 6, 7, 24, 30, 38);
          rectRaw(px, ux + 1, 96, 4, 5, 48, 56, 68);
          const [cr, cg, cb] = coreGlow(isS3 ? 0.8 : 0.45);
          px(ux + 2, 97, cr, cg, cb, 255, 195);
          px(ux + 3, 97, cr, cg, cb, 255, 195);
        }

        // Exterior stepped cryo-radiator heat-sink fins (x = 4..10 and 77..83)
        for (let y = 24; y <= 88; y++) {
          const isBlade = (y - 24) % 5 < 3;
          const s2GapL = isS2 && y >= 31 && y <= 41;
          const s2GapR = isS2 && y >= 59 && y <= 71;
          const s3GapL = isS3 && ((y >= 26 && y <= 51) || (y >= 67 && y <= 77));
          const s3GapR = isS3 && ((y >= 34 && y <= 65) || (y >= 78 && y <= 84));

          if (!s2GapL && !s3GapL) {
            const lx0 = isS3 && (y & 2) ? 6 : 4;
            for (let x = lx0; x <= 10; x++) {
              if (isBlade) {
                paintArmor(x, y, x === lx0 ? 12 : -14);
              } else {
                const [cr, cg, cb] = coreGlow(0.32);
                if (x >= 9) px(x, y, cr * 0.6, cg * 0.6, cb * 0.6, 255, 120);
                else px(x, y, 14, 18, 24);
              }
            }
          }
          if (!s2GapR && !s3GapR) {
            const rx1 = isS3 && (y & 2) ? 81 : 83;
            for (let x = 77; x <= rx1; x++) {
              if (isBlade) {
                paintArmor(x, y, x === rx1 ? -22 : -10);
              } else {
                const [cr, cg, cb] = coreGlow(0.32);
                if (x <= 78) px(x, y, cr * 0.6, cg * 0.6, cb * 0.6, 255, 120);
                else px(x, y, 14, 18, 24);
              }
            }
          }
        }

        // Sculpted flanking armored titanium buttress pylons (left x=10..25, right x=62..77)
        for (let y = 14; y <= 94; y++) {
          const shoulderT = y < 24 ? (24 - y) * 0.55 : 0;
          const lOut = Math.round(10 + shoulderT);
          const rOut = Math.round(77 - shoulderT);
          for (let x = lOut; x <= 25; x++) {
            const edge = x === lOut ? 22 : x === 25 ? -20 : 0;
            const seam = y % 16 === 0 || x === 18 ? -18 : y % 16 === 1 ? 10 : 0;
            paintArmor(x, y, edge + seam);
          }
          for (let x = 62; x <= rOut; x++) {
            const edge = x === 62 ? 14 : x === rOut ? -22 : 0;
            const seam = y % 16 === 0 || x === 69 ? -18 : y % 16 === 1 ? 10 : 0;
            paintArmor(x, y, edge + seam);
          }
          // Vertical diagnostic bus veins embedded in flank pylons
          if (y >= 24 && y <= 88 && y % 4 !== 0) {
            const [vr, vg, vb, vem] = coreGlow(isS3 ? 0.72 : 0.48);
            px(15, y, vr * 0.75, vg * 0.75, vb * 0.75, 255, vem * 0.7);
            px(72, y, vr * 0.75, vg * 0.75, vb * 0.75, 255, vem * 0.7);
          }
        }
        // Corner armor bolts on flank buttresses
        for (const by of [21, 37, 53, 69, 85]) {
          for (const bx of [13, 22, 65, 74]) {
            px(bx, by, 210, 220, 232);
            px(bx + 1, by + 1, 24, 30, 38);
          }
        }

        // Stepped armored crown cap (y = 10..21) & Port-443 telemetry crest (y = 6..15)
        for (let y = 11; y <= 21; y++) {
          const shrink = Math.max(0, 17 - y);
          const x0 = 15 + shrink;
          const x1 = 72 - shrink;
          for (let x = x0; x <= x1; x++) {
            const bev = y === 11 ? 26 : y === 21 ? -22 : 0;
            paintArmor(x, y, bev);
          }
        }
        for (let y = 6; y <= 15; y++) {
          for (let x = 33; x <= 54; x++) {
            paintMetalDark(x, y, y === 6 ? 20 : -8);
          }
        }
        // Crest status visor & pips
        rectRaw(px, 36, 9, 16, 4, 12, 18, 26);
        for (let i = 0; i < 4; i++) {
          const [pr, pg, pb, pem] = coreGlow(isS3 && i % 2 === 1 ? 0.95 : 0.65);
          rectRaw(px, 37 + i * 4, 10, 2, 2, pr, pg, pb, pem);
        }

        // Twin angled hard-light emitter horns rising from crown (left undamaged S1/S2, sheared S2, both shattered S3)
        if (!isS3) {
          segRaw(px, 24, 13, 17, 4, 2.6, 1.3, (tx, ty, ox) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintArmor(tx, ty, ox < 0 ? 18 : -16);
          });
          const [hr, hg, hb, hem] = coreGlow(0.88);
          discRaw(px, 16, 4, 2.1, 2.1, hr, hg, hb, hem);
          px(16, 4, 248, 252, 255, 255, 255);
        } else {
          segRaw(px, 24, 13, 21, 9, 2.5, 1.6, (tx, ty) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintMetalDark(tx, ty, -8);
          });
          px(21, 8, 255, 120, 64, 255, 230);
        }
        if (stage === 1) {
          segRaw(px, 63, 13, 70, 4, 2.6, 1.3, (tx, ty, ox) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintArmor(tx, ty, ox < 0 ? 14 : -18);
          });
          const [hr, hg, hb, hem] = coreGlow(0.88);
          discRaw(px, 71, 4, 2.1, 2.1, hr, hg, hb, hem);
          px(71, 4, 248, 252, 255, 255, 255);
        } else {
          // Sheared right horn stump w/ hot spark
          segRaw(px, 63, 13, 66, 9, 2.5, 1.5, (tx, ty) => {
            paintMetalDark(tx, ty, -8);
          });
          px(66, 9, 255, 196, 86, 255, 245);
          px(67, 8, 255, 248, 190, 255, 255);
        }

        // Deep recessed optical reactor chamber (x = 26..61, y = 22..93)
        for (let y = 22; y <= 93; y++) {
          for (let x = 26; x <= 61; x++) {
            const isBevel = x <= 27 || x >= 60 || y <= 23 || y >= 92;
            if (isBevel) {
              px(x, y, 16, 22, 30);
              continue;
            }
            const dx = Math.abs(x - cx);
            const scanRipple = Math.sin(y * 0.55 + stage * 1.3) * 0.08;
            const colWidth = isS3 ? 15.5 : isS2 ? 13.5 : 12.0;
            const edgeFade = Math.max(0, 1 - dx / colWidth);
            if (edgeFade > 0.02) {
              const tFrac = Math.min(1, edgeFade * 1.12 + scanRipple * edgeFade);
              const [cr, cg, cb, cem] = coreGlow(tFrac);
              px(x, y, cr, cg, cb, 255, cem);
            } else {
              // Dark optical cavity behind plasma bus
              if (stage === 1) px(x, y, 5, 18, 32);
              else if (stage === 2) px(x, y, 28, 12, 8);
              else px(x, y, 36, 8, 10);
            }
          }
        }

        // Central scanning optical aperture "Eye" (cx = 44, cy = 54)
        const eyeY = 54;
        for (let dy = -11; dy <= 11; dy++) {
          for (let dx = -11; dx <= 11; dx++) {
            const octDist = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.7071);
            const tx = cx + dx;
            const ty = eyeY + dy;
            if (octDist <= 11.2 && octDist >= 7.6) {
              if (isS3 && dx > 3 && dy < -2) continue; // Fractured missing iris chunk
              paintMetalDark(tx, ty, dx < 0 || dy < 0 ? 22 : -14);
            } else if (octDist < 7.6 && octDist >= 4.4) {
              px(tx, ty, 6, 10, 16);
              if (dx === -4 && dy === -3) px(tx, ty, 200, 235, 250, 255, 180);
            } else if (octDist < 4.4) {
              const pf = Math.max(0, 1 - octDist / 4.4);
              const [er, eg, eb, eem] = coreGlow(0.35 + pf * 0.65);
              px(tx, ty, er, eg, eb, 255, Math.max(210, eem));
            }
          }
        }

        // Containment Louver Clamps across reactor chamber (y = 28, 40, 68, 81)
        const louverRows = [28, 40, 68, 81];
        for (let li = 0; li < louverRows.length; li++) {
          const ly = louverRows[li];
          const brokenS2 = isS2 && (li === 1 || li === 2);
          const brokenS3 = isS3;
          if (brokenS3) {
            // Only jagged severed louver stubs remain clinging to the walls
            rectRaw(px, 25, ly, 6 + (li & 1) * 3, 3, 52, 60, 72);
            rectRaw(px, 56 - ((li + 1) & 1) * 3, ly + 1, 7, 3, 44, 52, 64);
            continue;
          }
          if (brokenS2) {
            // Split louver leaving molten core gap exposed in the middle
            for (let y = ly; y <= ly + 3; y++) {
              for (let x = 25; x <= 37; x++) paintMetalDark(x, y, y === ly ? 18 : -10);
              for (let x = 51; x <= 62; x++) paintMetalDark(x, y + 1, y === ly ? 18 : -10);
            }
            const [lr, lg, lb] = coreGlow(0.75);
            px(35, ly + 1, lr, lg, lb, 255, 230);
            px(52, ly + 2, lr, lg, lb, 255, 230);
            continue;
          }
          for (let y = ly; y <= ly + 3; y++) {
            for (let x = 25; x <= 62; x++) {
              const arch = Math.abs(x - cx) < 10 && y === ly ? -1 : 0;
              paintMetalDark(x, y + arch, y === ly ? 22 : y === ly + 3 ? -14 : 4);
            }
          }
          const [lr, lg, lb, lem] = coreGlow(0.68);
          rectRaw(px, 28, ly + 1, 4, 1, lr, lg, lb, lem);
          rectRaw(px, 56, ly + 1, 4, 1, lr, lg, lb, lem);
          rectRaw(px, 41, ly, 6, 3, 94, 108, 124);
        }

        const drawBoltPoly = (
          pts: Array<[number, number]>,
          outerRgb: [number, number, number],
          coreRgb?: [number, number, number],
          emVal = 240
        ) => {
          for (let i = 0; i + 1 < pts.length; i++) {
            const [x0, y0] = pts[i];
            const [x1, y1] = pts[i + 1];
            const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
            for (let s = 0; s <= steps; s++) {
              const u = s / steps;
              const ix = Math.round(x0 + (x1 - x0) * u);
              const iy = Math.round(y0 + (y1 - y0) * u);
              if (ix < 2 || ix > 85 || iy < 2 || iy > 109) continue;
              if (coreRgb) {
                px(ix - 1, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix + 1, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy - 1, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy + 1, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy, coreRgb[0], coreRgb[1], coreRgb[2], 255, 255);
              } else {
                px(ix + 1, iy + 1, 20, 14, 12);
                px(ix, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal);
              }
            }
          }
        };

        // Stage 2 Blast Craters & Jagged Armor Fractures
        if (stage === 2) {
          const craters = [
            { x0: 10, y0: 29, x1: 24, y1: 42 },
            { x0: 62, y0: 58, x1: 77, y1: 73 },
          ];
          for (const c of craters) {
            for (let y = c.y0; y <= c.y1; y++) {
              for (let x = c.x0; x <= c.x1; x++) {
                const n = hash2d(x, y, 761);
                const d = Math.hypot((x - (c.x0 + c.x1) * 0.5) * 0.85, y - (c.y0 + c.y1) * 0.5);
                if (d < 4.8 + n * 1.4) {
                  px(x, y, 12, 14, 18);
                  if (x % 3 === 0 && d < 3.6) px(x, y, 154, 86, 42);
                  if (d < 2.2 && n > 0.4) px(x, y, 248, 152, 34, 255, 220);
                } else if (d < 7.2) {
                  px(x, y, 28, 30, 34);
                }
              }
            }
          }
          // Jagged branching fracture cracks
          drawBoltPoly([[13, 21], [17, 25], [15, 28], [22, 31]], [250, 168, 46], undefined, 225);
          drawBoltPoly([[16, 45], [20, 49], [19, 53], [24, 57]], [245, 148, 36], undefined, 220);
          drawBoltPoly([[73, 24], [69, 28], [71, 32], [65, 36]], [250, 168, 46], undefined, 225);
          drawBoltPoly([[68, 47], [65, 52], [67, 56], [63, 60]], [245, 148, 36], undefined, 220);
          drawBoltPoly([[18, 76], [21, 81], [20, 86], [24, 90]], [250, 168, 46], undefined, 225);
        }

        if (isS3) {
          // Massive Stage 3 torn flank cavities revealing blackened structural skeleton & core magma bleed
          const breaches = [
            { cxB: 17, cyB: 39, rx: 8.5, ry: 15 },
            { cxB: 70, cyB: 53, rx: 8.5, ry: 18 },
            { cxB: 20, cyB: 74, rx: 6.5, ry: 8 },
          ];
          for (const br of breaches) {
            for (let y = Math.floor(br.cyB - br.ry - 2); y <= Math.ceil(br.cyB + br.ry + 2); y++) {
              for (let x = Math.floor(br.cxB - br.rx - 2); x <= Math.ceil(br.cxB + br.rx + 2); x++) {
                if (x < 9 || x > 78 || y < 16 || y > 94) continue;
                const d = Math.hypot((x - br.cxB) / br.rx, (y - br.cyB) / br.ry);
                const jag = (hash2d(x, y, 773) - 0.5) * 0.25;
                if (d + jag < 0.78) {
                  if (y % 5 === 0) px(x, y, 42, 46, 52);
                  else if (Math.abs(x - cx) < 28 && hash2d(x, y, 787) > 0.35) {
                    px(x, y, 226, 48, 36, 255, 225);
                  } else {
                    px(x, y, 10, 8, 12);
                  }
                } else if (d + jag < 1.05) {
                  px(x, y, 24, 24, 28);
                }
              }
            }
          }
          // Glowing jagged pedestal fissures
          drawBoltPoly([[27, 94], [30, 99], [29, 103], [33, 108]], [255, 92, 48], undefined, 238);
          drawBoltPoly([[57, 95], [54, 100], [56, 104], [52, 108]], [255, 92, 48], undefined, 238);
          // Violent multi-kink breach lightning tendrils across the chassis
          drawBoltPoly([[36, 24], [28, 19], [25, 23], [17, 16], [12, 22]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[52, 31], [59, 25], [63, 29], [71, 21], [75, 28]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[35, 58], [26, 62], [23, 59], [14, 66]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[53, 62], [62, 67], [65, 63], [74, 71]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[39, 84], [32, 89], [28, 86], [22, 92]], [242, 62, 56], [255, 248, 190], 245);
        }
      }),
      10,
      13,
      17,
      false
    );

  const buildFirewallShield = (frame: 0 | 1 | 2): MegaRawSprite =>
    bakeRawSprite(104, 124, (px) => {
      const cx = 51.5;
      const hexR = 8.4;
      const sqrt3 = 1.7320508;
      const inR = hexR * 0.8660254;
      const wStep = hexR * sqrt3;
      const hStep = 3 * hexR;
      const scanY = 26 + frame * 32;
      const yShift = frame * 2.5;

      const domeHalfWidth = (y: number): number => {
        if (y < 6 || y > 118) return -1;
        if (y <= 28) return 22 + ((y - 6) / 22) * 24;
        if (y <= 110) return 46;
        return 46 - ((y - 110) / 8) * 6;
      };

      const hexEdgeDistance = (pxCoord: number, pyCoord: number): { edgeDist: number; vertexDist: number } => {
        const yOff = pyCoord + yShift;
        const cA_x = Math.round(pxCoord / wStep) * wStep;
        const cA_y = Math.round(yOff / hStep) * hStep;
        const cB_x = Math.round((pxCoord - wStep * 0.5) / wStep) * wStep + wStep * 0.5;
        const cB_y = Math.round((yOff - hStep * 0.5) / hStep) * hStep + hStep * 0.5;

        const dA2 = (pxCoord - cA_x) ** 2 + (yOff - cA_y) ** 2;
        const dB2 = (pxCoord - cB_x) ** 2 + (yOff - cB_y) ** 2;
        const dx = dA2 <= dB2 ? pxCoord - cA_x : pxCoord - cB_x;
        const dy = dA2 <= dB2 ? yOff - cA_y : yOff - cB_y;

        const adx = Math.abs(dx);
        const ady = Math.abs(dy);
        const hexMetric = Math.max(adx, adx * 0.5 + ady * 0.8660254);
        const edgeDist = inR - hexMetric;
        // Pointy-top hex vertices sit at (0, +-hexR) and (+-inR, +-hexR*0.5)
        const vDist = Math.min(
          Math.hypot(adx, ady - hexR),
          Math.hypot(adx - inR, ady - hexR * 0.5)
        );
        return { edgeDist, vertexDist: vDist };
      };

      for (let y = 6; y <= 118; y++) {
        const hw = domeHalfWidth(y);
        if (hw <= 0) continue;
        const isDiagonal = y <= 28 || y >= 110;
        const xStart = Math.ceil(cx - hw);
        const xEnd = Math.floor(cx + hw);

        for (let x = xStart; x <= xEnd; x++) {
          const dx = Math.abs(x - cx);
          const sideEdge = isDiagonal ? (hw - dx) * 0.72 : hw - dx;
          const vertEdge = Math.min(y - 6, 118 - y);
          const edgeDist = Math.min(sideEdge, vertEdge);
          if (edgeDist < 0) continue;

          const { edgeDist: hexEdge, vertexDist } = hexEdgeDistance(x, y);
          const fresnel = Math.pow(Math.max(0, 1 - edgeDist / 17), 2.1);
          const scanDist = Math.abs(y - scanY);
          const scanMask = scanDist < 9 ? Math.pow(1 - scanDist / 9, 1.5) : 0;

          let r = 24 + fresnel * 62 + scanMask * 75;
          let g = 166 + fresnel * 58 + scanMask * 60;
          let b = 232 + fresnel * 23 + scanMask * 23;
          let a = 20 + fresnel * 92 + scanMask * 34;
          let em = 135 + fresnel * 68 + scanMask * 65;

          // Crisp 1px hexagonal honeycomb lattice
          if (hexEdge <= 0.92) {
            const hexInt = Math.max(0.25, 1 - hexEdge / 0.92);
            const hexA = 78 + fresnel * 82 + scanMask * 88;
            a = Math.max(a, hexInt * hexA);
            r = Math.max(r, 78 + fresnel * 85 + scanMask * 95);
            g = Math.max(g, 218 + scanMask * 34);
            b = 255;
            em = Math.max(em, 200 + fresnel * 40 + scanMask * 55);
          }

          // Energized hex vertices in the active scan wave
          if (vertexDist < 1.35 && scanMask > 0.25) {
            a = Math.max(a, 185 * scanMask);
            r = Math.max(r, 200);
            g = Math.max(g, 245);
            b = 255;
            em = 255;
          }

          // Horizontal hard-light projector belts (y = 22..23, 63..64, 109..110)
          if (y === 22 || y === 23 || y === 63 || y === 64 || y === 109 || y === 110) {
            const sideFlare = Math.max(0.35, 1 - Math.max(0, sideEdge) / 14);
            a = Math.max(a, 64 + sideFlare * 150);
            r = Math.max(r, 120 + sideFlare * 105);
            g = Math.max(g, 228 + sideFlare * 24);
            b = 255;
            em = Math.max(em, 215 + sideFlare * 40);
          }

          // Crisp 2px outer faceted hard-light rim
          if (edgeDist < 2.2) {
            const rimF = 1 - edgeDist / 2.2;
            r = 148 + rimF * 92;
            g = 236 + rimF * 18;
            b = 255;
            a = Math.max(a, 168 + rimF * 72);
            em = 255;
          }

          // Subtle animated perimeter electric arc flickers near shoulder/flank nodes
          const arcNoise = hash2d(x >> 1, (y >> 1) + frame * 17, 811);
          if (edgeDist >= 1.5 && edgeDist < 6.5 && arcNoise > 0.945) {
            r = 225;
            g = 252;
            b = 255;
            a = Math.max(a, 205);
            em = 255;
          }

          px(x, y, r, g, b, a, em);
        }
      }

      // Luminous side projector lock brackets protruding cleanly past rim at y=22, y=63, y=109
      for (const [by, bxHw] of [
        [22, domeHalfWidth(22)],
        [63, domeHalfWidth(63)],
        [109, domeHalfWidth(109)],
      ] as const) {
        const lx = Math.round(cx - bxHw);
        const rx = Math.round(cx + bxHw);
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const bright = Math.abs(dy) <= 1 && Math.abs(dx) <= 1;
            const cr = bright ? 226 : 92;
            const cg = bright ? 252 : 224;
            const ca = bright ? 240 : 170;
            px(lx + dx, by + dy, cr, cg, 255, ca, 255);
            px(rx + dx, by + dy, cr, cg, 255, ca, 255);
          }
        }
      }
    });

  const buildFirewallWave = (): MegaRawSprite =>
    bakeRawSprite(64, 48, (px) => {
      for (let x = 2; x <= 61; x++) {
        const u = (x - 31.5) / 30;
        const env = Math.max(0, Math.min(1, 1 - Math.pow(Math.abs(u), 2.4)));
        if (env <= 0.02) continue;
        // Bowed forward horizontal energy crescent with swept-back wing tips
        const crestY = 26 - (1 - u * u) * 5.2;
        for (let y = 8; y <= 40; y++) {
          const dy = y - crestY;
          const ady = Math.abs(dy);
          const coreHalf = 1.65 * env + 0.35;
          const midHalf = 4.2 * env + 0.5;
          const outerHalf = 8.4 * env + 0.6;
          if (ady <= coreHalf) {
            px(x, y, 238, 252, 255, Math.round(245 * env), 255);
          } else if (ady <= midHalf) {
            const f = 1 - (ady - coreHalf) / (midHalf - coreHalf);
            px(x, y, 48 + f * 95, 185 + f * 52, 252, Math.round((165 + f * 65) * env), 240);
          } else if (ady <= outerHalf) {
            const f = 1 - (ady - midHalf) / (outerHalf - midHalf);
            const isShear = ady > outerHalf - 1.9 && hash2d(x, y, 829) > 0.32;
            if (isShear) {
              px(x, y, 248, 108, 108, Math.round((85 + f * 75) * env), 210);
            } else {
              px(x, y, 16, 152 + f * 48, 234, Math.round((36 + f * 96) * env), 175);
            }
          }
        }
      }
      // Detached electric plasma sparks above/below crescent
      for (let i = 0; i < 18; i++) {
        const sx = 6 + Math.floor(hash2d(i, 1, 839) * 52);
        const side = i % 2 === 0 ? -1 : 1;
        const sy = Math.round(23 + side * (7 + hash2d(i, 2, 839) * 8));
        const hotRed = i % 3 === 0;
        px(sx, sy, hotRed ? 252 : 165, hotRed ? 120 : 242, hotRed ? 96 : 255, 195, 240);
      }
    });

  const firewallStage1Raw = buildFirewallCore(1);
  const firewallStage2Raw = buildFirewallCore(2);
  const firewallStage3Raw = buildFirewallCore(3);
  const firewallShieldRaw: MegaRawSprite[] = [
    buildFirewallShield(0),
    buildFirewallShield(1),
    buildFirewallShield(2),
  ];
  const firewallWaveRaw = buildFirewallWave();

  // Legacy canvas arrays (preserved for compatibility on non-heightmap paths)
  const chainBase = bakeFogTiers(24, 12, (px) => {
    rect(px, 4, 6, 16, 4, 34, 40, 48);
    rect(px, 8, 1, 8, 6, 26, 32, 39);
  });
  const chainLink = bakeFogTiers(14, 24, (px) => {
    rect(px, 4, 2, 6, 20, 62, 70, 80);
  });
  const conduitBase = bakeFogTiers(28, 24, (px) => {
    rect(px, 2, 3, 24, 20, 44, 51, 60);
  });
  const conduitSeg = bakeFogTiers(28, 28, (px) => {
    rect(px, 4, 0, 20, 28, 56, 64, 74);
  });
  const pylonOff = bakeFogTiers(24, 64, (px) => {
    rect(px, 10, 10, 4, 50, 48, 56, 66);
  });
  const pylonOn = bakeFogTiers(24, 64, (px) => {
    rect(px, 10, 10, 4, 50, 48, 56, 66);
    rect(px, 11, 6, 2, 3, 240, 50, 52, true);
  });

  // 6. SERVICE BULKHEADS (48x60)
  const buildBulkhead = (ledOn: boolean) =>
    bakeFogTiers(48, 60, (px) => {
      rect(px, 2, 2, 44, 56, 56, 60, 66);
      rect(px, 8, 11, 32, 46, 18, 22, 28);
      rect(px, 14, 6, 20, 1, 226, 240, 252, true);
      rect(px, 40, 6, 2, 2, ledOn ? 236 : 86, ledOn ? 46 : 20, ledOn ? 48 : 22, ledOn);
    });

  const bulkheadA = buildBulkhead(true);
  const bulkheadB = buildBulkhead(false);

  // 7. Perspective-Projected Industrial Cage Work-Lamp & Gloved Right Fist (180x156 -> 540x468 @ 3x)
  // Camera-aligned wire cage (no stacked side struts), terminated pommel handle & solid Arc-Lance-matched glove
  const WL_W = 180;
  const WL_H = 156;
  const WL_VPX = -62;
  const WL_VPY = -4;
  const WL_FOCAL = 220;
  const projWL = (x: number, y: number, z: number): [number, number] => [
    WL_VPX + (x / z) * WL_FOCAL,
    WL_VPY - (y / z) * WL_FOCAL,
  ];
  const WL_LX = 0.56;
  const WL_LZ = 1.04;
  const workLampMeta = {
    bulb: projWL(WL_LX, -0.236, WL_LZ) as [number, number],
    led: projWL(WL_LX - 0.022, -0.348, WL_LZ - 0.062) as [number, number],
  };

  const buildLamp = (ledOn: boolean): HTMLCanvasElement => {
    const c = makeCanvas(WL_W, WL_H);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const img = g.createImageData(WL_W, WL_H);
    const buf = img.data;

    const hexRgb = (hex: string): [number, number, number] => {
      const v = parseInt(hex.slice(1), 16);
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    };
    let activeMask: Uint8Array | null = null;
    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= WL_W || iy < 0 || iy >= WL_H) return;
      const idx = iy * WL_W + ix;
      const o = idx << 2;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
      buf[o + 3] = 255;
      if (activeMask) activeMask[idx] = 1;
    };
    const outlineMask = (mask: Uint8Array, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };
    const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
      const rgb = hexRgb(hex);
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      for (let guard = 0; guard < 500; guard++) {
        setPx(ix0, iy0, rgb);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    };
    const fillPoly = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
      if (pts.length < 3) return;
      const rgb = hexRgb(hex);
      const dRgb = ditherHex ? hexRgb(ditherHex) : null;
      let minY = WL_H;
      let maxY = 0;
      for (const [, py] of pts) {
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const yStart = Math.max(0, Math.floor(minY));
      const yEnd = Math.min(WL_H - 1, Math.ceil(maxY));
      const xs: number[] = [];
      for (let y = yStart; y <= yEnd; y++) {
        xs.length = 0;
        const sy = y + 0.5;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[j];
          if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
            xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
          const xEnd = Math.min(WL_W - 1, Math.floor(xs[k + 1] - 0.5));
          for (let x = xStart; x <= xEnd; x++) {
            const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
            setPx(x, y, useD ? dRgb! : rgb);
          }
        }
      }
      if (outlineHex) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
        }
      }
    };

    const drawVertCyl = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      rxBot: number,
      rxTop: number,
      ramp: string[],
      segs = 24,
      topCap?: { hex: string; dither?: string }
    ) => {
      const lx = -0.45;
      const lz = -0.65;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        const nx = Math.cos(am);
        const nz = Math.sin(am);
        const rMid = (rxBot + rxTop) * 0.5;
        const mx = cx + nx * rMid;
        const mz = cz + nz * rMid;
        if (nx * -mx + nz * -mz < -0.06) continue;

        const p0 = projWL(cx + Math.cos(a0) * rxBot, yBot, cz + Math.sin(a0) * rxBot);
        const p1 = projWL(cx + Math.cos(a1) * rxBot, yBot, cz + Math.sin(a1) * rxBot);
        const p2 = projWL(cx + Math.cos(a1) * rxTop, yTop, cz + Math.sin(a1) * rxTop);
        const p3 = projWL(cx + Math.cos(a0) * rxTop, yTop, cz + Math.sin(a0) * rxTop);
        const lum = Math.max(0, Math.min(1, (nx * lx + nz * lz) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
      if (topCap) {
        const capPts: [number, number][] = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          capPts.push(projWL(cx + Math.cos(a) * rxTop, yTop, cz + Math.sin(a) * rxTop));
        }
        fillPoly(capPts, topCap.hex, topCap.dither);
      }
    };

    const drawArmTube = (
      a: { cx: number; cy: number; rx: number; ry: number; z: number },
      b: { cx: number; cy: number; rx: number; ry: number; z: number },
      ramp: string[],
      segs = 12
    ) => {
      const lx = -0.36;
      const ly = 0.86;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const t0 = (i / segs) * Math.PI * 2;
        const t1 = ((i + 1) / segs) * Math.PI * 2;
        const tm = (t0 + t1) * 0.5;
        const nx = Math.cos(tm);
        const ny = Math.sin(tm);
        const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
        const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        if (nx * -mx + ny * -my < -0.06) continue;
        const p0 = projWL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
        const p1 = projWL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
        const p2 = projWL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
        const p3 = projWL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
        const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
    };

    const drawCageRingArc = (
      cx: number,
      cz: number,
      y: number,
      r: number,
      thickY: number,
      aStart: number,
      aEnd: number,
      steps: number,
      hex: string,
      hiHex?: string
    ) => {
      for (let i = 0; i < steps; i++) {
        const a0 = aStart + ((aEnd - aStart) * i) / steps;
        const a1 = aStart + ((aEnd - aStart) * (i + 1)) / steps;
        const p0 = projWL(cx + Math.cos(a0) * r, y - thickY, cz + Math.sin(a0) * r);
        const p1 = projWL(cx + Math.cos(a1) * r, y - thickY, cz + Math.sin(a1) * r);
        const p2 = projWL(cx + Math.cos(a1) * r, y + thickY, cz + Math.sin(a1) * r);
        const p3 = projWL(cx + Math.cos(a0) * r, y + thickY, cz + Math.sin(a0) * r);
        fillPoly([p0, p1, p2, p3], hex, hiHex);
      }
    };

    const drawCageStrut = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      r: number,
      angle: number,
      halfArc: number,
      hex: string,
      hiHex?: string
    ) => {
      const a0 = angle - halfArc;
      const a1 = angle + halfArc;
      const p0 = projWL(cx + Math.cos(a0) * r, yBot, cz + Math.sin(a0) * r);
      const p1 = projWL(cx + Math.cos(a1) * r, yBot, cz + Math.sin(a1) * r);
      const p2 = projWL(cx + Math.cos(a1) * r, yTop, cz + Math.sin(a1) * r);
      const p3 = projWL(cx + Math.cos(a0) * r, yTop, cz + Math.sin(a0) * r);
      fillPoly([p0, p1, p2, p3], hex, hiHex);
    };

    const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
    const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
    const COPPER_RAMP = ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
    const GLOVE_RAMP = ['#141418', '#1f1e24', '#2c2b33', '#3d3b46', '#514e5c'];
    const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
    const BULB_RAMP = ['#5b82ab', '#7da8d4', '#a8cef0', '#d6ecff', '#f2f9ff'];

    const LX = WL_LX;
    const LZ = WL_LZ;
    // Exact azimuth from lantern center toward camera at origin so front/rear cage halves split cleanly
    const camAng = Math.atan2(-LZ, -LX);
    const CAGE_R = 0.062;

    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (leaves exposed steel neck below lip + pommel below spread fingers)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.582, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.391, -0.382, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 12);

    // 2. REAR WIRE CAGE HALF (strictly behind the frosted bulb relative to camAng)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');

    // 3. BATTERY BASE HOUSING, COPPER HEATSINK COLLAR & BLINKING STATUS LED
    // Ambient-occlusion lip shadow band on the steel handle neck right beneath the overhanging battery housing
    drawVertCyl(LX, LZ, -0.397, -0.382, 0.029, 0.030, ['#0d1117', '#141a22', '#1c2430'], 12);
    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 24, { hex: '#46566a', dither: '#313e4f' });
    // Crisp #0d1117 bottom-lip outline arc matched strictly to the visible front hemisphere of the housing
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.066, -0.384, LZ + Math.sin(a0) * 0.066);
      const p1 = projWL(LX + Math.cos(a1) * 0.066, -0.384, LZ + Math.sin(a1) * 0.066);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
      drawLinePx(p0[0], p0[1] + 1, p1[0], p1[1] + 1, '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 24, { hex: '#bc5f29', dither: '#94431a' });
    const [lu, lv] = workLampMeta.led;
    const ixL = Math.round(lu);
    const iyL = Math.round(lv);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) setPx(ixL + dx, iyL + dy, hexRgb('#0c1016'));
    }
    const ledCol = hexRgb(ledOn ? '#ef4444' : '#521518');
    const ledHi = hexRgb(ledOn ? '#fecaca' : '#7f1d1d');
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) setPx(ixL + dx, iyL + dy, ledCol);
    }
    setPx(ixL, iyL, ledHi);

    // 4. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB & INNER ARC FILAMENT
    drawVertCyl(LX, LZ, -0.310, -0.162, 0.054, 0.054, BULB_RAMP, 24);
    const fx = Math.cos(camAng);
    const fz = Math.sin(camAng);
    const rx = -fz;
    const rz = fx;
    fillPoly(
      [
        projWL(LX + fx * 0.044 - rx * 0.020, -0.292, LZ + fz * 0.044 - rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.292, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.180, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 - rx * 0.020, -0.180, LZ + fz * 0.044 - rz * 0.020),
      ],
      '#e6f4ff',
      '#ffffff'
    );
    fillPoly(
      [
        projWL(LX + fx * 0.048 - rx * 0.010, -0.280, LZ + fz * 0.048 - rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.280, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.194, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 - rx * 0.010, -0.194, LZ + fz * 0.048 - rz * 0.010),
      ],
      '#ffffff'
    );

    // 5. FRONT WIRE GUARD CAGE (symmetrical around camAng — zero stacked black bar on the left!)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    // Left-edge, two front-framing, and right-edge guard struts hugging the glass cleanly
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 1.32, 0.065, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 0.42, 0.070, '#222c38', '#394759');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 0.42, 0.070, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 1.32, 0.065, '#1a222d', '#2b3748');

    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 24);
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.072, -0.166, LZ + Math.sin(a0) * 0.072);
      const p1 = projWL(LX + Math.cos(a1) * 0.072, -0.166, LZ + Math.sin(a1) * 0.072);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.156, -0.122, 0.069, 0.062, STEEL_RAMP, 24, { hex: '#64768c', dither: '#4f6175' });
    drawVertCyl(LX, LZ, -0.122, -0.111, 0.044, 0.040, DARK_STEEL, 12, { hex: '#526378', dither: '#394759' });
    const bailPts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      bailPts.push(projWL(LX + Math.cos(a) * 0.039, -0.116 + Math.sin(a) * 0.042, LZ));
    }
    for (let i = 0; i < bailPts.length - 1; i++) {
      const [x0, y0] = bailPts[i];
      const [x1, y1] = bailPts[i + 1];
      drawLinePx(x0, y0, x1, y1, '#64768c');
      drawLinePx(x0, y0 + 1, x1, y1 + 1, '#313e4f');
      drawLinePx(x0, y0 - 1, x1, y1 - 1, '#8fa2b8');
    }

    // 7. BEEFY FOREARM, COMPACT CUFF, PINCHED WRIST, FLARED PALM & KNUCKLE-SCULPTED FIST
    const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];

    const outlineMaskExcluding = (mask: Uint8Array, exclude: Uint8Array | null, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (exclude && exclude[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };

    // Cylindrical finger arc with raised PIP & DIP knuckle bulges, specular knuckle pads & joint creases
    const drawWrappedFinger = (
      yStart: number,
      ySlope: number,
      rWrap: number,
      rRad: number,
      rY: number,
      aStart: number,
      aEnd: number
    ) => {
      const arcSteps = 12;
      const ringSegs = 8;
      const ldx = -0.38;
      const ldy = 0.74;
      const ldz = -0.56;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];

      const knuckleProfile = (t: number) => {
        const pip = Math.exp(-Math.pow((t - 0.36) / 0.13, 2));
        const dip = Math.exp(-Math.pow((t - 0.76) / 0.12, 2));
        return {
          radScale: 1 + pip * 0.28 + dip * 0.15,
          yScale: 1 + pip * 0.14 + dip * 0.08,
          pip,
          dip,
        };
      };

      const ptOnFinger = (t: number, phi: number): [number, number, number] => {
        const a = aStart + (aEnd - aStart) * t;
        const yc = yStart + ySlope * t;
        const kp = knuckleProfile(t);
        const radial = rWrap + Math.cos(phi) * (rRad * kp.radScale);
        return [LX + Math.cos(a) * radial, yc + Math.sin(phi) * (rY * kp.yScale), LZ + Math.sin(a) * radial];
      };

      for (let si = 0; si < arcSteps; si++) {
        const t0 = si / arcSteps;
        const t1 = (si + 1) / arcSteps;
        const tm = (t0 + t1) * 0.5;
        const am = aStart + (aEnd - aStart) * tm;
        const kp = knuckleProfile(tm);
        for (let ri = 0; ri < ringSegs; ri++) {
          const phi0 = -Math.PI * 0.62 + (ri / ringSegs) * Math.PI * 1.24;
          const phi1 = -Math.PI * 0.62 + ((ri + 1) / ringSegs) * Math.PI * 1.24;
          const phim = (phi0 + phi1) * 0.5;

          const nx = Math.cos(am) * Math.cos(phim);
          const ny = Math.sin(phim);
          const nz = Math.sin(am) * Math.cos(phim);
          const m = ptOnFinger(tm, phim);
          if (nx * -m[0] + ny * -m[1] + nz * -m[2] < -0.04) continue;

          const p0 = ptOnFinger(t0, phi0);
          const p1 = ptOnFinger(t1, phi0);
          const p2 = ptOnFinger(t1, phi1);
          const p3 = ptOnFinger(t0, phi1);
          const bumpLight = (kp.pip * 0.22 + kp.dip * 0.12) * Math.max(0, ny * 0.6 + 0.5);
          const lum = Math.max(0, Math.min(1, (nx * ldx + ny * ldy + nz * ldz) * 0.46 + 0.46 + bumpLight));
          faces.push({
            pts: [
              projWL(p0[0], p0[1], p0[2]),
              projWL(p1[0], p1[1], p1[2]),
              projWL(p2[0], p2[1], p2[2]),
              projWL(p3[0], p3[1], p3[2]),
            ],
            depth: m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
            lum,
          });
        }
      }

      faces.sort((u, v) => v.depth - v.depth);
      const maxI = HAND_RAMP.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, HAND_RAMP[i0], frac > 0.34 && frac < 0.70 ? HAND_RAMP[i1] : undefined);
      }

      // Rounded fingertip pad tucking into the palm crease
      const tipCenter = ptOnFinger(1, 0);
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(tipCenter[0] + Math.cos(a) * rRad * 0.62, tipCenter[1] + Math.sin(a) * rY * 0.90, tipCenter[2]));
      }
      fillPoly(tipPts, HAND_RAMP[2], HAND_RAMP[1]);

      // Sculpted PIP knuckle highlight cap & crisp vertical joint crease right behind the knuckle
      const kHi0 = ptOnFinger(0.32, 0.35);
      const kHi1 = ptOnFinger(0.41, 0.30);
      const pHi0 = projWL(kHi0[0], kHi0[1], kHi0[2]);
      const pHi1 = projWL(kHi1[0], kHi1[1], kHi1[2]);
      drawLinePx(pHi0[0], pHi0[1], pHi1[0], pHi1[1], '#736c82');

      const cTop = ptOnFinger(0.48, 0.36);
      const cBot = ptOnFinger(0.48, -0.36);
      const pcTop = projWL(cTop[0], cTop[1], cTop[2]);
      const pcBot = projWL(cBot[0], cBot[1], cBot[2]);
      drawLinePx(pcTop[0], pcTop[1], pcBot[0], pcBot[1], '#1b1822');

      // Secondary DIP knuckle accent before the fingertip
      const dHi = ptOnFinger(0.76, 0.28);
      const pdHi = projWL(dHi[0], dHi[1], dHi[2]);
      setPx(Math.round(pdHi[0]), Math.round(pdHi[1]), hexRgb('#686175'));
    };

    // Smooth 3D curve tube with an optional mid-curve knuckle swell for the articulated thumb
    const drawCurveTube = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      r0: number,
      r2: number,
      steps: number,
      ramp: string[],
      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.22,
      knuckleT = 0.50,
      baseMaskOut?: Uint8Array
    ) => {
      const samplePos = (t: number): [number, number, number] => {
        const u = 1 - t;
        return [
          u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
          u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
          u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
        ];
      };
      const sampleTan = (t: number): [number, number, number] => {
        const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
        const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
        const tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
        const len = Math.hypot(tx, ty, tz) || 1;
        return [tx / len, ty / len, tz / len];
      };
      const ringSegs = 10;
      const faces: { pts: [number, number][]; depth: number; lum: number; isTip: boolean }[] = [];

      const frameAt = (t: number) => {
        const c = samplePos(t);
        const tan = sampleTan(t);
        let ux = 0, uy = 1, uz = 0;
        if (Math.abs(tan[1]) > 0.92) {
          ux = 0; uy = 0; uz = 1;
        }
        let bx = tan[1] * uz - tan[2] * uy;
        let by = tan[2] * ux - tan[0] * uz;
        let bz = tan[0] * uy - tan[1] * ux;
        const bLen = Math.hypot(bx, by, bz) || 1;
        bx /= bLen; by /= bLen; bz /= bLen;
        const nx = by * tan[2] - bz * tan[1];
        const ny = bz * tan[0] - bx * tan[2];
        const nz = bx * tan[1] - by * tan[0];
        const kSwell = Math.exp(-Math.pow((t - knuckleT) / 0.16, 2)) * 0.0036;
        const r = r0 + (r2 - r0) * t + kSwell;
        return { c, b: [bx, by, bz] as [number, number, number], n: [nx, ny, nz] as [number, number, number], r };
      };

      const rings = Array.from({ length: steps + 1 }, (_, i) => frameAt(i / steps));
      const ldx = -0.38;
      const ldy = 0.78;
      const ldz = -0.50;

      for (let si = 0; si < steps; si++) {
        const f0 = rings[si];
        const f1 = rings[si + 1];
        const tm = (si + 0.5) / steps;
        const kGlow = Math.exp(-Math.pow((tm - knuckleT) / 0.15, 2)) * 0.16;
        for (let ri = 0; ri < ringSegs; ri++) {
          const a0 = (ri / ringSegs) * Math.PI * 2;
          const a1 = ((ri + 1) / ringSegs) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
          const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
          const cam = Math.cos(am), sam = Math.sin(am);

          const nrmX = f0.b[0] * cam + f0.n[0] * sam;
          const nrmY = f0.b[1] * cam + f0.n[1] * sam;
          const nrmZ = f0.b[2] * cam + f0.n[2] * sam;
          const mx = (f0.c[0] + f1.c[0]) * 0.5 + nrmX * (f0.r + f1.r) * 0.5;
          const my = (f0.c[1] + f1.c[1]) * 0.5 + nrmY * (f0.r + f1.r) * 0.5;
          const mz = (f0.c[2] + f1.c[2]) * 0.5 + nrmZ * (f0.r + f1.r) * 0.5;
          if (nrmX * -mx + nrmY * -my + nrmZ * -mz < -0.05) continue;

          const mk = (f: typeof f0, ca: number, sa: number) =>
            projWL(
              f.c[0] + (f.b[0] * ca + f.n[0] * sa) * f.r,
              f.c[1] + (f.b[1] * ca + f.n[1] * sa) * f.r,
              f.c[2] + (f.b[2] * ca + f.n[2] * sa) * f.r
            );
          const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.48 + 0.46 + kGlow));
          faces.push({
            pts: [mk(f0, ca0, sa0), mk(f1, ca0, sa0), mk(f1, ca1, sa1), mk(f0, ca1, sa1)],
            depth: mx * mx + my * my + mz * mz,
            lum,
            isTip: tm >= tipMaskStartT,
          });
        }
      }

      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        activeMask = f.isTip ? (tipMaskOut ?? null) : (baseMaskOut ?? null);
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.34 && frac < 0.70 ? ramp[i1] : undefined);
      }

      // Rounded thumb tip pad
      activeMask = tipMaskOut ?? null;
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
      }
      fillPoly(tipPts, ramp[3], ramp[2]);

      // Defined thumb IP knuckle highlight + subtle dark bend crease
      const kPos = samplePos(knuckleT);
      const kA = projWL(kPos[0] - 0.005, kPos[1] + 0.009, kPos[2] - 0.014);
      const kB = projWL(kPos[0] + 0.006, kPos[1] + 0.005, kPos[2] - 0.014);
      drawLinePx(kA[0], kA[1], kB[0], kB[1], '#736c82');
      const crA = projWL(kPos[0] + 0.004, kPos[1] + 0.002, kPos[2] - 0.015);
      const crB = projWL(kPos[0] + 0.009, kPos[1] - 0.008, kPos[2] - 0.015);
      drawLinePx(crA[0], crA[1], crB[0], crB[1], '#100e14');
      activeMask = null;
    };

    // 7A. BEEFY MATTE-CHARCOAL FOREARM & COMPACT ARMORED BRONZE CUFF (clearly visible in lower-right)
    const forearmCuffMask = new Uint8Array(WL_W * WL_H);
    activeMask = forearmCuffMask;

    // Thick suit forearm sweeping boldly into frame from bottom-right
    drawArmTube(
      { cx: 0.585, cy: -0.402, rx: 0.098, ry: 0.088, z: 0.50 },
      { cx: 0.628, cy: -0.456, rx: 0.078, ry: 0.068, z: 0.75 },
      HAND_RAMP,
      16
    );
    // Compact bronze-olive armored cuff ring (z=0.75..0.84) with stepped overhang over the pinched wrist
    drawArmTube(
      { cx: 0.628, cy: -0.456, rx: 0.079, ry: 0.070, z: 0.748 },
      { cx: 0.638, cy: -0.478, rx: 0.065, ry: 0.058, z: 0.842 },
      CUFF_RAMP,
      14
    );
    // Dark seam between charcoal forearm and bronze cuff + two cuff rib lines
    for (const f of [0.04, 0.42, 0.76]) {
      const cz = 0.75 + f * 0.09;
      const cxC = 0.628 + f * 0.010;
      const cyC = -0.456 - f * 0.022;
      const a = projWL(cxC - 0.044, cyC + 0.024, cz - 0.018);
      const b = projWL(cxC + 0.040, cyC - 0.030, cz - 0.018);
      drawLinePx(a[0], a[1], b[0], b[1], f < 0.1 ? '#0e0d12' : '#211b13');
    }
    outlineMask(forearmCuffMask, '#0d1117');

    // 7B. DISTINCT PINCHED WRIST JOINT + FLARED GLOVED HAND / PALM MASS (breaks the continuous tube!)
    const wristHandMask = new Uint8Array(WL_W * WL_H);
    activeMask = wristHandMask;

    // Narrowed wrist emerging from inside the bronze cuff
    drawArmTube(
      { cx: 0.638, cy: -0.479, rx: 0.048, ry: 0.043, z: 0.840 },
      { cx: 0.633, cy: -0.486, rx: 0.041, ry: 0.037, z: 0.902 },
      HAND_RAMP,
      12
    );
    // Dark articulated wrist-cinch strap right at the narrowest point of the wrist
    drawArmTube(
      { cx: 0.636, cy: -0.482, rx: 0.047, ry: 0.042, z: 0.858 },
      { cx: 0.634, cy: -0.485, rx: 0.044, ry: 0.039, z: 0.884 },
      ['#0b0b0f', '#141319', '#1e1c25'],
      12
    );
    // Two-stage gloved hand / metacarpal palm raised cleanly to pinky level (no sagging below grip)
    drawArmTube(
      { cx: 0.633, cy: -0.482, rx: 0.044, ry: 0.042, z: 0.898 },
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.945 },
      { cx: LX + 0.046, cy: -0.476, rx: 0.048, ry: 0.059, z: 1.004 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the hand
    const wfA = projWL(0.618, -0.448, 0.896);
    const wfB = projWL(0.644, -0.510, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight along the upper back of the glove
    const dpA = projWL(0.606, -0.436, 0.958);
    const dpB = projWL(0.624, -0.452, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7B-2. Re-layer lower steel handle & pommel IN FRONT of the palm/heel (and behind the wrapped fingers)
    const lowerHandleMask = new Uint8Array(WL_W * WL_H);
    activeMask = lowerHandleMask;
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.582, -0.445, 0.026, 0.028, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 16);
    outlineMask(lowerHandleMask, '#0d1117');

    // 7C. FOUR THICKER WRAPPED FINGERS — raised start (+0.013) & gentler slope (+0.006) so they tilt slightly
    //     downward in perspective while aligning cleanly with the right side of the thicker hand
    const fingerSpecs = [
      { yStart: -0.522, ySlope: 0.006, rWrap: 0.0312, rRad: 0.0132, rY: 0.0130, aStart: camAng - 1.64, aEnd: camAng + 0.45 }, // pinky
      { yStart: -0.493, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0138, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.47 }, // ring
      { yStart: -0.464, ySlope: 0.006, rWrap: 0.0334, rRad: 0.0144, rY: 0.0144, aStart: camAng - 1.74, aEnd: camAng + 0.48 }, // middle
      { yStart: -0.435, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0140, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.46 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawWrappedFinger(fs.yStart, fs.ySlope, fs.rWrap, fs.rRad, fs.rY, fs.aStart, fs.aEnd);
      outlineMask(fMask, '#0d1117');
    }

    // 7D. FULL-LENGTH ARTICULATED GLOVED THUMB — originates high on the upper radial side of the thicker hand
    //     and crosses horizontally across the index/middle junction without slicing down into the lower palm
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    const thumbBaseMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.624, -0.448, 0.938],
      [0.588, -0.422, 0.966],
      [LX - 0.036, -0.432, LZ - 0.052],
      0.022,
      0.0132,
      12,
      HAND_RAMP,
      thumbTipMask,
      0.30,
      0.50,
      thumbBaseMask
    );
    outlineMaskExcluding(thumbTipMask, thumbBaseMask, '#0d1117');
    // Subtle upper thumb-web crease seated high on the hand
    const webA = projWL(0.606, -0.444, 0.954);
    const webB = projWL(0.618, -0.462, 0.942);
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');
    activeMask = null;

    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS
    const alphaCopy = new Uint8Array(WL_W * WL_H);
    for (let i = 0; i < WL_W * WL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
    const outRgb = hexRgb('#0d1117');
    for (let y = 1; y < WL_H - 1; y++) {
      for (let x = 1; x < WL_W - 1; x++) {
        const idx = y * WL_W + x;
        if (alphaCopy[idx] !== 0) continue;
        if (
          alphaCopy[idx - 1] ||
          alphaCopy[idx + 1] ||
          alphaCopy[idx - WL_W] ||
          alphaCopy[idx + WL_W]
        ) {
          setPx(x, y, outRgb);
        }
      }
    }

    g.putImageData(img, 0, 0);
    if (typeof window !== 'undefined') {
      const w = window as unknown as Record<string, unknown>;
      const list = (w.__lanternCanvases as HTMLCanvasElement[] | undefined) ?? [];
      list.push(c);
      w.__lanternCanvases = list;
      w.__exportLanternPngs = () => {
        const canvases = (w.__lanternCanvases as HTMLCanvasElement[] | undefined) ?? [];
        canvases.forEach((canvas, idx) => {
          const a = document.createElement('a');
          a.download = `lantern_${idx}.png`;
          a.href = canvas.toDataURL('image/png');
          a.click();
        });
      };
    }
    return c;
  };

  const cardMonument = bakeFogTiers(40, 56, (px) => {
    // Heavy stepped concrete plinth base
    rect(px, 2, 49, 36, 7, 36, 40, 46);
    rect(px, 4, 46, 32, 3, 48, 53, 60);
    // Outer oxidized steel monolith slab (x=6..33, y=3..46)
    rect(px, 6, 3, 28, 43, 56, 62, 70);
    // Bevel highlight & shadow edges
    rect(px, 6, 3, 28, 1, 86, 94, 104);
    rect(px, 6, 3, 1, 43, 78, 86, 96);
    rect(px, 33, 3, 1, 43, 30, 34, 40);
    // Oxidized rust streaks along frame plates
    rect(px, 7, 10, 3, 9, 96, 56, 42);
    rect(px, 30, 24, 3, 11, 92, 52, 38);
    rect(px, 8, 37, 10, 2, 88, 50, 38);
    // Deep recessed dark card aperture (x=10..29, y=8..40)
    rect(px, 10, 8, 20, 32, 14, 18, 24);
    // Inner card border bevel
    rect(px, 11, 9, 18, 1, 34, 42, 52);
    rect(px, 11, 9, 1, 30, 30, 38, 46);
    // Cross-beam & upper scale divider (matching x24 relic card architecture)
    rect(px, 10, 25, 20, 3, 52, 58, 66);
    rect(px, 10, 25, 20, 1, 76, 84, 94);
    rect(px, 19, 9, 2, 16, 48, 54, 62);
    // Corner anchor bolts
    rect(px, 7, 5, 2, 2, 98, 106, 116);
    rect(px, 31, 5, 2, 2, 98, 106, 116);
    rect(px, 7, 42, 2, 2, 98, 106, 116);
    rect(px, 31, 42, 2, 2, 98, 106, 116);
    // Emissive cyan scale-index sigil & telemetry bar inside recess
    rect(px, 14, 14, 2, 6, 56, 210, 242, true);
    rect(px, 24, 14, 2, 6, 56, 210, 242, true);
    rect(px, 16, 19, 8, 2, 56, 210, 242, true);
    rect(px, 13, 32, 14, 2, 42, 178, 214, true);
    rect(px, 16, 36, 8, 1, 28, 130, 164, true);
  });
  const obsBooth = bakeFogTiers(44, 40, (px) => {
    // Concrete curb foundation
    rect(px, 1, 36, 42, 4, 34, 38, 44);
    // Main concrete & steel enclosure body (x=3..40, y=10..36)
    rect(px, 3, 10, 38, 26, 46, 51, 58);
    // Overhanging ribbed steel roof canopy (x=1..42, y=6..10)
    rect(px, 1, 6, 42, 4, 64, 70, 78);
    rect(px, 1, 6, 42, 1, 92, 100, 110);
    rect(px, 2, 9, 40, 1, 24, 28, 34);
    // Recessed observation window bay (x=6..37, y=13..26)
    rect(px, 6, 13, 32, 13, 10, 14, 20);
    // Diagonal glass reflection highlights
    rect(px, 9, 15, 2, 4, 32, 46, 58);
    rect(px, 22, 15, 2, 4, 32, 46, 58);
    rect(px, 33, 15, 2, 4, 32, 46, 58);
    // Heavy vertical steel window mullions
    rect(px, 16, 13, 2, 13, 52, 58, 66);
    rect(px, 28, 13, 2, 13, 52, 58, 66);
    // Glowing green phosphor workstation monitor silhouette inside glass
    rect(px, 9, 21, 6, 3, 34, 158, 122, true);
    rect(px, 20, 22, 6, 2, 26, 126, 98, true);
    // Crimson recording status LED upper-right of window frame
    rect(px, 38, 11, 2, 2, 232, 44, 48, true);
    // Lower armored louver vents & access hatch seam
    rect(px, 7, 29, 12, 5, 32, 36, 42);
    rect(px, 8, 30, 10, 1, 20, 24, 28);
    rect(px, 8, 32, 10, 1, 20, 24, 28);
    rect(px, 23, 28, 14, 8, 40, 45, 52);
    rect(px, 25, 31, 2, 2, 84, 92, 102);
  });
  const stalkerIdle = bakeFogTiers(36, 72, (px) => {
    // Legacy horned minotaur fallback
    rect(px, 4, 6, 3, 9, 178, 168, 146);
    rect(px, 29, 6, 3, 9, 178, 168, 146);
    rect(px, 6, 12, 7, 3, 152, 142, 122);
    rect(px, 23, 12, 7, 3, 152, 142, 122);
    rect(px, 12, 11, 12, 12, 142, 134, 116);
    rect(px, 14, 15, 2, 2, 196, 34, 30, true);
    rect(px, 20, 15, 2, 2, 196, 34, 30, true);
    rect(px, 8, 22, 20, 26, 34, 30, 36);
    rect(px, 15, 29, 6, 8, 112, 28, 22, true);
    rect(px, 10, 48, 6, 22, 28, 26, 32);
    rect(px, 20, 48, 6, 22, 28, 26, 32);
  });
  const stalkerAlert = bakeFogTiers(36, 72, (px) => {
    rect(px, 4, 8, 3, 9, 186, 174, 152);
    rect(px, 29, 8, 3, 9, 186, 174, 152);
    rect(px, 6, 14, 7, 3, 152, 142, 122);
    rect(px, 23, 14, 7, 3, 152, 142, 122);
    rect(px, 12, 13, 12, 12, 142, 134, 116);
    rect(px, 13, 17, 3, 2, 244, 32, 32, true);
    rect(px, 20, 17, 3, 2, 244, 32, 32, true);
    rect(px, 8, 24, 20, 24, 38, 28, 32);
    rect(px, 14, 30, 8, 9, 238, 62, 28, true);
    rect(px, 10, 48, 6, 22, 28, 26, 32);
    rect(px, 20, 48, 6, 22, 28, 26, 32);
  });

  MEGA_PIXEL_SPRITES = {
    chainBase,
    chainLink,
    conduitBase,
    conduitSeg,
    pylonOff,
    pylonOn,
    bulkheadA,
    bulkheadB,
    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),
    workLampMeta,
    ...(() => {
      // True 1-point perspective pixel-art Arc-Lance (264x160 -> 792x480 at 3x scale)
      // Cylindrical & chamfered rifle silhouette (HL1/MP40 posture: left support arm only, sleek stock off bottom-right)
      const AL_W = 264;
      const AL_H = 160;
      const AL_VPX = 24;
      const AL_VPY = 8;
      const AL_FOCAL = 228;
      const projAL = (x: number, y: number, z: number): [number, number] => [
        AL_VPX + (x / z) * AL_FOCAL,
        AL_VPY - (y / z) * AL_FOCAL,
      ];

      // Bilinear helper for points lying flush on the slanted left face of the underside magazine
      const cartPt = (s: number, t: number): [number, number] => {
        const y = (-0.316 * (1 - s) + -0.310 * s) * (1 - t) + (-0.242 * (1 - s) + -0.236 * s) * t;
        const z = (0.805 * (1 - s) + 0.885 * s) * (1 - t) + (0.795 * (1 - s) + 0.875 * s) * t;
        return projAL(0.1815, y, z);
      };

      // Helper for tapered perspective quads along the flank power conduit between steel clamps
      const makeConduitQuad = (z0: number, z1: number, rScale: number): [number, number][] => {
        const sample = (z: number) => {
          const f = (z - 0.60) / (1.07 - 0.60);
          return {
            cx: 0.152 + f * 0.002,
            cy: -0.168 + f * 0.002,
            r: (0.009 - f * 0.001) * rScale,
          };
        };
        const a = sample(z0);
        const b = sample(z1);
        const k = 0.68;
        return [
          projAL(a.cx - a.r * k, a.cy - a.r * k, z0),
          projAL(b.cx - b.r * k, b.cy - b.r * k, z1),
          projAL(b.cx + b.r * k, b.cy + b.r * k, z1),
          projAL(a.cx + a.r * k, a.cy + a.r * k, z0),
        ];
      };

      // 4 top bridge LED cells seated cleanly forward of the U-shaped rear iron sights (z=0.668..0.974)
      const ledSpans: [number, number][] = [
        [0.910, 0.974],
        [0.830, 0.894],
        [0.750, 0.814],
        [0.668, 0.732],
      ];
      const topQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.0725): [number, number][] => [
        projAL(x0, y, z0),
        projAL(x0, y, z1),
        projAL(x1, y, z1),
        projAL(x1, y, z0),
      ];

      const arcLanceMeta = {
        muzzle: [projAL(0.22, -0.152, 1.86)[0] + 22, projAL(0.22, -0.152, 1.86)[1] - 4] as [number, number],
        prongL: [projAL(0.168, -0.152, 1.84)[0] + 22, projAL(0.168, -0.152, 1.84)[1] - 3] as [number, number],
        prongR: [projAL(0.272, -0.152, 1.84)[0] + 22, projAL(0.272, -0.152, 1.84)[1] - 5] as [number, number],
        ledQuads: [] as { bezel: [number, number][]; full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][]; center: [number, number] }[],
        cartridgeQuads: [] as { full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][] }[],
        conduitQuads: [] as { outer: [number, number][]; core: [number, number][] }[],
        ventQuads: [] as [number, number][][],
        vents: [] as [number, number][],
        ventGlowHot: undefined as HTMLCanvasElement | undefined,
        ventGlowWarn: undefined as HTMLCanvasElement | undefined,
      };

      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = AL_W;
        c.height = AL_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(AL_W, AL_H);
        const buf = img.data;

        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };

        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= AL_W || iy < 0 || iy >= AL_H) return;
          const o = (iy * AL_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };

        const fillRectPx = (x: number, y: number, w: number, h: number, hex: string) => {
          const rgb = hexRgb(hex);
          const x0 = Math.max(0, Math.round(x));
          const y0 = Math.max(0, Math.round(y));
          const x1 = Math.min(AL_W, Math.round(x + w));
          const y1 = Math.min(AL_H, Math.round(y + h));
          for (let yy = y0; yy < y1; yy++) {
            for (let xx = x0; xx < x1; xx++) setPx(xx, yy, rgb);
          }
        };

        const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
          const rgb = hexRgb(hex);
          let ix0 = Math.round(x0);
          let iy0 = Math.round(y0);
          const ix1 = Math.round(x1);
          const iy1 = Math.round(y1);
          const dx = Math.abs(ix1 - ix0);
          const dy = Math.abs(iy1 - iy0);
          const sx = ix0 < ix1 ? 1 : -1;
          const sy = iy0 < iy1 ? 1 : -1;
          let err = dx - dy;
          for (let guard = 0; guard < 600; guard++) {
            setPx(ix0, iy0, rgb);
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) {
              err -= dy;
              ix0 += sx;
            }
            if (e2 < dx) {
              err += dx;
              iy0 += sy;
            }
          }
        };

        const fillPoly = (
          pts: [number, number][],
          hex: string,
          ditherHex?: string,
          outlineHex?: string
        ) => {
          if (pts.length < 3) return;
          const rgb = hexRgb(hex);
          const dRgb = ditherHex ? hexRgb(ditherHex) : null;
          let minY = AL_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(AL_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(AL_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) {
                const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                setPx(x, y, useD ? dRgb! : rgb);
              }
            }
          }
          if (outlineHex) {
            for (let i = 0; i < pts.length; i++) {
              const a = pts[i];
              const b = pts[(i + 1) % pts.length];
              drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
            }
          }
        };

        // Smooth cylindrical/elliptical 3D tube with soft directional shading (eliminates boxy edges)
        const drawTube3D = (
          a: { cx: number; cy: number; rx: number; ry: number; z: number },
          b: { cx: number; cy: number; rx: number; ry: number; z: number },
          ramp: string[],
          segs = 12,
          capNear?: string
        ) => {
          const lx = -0.32;
          const ly = 0.88;
          const lz = -0.35;
          const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
          for (let i = 0; i < segs; i++) {
            const t0 = (i / segs) * Math.PI * 2;
            const t1 = ((i + 1) / segs) * Math.PI * 2;
            const tm = (t0 + t1) * 0.5;
            const nx = Math.cos(tm);
            const ny = Math.sin(tm);
            // Backface cull approximate against camera at origin
            const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
            const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
            const mz = (a.z + b.z) * 0.5;
            if (nx * -mx + ny * -my < -0.05) continue;

            const p0 = projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
            const p1 = projAL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
            const p2 = projAL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
            const p3 = projAL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
            const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly - 0.1 * lz) * 0.5 + 0.52));
            faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
          }
          faces.sort((u, v) => v.depth - u.depth);
          const maxI = ramp.length - 1;
          for (const f of faces) {
            const scaled = f.lum * maxI;
            const i0 = Math.min(maxI, Math.floor(scaled));
            const i1 = Math.min(maxI, i0 + 1);
            const frac = scaled - i0;
            fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
          }
          if (capNear) {
            const capPts: [number, number][] = [];
            for (let i = 0; i < segs; i++) {
              const t0 = (i / segs) * Math.PI * 2;
              capPts.push(projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z));
            }
            fillPoly(capPts, capNear);
          }
        };

        // Soft-edged 3D beveled box (internal edges stay clean metallic tones, never heavy cartoon borders)
        const drawBox3D = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; topDither?: string }
        ) => {
          const e = cols.edge;
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fBR = projAL(x1, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);

          if (cols.right) fillPoly([nBR, fBR, fTR, nTR], cols.right, undefined, e);
          fillPoly([nBL, fBL, fTL, nTL], cols.left, undefined, e);
          fillPoly([nTL, fTL, fTR, nTR], cols.top, cols.topDither, e);
          if (cols.rear) fillPoly([nBL, nBR, nTR, nTL], cols.rear, undefined, e);
        };

        const drawSeam3D = (
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          dark = '#141c26',
          hi?: string
        ) => {
          const a = projAL(x0, y0, z0);
          const b = projAL(x1, y1, z1);
          drawLinePx(a[0], a[1], b[0], b[1], dark);
          if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
        };

        const drawRivet3D = (x: number, y: number, z: number) => {
          const [rx, ry] = projAL(x, y, z);
          const ix = Math.round(rx);
          const iy = Math.round(ry);
          setPx(ix, iy, hexRgb('#94a3b8'));
          setPx(ix + 1, iy, hexRgb('#64748b'));
          setPx(ix, iy + 1, hexRgb('#1e293b'));
        };

        const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
        const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
        const COPPER_RAMP = firing
          ? ['#6b2908', '#9a3c0c', '#c75916', '#ea8424', '#fbbf24', '#fef08a']
          : ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
        const GLOVE_RAMP = ['#101013', '#19181c', '#252429', '#343239', '#46434c'];
        const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

        // Tapered 3D prism helper for angled underside magazine & mechanical housings
        const drawPrism3D = (
          a: { x0: number; x1: number; y0: number; y1: number; z: number },
          b: { x0: number; x1: number; y0: number; y1: number; z: number },
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; leftDither?: string }
        ) => {
          const e = cols.edge;
          const aBL = projAL(a.x0, a.y0, a.z);
          const aBR = projAL(a.x1, a.y0, a.z);
          const aTL = projAL(a.x0, a.y1, a.z);
          const aTR = projAL(a.x1, a.y1, a.z);
          const bBL = projAL(b.x0, b.y0, b.z);
          const bBR = projAL(b.x1, b.y0, b.z);
          const bTL = projAL(b.x0, b.y1, b.z);
          const bTR = projAL(b.x1, b.y1, b.z);
          if (cols.right) fillPoly([aBR, bBR, bTR, aTR], cols.right, undefined, e);
          fillPoly([aBL, bBL, bTL, aTL], cols.left, cols.leftDither, e);
          fillPoly([aTL, bTL, bTR, aTR], cols.top, undefined, e);
          if (cols.rear) fillPoly([aBL, aBR, aTR, aTL], cols.rear, undefined, e);
        };

        // ====================================================================
        // 1. FORWARD STREAMLINED RAIL PRONGS (OPEN FORK GAP z=1.60..1.88)
        // ====================================================================
        // Far (right) tapered tungsten rail prong extending cleanly past the bore
        drawTube3D(
          { cx: 0.274, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.274, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );
        // Inner cyan electrode rail facing the open fork gap on the right prong
        fillPoly(
          [
            projAL(0.260, -0.158, 1.44),
            projAL(0.260, -0.158, 1.86),
            projAL(0.260, -0.145, 1.86),
            projAL(0.260, -0.145, 1.44),
          ],
          firing ? '#ffffff' : '#38bdf8'
        );

        // Cylindrical inner plasma bore stops at z=1.60, leaving a true open fork gap ahead of it
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.026, ry: 0.024, z: 1.38 },
          { cx: 0.22, cy: -0.156, rx: 0.021, ry: 0.019, z: 1.60 },
          firing ? ['#0369a1', '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff'] : DARK_STEEL,
          10
        );
        fillPoly(
          [
            projAL(0.205, -0.140, 1.38),
            projAL(0.205, -0.140, 1.60),
            projAL(0.235, -0.140, 1.60),
            projAL(0.235, -0.140, 1.38),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tapered tungsten rail prong (naturally occludes behind-sprite spark & flash)
        drawTube3D(
          { cx: 0.166, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.166, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );

        // Tall tapered front sight post seated behind the fork gap on the forward collar (z=1.42..1.49)
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.228, -0.128, 1.42),
            projAL(0.224, -0.088, 1.45),
            projAL(0.216, -0.088, 1.45),
          ],
          '#55667a',
          '#3d4c5e',
          '#111822'
        );
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.216, -0.088, 1.45),
            projAL(0.216, -0.088, 1.50),
            projAL(0.212, -0.128, 1.50),
          ],
          '#273342'
        );

        // ====================================================================
        // 2. CYLINDRICAL RIBBED HANDGUARD & THREE ROUND COPPER INDUCTION COILS
        // ====================================================================
        // Lower cylindrical ribbed handguard shroud (where left hand cradles underneath)
        drawTube3D(
          { cx: 0.22, cy: -0.184, rx: 0.056, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.174, rx: 0.046, ry: 0.036, z: 1.46 },
          DARK_STEEL,
          12
        );
        // Upper cylindrical barrel jacket underneath the copper coils
        drawTube3D(
          { cx: 0.22, cy: -0.154, rx: 0.052, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.154, rx: 0.044, ry: 0.038, z: 1.44 },
          STEEL_RAMP,
          12
        );

        // Three genuine ROUND bulging copper induction coils (far to near)
        const coilRings: [number, number][] = [
          [1.32, 1.40],
          [1.19, 1.27],
          [1.06, 1.14],
        ];
        for (const [zn, zf] of coilRings) {
          // Dark machined cooling collar
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zn - 0.015 },
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zf + 0.015 },
            DARK_STEEL,
            12
          );
          // Wound cylindrical copper induction ring
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.068, ry: 0.056, z: zn },
            { cx: 0.22, cy: -0.154, rx: 0.066, ry: 0.055, z: zf },
            COPPER_RAMP,
            14
          );
          // Slim top steel tension strap across the crown of each copper ring
          drawBox3D(0.206, 0.234, -0.100, -0.094, zn, zf, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // ====================================================================
        // 3. LEFT SUPPORT ARM & GLOVED HAND (diagonally cradling under handguard
        //    from bottom-center-left — directly matching HL1 M16 / MP40 posture)
        // ====================================================================
        // Gloved fingers cupping the far-lower curve of the handguard
        drawTube3D(
          { cx: 0.195, cy: -0.228, rx: 0.052, ry: 0.024, z: 1.00 },
          { cx: 0.205, cy: -0.216, rx: 0.048, ry: 0.022, z: 1.24 },
          GLOVE_RAMP,
          10
        );
        // Sculpted curved left thumb wrapping naturally up the left side of the handguard
        drawTube3D(
          { cx: 0.154, cy: -0.205, rx: 0.018, ry: 0.016, z: 0.99 },
          { cx: 0.152, cy: -0.172, rx: 0.014, ry: 0.013, z: 1.19 },
          GLOVE_RAMP,
          8
        );
        // Gloved palm heel bridging wrist into the underside of the foregrip
        drawTube3D(
          { cx: 0.148, cy: -0.244, rx: 0.044, ry: 0.032, z: 0.93 },
          { cx: 0.172, cy: -0.222, rx: 0.046, ry: 0.028, z: 1.06 },
          GLOVE_RAMP,
          10
        );
        // Ridged bronze-olive industrial wrist cuff (clean contrast separating limb from weapon)
        drawTube3D(
          { cx: 0.118, cy: -0.266, rx: 0.052, ry: 0.042, z: 0.80 },
          { cx: 0.146, cy: -0.244, rx: 0.047, ry: 0.036, z: 0.94 },
          CUFF_RAMP,
          12
        );
        // Dark ribbed vent slits along the armored wrist cuff (nod to classic suit cuff detail)
        for (let ci = 0; ci < 3; ci++) {
          const cz = 0.83 + ci * 0.034;
          drawSeam3D(0.088 + ci * 0.008, -0.254 + ci * 0.006, cz, 0.132 + ci * 0.008, -0.228 + ci * 0.006, cz, '#181410');
        }
        // Tapered heavy suit forearm sweeping smoothly from bottom-center-left up into the cuff
        drawTube3D(
          { cx: -0.025, cy: -0.370, rx: 0.072, ry: 0.058, z: 0.34 },
          { cx: 0.118, cy: -0.266, rx: 0.050, ry: 0.040, z: 0.81 },
          GLOVE_RAMP,
          12
        );
        // Cuff contour shaded naturally by drawTube3D without protruding edge line

        // ====================================================================
        // 4A. UNDERSIDE HIGH-VOLTAGE AMMO CARTRIDGE / CAPACITOR MAGAZINE
        //     Canted forward beneath the receiver behind the left wrist cuff
        // ====================================================================
        // Heavy copper/bronze bottom contact baseplate of the cartridge
        drawPrism3D(
          { x0: 0.180, x1: 0.260, y0: -0.362, y1: -0.336, z: 0.77 },
          { x0: 0.180, x1: 0.260, y0: -0.354, y1: -0.328, z: 0.97 },
          {
            top: '#a85525',
            left: '#7c3a18',
            leftDither: '#96471d',
            rear: '#8f4820',
          }
        );
        // Main canted gunmetal capacitor cartridge body dropping out of the mag well
        drawPrism3D(
          { x0: 0.184, x1: 0.256, y0: -0.338, y1: -0.214, z: 0.75 },
          { x0: 0.184, x1: 0.256, y0: -0.330, y1: -0.210, z: 0.94 },
          {
            top: '#384657',
            left: '#25303f',
            leftDither: '#1d2734',
            rear: '#2e3b4d',
          }
        );
        // Horizontal structural ribs across the cartridge flank
        for (let mr = 0; mr < 3; mr++) {
          const my = -0.244 - mr * 0.032;
          drawSeam3D(0.183, my, 0.76, 0.183, my + 0.006, 0.94, '#111822', '#44556b');
        }
        // Recessed glowing cyan charge-cell window along left face of the cartridge
        fillPoly(
          [
            projAL(0.183, -0.316, 0.805),
            projAL(0.183, -0.310, 0.885),
            projAL(0.183, -0.236, 0.875),
            projAL(0.183, -0.242, 0.795),
          ],
          '#0c131c'
        );
        fillPoly(
          [
            projAL(0.182, -0.308, 0.818),
            projAL(0.182, -0.303, 0.872),
            projAL(0.182, -0.244, 0.864),
            projAL(0.182, -0.249, 0.810),
          ],
          '#0d1520',
          '#131f2e'
        );
        // Horizontal cell divider bars across the glowing cartridge window
        for (let cb = 0; cb < 3; cb++) {
          const cy = -0.258 - cb * 0.017;
          drawSeam3D(0.181, cy, 0.812, 0.181, cy + 0.004, 0.868, '#0c131c');
        }
        // Flared magazine well locking housing bolted under the receiver
        drawBox3D(0.172, 0.268, -0.238, -0.194, 0.71, 0.96, {
          top: '#3b4a5c',
          left: '#1e2733',
          rear: '#283444',
        });
        // Brass mag-release latch tab on the left flank of the mag well
        drawBox3D(0.165, 0.175, -0.224, -0.204, 0.75, 0.80, {
          top: '#d97706',
          left: '#92400e',
          rear: '#b45309',
        });
        // Carved trigger guard & lower grip housing behind the cartridge (z=0.56..0.72)
        drawBox3D(0.194, 0.246, -0.278, -0.264, 0.56, 0.72, {
          top: '#2b3644',
          left: '#161e28',
          rear: '#1f2834',
        });
        drawBox3D(0.194, 0.246, -0.268, -0.214, 0.69, 0.72, {
          top: '#2b3644',
          left: '#161e28',
        });
        // Rear pistol grip neck descending cleanly below the trigger guard
        drawPrism3D(
          { x0: 0.186, x1: 0.254, y0: -0.345, y1: -0.210, z: 0.45 },
          { x0: 0.188, x1: 0.252, y0: -0.335, y1: -0.210, z: 0.57 },
          { top: '#1e2733', left: '#141a22', rear: '#1b232e' }
        );

        // ====================================================================
        // 4B. SCULPTED RECEIVER CHASSIS & TALL HOLLOW CARRY/CAPACITOR BRIDGE
        // ====================================================================
        // Heavy contoured lower receiver body (wider industrial housing above the mag well)
        drawBox3D(0.160, 0.280, -0.214, -0.172, 0.55, 1.00, {
          top: '#313e4f',
          left: '#1b2430',
          rear: '#25303f',
        });
        // Main rounded-octagonal upper receiver hull
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.54 },
          { cx: 0.22, cy: -0.154, rx: 0.064, ry: 0.048, z: 1.02 },
          STEEL_RAMP,
          12
        );

        // Armored dark-glass power conduit channel along left flank (live emissive core painted in Pass 4B)
        drawTube3D(
          { cx: 0.152, cy: -0.168, rx: 0.009, ry: 0.009, z: 0.60 },
          { cx: 0.154, cy: -0.166, rx: 0.008, ry: 0.008, z: 1.07 },
          DARK_STEEL,
          8
        );
        for (const cz of [0.71, 0.90]) {
          drawTube3D(
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz },
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz + 0.025 },
            STEEL_RAMP,
            8
          );
        }

        // Recessed cooling slots along upper-left receiver chamfer
        for (let vi = 0; vi < 4; vi++) {
          const vz0 = 0.63 + vi * 0.082;
          const vz1 = vz0 + 0.044;
          fillPoly(
            [
              projAL(0.162, -0.144, vz0),
              projAL(0.162, -0.144, vz1),
              projAL(0.174, -0.124, vz1),
              projAL(0.174, -0.124, vz0),
            ],
            firing ? '#38bdf8' : '#0f1620',
            firing ? '#e0f2fe' : undefined
          );
        }

        // Tall M16-inspired carry/capacitor bridge with genuine open sight gap underneath!
        // Front sloped bridge strut
        drawPrism3D(
          { x0: 0.194, x1: 0.246, y0: -0.114, y1: -0.078, z: 0.94 },
          { x0: 0.196, x1: 0.244, y0: -0.114, y1: -0.082, z: 1.01 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Rear thicker aperture-sight bridge strut
        drawPrism3D(
          { x0: 0.190, x1: 0.250, y0: -0.116, y1: -0.072, z: 0.54 },
          { x0: 0.194, x1: 0.246, y0: -0.116, y1: -0.076, z: 0.62 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Elevated top capacitor bridge bar spanning front-to-rear pillars
        drawBox3D(0.192, 0.248, -0.087, -0.074, 0.55, 1.00, {
          top: '#718399',
          topDither: '#5b6c82',
          left: '#2f3d4f',
          rear: '#445468',
        });
        // Pronounced U-shaped rear iron sights flanking the bridge back (also rendered on foreground overlay)
        drawBox3D(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });
        drawBox3D(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawBox3D(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        // Recessed dark bezel channel seated cleanly ahead of the U-sight ears (z=0.64..0.985)
        fillPoly(
          [
            projAL(0.197, -0.073, 0.64),
            projAL(0.197, -0.073, 0.985),
            projAL(0.243, -0.073, 0.985),
            projAL(0.243, -0.073, 0.64),
          ],
          '#090d12'
        );

        // Subtle panel seam & rivets on receiver
        drawSeam3D(0.162, -0.145, 0.78, 0.168, -0.185, 0.78, '#141c26', '#4b5c70');
        drawRivet3D(0.182, -0.112, 0.66);
        drawRivet3D(0.258, -0.112, 0.66);
        drawRivet3D(0.182, -0.112, 0.92);

        // ====================================================================
        // 5. SLEEK TUBULAR BUFFER NECK & SHOULDER STOCK (NO RIGHT ARM!)
        //    Sweeps cleanly off the bottom-right corner like the HL1/MP40 refs
        // ====================================================================
        // Machined locking ring collar behind the receiver
        drawTube3D(
          { cx: 0.22, cy: -0.158, rx: 0.062, ry: 0.048, z: 0.48 },
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.55 },
          DARK_STEEL,
          12
        );
        // Smooth cylindrical rear stock / buffer tube tapering continuously off bottom-right
        drawTube3D(
          { cx: 0.22, cy: -0.166, rx: 0.072, ry: 0.058, z: 0.16 },
          { cx: 0.22, cy: -0.158, rx: 0.056, ry: 0.044, z: 0.49 },
          STEEL_RAMP,
          14
        );
        // Slim top cheek-rib running along the rear stock tube
        drawBox3D(0.204, 0.236, -0.116, -0.106, 0.18, 0.49, {
          top: '#64768c',
          topDither: '#4f6075',
          left: '#2b3644',
        });
        // Subtle lower stock swell running cleanly into the bottom-right corner
        drawTube3D(
          { cx: 0.22, cy: -0.215, rx: 0.054, ry: 0.048, z: 0.16 },
          { cx: 0.22, cy: -0.184, rx: 0.044, ry: 0.036, z: 0.46 },
          DARK_STEEL,
          10
        );

        // ====================================================================
        // 7. CRISP 1PX #0d1117 SILHOUETTE OUTLINE PASS (matches work-lamp craft)
        // ====================================================================
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) {
          alphaCopy[i] = buf[(i << 2) + 3];
        }
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx - AL_W] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        // Firing muzzle flash is rendered strictly BEHIND the gun silhouette in Pass 4B
        // so the tungsten prongs and front sight cleanly frame the blast without occluding the barrel

        g.putImageData(img, 0, 0);
        return c;
      };

      // Transparent foreground U-sight overlay so rear iron-sight ears always occlude the LED cells & glow
      const buildArcLanceRearSight = (): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = AL_W;
        c.height = AL_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(AL_W, AL_H);
        const buf = img.data;

        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };
        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= AL_W || iy < 0 || iy >= AL_H) return;
          const o = (iy * AL_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };
        const fillPoly = (pts: [number, number][], hex: string) => {
          const rgb = hexRgb(hex);
          let minY = AL_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(AL_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(AL_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) setPx(x, y, rgb);
            }
          }
        };
        const drawSightBox = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear: string }
        ) => {
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);
          fillPoly([nBL, fBL, fTL, nTL], cols.left);
          fillPoly([nTL, fTL, fTR, nTR], cols.top);
          fillPoly([nBL, nBR, nTR, nTL], cols.rear);
        };

        // Far (right) ear, lower U-notch saddle, then near (left) ear
        drawSightBox(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawSightBox(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        drawSightBox(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });

        // Crisp 1px #0d1117 outline along top/left/right silhouette of the U-sight ears
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        g.putImageData(img, 0, 0);
        return c;
      };

      const makeRaw = (
        w: number,
        h: number,
        drawFn: (g: CanvasRenderingContext2D) => void,
        addOutline = false
      ): MegaRawSprite => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        drawFn(g);
        const img = g.getImageData(0, 0, w, h);
        const d = img.data;
        const n = w * h;
        const r = new Uint8Array(n);
        const gr = new Uint8Array(n);
        const b = new Uint8Array(n);
        const a = new Uint8Array(n);
        const em = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          const rv = d[i * 4];
          const gv = d[i * 4 + 1];
          const bv = d[i * 4 + 2];
          const av = d[i * 4 + 3];
          r[i] = rv;
          gr[i] = gv;
          b[i] = bv;
          a[i] = av > 127 ? 255 : 0;
          if (av > 127) {
            if (
              (rv > 235 && gv > 235 && bv > 235) ||
              (rv > 225 && gv > 215 && bv > 130) ||
              (rv > 210 && gv < 95 && bv < 95) ||
              (bv > 205 && gv > 175 && rv < 155)
            ) {
              em[i] = 255;
            } else if (
              (rv > 215 && gv > 140 && bv < 95) ||
              (gv > 180 && rv > 110 && bv < 90)
            ) {
              em[i] = 228;
            } else if (
              (bv > 160 && gv > 90 && rv < 80) ||
              (rv > 165 && gv < 110 && bv < 65) ||
              (gv > 115 && bv > 110 && rv < 55)
            ) {
              em[i] = 160;
            }
          }
        }
        if (addOutline) {
          const origA = new Uint8Array(a);
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (origA[idx] !== 0) continue;
              if (
                origA[idx - 1] ||
                origA[idx + 1] ||
                origA[idx - w] ||
                origA[idx + w]
              ) {
                r[idx] = 10;
                gr[idx] = 13;
                b[idx] = 17;
                a[idx] = 255;
                em[idx] = 0;
              }
            }
          }
        }
        return { w, h, r, g: gr, b, a, em };
      };

      type EnemyPose = 'IDLE' | 'ALERT' | 'ALERT2' | 'TELEGRAPH' | 'DEAD';

      // Venusian Vat-Specimen (48x64): Asymmetric sulfuric vat-flesh, crimson sinew, bolted containment collar,
      // fractured brass pressure-visor with glowing ocelli cluster, bone/chitin scythe & shackled claw
      const drawSpecimen = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          // Ruptured bio-husk collapsed in crimson-ochre Venusian ichor
          g.fillStyle = '#4c0f16';
          g.fillRect(5, 53, 37, 8);
          g.fillStyle = '#7f1d1d';
          g.fillRect(9, 55, 29, 5);
          g.fillStyle = '#4a4036';
          g.fillRect(10, 46, 26, 10);
          g.fillStyle = '#746858';
          g.fillRect(13, 47, 19, 6);
          // Exposed broken rib ridges & shattered brass collar
          g.fillStyle = '#bfb49c';
          g.fillRect(16, 48, 2, 5);
          g.fillRect(20, 48, 2, 5);
          g.fillRect(24, 49, 2, 4);
          g.fillStyle = '#334155';
          g.fillRect(29, 47, 7, 7);
          g.fillStyle = '#92400e';
          g.fillRect(30, 48, 5, 2);
          // Fallen bone scythe blade
          g.fillStyle = '#8a7b69';
          g.fillRect(4, 50, 8, 3);
          g.fillStyle = '#cfc3ab';
          g.fillRect(3, 52, 6, 2);
          // Dim residual sulfur-sac ember
          g.fillStyle = '#92400e';
          g.fillRect(11, 44, 5, 4);
          g.fillStyle = '#b45309';
          g.fillRect(12, 45, 3, 2);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const hunch = isTele ? -2 : isAlert ? 1 : 0;

        // Dorsal bulging sulfuric spore-sacs behind left shoulder
        g.fillStyle = '#78350f';
        g.fillRect(25, 11 + hunch, 10, 11);
        g.fillStyle = isTele ? '#f59e0b' : '#b45309';
        g.fillRect(27, 12 + hunch, 7, 8);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#fbbf24' : '#d97706';
        g.fillRect(29, 13 + hunch, 4, 5);
        g.fillRect(31, 10 + hunch, 3, 3);

        // Digitigrade splayed-talon legs
        const lKneeX = 16 + (stride > 0 ? -1 : 0);
        const rKneeX = 27 + (stride < 0 ? 1 : 0);
        const lFootY = mode === 'ALERT2' ? 56 : 59;
        const rFootY = mode === 'ALERT' ? 56 : 59;
        // Thighs
        g.fillStyle = '#4a4036';
        g.fillRect(16, 38 + hunch, 6, 10);
        g.fillRect(25, 38 + hunch, 6, 10);
        g.fillStyle = '#746858';
        g.fillRect(17, 39 + hunch, 4, 7);
        g.fillRect(26, 39 + hunch, 4, 7);
        // Crimson tendons behind knees
        g.fillStyle = '#7f1d1d';
        g.fillRect(lKneeX + 3, 45, 2, 7);
        g.fillRect(rKneeX, 45, 2, 7);
        // Shins
        g.fillStyle = '#5c5246';
        g.fillRect(lKneeX, 47, 5, lFootY - 47);
        g.fillRect(rKneeX, 47, 5, rFootY - 47);
        // Splayed bony talons
        g.fillStyle = '#9a8f7a';
        g.fillRect(lKneeX - 2, lFootY, 7, 3);
        g.fillRect(rKneeX - 1, rFootY, 7, 3);
        g.fillStyle = '#cfc3ab';
        g.fillRect(lKneeX - 2, lFootY + 1, 2, 2);
        g.fillRect(lKneeX + 3, lFootY + 1, 2, 2);
        g.fillRect(rKneeX, rFootY + 1, 2, 2);
        g.fillRect(rKneeX + 4, rFootY + 1, 2, 2);

        // Hunched asymmetrical torso (pale bruised sulfuric vat-flesh + exposed ribs + crimson veins)
        g.fillStyle = '#4a4036';
        g.fillRect(15, 19 + hunch, 17, 21);
        g.fillStyle = '#746858';
        g.fillRect(16, 20 + hunch, 14, 18);
        g.fillStyle = '#9a8f7a';
        g.fillRect(17, 21 + hunch, 10, 13);
        // Exposed thoracic rib ridges & dark crimson chest fissure
        g.fillStyle = '#6b1d24';
        g.fillRect(21, 21 + hunch, 4, 15);
        g.fillStyle = '#991b1b';
        g.fillRect(22, 23 + hunch, 2, 11);
        g.fillStyle = '#cfc3ab';
        for (const ry of [22, 26, 30]) {
          g.fillRect(17, ry + hunch, 5, 2);
          g.fillRect(24, ry + hunch + 1, 5, 2);
        }
        // Embedded surgical bio-tube running from collar into abdomen
        g.fillStyle = '#1e293b';
        g.fillRect(26, 19 + hunch, 3, 14);
        g.fillStyle = isTele ? '#a3e635' : '#d97706';
        g.fillRect(27, 21 + hunch, 1, 10);

        // Bolted tarnished-bronze & gunmetal containment collar / shoulder harness
        g.fillStyle = '#334155';
        g.fillRect(14, 15 + hunch, 19, 6);
        g.fillStyle = '#475569';
        g.fillRect(15, 16 + hunch, 17, 3);
        g.fillStyle = '#92400e';
        g.fillRect(13, 16 + hunch, 5, 5);
        g.fillRect(29, 16 + hunch, 5, 5);
        g.fillStyle = '#b45309';
        g.fillRect(14, 17 + hunch, 3, 2);
        g.fillRect(30, 17 + hunch, 3, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(16, 17 + hunch, 1, 1);
        g.fillRect(23, 17 + hunch, 1, 1);
        g.fillRect(29, 17 + hunch, 1, 1);

        // Elongated split cranium & fractured brass-slate pressure mask
        const hx = 17;
        const hy = 5 + hunch;
        g.fillStyle = '#6b5e50';
        g.fillRect(hx, hy, 14, 12);
        g.fillStyle = '#9a8f7a';
        g.fillRect(hx + 1, hy + 1, 10, 6);
        // Asymmetric bolted brass half-mask on right temple
        g.fillStyle = '#334155';
        g.fillRect(hx + 7, hy + 1, 7, 10);
        g.fillStyle = '#92400e';
        g.fillRect(hx + 8, hy + 2, 5, 7);
        g.fillStyle = '#b45309';
        g.fillRect(hx + 9, hy + 3, 3, 3);
        // Compound glowing ocelli cluster (5 asymmetric eyes)
        const eyeCol = isTele ? '#fef08a' : isAlert ? '#ef4444' : '#f59e0b';
        const eyeCore = isTele ? '#ffffff' : isAlert ? '#fca5a5' : '#fef08a';
        g.fillStyle = '#1a090d';
        g.fillRect(hx + 1, hy + 4, 8, 5);
        g.fillStyle = eyeCol;
        g.fillRect(hx + 1, hy + 4, 3, 2);
        g.fillRect(hx + 5, hy + 4, 2, 2);
        g.fillRect(hx + 3, hy + 6, 3, 2);
        g.fillRect(hx + 7, hy + 5, 2, 2);
        g.fillStyle = eyeCore;
        g.fillRect(hx + 2, hy + 4, 1, 1);
        g.fillRect(hx + 4, hy + 6, 1, 1);
        // Venting split maw (glows sulfur-green / crimson in TELEGRAPH)
        g.fillStyle = '#24080c';
        g.fillRect(hx + 2, hy + 9, 6, 3);
        if (isTele) {
          g.fillStyle = '#a3e635';
          g.fillRect(hx + 3, hy + 10, 4, 2);
          g.fillStyle = '#fef08a';
          g.fillRect(hx + 4, hy + 10, 2, 1);
        } else {
          g.fillStyle = '#cfc3ab';
          g.fillRect(hx + 2, hy + 9, 1, 2);
          g.fillRect(hx + 5, hy + 9, 1, 2);
          g.fillRect(hx + 7, hy + 9, 1, 2);
        }

        // Right Arm: Mutated Chitin/Bone Scythe-Blade (raises high on TELEGRAPH!)
        if (isTele) {
          // Reared high overhead ready to cleave / spit
          g.fillStyle = '#746858';
          g.fillRect(8, 12, 7, 8);
          g.fillStyle = '#991b1b';
          g.fillRect(9, 14, 3, 5);
          // Upward-curving bloodied bone scythe blade
          g.fillStyle = '#8a7b69';
          g.fillRect(6, 3, 5, 11);
          g.fillRect(10, 2, 5, 4);
          g.fillStyle = '#cfc3ab';
          g.fillRect(5, 4, 2, 9);
          g.fillRect(9, 2, 4, 2);
          g.fillStyle = '#dc2626';
          g.fillRect(4, 5, 2, 7);
          // Glowing bile drip at blade tip
          g.fillStyle = '#a3e635';
          g.fillRect(13, 4, 2, 3);
        } else if (mode === 'ALERT2') {
          // Mid-lunge forward slash
          g.fillStyle = '#746858';
          g.fillRect(8, 17, 7, 8);
          g.fillStyle = '#6b1d24';
          g.fillRect(9, 19, 3, 5);
          g.fillStyle = '#8a7b69';
          g.fillRect(3, 21, 7, 13);
          g.fillStyle = '#cfc3ab';
          g.fillRect(2, 23, 3, 12);
          g.fillStyle = '#991b1b';
          g.fillRect(2, 29, 2, 7);
        } else if (mode === 'ALERT') {
          // Raised menacing scythe stance
          g.fillStyle = '#746858';
          g.fillRect(9, 17, 6, 9);
          g.fillStyle = '#6b1d24';
          g.fillRect(10, 19, 3, 5);
          g.fillStyle = '#8a7b69';
          g.fillRect(5, 22, 6, 15);
          g.fillStyle = '#cfc3ab';
          g.fillRect(4, 24, 2, 13);
          g.fillStyle = '#991b1b';
          g.fillRect(4, 31, 2, 6);
        } else {
          // Heavy idle hang
          g.fillStyle = '#5c5246';
          g.fillRect(10, 19, 5, 11);
          g.fillStyle = '#8a7b69';
          g.fillRect(7, 29, 5, 16);
          g.fillStyle = '#cfc3ab';
          g.fillRect(6, 32, 2, 14);
          g.fillStyle = '#7f1d1d';
          g.fillRect(6, 40, 2, 6);
        }

        // Left Arm: Shackled clawed limb + dangling broken containment chain
        const armY = isTele ? 18 : isAlert ? 20 : 21;
        g.fillStyle = '#5c5246';
        g.fillRect(32, armY, 5, 13);
        g.fillStyle = '#746858';
        g.fillRect(33, armY + 1, 3, 10);
        // Iron wrist manacle & swaying broken chain links
        g.fillStyle = '#475569';
        g.fillRect(32, armY + 10, 6, 4);
        g.fillStyle = '#94a3b8';
        g.fillRect(33, armY + 11, 4, 1);
        const chainShift = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        g.fillStyle = '#64748b';
        g.fillRect(36 + chainShift, armY + 14, 2, 3);
        g.fillRect(37 + chainShift, armY + 18, 2, 3);
        g.fillRect(36 + chainShift, armY + 22, 2, 3);
        // Hooked triple talons
        g.fillStyle = '#cfc3ab';
        g.fillRect(31, armY + 14, 2, 5);
        g.fillRect(34, armY + 14, 2, 6);
        g.fillRect(37, armY + 14, 2, 4);
        g.fillStyle = '#991b1b';
        g.fillRect(34, armY + 18, 2, 2);
      };

      // Venusian Reliquary Construct (48x56): Hovering bronze/gunmetal containment censer with
      // pressurized glass bell-jar, floating veined eldritch eye-nucleus, wing-vanes & writhing tendrils
      const drawConstruct = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          // Shattered bronze containment dome & spilled bio-fluid
          g.fillStyle = '#0f3d3e';
          g.fillRect(7, 42, 33, 6);
          g.fillStyle = '#2dd4bf';
          g.fillRect(11, 43, 10, 2);
          g.fillStyle = '#7f1d1d';
          g.fillRect(23, 44, 11, 3);
          g.fillStyle = '#26303d';
          g.fillRect(10, 34, 27, 10);
          g.fillStyle = '#92400e';
          g.fillRect(13, 35, 19, 6);
          g.fillStyle = '#334155';
          g.fillRect(15, 29, 4, 6);
          g.fillStyle = '#475569';
          g.fillRect(30, 32, 6, 4);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const tendrilPhase = mode === 'ALERT2' ? 1 : -1;
        const wingFlare = isTele ? 2 : isAlert ? 1 : 0;

        // Upper asymmetrical sensor horns & stabilizer crest
        g.fillStyle = '#26303d';
        g.fillRect(15, 4, 4, 7);
        g.fillRect(29, 3, 4, 8);
        g.fillStyle = '#475569';
        g.fillRect(16, 5, 2, 5);
        g.fillRect(30, 4, 2, 6);
        g.fillStyle = '#b45309';
        g.fillRect(20, 6, 8, 4);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#ef4444' : '#38bdf8';
        g.fillRect(23, 4, 2, 2);

        // Articulated left & right magnetic emitter wing-vanes
        const lx = 5 - wingFlare;
        const rx = 36 + wingFlare;
        g.fillStyle = '#26303d';
        g.fillRect(lx, 12, 8, 18);
        g.fillRect(rx, 12, 8, 18);
        g.fillStyle = '#3f4d60';
        g.fillRect(lx + 1, 13, 6, 15);
        g.fillRect(rx + 1, 13, 6, 15);
        // Copper induction bands + glowing prong tips
        g.fillStyle = '#b45309';
        g.fillRect(lx + 1, 16, 6, 3);
        g.fillRect(rx + 1, 16, 6, 3);
        g.fillRect(lx + 1, 23, 6, 3);
        g.fillRect(rx + 1, 23, 6, 3);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#f97316' : '#38bdf8';
        g.fillRect(lx + 1, 11, 2, 3);
        g.fillRect(rx + 5, 11, 2, 3);
        // Strut arms connecting wing-vanes to central bell-jar frame
        g.fillStyle = '#475569';
        g.fillRect(lx + 7, 19, 7, 3);
        g.fillRect(34, 19, wingFlare + 3, 3);

        // Tarnished-bronze & gunmetal octagonal containment housing
        g.fillStyle = '#26303d';
        g.fillRect(13, 9, 22, 26);
        g.fillStyle = '#3f4d60';
        g.fillRect(14, 10, 20, 24);
        g.fillStyle = '#7c3a14';
        g.fillRect(14, 11, 20, 4);
        g.fillRect(14, 29, 20, 4);
        g.fillStyle = '#b45309';
        g.fillRect(15, 12, 18, 2);
        g.fillRect(15, 30, 18, 2);
        // Heavy bolted side clamps
        g.fillStyle = '#64748b';
        g.fillRect(13, 15, 3, 14);
        g.fillRect(32, 15, 3, 14);
        g.fillStyle = '#cbd5e1';
        g.fillRect(14, 16, 1, 1);
        g.fillRect(14, 27, 1, 1);
        g.fillRect(33, 16, 1, 1);
        g.fillRect(33, 27, 1, 1);

        // Pressurized Glass Bell-Jar & Bioluminescent Nutrient Fluid
        g.fillStyle = '#091118';
        g.fillRect(16, 14, 16, 16);
        const fluidOuter = isTele ? '#d97706' : isAlert ? '#7f1d1d' : '#0f3d3e';
        const fluidInner = isTele ? '#f59e0b' : isAlert ? '#b91c1c' : '#0d9488';
        g.fillStyle = fluidOuter;
        g.fillRect(17, 15, 14, 14);
        g.fillStyle = fluidInner;
        g.fillRect(18, 16, 12, 12);

        // Veined Floating Eldritch Eye-Nucleus inside the jar
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#f97316' : '#2dd4bf';
        g.fillRect(20, 18, 8, 8);
        g.fillStyle = isTele ? '#ffffff' : isAlert ? '#ef4444' : '#38bdf8';
        g.fillRect(21, 19, 6, 6);
        // Slit pupil / star-core
        g.fillStyle = isTele ? '#ffffff' : '#090d12';
        g.fillRect(23, 20, 2, 4);
        g.fillStyle = isTele ? '#ffffff' : isAlert ? '#fef08a' : '#bae6fd';
        g.fillRect(23, 21, 2, 2);
        // Organic vascular filaments anchoring nucleus to jar top/bottom
        g.fillStyle = isTele ? '#fef08a' : '#7f1d1d';
        g.fillRect(23, 15, 2, 3);
        g.fillRect(22, 26, 2, 3);
        g.fillRect(25, 26, 1, 3);
        // Curved specular glass highlight streak
        g.fillStyle = '#e0f2fe';
        g.fillRect(18, 16, 1, 9);
        g.fillRect(19, 16, 1, 2);

        // TELEGRAPH crackling plasma discharge arcs bridging wing-vanes to core
        if (isTele) {
          g.fillStyle = '#fef08a';
          g.fillRect(8, 13, 6, 2);
          g.fillRect(34, 13, 6, 2);
          g.fillStyle = '#ffffff';
          g.fillRect(11, 15, 4, 2);
          g.fillRect(33, 15, 4, 2);
          g.fillRect(20, 21, 8, 2);
          g.fillRect(23, 17, 2, 10);
        }

        // Lower brass siphon manifold + thruster wisps
        g.fillStyle = '#334155';
        g.fillRect(16, 34, 16, 5);
        g.fillStyle = '#92400e';
        g.fillRect(18, 35, 3, 5);
        g.fillRect(27, 35, 3, 5);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#fb923c' : '#38bdf8';
        g.fillRect(19, 40, 1, 3);
        g.fillRect(28, 40, 1, 3);

        // Writhing organic neural tendrils hanging beneath the censer
        g.fillStyle = '#4c0f16';
        g.fillRect(17, 39, 2, 7);
        g.fillRect(22, 39, 3, 9);
        g.fillRect(26, 39, 2, 8);
        g.fillRect(30, 39, 2, 6);
        g.fillStyle = '#7f1d1d';
        g.fillRect(17 + tendrilPhase, 45, 2, 5);
        g.fillRect(22 - tendrilPhase, 47, 2, 6);
        g.fillRect(26 + tendrilPhase, 46, 2, 5);
        g.fillRect(30 - tendrilPhase, 44, 2, 5);
      };

      // CoD:Online Cyborg Walker (48x64): Necrotic soldier fused with bolted gunmetal chassis, glowing cyan optic visor/core,
      // exposed crimson synth-muscle, and hydraulic triple-claw prosthetic right arm. Feet y=60..62, head y=4..17.
      const drawCyborgWalker = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#271216';
          g.fillRect(6, 52, 35, 9);
          g.fillStyle = '#7f1d1d';
          g.fillRect(10, 54, 24, 5);
          g.fillStyle = '#1e293b';
          g.fillRect(11, 45, 25, 10);
          g.fillStyle = '#334155';
          g.fillRect(13, 46, 18, 6);
          g.fillStyle = '#475569';
          g.fillRect(16, 47, 10, 3);
          // Severed visor spark & fading chest core ember
          g.fillStyle = '#0ea5e9';
          g.fillRect(29, 48, 5, 3);
          g.fillStyle = '#38bdf8';
          g.fillRect(20, 48, 3, 2);
          g.fillStyle = '#94a3b8';
          g.fillRect(6, 48, 6, 4);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const lean = isTele ? -1 : isAlert ? 1 : 0;
        const glowOuter = isTele ? '#ef4444' : '#0ea5e9';
        const glowMid = isTele ? '#f97316' : '#38bdf8';
        const glowCore = isTele ? '#fef08a' : '#e0f2fe';

        // Piston-braced legs (boots planted at y=60..62)
        const lKneeX = 16 + (stride > 0 ? -1 : 0);
        const rKneeX = 27 + (stride < 0 ? 1 : 0);
        const lFootY = mode === 'ALERT2' ? 58 : 60;
        const rFootY = mode === 'ALERT' ? 58 : 60;
        // Thighs (necrotic flesh + gunmetal armor plates)
        g.fillStyle = '#5c4b47';
        g.fillRect(16, 39 + lean, 6, 10);
        g.fillStyle = '#334155';
        g.fillRect(25, 39 + lean, 6, 10);
        g.fillStyle = '#7f1d1d';
        g.fillRect(18, 41 + lean, 2, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(26, 40 + lean, 2, 6);
        // Hydraulic shins & heavy boots
        g.fillStyle = '#1e293b';
        g.fillRect(lKneeX, 48, 5, lFootY - 48);
        g.fillRect(rKneeX, 48, 5, rFootY - 48);
        g.fillStyle = '#475569';
        g.fillRect(lKneeX + 1, 49, 2, lFootY - 49);
        g.fillRect(rKneeX + 1, 49, 2, rFootY - 49);
        g.fillStyle = '#94a3b8';
        g.fillRect(lKneeX, 51, 1, 5);
        g.fillRect(rKneeX + 3, 51, 1, 5);
        g.fillStyle = '#334155';
        g.fillRect(lKneeX - 1, lFootY, 7, 3);
        g.fillRect(rKneeX - 1, rFootY, 7, 3);
        g.fillStyle = '#cbd5e1';
        g.fillRect(lKneeX, lFootY, 4, 1);
        g.fillRect(rKneeX, rFootY, 4, 1);

        // Pelvis & armored spine belt
        g.fillStyle = '#1e293b';
        g.fillRect(16, 35 + lean, 16, 5);
        g.fillStyle = '#475569';
        g.fillRect(18, 36 + lean, 12, 2);

        // Torso: necrotic side + steel ribcage over glowing cyber core
        g.fillStyle = '#5c4b47';
        g.fillRect(15, 19 + lean, 17, 17);
        g.fillStyle = '#7c6760';
        g.fillRect(16, 20 + lean, 7, 13);
        // Crimson synth-muscle weave
        g.fillStyle = '#7f1d1d';
        g.fillRect(21, 21 + lean, 6, 13);
        g.fillStyle = '#b91c1c';
        g.fillRect(22, 22 + lean, 4, 9);
        // Steel chest armor & rib struts
        g.fillStyle = '#1e293b';
        g.fillRect(24, 19 + lean, 9, 16);
        g.fillStyle = '#334155';
        g.fillRect(25, 20 + lean, 7, 13);
        g.fillStyle = '#94a3b8';
        for (const ry of [21, 25, 29]) {
          g.fillRect(16, ry + lean, 6, 2);
          g.fillRect(25, ry + lean, 6, 2);
        }
        // Central glowing reactor core
        g.fillStyle = glowOuter;
        g.fillRect(21, 23 + lean, 6, 6);
        g.fillStyle = glowMid;
        g.fillRect(22, 24 + lean, 4, 4);
        g.fillStyle = glowCore;
        g.fillRect(23, 25 + lean, 2, 2);

        // Bolted shoulder harness
        g.fillStyle = '#1e293b';
        g.fillRect(13, 17 + lean, 22, 4);
        g.fillStyle = '#475569';
        g.fillRect(14, 17 + lean, 20, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(15, 18 + lean, 2, 1);
        g.fillRect(31, 18 + lean, 2, 1);

        // Cranium (y=4..17 -> aligned cleanly inside top 30% headshot band)
        const hx = 17;
        const hy = 4 + lean;
        g.fillStyle = '#5c4b47';
        g.fillRect(hx, hy + 2, 14, 11);
        // Bolted gunmetal cranium dome on upper/right half
        g.fillStyle = '#1e293b';
        g.fillRect(hx + 1, hy, 12, 7);
        g.fillStyle = '#475569';
        g.fillRect(hx + 2, hy + 1, 10, 4);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 3, hy + 1, 2, 1);
        g.fillRect(hx + 9, hy + 1, 2, 1);
        // Glowing horizontal cyber optic visor
        g.fillStyle = '#090d12';
        g.fillRect(hx + 1, hy + 6, 12, 4);
        g.fillStyle = glowOuter;
        g.fillRect(hx + 2, hy + 7, 10, 2);
        g.fillStyle = glowCore;
        g.fillRect(hx + 3, hy + 7, 4, 2);
        g.fillRect(hx + 9, hy + 7, 2, 2);
        // Exposed necrotic jaw & metallic teeth
        g.fillStyle = '#7c6760';
        g.fillRect(hx + 2, hy + 10, 10, 3);
        g.fillStyle = '#090d12';
        g.fillRect(hx + 3, hy + 11, 8, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 4, hy + 11, 1, 2);
        g.fillRect(hx + 6, hy + 11, 1, 2);
        g.fillRect(hx + 8, hy + 11, 1, 2);
        g.fillRect(hx + 10, hy + 11, 1, 2);

        // Right arm: prosthetic hydraulic assembly + triple steel claw (reared high on TELEGRAPH)
        if (isTele) {
          g.fillStyle = '#334155';
          g.fillRect(8, 12, 6, 8);
          g.fillStyle = '#475569';
          g.fillRect(6, 5, 5, 9);
          g.fillStyle = '#94a3b8';
          g.fillRect(7, 2, 2, 5);
          g.fillRect(10, 2, 2, 5);
          g.fillRect(13, 3, 2, 4);
          g.fillStyle = '#ef4444';
          g.fillRect(8, 8, 2, 3);
        } else if (mode === 'ALERT2') {
          g.fillStyle = '#334155';
          g.fillRect(7, 18, 7, 8);
          g.fillStyle = '#475569';
          g.fillRect(3, 22, 6, 12);
          g.fillStyle = '#cbd5e1';
          g.fillRect(2, 32, 2, 5);
          g.fillRect(5, 33, 2, 5);
          g.fillRect(8, 32, 2, 4);
        } else {
          g.fillStyle = '#334155';
          g.fillRect(9, 19 + lean, 5, 11);
          g.fillStyle = '#475569';
          g.fillRect(7, 29 + lean, 5, 10);
          g.fillStyle = '#cbd5e1';
          g.fillRect(6, 38 + lean, 2, 5);
          g.fillRect(9, 39 + lean, 2, 5);
          g.fillRect(11, 38 + lean, 2, 4);
        }

        // Left arm: necrotic forearm + steel gauntlet
        const armY = isTele ? 18 : isAlert ? 19 : 21;
        g.fillStyle = '#5c4b47';
        g.fillRect(33, armY, 5, 10);
        g.fillStyle = '#b91c1c';
        g.fillRect(34, armY + 2, 2, 6);
        g.fillStyle = '#334155';
        g.fillRect(33, armY + 9, 6, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(34, armY + 15, 2, 4);
        g.fillRect(37, armY + 14, 2, 4);
      };

      // CoD:Online Cyber-Hound (48x40): Low-profile predatory mechanical dog with crimson visor eyes,
      // chrome fangs, and shoulder/spine Tesla arc-coils. Head y=6..18, paws y=35..38.
      const drawCyborgHound = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#1e293b';
          g.fillRect(8, 28, 30, 8);
          g.fillStyle = '#334155';
          g.fillRect(11, 29, 22, 5);
          g.fillStyle = '#b45309';
          g.fillRect(21, 26, 7, 3);
          g.fillStyle = '#991b1b';
          g.fillRect(12, 31, 4, 2);
          g.fillStyle = '#38bdf8';
          g.fillRect(16, 29, 3, 2);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const pounceY = isTele ? -2 : mode === 'ALERT2' ? -1 : 0;

        // Articulated hind & fore legs (paws at y=35..38)
        const legOff = mode === 'ALERT2' ? 3 : isAlert ? -2 : 0;
        // Back legs
        g.fillStyle = '#1e293b';
        g.fillRect(31 + legOff, 22, 5, 9);
        g.fillRect(33 - legOff, 23, 4, 8);
        g.fillStyle = '#475569';
        g.fillRect(32 + legOff, 30, 4, 6);
        g.fillRect(34 - legOff, 30, 4, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(31 + legOff, 35, 5, 3);
        g.fillRect(34 - legOff, 35, 4, 3);

        // Hunched dark-steel spine & synth-rib chassis
        g.fillStyle = '#1e293b';
        g.fillRect(14, 15 + pounceY, 22, 12);
        g.fillStyle = '#334155';
        g.fillRect(16, 16 + pounceY, 18, 9);
        g.fillStyle = '#7f1d1d';
        g.fillRect(19, 19 + pounceY, 11, 5);
        g.fillStyle = '#475569';
        g.fillRect(20, 17 + pounceY, 2, 7);
        g.fillRect(24, 17 + pounceY, 2, 7);
        g.fillRect(28, 17 + pounceY, 2, 7);

        // Spine-mounted Copper/Cyan Tesla Arc-Coils
        g.fillStyle = '#92400e';
        g.fillRect(20, 11 + pounceY, 4, 5);
        g.fillRect(27, 12 + pounceY, 4, 4);
        g.fillStyle = '#d97706';
        g.fillRect(21, 10 + pounceY, 2, 3);
        g.fillRect(28, 11 + pounceY, 2, 3);
        // Crackling electric coil arcs
        const sparkCol = isTele ? '#ffffff' : '#38bdf8';
        g.fillStyle = '#0ea5e9';
        g.fillRect(20, 8 + pounceY, 10, 3);
        g.fillStyle = sparkCol;
        g.fillRect(22, 7 + pounceY, 2, 3);
        g.fillRect(27, 8 + pounceY, 2, 3);
        if (isTele) {
          g.fillStyle = '#e0f2fe';
          g.fillRect(16, 6, 16, 2);
          g.fillRect(24, 5, 3, 5);
        }

        // Front legs planted forward
        g.fillStyle = '#1e293b';
        g.fillRect(13 - legOff, 23, 5, 8);
        g.fillRect(21 + legOff, 24, 4, 7);
        g.fillStyle = '#475569';
        g.fillRect(12 - legOff, 30, 4, 6);
        g.fillRect(21 + legOff, 30, 4, 6);
        g.fillStyle = '#cbd5e1';
        g.fillRect(11 - legOff, 35, 5, 3);
        g.fillRect(20 + legOff, 35, 5, 3);

        // Armored cyber-canine head & snout (y=6..18 front-center)
        const hx = 9;
        const hy = 7 + pounceY;
        g.fillStyle = '#1e293b';
        g.fillRect(hx, hy, 14, 11);
        g.fillStyle = '#334155';
        g.fillRect(hx + 2, hy + 1, 11, 8);
        // Angular metallic ears
        g.fillStyle = '#475569';
        g.fillRect(hx + 7, hy - 3, 3, 4);
        g.fillRect(hx + 11, hy - 2, 3, 3);
        // Crimson optic eyes
        g.fillStyle = '#991b1b';
        g.fillRect(hx + 2, hy + 3, 8, 3);
        g.fillStyle = isTele ? '#fef08a' : '#ef4444';
        g.fillRect(hx + 2, hy + 3, 3, 2);
        g.fillRect(hx + 7, hy + 3, 3, 2);
        g.fillStyle = '#ffffff';
        g.fillRect(hx + 3, hy + 3, 1, 1);
        g.fillRect(hx + 8, hy + 3, 1, 1);
        // Snarling chrome jaw & jagged fangs
        g.fillStyle = '#090d12';
        g.fillRect(hx - 1, hy + 7, 10, 4);
        g.fillStyle = '#475569';
        g.fillRect(hx, hy + 10, 9, 2);
        g.fillStyle = '#e2e8f0';
        g.fillRect(hx, hy + 7, 2, 3);
        g.fillRect(hx + 3, hy + 7, 2, 2);
        g.fillRect(hx + 6, hy + 7, 2, 3);

        // Short segmented whip tail
        g.fillStyle = '#475569';
        g.fillRect(36, 15 + pounceY, 5, 3);
        g.fillRect(40, 12 + pounceY, 3, 4);
      };

      // CoD:Online Cyborg Heavy / Riot Juggernaut (56x72): Towering armored brute with yellow/black hazard chevrons,
      // glowing furnace core, heavy hydraulic crusher gauntlet & bolted blast-helmet. Boots y=67..70, head y=4..18.
      const drawCyborgHeavy = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#111827';
          g.fillRect(6, 56, 44, 12);
          g.fillStyle = '#334155';
          g.fillRect(9, 52, 38, 12);
          g.fillStyle = '#eab308';
          g.fillRect(11, 53, 6, 4);
          g.fillRect(38, 53, 6, 4);
          g.fillStyle = '#9a3412';
          g.fillRect(24, 55, 8, 5);
          g.fillStyle = '#f97316';
          g.fillRect(26, 56, 4, 3);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const stomp = isTele ? -1 : 0;

        // Heavy Armored Riot Greaves & Boots (y=67..70)
        const lBootY = mode === 'ALERT2' ? 65 : 67;
        const rBootY = mode === 'ALERT' ? 65 : 67;
        const lx = 15 + (stride > 0 ? -1 : 0);
        const rx = 32 + (stride < 0 ? 1 : 0);
        g.fillStyle = '#1e293b';
        g.fillRect(lx, 44, 9, lBootY - 44);
        g.fillRect(rx, 44, 9, rBootY - 44);
        g.fillStyle = '#334155';
        g.fillRect(lx + 1, 45, 7, lBootY - 46);
        g.fillRect(rx + 1, 45, 7, rBootY - 46);
        g.fillStyle = '#64748b';
        g.fillRect(lx + 2, 48, 5, 4);
        g.fillRect(rx + 2, 48, 5, 4);
        g.fillStyle = '#0f172a';
        g.fillRect(lx - 1, lBootY, 11, 4);
        g.fillRect(rx - 1, rBootY, 11, 4);
        g.fillStyle = '#94a3b8';
        g.fillRect(lx, lBootY, 9, 1);
        g.fillRect(rx, rBootY, 9, 1);

        // Broad armored torso & hazard-striped pelvis
        g.fillStyle = '#111827';
        g.fillRect(13, 18 + stomp, 30, 27);
        g.fillStyle = '#1e293b';
        g.fillRect(14, 19 + stomp, 28, 25);
        g.fillStyle = '#334155';
        g.fillRect(16, 20 + stomp, 24, 16);
        // Chest armor plates + exposed glowing furnace reactor
        g.fillStyle = '#475569';
        g.fillRect(16, 20 + stomp, 10, 12);
        g.fillRect(30, 20 + stomp, 10, 12);
        g.fillStyle = '#7f1d1d';
        g.fillRect(23, 21 + stomp, 10, 11);
        g.fillStyle = '#ea580c';
        g.fillRect(24, 22 + stomp, 8, 9);
        g.fillStyle = isTele ? '#ffffff' : '#f97316';
        g.fillRect(25, 23 + stomp, 6, 7);
        g.fillStyle = '#fef08a';
        g.fillRect(26, 24 + stomp, 4, 4);
        // Waist hazard belt
        g.fillStyle = '#111827';
        g.fillRect(15, 38 + stomp, 26, 6);
        g.fillStyle = '#eab308';
        for (let bx = 17; bx <= 36; bx += 6) {
          g.fillRect(bx, 39 + stomp, 3, 4);
        }

        // Massive shoulder pauldrons with yellow/black hazard chevrons
        for (const sx of [6, 39]) {
          g.fillStyle = '#1e293b';
          g.fillRect(sx, 14 + stomp, 11, 13);
          g.fillStyle = '#334155';
          g.fillRect(sx + 1, 15 + stomp, 9, 10);
          g.fillStyle = '#eab308';
          g.fillRect(sx + 1, 16 + stomp, 9, 4);
          g.fillStyle = '#111827';
          g.fillRect(sx + 3, 16 + stomp, 2, 4);
          g.fillRect(sx + 7, 16 + stomp, 2, 4);
        }

        // Bolted Blast-Helmet (y=4..18 -> strictly inside top 30% headshot zone)
        const hx = 19;
        const hy = 4 + stomp;
        g.fillStyle = '#1e293b';
        g.fillRect(hx, hy, 18, 14);
        g.fillStyle = '#334155';
        g.fillRect(hx + 1, hy + 1, 16, 12);
        g.fillStyle = '#64748b';
        g.fillRect(hx + 2, hy + 1, 14, 3);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 3, hy + 2, 2, 1);
        g.fillRect(hx + 13, hy + 2, 2, 1);
        // Blazing orange-red slit visor
        g.fillStyle = '#090d12';
        g.fillRect(hx + 2, hy + 6, 14, 4);
        g.fillStyle = isTele ? '#fef08a' : '#f97316';
        g.fillRect(hx + 3, hy + 7, 12, 2);
        g.fillStyle = isTele ? '#ffffff' : '#fef08a';
        g.fillRect(hx + 5, hy + 7, 8, 1);
        // Respirator grille
        g.fillStyle = '#0f172a';
        g.fillRect(hx + 4, hy + 11, 10, 3);
        g.fillStyle = '#64748b';
        g.fillRect(hx + 5, hy + 11, 2, 3);
        g.fillRect(hx + 8, hy + 11, 2, 3);
        g.fillRect(hx + 11, hy + 11, 2, 3);

        // Right arm: Oversized Hydraulic Crusher Gauntlet (reared overhead on TELEGRAPH, swinging forward on ALERT2)
        if (isTele) {
          g.fillStyle = '#334155';
          g.fillRect(3, 12, 7, 10);
          g.fillStyle = '#1e293b';
          g.fillRect(1, 2, 10, 12);
          g.fillStyle = '#f97316';
          g.fillRect(3, 4, 6, 3);
          g.fillStyle = '#94a3b8';
          g.fillRect(2, 1, 8, 2);
        } else if (mode === 'ALERT2') {
          g.fillStyle = '#334155';
          g.fillRect(2, 22, 8, 12);
          g.fillStyle = '#1e293b';
          g.fillRect(0, 31, 11, 14);
          g.fillStyle = '#eab308';
          g.fillRect(1, 32, 9, 3);
          g.fillStyle = '#cbd5e1';
          g.fillRect(1, 43, 9, 2);
        } else {
          g.fillStyle = '#334155';
          g.fillRect(5, 25 + stomp, 7, 11);
          g.fillStyle = '#1e293b';
          g.fillRect(3, 34 + stomp, 10, 13);
          g.fillStyle = '#eab308';
          g.fillRect(4, 35 + stomp, 8, 3);
          g.fillStyle = '#94a3b8';
          g.fillRect(4, 45 + stomp, 8, 2);
        }

        // Left arm: Heavy armored riot brace
        g.fillStyle = '#334155';
        g.fillRect(44, 25 + stomp, 7, 13);
        g.fillStyle = '#1e293b';
        g.fillRect(43, 36 + stomp, 8, 10);
        g.fillStyle = '#64748b';
        g.fillRect(44, 37 + stomp, 6, 3);
      };

      // Centered 1-point perspective ADS Arc-Lance (220x168 -> 660x504 @ 3x)
      // Sightline axis (x=0, y=0) projects to (110.33, 28) -> exact screen crosshair (640, 360) at snap=(309, 276)
      const ADS_W = 220;
      const ADS_H = 168;
      const ADS_VPX = 110.33;
      const ADS_VPY = 28;
      const ADS_FOCAL = 236;
      const projADS = (x: number, y: number, z: number): [number, number] => [
        ADS_VPX + (x / z) * ADS_FOCAL,
        ADS_VPY - (y / z) * ADS_FOCAL,
      ];

      const adsTopQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.043): [number, number][] => [
        projADS(x0, y, z0),
        projADS(x0, y, z1),
        projADS(x1, y, z1),
        projADS(x1, y, z0),
      ];
      const makeAdsConduitQuad = (side: -1 | 1, z0: number, z1: number, rScale: number): [number, number][] => {
        const cx = side * 0.095;
        const cy = -0.094;
        const r = 0.0085 * rScale;
        return [
          projADS(cx - side * r * 0.4, cy - r, z0),
          projADS(cx - side * r * 0.4, cy - r, z1),
          projADS(cx + side * r * 0.6, cy + r, z1),
          projADS(cx + side * r * 0.6, cy + r, z0),
        ];
      };

      const arcLanceAdsMeta = {
        muzzle: projADS(0, -0.018, 1.84) as [number, number],
        prongL: projADS(-0.052, -0.012, 1.80) as [number, number],
        prongR: projADS(0.052, -0.012, 1.80) as [number, number],
        ledQuads: [] as { bezel: [number, number][]; full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][]; center: [number, number] }[],
        cartridgeQuads: [] as { full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][] }[],
        conduitQuads: [] as { outer: [number, number][]; core: [number, number][] }[],
        ventQuads: [] as [number, number][][],
        vents: ([-1, 1] as (-1 | 1)[]).flatMap((side) =>
          [0, 1, 2, 3].map((vi) => projADS(side * 0.078, -0.064, 0.66 + vi * 0.082) as [number, number])
        ),
        ventGlowHot: undefined as HTMLCanvasElement | undefined,
        ventGlowWarn: undefined as HTMLCanvasElement | undefined,
      };

      const makeAdsRaster = () => {
        const c = document.createElement('canvas');
        c.width = ADS_W;
        c.height = ADS_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(ADS_W, ADS_H);
        const buf = img.data;
        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };
        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= ADS_W || iy < 0 || iy >= ADS_H) return;
          const o = (iy * ADS_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };
        const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
          const rgb = hexRgb(hex);
          let ix0 = Math.round(x0);
          let iy0 = Math.round(y0);
          const ix1 = Math.round(x1);
          const iy1 = Math.round(y1);
          const dx = Math.abs(ix1 - ix0);
          const dy = Math.abs(iy1 - iy0);
          const sx = ix0 < ix1 ? 1 : -1;
          const sy = iy0 < iy1 ? 1 : -1;
          let err = dx - dy;
          for (let guard = 0; guard < 600; guard++) {
            setPx(ix0, iy0, rgb);
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) {
              err -= dy;
              ix0 += sx;
            }
            if (e2 < dx) {
              err += dx;
              iy0 += sy;
            }
          }
        };
        const fillPoly = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
          if (pts.length < 3) return;
          const rgb = hexRgb(hex);
          const dRgb = ditherHex ? hexRgb(ditherHex) : null;
          let minY = ADS_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(ADS_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(ADS_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) {
                const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                setPx(x, y, useD ? dRgb! : rgb);
              }
            }
          }
          if (outlineHex) {
            for (let i = 0; i < pts.length; i++) {
              const a = pts[i];
              const b = pts[(i + 1) % pts.length];
              drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
            }
          }
        };
        const drawBox = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top?: [string, string?]; left?: [string, string?]; right?: [string, string?]; front?: [string, string?]; bottom?: [string, string?] }
        ) => {
          const nBL = projADS(x0, y0, zNear);
          const nBR = projADS(x1, y0, zNear);
          const nTR = projADS(x1, y1, zNear);
          const nTL = projADS(x0, y1, zNear);
          const fBL = projADS(x0, y0, zFar);
          const fBR = projADS(x1, y0, zFar);
          const fTR = projADS(x1, y1, zFar);
          const fTL = projADS(x0, y1, zFar);
          if (cols.bottom) fillPoly([nBL, nBR, fBR, fBL], cols.bottom[0], cols.bottom[1]);
          if (cols.left && x0 > 0) fillPoly([nBL, fBL, fTL, nTL], cols.left[0], cols.left[1]);
          if (cols.right && x1 < 0) fillPoly([nBR, fBR, fTR, nTR], cols.right[0], cols.right[1]);
          if (cols.left && x0 <= 0 && x1 <= 0) fillPoly([nBL, fBL, fTL, nTL], cols.left[0], cols.left[1]);
          if (cols.right && x0 >= 0 && x1 >= 0) fillPoly([nBR, fBR, fTR, nTR], cols.right[0], cols.right[1]);
          if (cols.top) fillPoly([nTL, nTR, fTR, fTL], cols.top[0], cols.top[1]);
          if (cols.front) fillPoly([nBL, nBR, nTR, nTL], cols.front[0], cols.front[1]);
        };
        const drawTubeZ = (
          cx: number,
          cy: number,
          rxNear: number,
          ryNear: number,
          zNear: number,
          rxFar: number,
          ryFar: number,
          zFar: number,
          ramp: string[],
          segs = 18
        ) => {
          const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
          for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            const am = (a0 + a1) * 0.5;
            const nx = Math.cos(am);
            const ny = Math.sin(am);
            const mx = cx + nx * (rxNear + rxFar) * 0.5;
            const my = cy + ny * (ryNear + ryFar) * 0.5;
            const mz = (zNear + zFar) * 0.5;
            if (nx * -mx + ny * -my < -0.15) continue;
            const p0 = projADS(cx + Math.cos(a0) * rxNear, cy + Math.sin(a0) * ryNear, zNear);
            const p1 = projADS(cx + Math.cos(a1) * rxNear, cy + Math.sin(a1) * ryNear, zNear);
            const p2 = projADS(cx + Math.cos(a1) * rxFar, cy + Math.sin(a1) * ryFar, zFar);
            const p3 = projADS(cx + Math.cos(a0) * rxFar, cy + Math.sin(a0) * ryFar, zFar);
            const lum = Math.max(0, Math.min(1, ny * 0.56 - nx * 0.14 + 0.52));
            faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
          }
          faces.sort((u, v) => v.depth - u.depth);
          const maxI = ramp.length - 1;
          for (const f of faces) {
            const scaled = f.lum * maxI;
            const i0 = Math.min(maxI, Math.floor(scaled));
            const i1 = Math.min(maxI, i0 + 1);
            const frac = scaled - i0;
            fillPoly(f.pts, ramp[i0], frac > 0.34 && frac < 0.7 ? ramp[i1] : undefined);
          }
        };
        const applyOutline = (hex = '#0d1117') => {
          const alphaCopy = new Uint8Array(ADS_W * ADS_H);
          for (let i = 0; i < ADS_W * ADS_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
          const outRgb = hexRgb(hex);
          for (let y = 1; y < ADS_H - 1; y++) {
            for (let x = 1; x < ADS_W - 1; x++) {
              const idx = y * ADS_W + x;
              if (alphaCopy[idx] !== 0) continue;
              if (
                alphaCopy[idx - 1] ||
                alphaCopy[idx + 1] ||
                alphaCopy[idx - ADS_W] ||
                alphaCopy[idx + ADS_W]
              ) {
                setPx(x, y, outRgb);
              }
            }
          }
        };
        const finish = () => {
          g.putImageData(img, 0, 0);
          return c;
        };
        return { fillPoly, drawLinePx, drawBox, drawTubeZ, applyOutline, finish };
      };

      const buildArcLanceAds = (firing: boolean): HTMLCanvasElement => {
        const r = makeAdsRaster();
        const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
        const DARK_STEEL = ['#0d1218', '#17202b', '#253140', '#364557', '#4e6075'];
        const COPPER_RAMP = ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
        const GLOVE_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
        const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

        // 1. FORWARD TWIN TUNGSTEN PRONGS FRAMING THE SIGHTLINE (z = 1.24..1.84)
        const railGlow = firing ? '#e0f2fe' : '#38bdf8';
        const railGlowDim = firing ? '#bae6fd' : '#0284c7';
        // Lower muzzle collar tucked cleanly below the rear sight crossbar
        r.drawBox(-0.068, 0.068, -0.116, -0.078, 1.24, 1.48, {
          top: ['#202936', '#141a22'],
          front: ['#313e4f', '#202936'],
        });
        for (const side of [-1, 1] as (-1 | 1)[]) {
          // Widened past the rear U-sight cone (x/z > 0.046) so the center aperture stays completely open
          const xIn = side * 0.086;
          const xOut = side * 0.114;
          const x0 = Math.min(xIn, xOut);
          const x1 = Math.max(xIn, xOut);
          // Main tungsten prong body
          r.drawBox(x0, x1, -0.072, -0.010, 1.24, 1.82, {
            top: ['#64768c', '#46566a'],
            left: side === 1 ? [railGlow, railGlowDim] : ['#202936', '#141a22'],
            right: side === -1 ? [railGlow, railGlowDim] : ['#202936', '#141a22'],
            front: ['#313e4f', '#202936'],
          });
          // Raised front sight blade tips framing outside the U-sight ears
          r.drawBox(x0, x1, -0.014, 0.002, 1.66, 1.82, {
            top: ['#8fa2b8', '#64768c'],
            left: side === 1 ? ['#bae6fd', '#38bdf8'] : ['#202936'],
            right: side === -1 ? ['#bae6fd', '#38bdf8'] : ['#202936'],
            front: ['#46566a', '#313e4f'],
          });
        }

        // 2. CYLINDRICAL BARREL CORE & 4 RIBBED COPPER ACCELERATOR COILS (z = 0.98..1.28)
        // Tucked below the -0.054 muzzle collar so the copper coils never poke into the open U-sight notch
        r.drawTubeZ(0, -0.108, 0.040, 0.034, 0.96, 0.038, 0.032, 1.30, DARK_STEEL, 16);
        for (const cz of [1.22, 1.14, 1.06, 0.99]) {
          r.drawTubeZ(0, -0.108, 0.056, 0.044, cz - 0.022, 0.056, 0.044, cz + 0.022, COPPER_RAMP, 18);
        }

        // 3. LEFT SUPPORT HAND & BRONZE CUFF CRADLING LOWER-LEFT FOREND (z = 0.72..0.98)
        r.drawTubeZ(-0.118, -0.176, 0.056, 0.048, 0.56, 0.044, 0.040, 0.76, CUFF_RAMP, 12);
        r.drawTubeZ(-0.098, -0.156, 0.046, 0.042, 0.74, 0.042, 0.038, 0.96, GLOVE_RAMP, 12);

        // 4. CHAMFERED SYMMETRICAL MAIN RECEIVER & BEVELED CHEEKS (z = 0.44..1.02)
        // Lower chassis block
        r.drawBox(-0.094, 0.094, -0.172, -0.072, 0.44, 1.00, {
          top: ['#313e4f', '#202936'],
          front: ['#202936', '#141a22'],
        });
        // Left & right angled upper receiver cheeks
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const topX = side * 0.050;
          const midX = side * 0.094;
          const pN0 = projADS(topX, -0.044, 0.44);
          const pN1 = projADS(midX, -0.074, 0.44);
          const pF1 = projADS(midX, -0.074, 1.00);
          const pF0 = projADS(topX, -0.044, 1.00);
          r.fillPoly(
            [pN0, pN1, pF1, pF0],
            side === -1 ? '#46566a' : '#313e4f',
            side === -1 ? '#64768c' : '#202936'
          );
          // Lower vertical flank skirt
          const sN0 = projADS(midX, -0.074, 0.44);
          const sN1 = projADS(side * 0.088, -0.172, 0.44);
          const sF1 = projADS(side * 0.088, -0.172, 1.00);
          const sF0 = projADS(midX, -0.074, 1.00);
          r.fillPoly([sN0, sN1, sF1, sF0], '#202936', '#141a22');
          // Recessed dark cooling louver slots along both cheeks
          for (let vi = 0; vi < 4; vi++) {
            const vz0 = 0.64 + vi * 0.082;
            const vz1 = vz0 + 0.042;
            r.fillPoly(
              [
                projADS(side * 0.068, -0.056, vz0),
                projADS(side * 0.068, -0.056, vz1),
                projADS(side * 0.086, -0.072, vz1),
                projADS(side * 0.086, -0.072, vz0),
              ],
              '#0b0f15'
            );
          }
          // Steel conduit clamp rings along both flanks
          for (const cz of [0.74, 0.92]) {
            r.fillPoly(
              [
                projADS(side * 0.088, -0.080, cz - 0.015),
                projADS(side * 0.088, -0.080, cz + 0.015),
                projADS(side * 0.102, -0.106, cz + 0.015),
                projADS(side * 0.102, -0.106, cz - 0.015),
              ],
              '#46566a',
              '#313e4f'
            );
          }
        }
        // Flat top receiver bridge spine & recessed dark capacitor channel
        r.fillPoly(
          [
            projADS(-0.050, -0.044, 0.44),
            projADS(0.050, -0.044, 0.44),
            projADS(0.050, -0.044, 1.00),
            projADS(-0.050, -0.044, 1.00),
          ],
          '#64768c',
          '#46566a'
        );
        r.fillPoly(
          [
            projADS(-0.024, -0.0435, 0.64),
            projADS(0.024, -0.0435, 0.64),
            projADS(0.024, -0.0435, 0.99),
            projADS(-0.024, -0.0435, 0.99),
          ],
          '#0c1118'
        );
        // Subtle machined bevel highlight lines along top edges of the bridge
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const a = projADS(side * 0.050, -0.044, 0.45);
          const b = projADS(side * 0.050, -0.044, 1.00);
          r.drawLinePx(a[0], a[1], b[0], b[1], '#8fa2b8');
        }

        // 5. REAR RECEIVER BREECH COLLAR & SOLID TUBULAR CHEEK-REST STOCK (sweeps past bottom edge v > 168)
        // Solid lower receiver/stock backing so no gap ever leaks behind the tapered breech
        r.fillPoly(
          [
            projADS(-0.090, -0.110, 0.42),
            projADS(0.090, -0.110, 0.42),
            [ADS_W - 4, ADS_H],
            [4, ADS_H],
          ],
          '#17202b',
          '#141a22'
        );
        r.drawTubeZ(0, -0.118, 0.086, 0.072, 0.40, 0.092, 0.078, 0.46, DARK_STEEL, 18);
        r.drawTubeZ(0, -0.128, 0.098, 0.084, 0.21, 0.080, 0.068, 0.41, STEEL_RAMP, 20);
        // Solid rear buttstock end-cap sealing the open near face of the z=0.21 tube
        const stockCapOuter: [number, number][] = [];
        const stockCapPad: [number, number][] = [];
        for (let ci = 0; ci < 24; ci++) {
          const ang = (ci / 24) * Math.PI * 2;
          stockCapOuter.push(projADS(Math.cos(ang) * 0.098, -0.128 + Math.sin(ang) * 0.084, 0.21));
          stockCapPad.push(projADS(Math.cos(ang) * 0.076, -0.132 + Math.sin(ang) * 0.064, 0.21));
        }
        r.fillPoly(stockCapOuter, '#253140', '#313e4f');
        r.fillPoly(stockCapPad, '#141a22', '#17202b');
        // Subtle machined bevel highlight & horizontal buttpad grip ribs across the solid stock cap
        for (let ci = 2; ci < 10; ci++) {
          const a = stockCapOuter[ci];
          const b = stockCapOuter[ci + 1];
          r.drawLinePx(a[0], a[1], b[0], b[1], '#64768c');
        }
        for (const ry of [-0.086, -0.098, -0.110]) {
          const pL = projADS(-0.052, ry, 0.21);
          const pR = projADS(0.052, ry, 0.21);
          r.drawLinePx(pL[0], pL[1], pR[0], pR[1], '#202936');
        }
        // Full-width bottom stock anchor so recoil or sway never exposes a bottom edge
        r.fillPoly(
          [
            projADS(-0.094, -0.118, 0.21),
            projADS(0.094, -0.118, 0.21),
            [ADS_W - 2, ADS_H],
            [2, ADS_H],
          ],
          '#17202b',
          '#202936'
        );
        // Firing muzzle bounce highlight along top bridge
        if (firing) {
          r.fillPoly(
            [
              projADS(-0.046, -0.044, 0.86),
              projADS(0.046, -0.044, 0.86),
              projADS(0.046, -0.044, 1.00),
              projADS(-0.046, -0.044, 1.00),
            ],
            '#bae6fd',
            '#7dd3fc'
          );
        }

        r.applyOutline('#0d1117');
        return r.finish();
      };

      const buildArcLanceAdsRearSight = (): HTMLCanvasElement => {
        const r = makeAdsRaster();
        // Low rear crossbar connecting the two sight ears below the open center sight notch
        r.drawBox(-0.028, 0.028, -0.046, -0.036, 0.54, 0.61, {
          top: ['#313e4f', '#202936'],
          front: ['#202936', '#141a22'],
        });
        // Symmetrical left & right armored U-sight ears flanking the crosshair (u=100..121 open!)
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const xIn = side * 0.025;
          const xOut = side * 0.056;
          const x0 = Math.min(xIn, xOut);
          const x1 = Math.max(xIn, xOut);
          r.drawBox(x0, x1, -0.045, 0.015, 0.54, 0.61, {
            top: ['#64768c', '#46566a'],
            left: side === 1 ? ['#253140', '#17202b'] : ['#313e4f', '#202936'],
            right: side === -1 ? ['#253140', '#17202b'] : ['#313e4f', '#202936'],
            front: ['#253140', '#17202b'],
          });
          // Subtle pale phosphor alignment dash near top of each rear sight ear
          const p0 = projADS(side * 0.031, 0.005, 0.538);
          const p1 = projADS(side * 0.047, 0.005, 0.538);
          r.drawLinePx(p0[0], p0[1], p1[0], p1[1], '#cbd5e1');
        }
        r.applyOutline('#0d1117');
        return r.finish();
      };

      const arcLanceBundle = {
        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        arcLanceRearSight: buildArcLanceRearSight(),
        arcLanceAdsIdle: buildArcLanceAds(false),
        arcLanceAdsFire: buildArcLanceAds(true),
        arcLanceAdsRearSight: buildArcLanceAdsRearSight(),
        arcLanceAdsMeta,
        arcLanceMeta,
        ...(() => {
          const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
          const DARK_STEEL = ['#0d1218', '#17202b', '#253140', '#364557', '#4e6075'];
          const CHROME_STEEL = ['#2b3748', '#46566a', '#64768c', '#8fa2b8', '#b8cce0', '#e2e8f0'];
          const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
          const CINCH_RAMP = ['#0b0b0f', '#141319', '#1e1c25'];
          const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

          const make3DPistolRaster = (W: number, H: number, VPX: number, VPY: number, FOCAL: number) => {
            const c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            const g = c.getContext('2d')!;
            g.imageSmoothingEnabled = false;
            const img = g.createImageData(W, H);
            const buf = img.data;
            const bayer2 = [0, 2, 3, 1];
            let activeMask: Uint8Array | null = null;

            const hexRgb = (hex: string): [number, number, number] => {
              const v = parseInt(hex.slice(1), 16);
              return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
            };

            const newMask = () => new Uint8Array(W * H);
            const setActiveMask = (m: Uint8Array | null) => {
              activeMask = m;
            };

            const setPx = (x: number, y: number, rgb: [number, number, number]) => {
              const ix = x | 0;
              const iy = y | 0;
              if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
              const idx = iy * W + ix;
              const o = idx << 2;
              buf[o] = rgb[0];
              buf[o + 1] = rgb[1];
              buf[o + 2] = rgb[2];
              buf[o + 3] = 255;
              if (activeMask) activeMask[idx] = 1;
            };

            const outlineMask = (mask: Uint8Array, hex = '#0d1117') => {
              const prev = activeMask;
              activeMask = null;
              const rgb = hexRgb(hex);
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const idx = y * W + x;
                  if (mask[idx] !== 0) continue;
                  if (mask[idx - 1] || mask[idx + 1] || mask[idx - W] || mask[idx + W]) {
                    setPx(x, y, rgb);
                  }
                }
              }
              activeMask = prev;
            };

            const outlineMaskExcluding = (mask: Uint8Array, exclude: Uint8Array | null, hex = '#0d1117') => {
              const prev = activeMask;
              activeMask = null;
              const rgb = hexRgb(hex);
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const idx = y * W + x;
                  if (mask[idx] !== 0) continue;
                  if (exclude && exclude[idx] !== 0) continue;
                  if (mask[idx - 1] || mask[idx + 1] || mask[idx - W] || mask[idx + W]) {
                    setPx(x, y, rgb);
                  }
                }
              }
              activeMask = prev;
            };

            const proj = (x: number, y: number, z: number): [number, number] => [
              VPX + (x / z) * FOCAL,
              VPY - (y / z) * FOCAL,
            ];

            const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
              const rgb = hexRgb(hex);
              let ix0 = Math.round(x0);
              let iy0 = Math.round(y0);
              const ix1 = Math.round(x1);
              const iy1 = Math.round(y1);
              const dx = Math.abs(ix1 - ix0);
              const dy = Math.abs(iy1 - iy0);
              const sx = ix0 < ix1 ? 1 : -1;
              const sy = iy0 < iy1 ? 1 : -1;
              let err = dx - dy;
              for (let guard = 0; guard < 600; guard++) {
                setPx(ix0, iy0, rgb);
                if (ix0 === ix1 && iy0 === iy1) break;
                const e2 = err * 2;
                if (e2 > -dy) {
                  err -= dy;
                  ix0 += sx;
                }
                if (e2 < dx) {
                  err += dx;
                  iy0 += sy;
                }
              }
            };

            const line3D = (
              x0: number, y0: number, z0: number,
              x1: number, y1: number, z1: number,
              hex: string
            ) => {
              const [px0, py0] = proj(x0, y0, z0);
              const [px1, py1] = proj(x1, y1, z1);
              drawLinePx(px0, py0, px1, py1, hex);
            };

            const dot3D = (x: number, y: number, z: number, hex: string) => {
              const [px, py] = proj(x, y, z);
              setPx(Math.round(px), Math.round(py), hexRgb(hex));
            };

            const fillPolyFlat = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
              if (pts.length < 3) return;
              const rgb = hexRgb(hex);
              const dRgb = ditherHex ? hexRgb(ditherHex) : null;
              let minY = H;
              let maxY = 0;
              for (const [, py] of pts) {
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
              }
              const yStart = Math.max(0, Math.floor(minY));
              const yEnd = Math.min(H - 1, Math.ceil(maxY));
              const xs: number[] = [];
              for (let y = yStart; y <= yEnd; y++) {
                xs.length = 0;
                const sy = y + 0.5;
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                  const [x1, y1] = pts[i];
                  const [x2, y2] = pts[j];
                  if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                    xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
                  }
                }
                xs.sort((a, b) => a - b);
                for (let k = 0; k + 1 < xs.length; k += 2) {
                  const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
                  const xEnd = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
                  for (let x = xStart; x <= xEnd; x++) {
                    const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                    setPx(x, y, useD ? dRgb! : rgb);
                  }
                }
              }
              if (outlineHex) {
                for (let i = 0; i < pts.length; i++) {
                  const a = pts[i];
                  const b = pts[(i + 1) % pts.length];
                  drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
                }
              }
            };

            const fillPoly = (pts: [number, number][], ramp: string[], axis: 'y' | 'x' = 'y') => {
              if (pts.length < 3) return;
              const rgbs = ramp.map(hexRgb);
              let minY = H, maxY = 0, minX = W, maxX = 0;
              for (const [px, py] of pts) {
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
                if (px < minX) minX = px;
                if (px > maxX) maxX = px;
              }
              const y0 = Math.max(0, Math.floor(minY));
              const y1 = Math.min(H - 1, Math.ceil(maxY));
              const spanY = Math.max(1, maxY - minY);
              const spanX = Math.max(1, maxX - minX);
              for (let yy = y0; yy <= y1; yy++) {
                const sy = yy + 0.5;
                const xs: number[] = [];
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                  const [xi, yi] = pts[i];
                  const [xj, yj] = pts[j];
                  if ((yi > sy) !== (yj > sy)) {
                    xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi));
                  }
                }
                xs.sort((a, b) => a - b);
                for (let k = 0; k + 1 < xs.length; k += 2) {
                  const sx0 = Math.max(0, Math.ceil(xs[k] - 0.5));
                  const sx1 = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
                  for (let xx = sx0; xx <= sx1; xx++) {
                    const t = axis === 'y' ? (yy - minY) / spanY : (xx - minX) / spanX;
                    const scaled = Math.max(0, Math.min(0.999, t)) * (rgbs.length - 1);
                    const base = Math.floor(scaled);
                    const frac = scaled - base;
                    const thresh = (bayer2[((yy & 1) << 1) | (xx & 1)] + 0.5) / 4;
                    const idx = Math.min(rgbs.length - 1, base + (frac > thresh ? 1 : 0));
                    setPx(xx, yy, rgbs[idx]);
                  }
                }
              }
            };

            const quad3D = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              p3: [number, number, number],
              ramp: string[],
              axis: 'y' | 'x' = 'y'
            ) => {
              fillPoly([proj(...p0), proj(...p1), proj(...p2), proj(...p3)], ramp, axis);
            };

            const quad3DFlat = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              p3: [number, number, number],
              hex: string,
              ditherHex?: string
            ) => {
              fillPolyFlat([proj(...p0), proj(...p1), proj(...p2), proj(...p3)], hex, ditherHex);
            };

            const drawBox = (
              x0: number, x1: number,
              y0: number, y1: number,
              z0: number, z1: number,
              faces: { top?: string[]; bottom?: string[]; left?: string[]; right?: string[]; front?: string[]; back?: string[] }
            ) => {
              if (faces.back) fillPoly([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y0, z1), proj(x0, y0, z1)], faces.back, 'y');
              if (faces.left) fillPoly([proj(x0, y1, z1), proj(x0, y1, z0), proj(x0, y0, z0), proj(x0, y0, z1)], faces.left, 'y');
              if (faces.right) fillPoly([proj(x1, y1, z0), proj(x1, y1, z1), proj(x1, y0, z1), proj(x1, y0, z0)], faces.right, 'y');
              if (faces.bottom) fillPoly([proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y0, z0), proj(x0, y0, z0)], faces.bottom, 'x');
              if (faces.top) fillPoly([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(x0, y1, z0)], faces.top, 'y');
              if (faces.front) fillPoly([proj(x0, y1, z0), proj(x1, y1, z0), proj(x1, y0, z0), proj(x0, y0, z0)], faces.front, 'y');
            };

            const drawChamferedPrism = (
              cx: number, hw: number,
              y0: number, y1: number,
              bvX: number, bvY: number,
              z0: number, z1: number,
              pal: {
                top: string[];
                bevL?: string[];
                bevR?: string[];
                left?: string[];
                right?: string[];
                lowL?: string[];
                lowR?: string[];
                front?: string[];
                edgeHi?: string;
                edgeLo?: string;
              }
            ) => {
              const xL = cx - hw;
              const xR = cx + hw;
              const xLi = xL + bvX;
              const xRi = xR - bvX;
              const yTi = y1 - bvY;
              const yBi = y0 + bvY * 0.7;

              if (pal.lowL) quad3D([xL, yBi, z1], [xL, yBi, z0], [xLi, y0, z0], [xLi, y0, z1], pal.lowL, 'y');
              if (pal.lowR) quad3D([xR, yBi, z0], [xR, yBi, z1], [xRi, y0, z1], [xRi, y0, z0], pal.lowR, 'y');
              if (pal.left) quad3D([xL, yTi, z1], [xL, yTi, z0], [xL, yBi, z0], [xL, yBi, z1], pal.left, 'y');
              if (pal.right) quad3D([xR, yTi, z0], [xR, yTi, z1], [xR, yBi, z1], [xR, yBi, z0], pal.right, 'y');
              if (pal.bevL) quad3D([xLi, y1, z1], [xLi, y1, z0], [xL, yTi, z0], [xL, yTi, z1], pal.bevL, 'y');
              if (pal.bevR) quad3D([xRi, y1, z0], [xRi, y1, z1], [xR, yTi, z1], [xR, yTi, z0], pal.bevR, 'y');
              quad3D([xLi, y1, z1], [xRi, y1, z1], [xRi, y1, z0], [xLi, y1, z0], pal.top, 'y');

              if (pal.front) {
                fillPoly(
                  [
                    proj(xLi, y1, z0),
                    proj(xRi, y1, z0),
                    proj(xR, yTi, z0),
                    proj(xR, yBi, z0),
                    proj(xRi, y0, z0),
                    proj(xLi, y0, z0),
                    proj(xL, yBi, z0),
                    proj(xL, yTi, z0),
                  ],
                  pal.front,
                  'y'
                );
              }

              if (pal.edgeHi) {
                line3D(xLi, y1, z0, xLi, y1, z1, pal.edgeHi);
                line3D(xLi, y1, z0, xRi, y1, z0, pal.edgeHi);
                if (pal.left) line3D(xL, yTi, z0, xL, yTi, z1, pal.edgeHi);
              }
              if (pal.edgeLo) {
                line3D(xRi, y1, z0, xRi, y1, z1, pal.edgeLo);
                if (pal.left) line3D(xL, yBi, z0, xL, yBi, z1, pal.edgeLo);
              }
            };

            const drawTube3D = (
              a: { cx: number; cy: number; rx: number; ry: number; z: number },
              b: { cx: number; cy: number; rx: number; ry: number; z: number },
              ramp: string[],
              segs = 14,
              capNear?: string,
              lightDir: [number, number, number] = [-0.36, 0.86, -0.35]
            ) => {
              const [lx, ly, lz] = lightDir;
              const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
              for (let i = 0; i < segs; i++) {
                const t0 = (i / segs) * Math.PI * 2;
                const t1 = ((i + 1) / segs) * Math.PI * 2;
                const tm = (t0 + t1) * 0.5;
                const nx = Math.cos(tm);
                const ny = Math.sin(tm);
                const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
                const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
                const mz = (a.z + b.z) * 0.5;
                if (nx * -mx + ny * -my < -0.08) continue;

                const p0 = proj(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
                const p1 = proj(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
                const p2 = proj(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
                const p3 = proj(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
                const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly - 0.1 * lz) * 0.52 + 0.50));
                faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
              }
              faces.sort((u, v) => v.depth - u.depth);
              const maxI = ramp.length - 1;
              for (const f of faces) {
                const scaled = f.lum * maxI;
                const i0 = Math.min(maxI, Math.floor(scaled));
                const i1 = Math.min(maxI, i0 + 1);
                const frac = scaled - i0;
                fillPolyFlat(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
              }
              if (capNear) {
                const capPts: [number, number][] = [];
                for (let i = 0; i < segs; i++) {
                  const t0 = (i / segs) * Math.PI * 2;
                  capPts.push(proj(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z));
                }
                fillPolyFlat(capPts, capNear);
              }
            };

            const drawCurveTube = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              r0: number,
              r2: number,
              steps: number,
              ramp: string[],
              opts?: {
                tipMaskOut?: Uint8Array;
                baseMaskOut?: Uint8Array;
                tipMaskStartT?: number;
                knuckleT?: number;
                knuckleSwell?: number;
                dipT?: number;
                dipSwell?: number;
                lightDir?: [number, number, number];
                addCrease?: boolean;
              }
            ) => {
              const tipMaskOut = opts?.tipMaskOut;
              const baseMaskOut = opts?.baseMaskOut;
              const tipMaskStartT = opts?.tipMaskStartT ?? 0.24;
              const knuckleT = opts?.knuckleT ?? 0.46;
              const knuckleSwell = opts?.knuckleSwell ?? 0.0036;
              const dipT = opts?.dipT ?? 0.78;
              const dipSwell = opts?.dipSwell ?? 0;
              const [ldx, ldy, ldz] = opts?.lightDir ?? [-0.38, 0.78, -0.50];

              const samplePos = (t: number): [number, number, number] => {
                const u = 1 - t;
                return [
                  u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                  u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
                  u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
                ];
              };
              const sampleTan = (t: number): [number, number, number] => {
                const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
                const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
                const tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
                const len = Math.hypot(tx, ty, tz) || 1;
                return [tx / len, ty / len, tz / len];
              };

              const ringSegs = 10;
              const faces: { pts: [number, number][]; depth: number; lum: number; isTip: boolean }[] = [];

              const frameAt = (t: number) => {
                const cPos = samplePos(t);
                const tan = sampleTan(t);
                let ux = 0, uy = 1, uz = 0;
                if (Math.abs(tan[1]) > 0.92) {
                  ux = 0; uy = 0; uz = 1;
                }
                let bx = tan[1] * uz - tan[2] * uy;
                let by = tan[2] * ux - tan[0] * uz;
                let bz = tan[0] * uy - tan[1] * ux;
                const bLen = Math.hypot(bx, by, bz) || 1;
                bx /= bLen; by /= bLen; bz /= bLen;
                const nx = by * tan[2] - bz * tan[1];
                const ny = bz * tan[0] - bx * tan[2];
                const nz = bx * tan[1] - by * tan[0];
                const kSwell = Math.exp(-Math.pow((t - knuckleT) / 0.16, 2)) * knuckleSwell;
                const dSwell = dipSwell > 0 ? Math.exp(-Math.pow((t - dipT) / 0.14, 2)) * dipSwell : 0;
                const r = r0 + (r2 - r0) * t + kSwell + dSwell;
                return { c: cPos, b: [bx, by, bz] as [number, number, number], n: [nx, ny, nz] as [number, number, number], r };
              };

              const rings = Array.from({ length: steps + 1 }, (_, i) => frameAt(i / steps));

              for (let si = 0; si < steps; si++) {
                const f0 = rings[si];
                const f1 = rings[si + 1];
                const tm = (si + 0.5) / steps;
                const kGlow =
                  Math.exp(-Math.pow((tm - knuckleT) / 0.15, 2)) * 0.18 +
                  (dipSwell > 0 ? Math.exp(-Math.pow((tm - dipT) / 0.13, 2)) * 0.10 : 0);
                for (let ri = 0; ri < ringSegs; ri++) {
                  const a0 = (ri / ringSegs) * Math.PI * 2;
                  const a1 = ((ri + 1) / ringSegs) * Math.PI * 2;
                  const am = (a0 + a1) * 0.5;
                  const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
                  const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
                  const cam = Math.cos(am), sam = Math.sin(am);

                  const nrmX = f0.b[0] * cam + f0.n[0] * sam;
                  const nrmY = f0.b[1] * cam + f0.n[1] * sam;
                  const nrmZ = f0.b[2] * cam + f0.n[2] * sam;
                  const mx = (f0.c[0] + f1.c[0]) * 0.5 + nrmX * (f0.r + f1.r) * 0.5;
                  const my = (f0.c[1] + f1.c[1]) * 0.5 + nrmY * (f0.r + f1.r) * 0.5;
                  const mz = (f0.c[2] + f1.c[2]) * 0.5 + nrmZ * (f0.r + f1.r) * 0.5;
                  if (nrmX * -mx + nrmY * -my + nrmZ * -mz < -0.06) continue;

                  const mk = (f: typeof f0, ca: number, sa: number) =>
                    proj(
                      f.c[0] + (f.b[0] * ca + f.n[0] * sa) * f.r,
                      f.c[1] + (f.b[1] * ca + f.n[1] * sa) * f.r,
                      f.c[2] + (f.b[2] * ca + f.n[2] * sa) * f.r
                    );
                  const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.48 + 0.46 + kGlow));
                  faces.push({
                    pts: [mk(f0, ca0, sa0), mk(f1, ca0, sa0), mk(f1, ca1, sa1), mk(f0, ca1, sa1)],
                    depth: mx * mx + my * my + mz * mz,
                    lum,
                    isTip: tm >= tipMaskStartT,
                  });
                }
              }

              faces.sort((u, v) => v.depth - u.depth);
              const maxI = ramp.length - 1;
              const prevMask = activeMask;
              for (const f of faces) {
                if (tipMaskOut || baseMaskOut) {
                  activeMask = f.isTip ? (tipMaskOut ?? null) : (baseMaskOut ?? null);
                }
                const scaled = f.lum * maxI;
                const i0 = Math.min(maxI, Math.floor(scaled));
                const i1 = Math.min(maxI, i0 + 1);
                const frac = scaled - i0;
                fillPolyFlat(f.pts, ramp[i0], frac > 0.34 && frac < 0.70 ? ramp[i1] : undefined);
              }

              if (tipMaskOut) activeMask = tipMaskOut;
              const tipPts: [number, number][] = [];
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                tipPts.push(proj(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
              }
              fillPolyFlat(tipPts, ramp[Math.min(maxI, 3)], ramp[Math.min(maxI, 2)]);

              if (opts?.addCrease !== false) {
                const kPos = samplePos(knuckleT);
                const kA = proj(kPos[0] - 0.004, kPos[1] + 0.008, kPos[2] - 0.011);
                const kB = proj(kPos[0] + 0.005, kPos[1] + 0.005, kPos[2] - 0.011);
                drawLinePx(kA[0], kA[1], kB[0], kB[1], '#736c82');
                const crA = proj(kPos[0] + 0.003, kPos[1] + 0.001, kPos[2] - 0.012);
                const crB = proj(kPos[0] + 0.007, kPos[1] - 0.007, kPos[2] - 0.012);
                drawLinePx(crA[0], crA[1], crB[0], crB[1], '#14111a');
                if (dipSwell > 0) {
                  const dPos = samplePos(dipT);
                  const dp = proj(dPos[0], dPos[1] + 0.006, dPos[2] - 0.010);
                  setPx(Math.round(dp[0]), Math.round(dp[1]), hexRgb('#686175'));
                }
              }
              activeMask = prevMask;
            };

            const drawSeam3D = (
              x0: number, y0: number, z0: number,
              x1: number, y1: number, z1: number,
              dark = '#141c26',
              hi?: string
            ) => {
              const a = proj(x0, y0, z0);
              const b = proj(x1, y1, z1);
              drawLinePx(a[0], a[1], b[0], b[1], dark);
              if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
            };

            const drawRivet3D = (x: number, y: number, z: number) => {
              const [rx, ry] = proj(x, y, z);
              const ix = Math.round(rx);
              const iy = Math.round(ry);
              setPx(ix, iy, hexRgb('#94a3b8'));
              setPx(ix + 1, iy, hexRgb('#64748b'));
              setPx(ix, iy + 1, hexRgb('#1e293b'));
            };

            const finish = () => {
              const prevMask = activeMask;
              activeMask = null;
              const ink = hexRgb('#0d1117');
              const mask = new Uint8Array(W * H);
              for (let i = 0; i < W * H; i++) mask[i] = buf[(i << 2) + 3] > 0 ? 1 : 0;
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const i = y * W + x;
                  if (mask[i]) continue;
                  if (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W]) {
                    setPx(x, y, ink);
                  }
                }
              }
              activeMask = prevMask;
              g.putImageData(img, 0, 0);
              return c;
            };

            return {
              proj,
              newMask,
              setActiveMask,
              outlineMask,
              outlineMaskExcluding,
              drawLinePx,
              line3D,
              dot3D,
              fillPolyFlat,
              fillPoly,
              quad3D,
              quad3DFlat,
              drawBox,
              drawChamferedPrism,
              drawTube3D,
              drawCurveTube,
              drawSeam3D,
              drawRivet3D,
              finish,
            };
          };

          // Shared Hipfire Camera (264x160 -> 792x480 @ 3x)
          const P_CX = 0.255;
          const P_HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
          const P_CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
          const P_STRAP_RAMP = ['#0b0b0f', '#141319', '#1e1c25'];

          const projHip = (x: number, y: number, z: number): [number, number] => [
            AL_VPX + (x / z) * AL_FOCAL,
            AL_VPY - (y / z) * AL_FOCAL,
          ];
          const makeMiniHipLeds = (slideBack: number) =>
            [0, 1, 2, 3, 4].map((pi) => {
              // 5 compact pips along the top-rear slide spine between rear sights and ejection port
              const z1 = 0.925 - pi * 0.028 + slideBack;
              const z0 = z1 - 0.019;
              const zMid = (z0 + z1) * 0.5;
              const q = (x0: number, x1: number, za: number, zb: number, y: number): [number, number][] => [
                projHip(x0, y, za),
                projHip(x0, y, zb),
                projHip(x1, y, zb),
                projHip(x1, y, za),
              ];
              return {
                bezel: q(P_CX - 0.016, P_CX + 0.016, z0 - 0.003, z1 + 0.003, -0.1468),
                full: q(P_CX - 0.012, P_CX + 0.012, z0, z1, -0.1464),
                half: q(P_CX - 0.012, P_CX + 0.012, zMid, z1, -0.1464),
                coreFull: q(P_CX - 0.007, P_CX + 0.007, z0 + 0.004, z1 - 0.004, -0.1462),
                coreHalf: q(P_CX - 0.007, P_CX + 0.007, zMid + 0.002, z1 - 0.003, -0.1462),
                center: projHip(P_CX, -0.1464, zMid) as [number, number],
              };
            });
          const emptyLedQuads: ReturnType<typeof makeMiniHipLeds> = [];

          const pistolMeta = {
            muzzle: projHip(P_CX, -0.186, 1.50) as [number, number],
            compPortL: projHip(P_CX - 0.044, -0.168, 1.42) as [number, number],
            compPortR: projHip(P_CX + 0.044, -0.168, 1.42) as [number, number],
            ejectionPort: projHip(P_CX + 0.022, -0.148, 1.02) as [number, number],
            ledQuads: makeMiniHipLeds(0),
            ledQuadsFire: makeMiniHipLeds(-0.11),
          };

          const buildPistolHip = (firing: boolean): HTMLCanvasElement => {
            const r = make3DPistolRaster(AL_W, AL_H, AL_VPX, AL_VPY, AL_FOCAL);
            const slideBack = firing ? -0.11 : 0;
            const cx = P_CX;

            // 1. Dark polymer pistol grip (mostly obscured by the combined 2-hand grip)
            r.quad3D(
              [cx - 0.042, -0.260, 0.74],
              [cx - 0.042, -0.260, 0.89],
              [cx - 0.038, -0.520, 0.71],
              [cx - 0.038, -0.520, 0.56],
              ['#253140', '#17202b', '#0d1218'],
              'y'
            );
            r.quad3D(
              [cx - 0.042, -0.260, 0.74],
              [cx + 0.042, -0.260, 0.74],
              [cx + 0.038, -0.520, 0.56],
              [cx - 0.038, -0.520, 0.56],
              ['#1c2531', '#111821', '#090d12'],
              'y'
            );

            // 2. Trigger guard & trigger
            r.drawBox(cx - 0.026, cx + 0.026, -0.312, -0.292, 0.86, 1.04, {
              top: ['#313e4f', '#202936'],
              left: ['#253140', '#141a22'],
            });
            r.drawBox(cx - 0.022, cx + 0.022, -0.296, -0.242, 1.00, 1.04, {
              left: ['#313e4f', '#17202b'],
            });
            r.line3D(cx - 0.012, -0.248, 0.94, cx - 0.012, -0.290, 0.91, '#94a3b8');

            // 3. Chunky lower receiver frame & under-barrel Picatinny rail
            r.drawChamferedPrism(cx, 0.052, -0.262, -0.214, 0.011, 0.010, 0.72, 1.44, {
              top: ['#313e4f', '#202936'],
              bevL: ['#3b4a5c', '#253140'],
              left: ['#253140', '#17202b', '#0d1218'],
              lowL: ['#141a22', '#0d1218'],
              front: ['#1b2430', '#0d1218'],
              edgeLo: '#090d12',
            });
            r.line3D(cx - 0.052, -0.264, 0.70, cx + 0.052, -0.264, 0.70, '#090d12');
            for (let z = 1.08; z <= 1.36; z += 0.085) {
              r.drawBox(cx - 0.044, cx + 0.044, -0.274, -0.258, z, z + 0.042, {
                left: ['#364557', '#17202b'],
                front: ['#202936', '#0d1218'],
              });
            }
            r.line3D(cx - 0.053, -0.228, 0.88, cx - 0.053, -0.228, 1.03, '#64768c');
            r.dot3D(cx - 0.053, -0.240, 1.12, '#8fa2b8');

            // 4. Copper-bronze industrial compensator collar at muzzle
            r.drawChamferedPrism(cx, 0.055, -0.224, -0.156, 0.013, 0.013, 1.36, 1.48, {
              top: firing ? ['#fef3c7', '#f2b179', '#bc5f29'] : ['#dc8243', '#bc5f29', '#94431a'],
              bevL: firing ? ['#ffffff', '#f2b179'] : ['#f2b179', '#bc5f29'],
              left: ['#94431a', '#6d2f12', '#471d0b'],
              lowL: ['#471d0b', '#2b1207'],
              edgeHi: '#f2b179',
              edgeLo: '#471d0b',
            });
            // Exposed stainless match barrel when slide blows back
            r.drawChamferedPrism(cx, 0.030, -0.214, -0.160, 0.008, 0.008, 1.02, 1.50, {
              top: firing ? ['#ffffff', '#fef3c7', '#cbd5e1'] : ['#8fa2b8', '#64768c'],
              bevL: firing ? ['#fef3c7', '#fbbf24'] : ['#b8cce0', '#64768c'],
              left: firing ? ['#f59e0b', '#64768c'] : ['#46566a', '#253140'],
              edgeHi: '#e2e8f0',
            });

            // 5. Heavy chamfered 8-facet upper slide (translates back on Z on fire)
            const sz0 = 0.72 + slideBack;
            const sz1 = 1.38 + slideBack;
            r.drawChamferedPrism(cx, 0.056, -0.218, -0.148, 0.015, 0.016, sz0, sz1, {
              top: firing ? ['#fef3c7', '#b0c4d8', '#64768c'] : ['#8fa2b8', '#64768c', '#46566a'],
              bevL: firing ? ['#ffffff', '#e2e8f0', '#94a3b8'] : ['#b8cce0', '#8fa2b8', '#64768c'],
              bevR: ['#364557', '#253140'],
              left: firing ? ['#64768c', '#46566a', '#253140'] : ['#4e6075', '#313e4f', '#1c2531'],
              lowL: ['#202936', '#141a22'],
              front: ['#313e4f', '#202936', '#141a22'],
              edgeHi: firing ? '#ffffff' : '#c8d8e8',
              edgeLo: '#090d12',
            });

            r.line3D(cx - 0.056, -0.218, sz0, cx - 0.056, -0.218, sz1, '#090d12');
            for (let i = 0; i < 6; i++) {
              const gz = sz0 + 0.055 + i * 0.036;
              r.line3D(cx - 0.057, -0.210, gz, cx - 0.057, -0.166, gz + 0.014, '#0d1218');
              r.line3D(cx - 0.057, -0.210, gz + 0.011, cx - 0.057, -0.166, gz + 0.025, '#7a8ea3');
            }
            for (let i = 0; i < 3; i++) {
              const gz = sz1 - 0.140 + i * 0.034;
              r.line3D(cx - 0.057, -0.208, gz, cx - 0.057, -0.168, gz + 0.012, '#0d1218');
              r.line3D(cx - 0.057, -0.208, gz + 0.010, cx - 0.057, -0.168, gz + 0.022, '#7a8ea3');
            }

            // Ejection port + brass extractor
            r.quad3D(
              [cx - 0.010, -0.147, sz0 + 0.36],
              [cx + 0.042, -0.147, sz0 + 0.36],
              [cx + 0.042, -0.147, sz0 + 0.21],
              [cx - 0.010, -0.147, sz0 + 0.21],
              firing ? ['#ffffff', '#fef3c7', '#f59e0b'] : ['#141a22', '#090d12'],
              'y'
            );
            r.line3D(cx + 0.040, -0.147, sz0 + 0.20, cx + 0.040, -0.147, sz0 + 0.37, '#dc8243');

            // Top-rear micro status pip
            r.quad3D(
              [cx - 0.016, -0.147, sz0 + 0.135],
              [cx + 0.016, -0.147, sz0 + 0.135],
              [cx + 0.016, -0.147, sz0 + 0.095],
              [cx - 0.016, -0.147, sz0 + 0.095],
              firing ? ['#fef3c7', '#f59e0b'] : ['#38bdf8', '#0284c7'],
              'y'
            );

            // 6. Rear U-Notch Iron Sights & Front Tritium Blade
            r.drawBox(cx - 0.038, cx - 0.016, -0.150, -0.131, sz0 + 0.012, sz0 + 0.062, {
              top: ['#64768c', '#46566a'],
              left: ['#313e4f', '#202936'],
              front: ['#253140', '#141a22'],
            });
            r.drawBox(cx + 0.016, cx + 0.038, -0.150, -0.131, sz0 + 0.012, sz0 + 0.062, {
              top: ['#64768c', '#46566a'],
              front: ['#253140', '#141a22'],
            });
            r.dot3D(cx - 0.027, -0.140, sz0 + 0.011, '#fef3c7');
            r.dot3D(cx + 0.027, -0.140, sz0 + 0.011, '#fef3c7');

            r.drawBox(cx - 0.010, cx + 0.010, -0.150, -0.129, sz1 - 0.052, sz1 - 0.014, {
              top: ['#e0f2fe', '#38bdf8'],
              left: ['#46566a', '#253140'],
              front: ['#bae6fd', '#0284c7'],
            });

            // 7. RETRO FPS FRAMING: clean right forearm, bronze cuff, and high gloved backstrap grip
            const rightArmMask = r.newMask();
            r.setActiveMask(rightArmMask);
            r.drawTube3D(
              { cx: cx + 0.255, cy: -0.525, rx: 0.090, ry: 0.080, z: 0.34 },
              { cx: cx + 0.132, cy: -0.402, rx: 0.068, ry: 0.060, z: 0.52 },
              P_HAND_RAMP,
              16
            );
            r.drawTube3D(
              { cx: cx + 0.132, cy: -0.402, rx: 0.069, ry: 0.061, z: 0.518 },
              { cx: cx + 0.104, cy: -0.376, rx: 0.056, ry: 0.050, z: 0.595 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(rightArmMask, '#0d1117');

            const rightHandMask = r.newMask();
            r.setActiveMask(rightHandMask);
            r.drawTube3D(
              { cx: cx + 0.104, cy: -0.376, rx: 0.044, ry: 0.040, z: 0.592 },
              { cx: cx + 0.080, cy: -0.354, rx: 0.044, ry: 0.042, z: 0.635 },
              P_HAND_RAMP,
              12
            );
            r.drawTube3D(
              { cx: cx + 0.096, cy: -0.368, rx: 0.044, ry: 0.040, z: 0.604 },
              { cx: cx + 0.088, cy: -0.362, rx: 0.042, ry: 0.039, z: 0.624 },
              P_STRAP_RAMP,
              12
            );
            r.drawTube3D(
              { cx: cx + 0.080, cy: -0.354, rx: 0.046, ry: 0.044, z: 0.633 },
              { cx: cx + 0.032, cy: -0.322, rx: 0.058, ry: 0.056, z: 0.685 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: cx + 0.032, cy: -0.322, rx: 0.058, ry: 0.056, z: 0.683 },
              { cx: cx - 0.018, cy: -0.304, rx: 0.052, ry: 0.056, z: 0.728 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(rightHandMask, rightArmMask, '#0d1117');

            // Single clean thumb tucked along the left frame shelf
            const thumbTip = r.newMask();
            const thumbBase = r.newMask();
            r.drawCurveTube(
              [cx - 0.014, -0.292, 0.715],
              [cx - 0.052, -0.270, 0.785],
              [cx - 0.058, -0.264, 0.875],
              0.020,
              0.0135,
              10,
              P_HAND_RAMP,
              { tipMaskOut: thumbTip, baseMaskOut: thumbBase, tipMaskStartT: 0.28, knuckleT: 0.50, knuckleSwell: 0.0030 }
            );
            r.outlineMaskExcluding(thumbTip, thumbBase, '#0d1117');
            r.setActiveMask(null);

            return r.finish();
          };

          const buildPistolAds = (firing: boolean): HTMLCanvasElement => {
            // VPY = 24 aligns y = 0 directly with screen center Y = 360 when adsRestTop = 288 (288 + 24*3 = 360)
            const r = make3DPistolRaster(240, 150, 120, 24, 250);
            const slideBack = firing ? -0.11 : 0;

            // 1. Dark polymer pistol grip (will be wrapped/obscured by the right hand & cupped left hand)
            r.quad3D(
              [-0.052, -0.150, 0.70],
              [0.052, -0.150, 0.70],
              [0.056, -0.365, 0.60],
              [-0.056, -0.365, 0.60],
              ['#253140', '#18212c', '#0e141c'],
              'y'
            );

            // 2. Curved beavertail & lower frame shelf
            r.drawChamferedPrism(0, 0.074, -0.156, -0.106, 0.015, 0.014, 0.70, 1.38, {
              top: ['#364557', '#253140', '#17202b'],
              bevL: ['#46566a', '#253140'],
              bevR: ['#364557', '#1c2531'],
              left: ['#253140', '#141a22'],
              right: ['#202936', '#141a22'],
              front: ['#2b3847', '#1b2430', '#10161e'],
              edgeHi: '#64768c',
              edgeLo: '#090d12',
            });

            // 3. Copper compensator collar framing the far muzzle
            r.drawChamferedPrism(0, 0.082, -0.110, -0.026, 0.020, 0.018, 1.34, 1.46, {
              top: firing ? ['#fef3c7', '#f2b179'] : ['#dc8243', '#94431a'],
              bevL: ['#f2b179', '#bc5f29'],
              bevR: ['#bc5f29', '#6d2f12'],
              left: ['#94431a', '#471d0b'],
              right: ['#6d2f12', '#471d0b'],
              edgeHi: '#f2b179',
            });

            // 4. Chunky 8-facet chamfered slide receding down the center sightline
            const sz0 = 0.72 + slideBack;
            const sz1 = 1.38 + slideBack;
            r.drawChamferedPrism(0, 0.086, -0.112, -0.024, 0.022, 0.020, sz0, sz1, {
              top: firing ? ['#fef3c7', '#b0c4d8', '#64768c'] : ['#8fa2b8', '#64768c', '#3b4a5c'],
              bevL: firing ? ['#ffffff', '#cbd5e1', '#64768c'] : ['#b0c4d8', '#7a8ea3', '#46566a'],
              bevR: firing ? ['#e2e8f0', '#94a3b8', '#46566a'] : ['#64768c', '#46566a', '#253140'],
              left: ['#364557', '#202936', '#141a22'],
              right: ['#2b3847', '#1a232e', '#10161e'],
              front: ['#364557', '#253140', '#18212c'],
              edgeHi: firing ? '#ffffff' : '#c8d8e8',
              edgeLo: '#090d12',
            });

            // Clean recessed striker backplate with subtle vertical serrations
            r.drawBox(-0.034, 0.034, -0.092, -0.040, sz0 - 0.003, sz0 + 0.018, {
              front: ['#1b2430', '#10161e'],
            });
            r.line3D(-0.034, -0.040, sz0 - 0.003, 0.034, -0.040, sz0 - 0.003, '#64768c');
            r.line3D(-0.034, -0.092, sz0 - 0.003, 0.034, -0.092, sz0 - 0.003, '#090d12');
            for (let gx = -0.022; gx <= 0.022; gx += 0.011) {
              r.line3D(gx, -0.086, sz0 - 0.003, gx, -0.046, sz0 - 0.003, '#0d1218');
            }

            // Brass extractor glint on right top-bevel
            r.line3D(0.060, -0.025, sz0 + 0.18, 0.060, -0.025, sz0 + 0.40, '#dc8243');

            // 5. Front sight post dead-center on screen crosshair (y = 0 -> screen Y = 360)
            r.drawBox(-0.012, 0.012, -0.026, 0.006, sz1 - 0.075, sz1 - 0.015, {
              top: ['#b8cce0', '#64768c'],
              front: ['#364557', '#1b2430'],
            });
            r.drawBox(-0.006, 0.006, -0.005, 0.003, sz1 - 0.078, sz1 - 0.068, {
              front: ['#ffffff', '#38bdf8'],
            });

            // 6. Crisp Rear U-Notch sight ears with tight profile & amber tritium dots
            for (const side of [-1, 1] as (-1 | 1)[]) {
              const x0 = side < 0 ? -0.064 : 0.026;
              const x1 = side < 0 ? -0.026 : 0.064;
              r.drawBox(x0, x1, -0.026, 0.002, sz0 + 0.006, sz0 + 0.062, {
                top: ['#64768c', '#46566a'],
                left: side > 0 ? ['#46566a', '#253140'] : ['#313e4f', '#17202b'],
                right: side < 0 ? ['#46566a', '#253140'] : ['#313e4f', '#17202b'],
                front: ['#2b3847', '#1a232e', '#10161e'],
              });
              r.line3D(x0, 0.002, sz0 + 0.006, x1, 0.002, sz0 + 0.006, '#94a3b8');
              const dx = side < 0 ? -0.045 : 0.045;
              r.drawBox(dx - 0.006, dx + 0.006, -0.013, -0.005, sz0 + 0.004, sz0 + 0.010, {
                front: ['#fef3c7', '#f59e0b'],
              });
            }

            // 7. RETRO ADS FRAMING: clean cupped palms & cuffs cropped by bottom edge
            const leftArmMask = r.newMask();
            r.setActiveMask(leftArmMask);
            r.drawTube3D(
              { cx: -0.340, cy: -0.540, rx: 0.090, ry: 0.080, z: 0.36 },
              { cx: -0.168, cy: -0.335, rx: 0.066, ry: 0.058, z: 0.54 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: -0.168, cy: -0.335, rx: 0.067, ry: 0.059, z: 0.538 },
              { cx: -0.132, cy: -0.288, rx: 0.056, ry: 0.050, z: 0.605 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(leftArmMask, '#0d1117');

            const rightArmMask = r.newMask();
            r.setActiveMask(rightArmMask);
            r.drawTube3D(
              { cx: 0.340, cy: -0.540, rx: 0.090, ry: 0.080, z: 0.36 },
              { cx: 0.168, cy: -0.335, rx: 0.066, ry: 0.058, z: 0.54 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: 0.168, cy: -0.335, rx: 0.067, ry: 0.059, z: 0.538 },
              { cx: 0.132, cy: -0.288, rx: 0.056, ry: 0.050, z: 0.605 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(rightArmMask, '#0d1117');

            // Right hand wrapping cleanly across the backstrap
            const rightHandMask = r.newMask();
            r.setActiveMask(rightHandMask);
            r.drawTube3D(
              { cx: 0.132, cy: -0.288, rx: 0.046, ry: 0.042, z: 0.602 },
              { cx: 0.052, cy: -0.236, rx: 0.060, ry: 0.060, z: 0.650 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: 0.052, cy: -0.236, rx: 0.060, ry: 0.060, z: 0.648 },
              { cx: -0.022, cy: -0.228, rx: 0.058, ry: 0.062, z: 0.668 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(rightHandMask, rightArmMask, '#0d1117');

            // Left support hand cupping cleanly along the left side of the grip
            const leftHandMask = r.newMask();
            r.setActiveMask(leftHandMask);
            r.drawTube3D(
              { cx: -0.132, cy: -0.288, rx: 0.046, ry: 0.042, z: 0.602 },
              { cx: -0.078, cy: -0.244, rx: 0.058, ry: 0.058, z: 0.648 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: -0.078, cy: -0.244, rx: 0.058, ry: 0.058, z: 0.646 },
              { cx: -0.036, cy: -0.268, rx: 0.054, ry: 0.054, z: 0.654 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(leftHandMask, leftArmMask, '#0d1117');
            r.setActiveMask(null);

            return r.finish();
          };

          const buildPistolRearSight = (): HTMLCanvasElement => {
            const c = document.createElement('canvas');
            c.width = AL_W;
            c.height = AL_H;
            return c;
          };

          const buildPistolAdsRearSight = (): HTMLCanvasElement => {
            const c = document.createElement('canvas');
            c.width = 240;
            c.height = 150;
            return c;
          };

          const projAdsMeta = (x: number, y: number, z: number): [number, number] => [
            120 + (x / z) * 250,
            24 - (y / z) * 250,
          ];

          const pistolAdsMeta = {
            muzzle: projAdsMeta(0, -0.024, 1.46) as [number, number],
            compPortL: projAdsMeta(-0.056, -0.026, 1.40) as [number, number],
            compPortR: projAdsMeta(0.056, -0.026, 1.40) as [number, number],
            ejectionPort: projAdsMeta(0.048, -0.024, 1.02) as [number, number],
            ledQuads: emptyLedQuads,
            ledQuadsFire: emptyLedQuads,
          };

          const loadPistolPngInto = (
            target: HTMLCanvasElement,
            url: string,
            mode: 'hip' | 'ads',
            rearSightTarget?: HTMLCanvasElement
          ) => {
            if (typeof Image === 'undefined') return;
            const img = new Image();
            img.onload = () => {
              if (mode === 'ads') {
                if (target.width !== 384) target.width = 384;
                if (target.height !== 240) target.height = 240;
              }
              const tw = target.width;
              const th = target.height;
              const ctx = target.getContext('2d');
              if (!ctx) return;
              ctx.imageSmoothingEnabled = false;
              ctx.clearRect(0, 0, tw, th);
              ctx.drawImage(img, 0, 0, tw, th);

              // Strip exterior white background via corner flood-fill (preserves white muzzle-flash core)
              const id = ctx.getImageData(0, 0, tw, th);
              const d = id.data;
              const isWhiteBg = (idx: number) => {
                const o = idx << 2;
                return d[o + 3] > 0 && d[o] >= 246 && d[o + 1] >= 246 && d[o + 2] >= 246;
              };
              const visited = new Uint8Array(tw * th);
              const queue: number[] = [];
              const seed = (x: number, y: number) => {
                if (x < 0 || x >= tw || y < 0 || y >= th) return;
                const idx = y * tw + x;
                if (!visited[idx] && isWhiteBg(idx)) {
                  visited[idx] = 1;
                  queue.push(idx);
                }
              };
              for (let x = 0; x < tw; x++) {
                seed(x, 0);
                seed(x, th - 1);
              }
              for (let y = 0; y < th; y++) {
                seed(0, y);
                seed(tw - 1, y);
              }
              for (let head = 0; head < queue.length; head++) {
                const idx = queue[head];
                d[(idx << 2) + 3] = 0;
                const x = idx % tw;
                const y = (idx - x) / tw;
                if (x > 0) seed(x - 1, y);
                if (x + 1 < tw) seed(x + 1, y);
                if (y > 0) seed(x, y - 1);
                if (y + 1 < th) seed(x, y + 1);
              }

              ctx.putImageData(id, 0, 0);

              if (mode === 'hip' && url.includes('hip_idle')) {
                pistolMeta.muzzle = [56, 34.5];
                pistolMeta.compPortL = [57, 32];
                pistolMeta.compPortR = [62, 31];
                pistolMeta.ejectionPort = [86, 41];

                // 5 perspective-aligned ammo pips seated dead-center along the slide's 1-pt sightline
                const pipCount = 5;
                const yStart = 44.2;
                const yEnd = 51.4;
                const persp = (t: number) => t * (0.88 + 0.12 * t);
                const yAt = (t: number) => yStart + (yEnd - yStart) * persp(t);
                const xCenterAt = (y: number) => 88.5 + (y - 44.0) * 1.868;
                const hwAt = (y: number) => 2.45 * ((y - 8) / 36);
                const slideQuad = (ya: number, yb: number, wScale: number): [number, number][] => {
                  const ca = xCenterAt(ya);
                  const cb = xCenterAt(yb);
                  const wa = hwAt(ya) * wScale;
                  const wb = hwAt(yb) * wScale;
                  return [
                    [ca - wa, ya],
                    [cb - wb, yb],
                    [cb + wb, yb],
                    [ca + wa, ya],
                  ];
                };
                pistolMeta.ledQuads = Array.from({ length: pipCount }, (_, i) => {
                  const t0 = i / pipCount;
                  const t1 = (i + 0.72) / pipCount;
                  const tMid = (t0 + t1) * 0.5;
                  const y0 = yAt(t0);
                  const y1 = yAt(t1);
                  const yM = yAt(tMid);
                  return {
                    bezel: slideQuad(y0 - 0.18, y1 + 0.18, 1.14),
                    full: slideQuad(y0, y1, 1.0),
                    // Keep FRONT half (y0..yM) lit so the bar drains monotonically rear-to-front
                    half: slideQuad(y0, yM, 1.0),
                    coreFull: slideQuad(y0 + (y1 - y0) * 0.22, y1 - (y1 - y0) * 0.22, 0.56),
                    coreHalf: slideQuad(y0 + (yM - y0) * 0.16, yM - (yM - y0) * 0.16, 0.56),
                    center: [xCenterAt(yM), yM] as [number, number],
                  };
                });
                pistolMeta.ledQuadsFire = pistolMeta.ledQuads;

                // Extract left & right rear iron sight ears so raised sight posts cleanly occlude LED edges
                if (rearSightTarget) {
                  const rCtx = rearSightTarget.getContext('2d');
                  if (rCtx) {
                    rCtx.clearRect(0, 0, rearSightTarget.width, rearSightTarget.height);
                    const rImg = rCtx.createImageData(tw, th);
                    const rd = rImg.data;
                    const copySightEar = (xMin: number, xMax: number, yMin: number, yMax: number, isLeftEar: boolean) => {
                      for (let y = yMin; y <= yMax; y++) {
                        for (let x = xMin; x <= xMax; x++) {
                          if (isLeftEar && x <= 89 && y >= 52) continue;
                          const o = (y * tw + x) << 2;
                          const a = d[o + 3];
                          if (a <= 128) continue;
                          const rr = d[o];
                          const gg = d[o + 1];
                          const bb = d[o + 2];
                          const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
                          const isTritium = rr > 170 && gg > 165 && (rr - bb) > 20;
                          if (lum < 90 || isTritium) {
                            rd[o] = rr;
                            rd[o + 1] = gg;
                            rd[o + 2] = bb;
                            rd[o + 3] = a;
                          }
                        }
                      }
                    };
                    copySightEar(87, 97, 47, 54, true);
                    copySightEar(104, 115, 45, 54, false);
                    rCtx.putImageData(rImg, 0, 0);
                  }
                }
              } else if (mode === 'ads' && url.includes('ads_idle')) {
                pistolAdsMeta.muzzle = [192.0, 63.5];
                pistolAdsMeta.compPortL = [182.0, 64.5];
                pistolAdsMeta.compPortR = [202.0, 64.5];
                pistolAdsMeta.ejectionPort = [206.0, 66.0];
              }
            };
            img.src = url;
          };

                    const extraWeapons: Partial<Record<MegaWeaponId, { hipIdle: HTMLCanvasElement; hipFire: HTMLCanvasElement; adsIdle: HTMLCanvasElement; adsFire: HTMLCanvasElement; vent?: HTMLCanvasElement; overheat?: HTMLCanvasElement }>> = {};
          const loadExtraWeaponFrame = (url: string): HTMLCanvasElement => {
            const cv = document.createElement('canvas');
            cv.width = 480;
            cv.height = 320;
            if (typeof Image !== 'undefined') {
              const im = new Image();
              im.onload = () => {
                const c2 = cv.getContext('2d');
                if (!c2) return;
                c2.imageSmoothingEnabled = false;
                c2.clearRect(0, 0, cv.width, cv.height);
                c2.drawImage(im, 0, 0, cv.width, cv.height);
                cv.dataset.loaded = '1';
              };
              im.src = url;
            }
            return cv;
          };
          (Object.keys(WEAPON_DEFS) as MegaWeaponId[]).forEach((wid) => {
            const sp = WEAPON_DEFS[wid].sprites;
            if (!sp) return;
            extraWeapons[wid] = {
              hipIdle: loadExtraWeaponFrame(sp.hipIdle),
              hipFire: loadExtraWeaponFrame(sp.hipFire),
              adsIdle: loadExtraWeaponFrame(sp.adsIdle),
              adsFire: loadExtraWeaponFrame(sp.adsFire),
              vent: sp.vent ? loadExtraWeaponFrame(sp.vent) : undefined,
              overheat: sp.overheat ? loadExtraWeaponFrame(sp.overheat) : undefined,
            };
          });
          const pistolBundle = {
            pistolIdle: buildPistolHip(false),
            pistolFire: buildPistolHip(true),
            pistolRearSight: buildPistolRearSight(),
            pistolAdsIdle: buildPistolAds(false),
            pistolAdsFire: buildPistolAds(true),
            pistolAdsRearSight: buildPistolAdsRearSight(),
            pistolMeta,
            pistolAdsMeta,
            extraWeapons,
          };
          loadPistolPngInto(pistolBundle.pistolIdle, '/assets/weapons/pistol_hip_idle_px.png', 'hip', pistolBundle.pistolRearSight);
          loadPistolPngInto(pistolBundle.pistolFire, '/assets/weapons/pistol_hip_fire_px.png', 'hip');
          loadPistolPngInto(pistolBundle.pistolAdsIdle, '/assets/weapons/pistol_ads_idle_px.png', 'ads');
          loadPistolPngInto(pistolBundle.pistolAdsFire, '/assets/weapons/pistol_ads_fire_px.png', 'ads');
          if (typeof window !== 'undefined') {
            (window as unknown as Record<string, unknown>).__exportPistolPngs = () => {
              const items: [string, HTMLCanvasElement][] = [
                ['pistol_hip_idle.png', pistolBundle.pistolIdle],
                ['pistol_hip_fire.png', pistolBundle.pistolFire],
                ['pistol_ads_idle.png', pistolBundle.pistolAdsIdle],
                ['pistol_ads_fire.png', pistolBundle.pistolAdsFire],
              ];
              for (const [name, canvas] of items) {
                const a = document.createElement('a');
                a.download = name;
                a.href = canvas.toDataURL('image/png');
                a.click();
              }
            };
          }
          return pistolBundle;
        })(),
        specimenIdleRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'IDLE'), true),
        specimenAlertRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'ALERT'), true),
        specimenAlert2Raw: makeRaw(48, 64, (g) => drawSpecimen(g, 'ALERT2'), true),
        specimenTelegraphRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'TELEGRAPH'), true),
        specimenDeadRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'DEAD'), true),
        constructIdleRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'IDLE'), true),
        constructAlertRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'ALERT'), true),
        constructAlert2Raw: makeRaw(48, 56, (g) => drawConstruct(g, 'ALERT2'), true),
        constructTelegraphRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'TELEGRAPH'), true),
        constructDeadRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'DEAD'), true),
        cyborgWalkerIdleRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'IDLE'), true),
        cyborgWalkerAlertRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'ALERT'), true),
        cyborgWalkerAlert2Raw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'ALERT2'), true),
        cyborgWalkerTelegraphRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'TELEGRAPH'), true),
        cyborgWalkerStrikeRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'TELEGRAPH'), true),
        cyborgWalkerDeadRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'DEAD'), true),
        cyborgHoundIdleRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'IDLE'), true),
        cyborgHoundAlertRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT'), true),
        cyborgHoundAlert2Raw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT2'), true),
        cyborgHoundAlert3Raw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT'), true),
        cyborgHoundAlert4Raw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT2'), true),
        cyborgHoundTelegraphRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'TELEGRAPH'), true),
        cyborgHoundStrikeRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'TELEGRAPH'), true),
        cyborgHoundDeadRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'DEAD'), true),
        cyborgHeavyIdleRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'IDLE'), true),
        cyborgHeavyAlertRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'ALERT'), true),
        cyborgHeavyAlert2Raw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'ALERT2'), true),
        cyborgHeavyTelegraphRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'TELEGRAPH'), true),
        cyborgHeavyStrikeRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'TELEGRAPH'), true),
        cyborgHeavyDeadRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'DEAD'), true),
        firewallStage1Raw,
        firewallStage2Raw,
        firewallStage3Raw,
        firewallShieldRaw,
        firewallWaveRaw,
        pistolSlugRaw: makeRaw(24, 24, (g) => {
          // Crisp faceted hot-amber/white ballistic tracer core with ionized spark wings
          g.fillStyle = '#b45309';
          g.fillRect(2, 11, 20, 2);
          g.fillRect(11, 2, 2, 20);
          g.fillStyle = '#f59e0b';
          g.fillRect(5, 9, 14, 6);
          g.fillRect(9, 5, 6, 14);
          g.fillRect(6, 7, 12, 10);
          g.fillStyle = '#fde68a';
          g.fillRect(8, 8, 8, 8);
          g.fillRect(7, 10, 10, 4);
          g.fillRect(10, 7, 4, 10);
          g.fillStyle = '#ffffff';
          g.fillRect(10, 10, 4, 4);
          g.fillRect(9, 11, 6, 2);
          g.fillRect(11, 9, 2, 6);
        }, false),
        voltSlugRaw: makeRaw(24, 24, (g) => {
          g.fillStyle = '#0891b2'; g.fillRect(3, 10, 18, 4); g.fillRect(10, 3, 4, 18);
          g.fillStyle = '#22d3ee'; g.fillRect(6, 8, 12, 8); g.fillRect(8, 6, 8, 12);
          g.fillStyle = '#cffafe'; g.fillRect(8, 9, 8, 6); g.fillRect(9, 8, 6, 8);
          g.fillStyle = '#ffffff'; g.fillRect(10, 10, 4, 4);
        }, false),
        railSlugRaw: makeRaw(28, 28, (g) => {
          g.fillStyle = '#b45309'; g.fillRect(2, 12, 24, 4); g.fillRect(12, 2, 4, 24);
          g.fillStyle = '#f59e0b'; g.fillRect(5, 9, 18, 10); g.fillRect(9, 5, 10, 18);
          g.fillStyle = '#fde68a'; g.fillRect(8, 8, 12, 12);
          g.fillStyle = '#ffffff'; g.fillRect(11, 11, 6, 6);
        }, false),
        defragPelletRaw: makeRaw(20, 20, (g) => {
          g.fillStyle = '#c2410c'; g.fillRect(4, 7, 12, 6); g.fillRect(7, 4, 6, 12);
          g.fillStyle = '#f97316'; g.fillRect(5, 6, 10, 8); g.fillRect(6, 5, 8, 10);
          g.fillStyle = '#fed7aa'; g.fillRect(7, 7, 6, 6);
          g.fillStyle = '#ffffff'; g.fillRect(8, 8, 4, 4);
        }, false),
                edisonEmpRaw: makeRaw(28, 28, (g) => {
          g.fillStyle = '#7f1d1d'; g.fillRect(2, 10, 24, 8); g.fillRect(10, 2, 8, 24); g.fillRect(5, 5, 18, 18);
          g.fillStyle = '#dc2626'; g.fillRect(5, 8, 18, 12); g.fillRect(8, 5, 12, 18);
          g.fillStyle = '#ef4444'; g.fillRect(8, 8, 12, 12);
          g.fillStyle = '#fecaca'; g.fillRect(10, 10, 8, 8);
          g.fillStyle = '#ffffff'; g.fillRect(12, 12, 4, 4);
        }, false),
        arcBoltRaw: makeRaw(32, 32, (g) => {
          // Wide ionized plasma field & jagged electric corona tendrils
          g.fillStyle = '#0369a1';
          g.fillRect(2, 14, 28, 4);
          g.fillRect(14, 2, 4, 28);
          g.fillRect(5, 8, 22, 16);
          g.fillRect(8, 5, 16, 22);
          // Crackling diagonal discharge spurs
          g.fillStyle = '#0284c7';
          g.fillRect(4, 4, 4, 3);
          g.fillRect(24, 5, 4, 3);
          g.fillRect(5, 24, 3, 4);
          g.fillRect(23, 24, 4, 3);
          g.fillRect(7, 7, 18, 18);
          // Superheated cyan plasma body
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 10, 16, 12);
          g.fillRect(10, 8, 12, 16);
          g.fillRect(3, 15, 26, 2);
          g.fillRect(15, 3, 2, 26);
          // Blinding inner plasma halo
          g.fillStyle = '#bae6fd';
          g.fillRect(10, 11, 12, 10);
          g.fillRect(11, 10, 10, 12);
          // Incandescent white-hot core
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
          g.fillRect(11, 14, 10, 4);
          g.fillRect(14, 11, 4, 10);
        }),
        arcSparkRaw: makeRaw(32, 32, (g) => {
          // Violent plasma detonation ring & forked electrical arcs
          g.fillStyle = '#0284c7';
          g.fillRect(0, 14, 32, 4);
          g.fillRect(14, 0, 4, 32);
          g.fillRect(4, 4, 5, 5);
          g.fillRect(23, 4, 5, 5);
          g.fillRect(4, 23, 5, 5);
          g.fillRect(23, 23, 5, 5);
          g.fillStyle = '#38bdf8';
          g.fillRect(6, 9, 20, 14);
          g.fillRect(9, 6, 14, 20);
          g.fillRect(2, 15, 28, 2);
          g.fillRect(15, 2, 2, 28);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 10, 14, 12);
          g.fillRect(10, 9, 12, 14);
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
        }),
        enemyPulseRaw: makeRaw(24, 24, (g) => {
          // Construct crackling crimson-orange/gold bio-plasma shock orb
          g.fillStyle = '#991b1b';
          g.fillRect(2, 11, 20, 2);
          g.fillRect(11, 2, 2, 20);
          g.fillRect(4, 4, 3, 3);
          g.fillRect(17, 4, 3, 3);
          g.fillRect(4, 17, 3, 3);
          g.fillRect(17, 17, 3, 3);
          g.fillStyle = '#ef4444';
          g.fillRect(6, 6, 12, 12);
          g.fillStyle = '#f59e0b';
          g.fillRect(7, 8, 10, 8);
          g.fillRect(8, 7, 8, 10);
          g.fillStyle = '#fef08a';
          g.fillRect(9, 9, 6, 6);
          g.fillStyle = '#ffffff';
          g.fillRect(10, 11, 4, 2);
          g.fillRect(11, 10, 2, 4);
        }),
        specimenBileRaw: makeRaw(20, 20, (g) => {
          // Specimen pressurized Venusian sulfur-acid spore glob
          g.fillStyle = '#3f6212';
          g.fillRect(2, 8, 3, 3);
          g.fillRect(15, 9, 3, 3);
          g.fillRect(8, 2, 3, 3);
          g.fillRect(5, 5, 10, 10);
          g.fillStyle = '#65a30d';
          g.fillRect(6, 6, 8, 8);
          g.fillStyle = '#eab308';
          g.fillRect(7, 7, 6, 6);
          g.fillStyle = '#fef08a';
          g.fillRect(8, 8, 4, 4);
        }),
      };
      if (typeof window !== 'undefined') {
        (window as unknown as Record<string, unknown>).__exportArcLancePngs = () => {
          const items: [string, HTMLCanvasElement][] = [
            ['arclance_hip_idle.png', arcLanceBundle.arcLanceIdle],
            ['arclance_hip_fire.png', arcLanceBundle.arcLanceFire],
            ['arclance_ads_idle.png', arcLanceBundle.arcLanceAdsIdle],
            ['arclance_ads_fire.png', arcLanceBundle.arcLanceAdsFire],
            ['arclance_ads_rear_sight.png', arcLanceBundle.arcLanceAdsRearSight],
          ];
          for (const [name, canvas] of items) {
            const a = document.createElement('a');
            a.download = name;
            a.href = canvas.toDataURL('image/png');
            a.click();
          }
        };
      }
      const clearCanvas = (c: HTMLCanvasElement) => {
        const ctx = c.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, c.width, c.height);
      };
      const loadArcPngInto = (target: HTMLCanvasElement, url: string, mode: 'hip' | 'ads') => {
        if (typeof Image === 'undefined') return;
        const img = new Image();
        img.onload = () => {
          const sw = img.naturalWidth || img.width;
          const sh = img.naturalHeight || img.height;
          const baseW = (target as HTMLCanvasElement & { __baseW?: number }).__baseW || target.width;
          const baseH = (target as HTMLCanvasElement & { __baseH?: number }).__baseH || target.height;
          (target as HTMLCanvasElement & { __baseW?: number }).__baseW = baseW;
          (target as HTMLCanvasElement & { __baseH?: number }).__baseH = baseH;
          if (mode === 'ads') {
            target.width = sw;
            target.height = sh;
            (target as HTMLCanvasElement & { __nativeAds?: boolean }).__nativeAds = true;
          } else if (sh > baseH * 1.1 && target.width === baseW) {
            target.width = baseW * 2;
            target.height = baseH * 2;
          }
          const tw = target.width;
          const th = target.height;

          // Work on source dimensions so we only resample ONCE into target (no warped double-nearest pixels)
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = sw;
          srcCanvas.height = sh;
          const sctx = srcCanvas.getContext('2d');
          if (!sctx) return;
          sctx.drawImage(img, 0, 0);

          const id = sctx.getImageData(0, 0, sw, sh);
          const d = id.data;
          const isWhiteBg = (idx: number) => {
            const o = idx << 2;
            return d[o + 3] > 0 && d[o] >= 246 && d[o + 1] >= 246 && d[o + 2] >= 246;
          };
          const visited = new Uint8Array(sw * sh);
          const queue: number[] = [];
          const seed = (x: number, y: number) => {
            const idx = y * sw + x;
            if (!visited[idx] && isWhiteBg(idx)) {
              visited[idx] = 1;
              queue.push(idx);
            }
          };
          for (let x = 0; x < sw; x++) {
            seed(x, 0);
            seed(x, sh - 1);
          }
          for (let y = 0; y < sh; y++) {
            seed(0, y);
            seed(sw - 1, y);
          }
          for (let head = 0; head < queue.length; head++) {
            const idx = queue[head];
            d[(idx << 2) + 3] = 0;
            const x = idx % sw;
            const y = (idx - x) / sw;
            if (x > 0) seed(x - 1, y);
            if (x + 1 < sw) seed(x + 1, y);
            if (y > 0) seed(x, y - 1);
            if (y + 1 < sh) seed(x, y + 1);
          }

          // Edge-preserving cool-steel checkerboard de-dither on ADS so sight/receiver metal matches Hip clarity
          if (mode === 'ads') {
            const lumAtBuf = (buf: Uint8ClampedArray, o: number) =>
              0.299 * buf[o] + 0.587 * buf[o + 1] + 0.114 * buf[o + 2];
            const isCoolSteel = (buf: Uint8ClampedArray, o: number) => {
              if (buf[o + 3] < 240) return false;
              const r = buf[o];
              const g = buf[o + 1];
              const b = buf[o + 2];
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              return b >= r + 4 && sat <= 52;
            };
            const gaussW = [1, 2, 1, 2, 4, 2, 1, 2, 1];
            for (let pass = 0; pass < 2; pass++) {
              const src = new Uint8ClampedArray(d);
              for (let y = 2; y < sh - 2; y++) {
                for (let x = 2; x < sw - 2; x++) {
                  const o = (y * sw + x) << 2;
                  if (!isCoolSteel(src, o)) continue;
                  const lc = lumAtBuf(src, o);
                  if (lc < 8 || lc > 118) continue;

                  let ok = true;
                  let lMin = 999;
                  let lMax = -1;
                  let sr = 0;
                  let sg = 0;
                  let sb = 0;
                  let wi = 0;
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      const no = ((y + dy) * sw + (x + dx)) << 2;
                      const na = src[no + 3];
                      const nr = src[no];
                      const ng = src[no + 1];
                      const nb = src[no + 2];
                      const nSat = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
                      const nl = lumAtBuf(src, no);
                      if (na < 240 || nSat > 64 || nl > 135 || nb < nr) {
                        ok = false;
                        break;
                      }
                      if (nl < lMin) lMin = nl;
                      if (nl > lMax) lMax = nl;
                      const w = gaussW[wi++];
                      sr += nr * w;
                      sg += ng * w;
                      sb += nb * w;
                    }
                    if (!ok) break;
                  }
                  if (!ok || lMax - lMin < 6 || lMax - lMin > 55) continue;

                  const lL = lumAtBuf(src, (y * sw + (x - 2)) << 2);
                  const lR = lumAtBuf(src, (y * sw + (x + 2)) << 2);
                  const lU = lumAtBuf(src, ((y - 2) * sw + x) << 2);
                  const lD = lumAtBuf(src, ((y + 2) * sw + x) << 2);
                  if (Math.abs(lL - lR) > 24 || Math.abs(lU - lD) > 24) continue;

                  d[o] = Math.round(sr / 16);
                  d[o + 1] = Math.round(sg / 16);
                  d[o + 2] = Math.round(sb / 16);
                }
              }
            }
          }
          sctx.putImageData(id, 0, 0);

          let minX = sw, minY = sh, maxX = 0, maxY = 0;
          for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
              if (d[((y * sw + x) << 2) + 3] > 16) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          const ctx = target.getContext('2d');
          if (!ctx) return;
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, tw, th);
          if (maxX <= minX || maxY <= minY) {
            ctx.drawImage(srcCanvas, 0, 0, tw, th);
            return;
          }

          const isNative1to1 = sw === tw && sh === th;
          let scale = 1;
          let dx = 0;
          let dy = 0;
          let bw = sw;
          let bh = sh;
          let dw = tw;
          let dh = th;
          if (isNative1to1) {
            minX = 0;
            minY = 0;
            ctx.drawImage(srcCanvas, 0, 0);
          } else {
            bw = maxX - minX + 1;
            bh = maxY - minY + 1;
            scale =
              mode === 'hip'
                ? Math.min((tw * 0.96) / bw, (th * 0.96) / bh)
                : Math.min((tw * 0.98) / bw, (th * 1.06) / bh);
            dw = Math.round(bw * scale);
            dh = Math.round(bh * scale);

            dx = tw - dw;
            if (mode === 'ads') {
              const topBandEnd = Math.min(maxY, minY + Math.max(8, Math.round(bh * 0.18)));
              let sMinX = sw, sMaxX = 0;
              for (let y = minY; y <= topBandEnd; y++) {
                for (let x = minX; x <= maxX; x++) {
                  if (d[((y * sw + x) << 2) + 3] > 16) {
                    if (x < sMinX) sMinX = x;
                    if (x > sMaxX) sMaxX = x;
                  }
                }
              }
              const sightLocalCx = sMaxX > sMinX ? ((sMinX + sMaxX) * 0.5 - minX) * scale : dw * 0.5;
              dx = Math.round(tw * 0.5 - sightLocalCx);
            }
            dy = th - dh;
            ctx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);
          }

          // Pixel-lock Arc-Lance overlays directly to the cropped PNG
          const mapPt = (nx: number, ny: number): [number, number] => [
            (nx * sw - minX) * scale + dx,
            (ny * sh - minY) * scale + dy,
          ];
          if (mode === 'hip' && url.includes('hip_idle')) {
            arcLanceMeta.prongL = mapPt(0.382, 0.312);
            arcLanceMeta.prongR = mapPt(0.425, 0.298);
            arcLanceMeta.muzzle = mapPt(0.404, 0.305);

            // 6 pixel-locked ammo pips seated dead-center on Picatinny rail teeth T0..T5 (528x320 ref).
            // Each tooth's flat top in arclance_hip_idle.png is an exact 2px-tall horizontal plate;
            // explicit per-tooth [xL, xR, y0, y1] bounds eliminate linear-slope drift, shear, and bottom-row gaps,
            // leaving the bright left corner bevel untouched and staying strictly clear of the rear sight (x=326).
            const pxPt = (px: number, py: number): [number, number] => mapPt(px / 528, py / 320);
            const rectQuad = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [
              pxPt(x0, y0),
              pxPt(x0, y1),
              pxPt(x1, y1),
              pxPt(x1, y0),
            ];
            const toothBounds: [number, number, number, number][] = [
              [268.6, 283.4, 108.0, 110.0], // T0: flat [268..284] x [108..110)
              [275.8, 291.0, 112.0, 114.0], // T1: flat [275..292) x [112..114)
              [283.0, 300.0, 116.0, 118.0], // T2: flat [282..301) x [116..118)
              [290.8, 309.0, 120.0, 122.0], // T3: flat [290..310) x [120..122)
              [299.0, 317.2, 124.0, 126.0], // T4: flat [298..318) x [124..126)
              [307.2, 324.2, 129.0, 131.0], // T5: flat [306..325) x [129..131), clear of rear sight at x=326
            ];
            arcLanceMeta.ledQuads = toothBounds.map(([x0, x1, y0, y1]) => {
              const yMid = (y0 + y1) * 0.5;
              const h = y1 - y0;
              const w = x1 - x0;
              return {
                bezel: rectQuad(x0 - 0.5, x1 + 0.5, y0, y1),
                full: rectQuad(x0, x1, y0 + 0.1, y1 - 0.1),
                // Keep the FRONT half (y0..yMid) lit when half-drained so the bar shrinks monotonically rear-to-front
                half: rectQuad(x0, x1, y0 + 0.1, yMid),
                coreFull: rectQuad(x0 + w * 0.14, x1 - w * 0.14, y0 + h * 0.25, y1 - h * 0.25),
                coreHalf: rectQuad(x0 + w * 0.18, x1 - w * 0.18, y0 + h * 0.12, yMid - h * 0.10),
                center: pxPt((x0 + x1) * 0.5, yMid),
              };
            });

            // 5 upper-receiver side heat vents extracted pixel-exactly from the dark slot cutouts
            const ventSeeds: [number, number][] = [
              [0.498, 0.420],
              [0.524, 0.449],
              [0.552, 0.480],
              [0.580, 0.510],
              [0.608, 0.543],
            ];
            const lumAt = (x: number, y: number): number => {
              if (x < 0 || x >= sw || y < 0 || y >= sh) return 999;
              const o = (y * sw + x) << 2;
              if (d[o + 3] <= 128) return 999;
              return 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
            };
            const coreMask = new Uint8Array(sw * sh);
            const edgeMask = new Uint8Array(sw * sh);
            const ventCenters: [number, number][] = [];
            for (const [nx, ny] of ventSeeds) {
              const sx = Math.round(nx * sw);
              const sy = Math.round(ny * sh);
              if (lumAt(sx, sy) >= 72) {
                ventCenters.push(mapPt(nx, ny));
                continue;
              }
              const queueV: [number, number][] = [[sx, sy]];
              const cells: [number, number][] = [];
              coreMask[sy * sw + sx] = 1;
              let sumX = 0;
              let sumY = 0;
              for (let headV = 0; headV < queueV.length; headV++) {
                const [cx, cy] = queueV[headV];
                cells.push([cx, cy]);
                sumX += cx;
                sumY += cy;
                for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][]) {
                  const x2 = cx + ox;
                  const y2 = cy + oy;
                  if (Math.abs(x2 - sx) <= 10 && Math.abs(y2 - sy) <= 9) {
                    const idx2 = y2 * sw + x2;
                    if (x2 >= 0 && x2 < sw && y2 >= 0 && y2 < sh && !coreMask[idx2] && lumAt(x2, y2) < 72) {
                      coreMask[idx2] = 1;
                      queueV.push([x2, y2]);
                    }
                  }
                }
              }
              for (const [cx, cy] of cells) {
                for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][]) {
                  const nx2 = cx + ox;
                  const ny2 = cy + oy;
                  if (nx2 >= 0 && nx2 < sw && ny2 >= 0 && ny2 < sh && Math.abs(nx2 - sx) <= 11 && Math.abs(ny2 - sy) <= 10) {
                    const nIdx = ny2 * sw + nx2;
                    if (!coreMask[nIdx]) {
                      const lum = lumAt(nx2, ny2);
                      if (lum < 88) {
                        const alpha = Math.max(40, Math.min(220, Math.round(((88 - lum) / 16) * 210)));
                        if (alpha > edgeMask[nIdx]) edgeMask[nIdx] = alpha;
                      }
                    }
                  }
                }
              }
              ventCenters.push(
                cells.length > 0 ? mapPt(sumX / cells.length / sw, sumY / cells.length / sh) : mapPt(nx, ny)
              );
            }
            const innerMask = new Uint8Array(sw * sh);
            for (let y = 1; y < sh - 1; y++) {
              for (let x = 1; x < sw - 1; x++) {
                const idx = y * sw + x;
                if (coreMask[idx] && coreMask[idx - 1] && coreMask[idx + 1] && coreMask[idx - sw] && coreMask[idx + sw]) {
                  innerMask[idx] = 1;
                }
              }
            }
            const deepMask = new Uint8Array(sw * sh);
            for (let y = 1; y < sh - 1; y++) {
              for (let x = 1; x < sw - 1; x++) {
                const idx = y * sw + x;
                if (innerMask[idx] && innerMask[idx - 1] && innerMask[idx + 1] && innerMask[idx - sw] && innerMask[idx + sw]) {
                  deepMask[idx] = 1;
                }
              }
            }
            const bakeVentCanvas = (
              deepRgb: [number, number, number],
              innerRgb: [number, number, number],
              rimRgb: [number, number, number]
            ): HTMLCanvasElement => {
              const sc = document.createElement('canvas');
              sc.width = sw;
              sc.height = sh;
              const scCtx = sc.getContext('2d');
              const out = document.createElement('canvas');
              out.width = tw;
              out.height = th;
              const oCtx = out.getContext('2d');
              if (!scCtx || !oCtx) return out;
              const vImg = scCtx.createImageData(sw, sh);
              const vd = vImg.data;
              for (let idx = 0; idx < sw * sh; idx++) {
                const o = idx << 2;
                if (deepMask[idx]) {
                  vd[o] = deepRgb[0];
                  vd[o + 1] = deepRgb[1];
                  vd[o + 2] = deepRgb[2];
                  vd[o + 3] = 255;
                } else if (innerMask[idx]) {
                  vd[o] = innerRgb[0];
                  vd[o + 1] = innerRgb[1];
                  vd[o + 2] = innerRgb[2];
                  vd[o + 3] = 255;
                } else if (coreMask[idx]) {
                  vd[o] = rimRgb[0];
                  vd[o + 1] = rimRgb[1];
                  vd[o + 2] = rimRgb[2];
                  vd[o + 3] = 255;
                } else if (edgeMask[idx] > 0) {
                  vd[o] = rimRgb[0];
                  vd[o + 1] = rimRgb[1];
                  vd[o + 2] = rimRgb[2];
                  vd[o + 3] = edgeMask[idx];
                }
              }
              scCtx.putImageData(vImg, 0, 0);
              oCtx.imageSmoothingEnabled = false;
              if (isNative1to1) {
                oCtx.drawImage(sc, 0, 0);
              } else {
                oCtx.drawImage(sc, minX, minY, bw, bh, dx, dy, dw, dh);
              }
              return out;
            };
            arcLanceMeta.ventGlowHot = bakeVentCanvas([254, 240, 138], [251, 146, 60], [234, 88, 12]);
            arcLanceMeta.ventGlowWarn = bakeVentCanvas([254, 202, 202], [248, 113, 113], [220, 38, 38]);
            arcLanceMeta.ventQuads = [];
            arcLanceMeta.vents = ventCenters;
          } else if (mode === 'ads' && url.includes('ads_idle')) {
            arcLanceAdsMeta.prongL = mapPt(0.483, 0.486);
            arcLanceAdsMeta.prongR = mapPt(0.517, 0.486);
            arcLanceAdsMeta.muzzle = mapPt(0.499, 0.490);

            // 6 receding ammo LEDs seated inside the ADS U-notch rail channel
            const pipCount = 6;
            const yFront = 0.544;
            const yRear = 0.594;
            const persp = (t: number) => t * (0.82 + 0.18 * t);
            const yAt = (t: number) => yFront + (yRear - yFront) * persp(t);
            const hwAt = (t: number) => 0.012 + persp(t) * 0.0085;
            arcLanceAdsMeta.ledQuads = Array.from({ length: pipCount }, (_, i) => {
              const t0 = i / pipCount;
              const t1 = (i + 0.72) / pipCount;
              const tMid = (t0 + t1) * 0.5;
              const q = (a: number, b: number, wScale: number): [number, number][] => {
                const ya = yAt(a);
                const yb = yAt(b);
                const wa = hwAt(a) * wScale;
                const wb = hwAt(b) * wScale;
                return [
                  mapPt(0.5 - wa, ya),
                  mapPt(0.5 - wb, yb),
                  mapPt(0.5 + wb, yb),
                  mapPt(0.5 + wa, ya),
                ];
              };
              return {
                bezel: q(t0 - 0.012, t1 + 0.012, 1.16),
                full: q(t0, t1, 1.0),
                // Keep the FRONT/top half (t0..tMid) lit when half-drained so the bar shrinks monotonically
                half: q(t0, tMid, 1.0),
                coreFull: q(t0 + 0.012, t1 - 0.012, 0.58),
                coreHalf: q(t0 + 0.006, tMid - 0.006, 0.58),
                center: mapPt(0.5, yAt(tMid)),
              };
            });
          }
        };
        img.src = url;
      };
            loadArcPngInto(arcLanceBundle.arcLanceIdle, '/assets/weapons/arclance_hip_idle.png', 'hip');
      loadArcPngInto(arcLanceBundle.arcLanceFire, '/assets/weapons/arclance_hip_fire.png', 'hip');
      loadArcPngInto(arcLanceBundle.arcLanceAdsIdle, '/assets/weapons/arclance_ads_idle.png', 'ads');
      loadArcPngInto(arcLanceBundle.arcLanceAdsFire, '/assets/weapons/arclance_ads_fire.png', 'ads');
      clearCanvas(arcLanceBundle.arcLanceRearSight);
      clearCanvas(arcLanceBundle.arcLanceAdsRearSight);
      return arcLanceBundle;
    })(),
    cardMonument,
    obsBooth,
    stalkerIdle,
    stalkerAlert,
    chainBaseRaw,
    chainLinkRaw,
    conduitBaseRaw,
    conduitSegRaw,
    pylonOffRaw,
    pylonOnRaw,
    floorConduitRaw,
    megaVentRaw,
    cardMonumentRaw,
    obsBoothRaw,
    mysteryBoxRaw,
    mysteryBoxOpenRaw,
    mysteryBoxBeamRaw,
    dropMaxAmmoRaw,
    dropInstaKillRaw,
    dropDoublePointsRaw,
    dropNukeRaw,
    dropCarpenterRaw,
    perkVitalRaw,
    perkReloadRaw,
    perkOverdriveRaw,
    papMachineRaw,
    nachtRadioRaw,
    coopOperativeRaw,
    coopOperativeBackRaw,
    coopOperativeSideRightRaw,
    coopOperativeSideLeftRaw,
    coopOperativeDownRaw,
    coopMuzzleFlashRaw,
    wepIconRaw,
    stalkerIdleRaw,
    stalkerLensRaw,
    stalkerChaseRaw,
  };
  const buildHalfMip = (src: MegaRawSprite): MegaRawSprite => {
    const mw = Math.max(1, src.w >> 1);
    const mh = Math.max(1, src.h >> 1);
    const mn = mw * mh;
    const mr = new Uint8Array(mn);
    const mg = new Uint8Array(mn);
    const mb = new Uint8Array(mn);
    const ma = new Uint8Array(mn);
    const mem = new Uint8Array(mn);
    for (let y = 0; y < mh; y++) {
      const sy0 = y * 2;
      const sy1 = Math.min(src.h - 1, sy0 + 1);
      for (let x = 0; x < mw; x++) {
        const sx0 = x * 2;
        const sx1 = Math.min(src.w - 1, sx0 + 1);
        const idxs = [sy0 * src.w + sx0, sy0 * src.w + sx1, sy1 * src.w + sx0, sy1 * src.w + sx1];
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sem = 0;
        let cnt = 0;
        for (let k = 0; k < 4; k++) {
          const si = idxs[k];
          if (src.a[si] >= 128) {
            sr += src.r[si];
            sg += src.g[si];
            sb += src.b[si];
            if (src.em[si] > sem) sem = src.em[si];
            cnt++;
          }
        }
        if (cnt >= 2) {
          const di = y * mw + x;
          mr[di] = (sr / cnt) | 0;
          mg[di] = (sg / cnt) | 0;
          mb[di] = (sb / cnt) | 0;
          ma[di] = 255;
          mem[di] = sem;
        }
      }
    }
    return { w: mw, h: mh, r: mr, g: mg, b: mb, a: ma, em: mem };
  };
  const loadMegaRawPngInto = (target: MegaRawSprite, url: string) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') return;
    const im = new Image();
    im.onload = () => {
      const w = im.naturalWidth || im.width;
      const h = im.naturalHeight || im.height;
      if (w <= 0 || h <= 0) return;
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const c2 = cv.getContext('2d');
      if (!c2) return;
      c2.imageSmoothingEnabled = false;
      c2.drawImage(im, 0, 0, w, h);
      const data = c2.getImageData(0, 0, w, h).data;
      const n = w * h;
      const rArr = new Uint8Array(n);
      const gArr = new Uint8Array(n);
      const bArr = new Uint8Array(n);
      const aArr = new Uint8Array(n);
      const emArr = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const o = i * 4;
        const a = data[o + 3];
        if (a < 128) continue;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        rArr[i] = r;
        gArr[i] = g;
        bArr[i] = b;
        aArr[i] = 255;
        const isCyanOptic = b > 175 && g > 160 && b - r > 65;
        const isHotCore = r > 200 && r - b > 100 && r - g > 45;
        const isWhiteHot = r > 235 && g > 235 && b > 200;
        if (isCyanOptic || isHotCore || isWhiteHot) {
          emArr[i] = isWhiteHot ? 235 : isCyanOptic ? 220 : 210;
        }
      }
      target.w = w;
      target.h = h;
      target.r = rArr;
      target.g = gArr;
      target.b = bArr;
      target.a = aArr;
      target.em = emArr;
      const mip1 = buildHalfMip(target);
      const mip2 = buildHalfMip(mip1);
      target.mips = [mip1, mip2];
    };
    im.src = url;
  };
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerIdleRaw, '/assets/enemies/cyborg_walker_idle.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerAlertRaw, '/assets/enemies/cyborg_walker_alert1.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerAlert2Raw, '/assets/enemies/cyborg_walker_alert2.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerTelegraphRaw, '/assets/enemies/cyborg_walker_telegraph.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerStrikeRaw, '/assets/enemies/cyborg_walker_strike.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgWalkerDeadRaw, '/assets/enemies/cyborg_walker_dead.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundIdleRaw, '/assets/enemies/cyborg_hound_idle.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundAlertRaw, '/assets/enemies/cyborg_hound_alert1.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundAlert2Raw, '/assets/enemies/cyborg_hound_alert2.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundAlert3Raw, '/assets/enemies/cyborg_hound_alert3.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundAlert4Raw, '/assets/enemies/cyborg_hound_alert4.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundTelegraphRaw, '/assets/enemies/cyborg_hound_telegraph.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundStrikeRaw, '/assets/enemies/cyborg_hound_strike.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHoundDeadRaw, '/assets/enemies/cyborg_hound_dead.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyIdleRaw, '/assets/enemies/cyborg_heavy_idle.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyAlertRaw, '/assets/enemies/cyborg_heavy_alert1.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyAlert2Raw, '/assets/enemies/cyborg_heavy_alert2.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyTelegraphRaw, '/assets/enemies/cyborg_heavy_telegraph.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyStrikeRaw, '/assets/enemies/cyborg_heavy_strike.png');
  loadMegaRawPngInto(MEGA_PIXEL_SPRITES.cyborgHeavyDeadRaw, '/assets/enemies/cyborg_heavy_dead.png');
  return MEGA_PIXEL_SPRITES;
}


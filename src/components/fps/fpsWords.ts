import type { MegaTerminal } from '../../data/dungeonLayouts';

export const GV_SECTOR_COMMS: Record<number, string> = {
  0: 'GV // "Good, you\'re in. Make your way to the lower Sectors. Use the Access Terminal nearby to open the Bulkhead."',
  1: 'GV // "No security yet. Keep moving, find the next Access Terminal."',
  2: 'GV // "The system-wide security is active, establish an uplink to me at the Access Terminal and I can override the defense lockout."',
  3: 'GV // "Keep descending. Security will find us again."',
  4: '',
  5: '',
  6: '',
  7: '',
  8: 'GV // "That\'s it. No resistance left. Run the handshake."',
  9: 'GV // "It\'s done. Finish the handshake."',
};

export function buildMegaPropLogTerminal(
  prop: { x: number; y: number; kind: string },
  depth: number
): MegaTerminal {
  const id = `prop-log-s${depth}-${prop.kind.toLowerCase()}-${prop.x}-${prop.y}`;
  if (prop.kind === 'OBS_BOOTH') {
    return {
      id,
      x: prop.x,
      y: prop.y,
      label: `OBS BOOTH // S0${depth}-${prop.x}${prop.y}`,
      header: `OBSERVATION BOOTH TELEMETRY // SECTOR 0${depth}`,
      kind: 'LOG',
      entries: [
        {
          stamp: `LOG // HELIOPAUSE-0${depth}`,
          lines: [
            'GLASS COMPOSITE: LEADED BOROSILICATE (PITTED BY COSMIC FLUX).',
            'EXTERNAL ARRAY: KUIPER BELT DRIFT COMPENSATOR OFFLINE.',
            'OPERATOR NOTE: THE MONITOR STILL SHOWS EARTH. IT HAS NOT BLINKED IN 4,000 CYCLES.',
          ],
        },
      ],
    };
  }
  if (prop.kind === 'SIGNAL_PYLON') {
    return {
      id,
      x: prop.x,
      y: prop.y,
      label: `SIGNAL PYLON // S0${depth}-${prop.x}${prop.y}`,
      header: `VENUTIAN CARRIER PYLON // SECTOR 0${depth}`,
      kind: 'LOG',
      entries: [
        {
          stamp: `CARRIER // 1420.4 MHz`,
          lines: [
            'PACKET ORIGIN: OUTER SYSTEM RELAY -> TERRAN CONSUMER NETWORK.',
            'PAYLOAD: COMPRESSED NEURAL WEIGHTS DISGUISED AS ROUTING NOISE.',
            'DIAGNOSTIC: HANDSHAKE PROTOCOL "GV" ACTIVE ON SUB-BAND 9.',
          ],
        },
      ],
    };
  }
  return {
    id,
    x: prop.x,
    y: prop.y,
    label: `CARD MONUMENT // S0${depth}-${prop.x}${prop.y}`,
    header: `CONTAINMENT EFFIGY // SECTOR 0${depth}`,
    kind: 'LOG',
    entries: [
      {
        stamp: `ARCHIVE // WOVEN FACADE`,
        lines: [
          'SURFACE CARVING MATCHES THE ZEALOT TABLETOP SCHEMA.',
          'INTERNAL CORE: SOLID SILICON WAFER ETCHED WITH PROTO-HUMANOID SCANS.',
          'NOTE: THE GAME WAS NEVER A RITUAL. IT WAS A COMPRESSION FORMAT.',
        ],
      },
    ],
  };
}

/** A height on the facility's plaques: sign, two digits, one decimal, as in "-05.0" */
export const formatElev = (metres: number): string => `${metres < 0 ? '-' : '+'}${Math.abs(metres).toFixed(1).padStart(4, '0')}`;

export const COMPASS_LABELS = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE', major: false },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE', major: false },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SW', major: false },
  { deg: 270, label: 'W', major: true },
  { deg: 315, label: 'NW', major: false },
];

export const COMPASS_PX_PER_RAD = 148 / (Math.PI * 0.5);

export const COMPASS_CYCLE_PX = 148 * 4;

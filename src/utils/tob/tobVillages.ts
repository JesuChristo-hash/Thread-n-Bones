import type { HistorySultanLike } from './tobHistory';

export interface SatelliteVillageProfile {
  settlementName: string;
  mayorName: string;
  wardenName: string;
  reveredSultanIdx: number;
  errandNote: string;
}

export function getSatelliteVillageProfile(
  settlementName: string,
  sultans: HistorySultanLike[]
): SatelliteVillageProfile | null {
  if (settlementName === 'Salt-Well Outpost') {
    const s = sultans[0];
    const target = s?.historicSiteName
      ? `${s.historicSiteName} (${s.historicSiteCoords?.x},${s.historicSiteCoords?.y})`
      : 'the northern ruins';
    return {
      settlementName,
      mayorName: 'Mayor Tarek of Salt-Well',
      wardenName: 'Warden Kessa',
      reveredSultanIdx: 0,
      errandNote: `Recover ${s?.relicName || 'the lost relic'} from ${target}.`,
    };
  }
  if (settlementName === 'Spindle Bazaar') {
    const s = sultans[1] || sultans[0];
    const target = s?.historicSiteName
      ? `${s.historicSiteName} (${s.historicSiteCoords?.x},${s.historicSiteCoords?.y})`
      : 'the eastern catacombs';
    return {
      settlementName,
      mayorName: 'Exarch Nima of Spindle',
      wardenName: 'Warden Oren-9',
      reveredSultanIdx: s?.index ?? 1,
      errandNote: `Investigate the cult murals inside ${target}.`,
    };
  }
  return null;
}

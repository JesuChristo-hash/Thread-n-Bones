/** What the road of each act is painted with, by the names roadScene.ts knows them by. */
import { ROAD_BOSSES, ROAD_LOOKS, type RoadBoss } from './roadLook';

const base = import.meta.env.BASE_URL || './';
const at = (file: string) => `${base}assets/${file}`;

/** Made by scripts/build-road.mjs, never by hand */
const FIGURES = ['player', 'start', 'combat', 'elite_combat', 'campfire', 'bonelord', 'anvil', 'altar', 'flock', 'carving', 'totem', 'goobert', 'mycologist', 'cost', 'dungeon', 'cave', 'choice', 'items', 'unknown', 'hand'];

/** Pictures of the act cutscenes and the bosses' own, used again here */
const ELSEWHERE: Record<string, string> = {
  sky1: 'cutscenes/act1/sky.webp', hill1: 'cutscenes/act1/ground.webp', hall2: 'cutscenes/act2/hall.webp',
  sky3: 'cutscenes/act3/sky.webp', chapel3: 'cutscenes/act3/hill.webp', spiral4: 'cutscenes/act4/spiral.webp',
  tower: 'cutscenes/act3/tower.webp', angel: 'cutscenes/act3/angel.webp', dome: 'cutscenes/act3/dome.webp', cross3: 'cutscenes/act3/cross.webp',
  grave: 'cutscenes/act4/grave.webp', stone: 'cutscenes/act4/stone.webp', cross: 'cutscenes/act4/cross.webp', tree: 'cutscenes/act4/tree.webp',
  fence: 'cutscenes/act4/fence.webp', skull: 'cutscenes/act4/skull.webp', coffin: 'cutscenes/act4/coffin.webp', arch: 'cutscenes/act4/arch.webp',
  pew: 'cutscenes/act4/pew.webp', lantern: 'cutscenes/act4/lantern.webp',
  rib2: 'cutscenes/act2/rib_2.webp', rib3: 'cutscenes/act2/rib_3.webp', rib5: 'cutscenes/act2/rib_5.webp',
  zealot: 'bosses/zealot.webp', begotten: 'bosses/begotten.webp', weaver: 'bosses/weaver.webp',
  fullbg1: 'props/fullbg1.jpeg', fullbg23: 'props/fullbg23.jpeg', fullbg4: 'props/fullbg4.jpeg',
};

export const getFigureUrl = (name: string) => at(`road/${name}.webp`);
/** Every picture the road of this act needs, the boss at its end included */
export const getRoadArt = (act: number, bossType: string): Record<string, string> => {
  const look = ROAD_LOOKS[act] ?? ROAD_LOOKS[1];
  const boss = ROAD_BOSSES[bossType as RoadBoss] ?? ROAD_BOSSES.Zealot;
  const names = [
    ...FIGURES, look.slab, look.sky, ...(look.far ? [look.far] : []), boss.art, boss.figure,
    ...look.beside.flatMap((b) => (b.art === 'rib' ? ['rib2', 'rib3', 'rib5'] : [b.art])),
  ];
  return Object.fromEntries(names.map((name) => [name, ELSEWHERE[name] ? at(ELSEWHERE[name]) : getFigureUrl(name)]));
};
/** The same as a list, to be fetched ahead. Without a boss: all of it but him. */
export const getRoadUrls = (act: number, bossType?: string): string[] => {
  const art = getRoadArt(act, bossType ?? 'Zealot');
  if (!bossType) { delete art.zealot; delete art.f_zealot; }
  return Object.values(art);
};

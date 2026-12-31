// The one door into the first-person renderer. The pieces are in ./fps.
export { fpsPerfProbe, createFpsRendererState, renderDungeonFrame } from './fps/frame';
export { computeSolidScenerySet } from './fps/layers';
export type {
  FpsBiomeTheme,
  FpsEntity,
  FpsCameraState,
  CompiledVisualPortal,
  CachedLayerData,
  PortalViewSlot,
  FpsRendererState,
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsMegaWeaponState,
  FpsStalkerState,
  FpsNachtDrop,
  FpsCoopPlayer,
  RenderDungeonFrameParams,
} from './fps/types';

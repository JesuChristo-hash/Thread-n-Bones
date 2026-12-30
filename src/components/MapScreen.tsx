import React, { useState } from 'react';
import RoadMap from './road/RoadMap';
import SlabMapScreen, { type MapScreenProps as SlabProps } from './SlabMapScreen';

interface MapScreenProps extends SlabProps {
  /** The smoke lies over the map, or an act's cutscene plays */
  covered?: boolean;
}

/** A machine that could not draw the road is not asked again while the game is open */
let isRoadBeyond = false;

/**
 * The map between duels and events: a road through the act's own ground (road/RoadMap). The old stone map stands in on machines
 * without the graphics for it, and is the slab that slides away from the dungeon's door after a boss (`postBossPortal`).
 */
const MapScreen: React.FC<MapScreenProps> = ({ covered = false, ...slab }) => {
  const [isBeyond, setIsBeyond] = useState(isRoadBeyond);
  if (isBeyond || slab.postBossPortal) return <SlabMapScreen {...slab} />;
  const { mapData } = slab;
  return (
    <RoadMap
      key={`${mapData.act}:${mapData.bossType}:${slab.runSeed || mapData.seed || ''}`}
      mapData={mapData}
      deckSize={slab.deckSize}
      overkillBlood={slab.overkillBlood}
      activeTotem={slab.activeTotem}
      runSeed={slab.runSeed}
      lapName={slab.lapName}
      isWeathered={slab.activeVows?.includes('weathered_tablet') ?? false}
      liteMode={slab.liteMode ?? false}
      covered={covered}
      onSelectNode={slab.onSelectNode}
      onUnable={() => { isRoadBeyond = true; setIsBeyond(true); }}
    />
  );
};

export default MapScreen;

import React from 'react';
import { FactoryApp } from './factory/FactoryApp';

/** The Battle Factory (title door "Arena"). Rules in src/utils/factory, windows in src/components/factory. */
const CreatureArenaScreen: React.FC<{ onExit: () => void }> = ({ onExit }) => <FactoryApp onExit={onExit} />;
export default CreatureArenaScreen;

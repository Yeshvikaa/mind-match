import React from 'react';
import NumberReactorGame from './NumberReactor/NumberReactorGame';
import { LabPlayProps } from '../memory/MemoryLabGame';

const NumberLabGame: React.FC<LabPlayProps> = props => {
  return <NumberReactorGame {...props} />;
};

export default NumberLabGame;

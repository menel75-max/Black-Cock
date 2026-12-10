import React from 'react';
import { Composition } from 'remotion';
import { Teledysk, FPS, DURATION } from './Teledysk';

export const Root: React.FC = () => (
  <Composition
    id="Teledysk"
    component={Teledysk}
    durationInFrames={DURATION}
    fps={FPS}
    width={1920}
    height={1080}
  />
);

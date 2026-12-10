import React from 'react';
import { Composition, type CalculateMetadataFunction } from 'remotion';
import { FPS } from '../shared/formats';
import type { RemakeProps } from '../shared/types';
import { demoProps } from './demo';
import { planDurationInFrames } from './plan';
import { Remake } from './Remake';

const calculateMetadata: CalculateMetadataFunction<RemakeProps> = ({ props }) => ({
  durationInFrames: planDurationInFrames(props, FPS),
});

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="RemakeVertical"
      component={Remake}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={FPS * 20}
      defaultProps={{ ...demoProps, orientation: 'vertical' as const }}
      calculateMetadata={calculateMetadata}
    />
    <Composition
      id="RemakeHorizontal"
      component={Remake}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={FPS * 20}
      defaultProps={{ ...demoProps, orientation: 'horizontal' as const }}
      calculateMetadata={calculateMetadata}
    />
  </>
);

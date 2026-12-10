import { Player } from '@remotion/player';
import React, { useMemo } from 'react';
import { EXPORT_FORMATS, FPS } from '../../shared/formats';
import { projectToProps } from '../../shared/props';
import type { Project } from '../../shared/types';
import { planDurationInFrames } from '../../remotion/plan';
import { Remake } from '../../remotion/Remake';

/** Live Remotion preview: exactly the same component the renderer uses. */
export const PreviewPlayer: React.FC<{ project: Project; orientation: 'vertical' | 'horizontal'; maxHeight?: number }> = ({ project, orientation, maxHeight = 640 }) => {
  const props = useMemo(() => projectToProps(project, { baseUrl: window.location.origin, orientation }), [project, orientation]);
  const fmt = orientation === 'vertical' ? EXPORT_FORMATS.tiktok : EXPORT_FORMATS.youtube;
  const duration = planDurationInFrames(props, FPS);
  const ratio = fmt.width / fmt.height;
  return (
    <div className="player-wrap" style={{ aspectRatio: `${ratio}`, maxHeight, width: orientation === 'vertical' ? maxHeight * ratio : '100%' }}>
      <Player
        component={Remake}
        inputProps={props}
        durationInFrames={duration}
        compositionWidth={fmt.width}
        compositionHeight={fmt.height}
        fps={FPS}
        controls
        style={{ width: '100%', height: '100%' }}
        acknowledgeRemotionLicense
      />
    </div>
  );
};

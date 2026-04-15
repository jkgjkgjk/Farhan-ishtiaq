import React from 'react';
import { AbsoluteFill, Sequence, Audio, interpolate } from 'remotion';
import { SceneRenderer } from '../scenes/SceneRenderer';
import { TransitionRenderer } from '../transitions/TransitionRenderer';

interface MainCompositionProps {
  scenes: any[];
  audioPath?: string;
  subtitleStyle?: any;
}

export const MainComposition: React.FC<MainCompositionProps> = ({
  scenes,
  audioPath,
}) => {
  let currentTime = 0;

  return (
    <AbsoluteFill>
      {/* Background audio */}
      {audioPath && <Audio src={audioPath} />}

      {/* Render each scene in sequence */}
      {scenes.map((scene, index) => {
        const durationInSeconds = scene.end_time - scene.start_time;
        const durationInFrames = Math.round(durationInSeconds * 30);
        const startFrame = Math.round(currentTime * 30);

        const prevScene = index > 0 ? scenes[index - 1] : null;
        const nextScene = scenes[index + 1];

        currentTime += durationInSeconds;

        return (
          <Sequence key={scene.scene_id} from={startFrame} durationInFrames={durationInFrames}>
            {/* Entry transition */}
            {prevScene && scene.transition_in && (
              <TransitionRenderer
                type={scene.transition_in}
                direction="in"
                durationInFrames={15} // 0.5 seconds at 30fps
              />
            )}

            {/* Main scene content */}
            <SceneRenderer scene={scene} />

            {/* Exit transition */}
            {nextScene && scene.transition_out && (
              <TransitionRenderer
                type={scene.transition_out}
                direction="out"
                durationInFrames={12} // 0.4 seconds
              />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

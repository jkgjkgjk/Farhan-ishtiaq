import { Composition } from 'remotion';
import { MainComposition } from './compositions/MainComposition';
import { SceneComposition } from './compositions/SceneComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Main documentary composition */}
      <Composition
        id="DocumentaryMain"
        component={MainComposition}
        durationInFrames={300} // 10 seconds at 30fps (default, will be overridden)
        fps={30}
        width={1920}
        height={1080}
      />
      
      {/* Individual scene composition for preview */}
      <Composition
        id="ScenePreview"
        component={SceneComposition}
        durationInFrames={150} // 5 seconds at 30fps
        fps={30}
        width={1920}
        height={1080}
      />
      
      {/* Vertical format for Shorts/Reels */}
      <Composition
        id="DocumentaryVertical"
        component={MainComposition}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      
      {/* Square format */}
      <Composition
        id="DocumentarySquare"
        component={MainComposition}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1080}
      />
    </>
  );
};

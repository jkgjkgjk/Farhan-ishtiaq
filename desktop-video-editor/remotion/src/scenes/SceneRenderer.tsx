import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from 'remotion';
import { MotionGraphicsRenderer } from '../graphics/MotionGraphicsRenderer';

interface SceneRendererProps {
  scene: any;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const durationInFrames = Math.round((scene.end_time - scene.start_time) * 30);

  // Calculate animation progress (0 to 1)
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Ken Burns effect calculations
  const getTransform = () => {
    const motionStyle = scene.motion?.style || 'slow_zoom_in';
    const intensity = scene.motion?.intensity || 0.3;

    switch (motionStyle) {
      case 'ken_burns_zoom_in':
        const scale = interpolate(progress, [0, 1], [1, 1 + intensity]);
        return `scale(${scale})`;
      
      case 'ken_burns_zoom_out':
        const scaleOut = interpolate(progress, [0, 1], [1 + intensity, 1]);
        return `scale(${scaleOut})`;
      
      case 'pan_left_to_right':
        const translateX = interpolate(progress, [0, 1], [-intensity * 100, intensity * 100]);
        return `translateX(${translateX}px)`;
      
      case 'pan_right_to_left':
        const translateXRev = interpolate(progress, [0, 1], [intensity * 100, -intensity * 100]);
        return `translateX(${translateXRev}px)`;
      
      case 'tilt_up':
        const translateY = interpolate(progress, [0, 1], [intensity * 100, -intensity * 100]);
        return `translateY(${translateY}px)`;
      
      case 'tilt_down':
        const translateYDown = interpolate(progress, [0, 1], [-intensity * 100, intensity * 100]);
        return `translateY(${translateYDown}px)`;
      
      default:
        return 'none';
    }
  };

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Background Image/Video */}
      {scene.selected_asset?.type === 'image' && scene.selected_asset?.local_path ? (
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundImage: `url(${scene.selected_asset.local_path})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transform: getTransform(),
          }}
        />
      ) : scene.selected_asset?.type === 'video' && scene.selected_asset?.local_path ? (
        <video
          src={scene.selected_asset.local_path}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: getTransform(),
          }}
        />
      ) : (
        <div style={{ 
          width: '100%', 
          height: '100%', 
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        }} />
      )}

      {/* Motion Graphics Overlay */}
      {scene.motion_graphics?.enabled && (
        <MotionGraphicsRenderer
          config={scene.motion_graphics}
          progress={progress}
        />
      )}

      {/* Subtitles */}
      {scene.subtitles?.enabled && (
        <div
          style={{
            position: 'absolute',
            bottom: 60,
            left: 0,
            right: 0,
            textAlign: 'center',
            padding: '0 40px',
          }}
        >
          <span
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              color: 'white',
              padding: '8px 16px',
              borderRadius: 4,
              fontSize: 24,
              fontWeight: 500,
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
            }}
          >
            {scene.script_excerpt}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

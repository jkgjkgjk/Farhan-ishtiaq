import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

interface TransitionRendererProps {
  type: string;
  direction: 'in' | 'out';
  durationInFrames: number;
}

export const TransitionRenderer: React.FC<TransitionRendererProps> = ({
  type,
  direction,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  
  // Normalize progress based on direction
  const progress = direction === 'in' 
    ? interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: 'clamp' })
    : interpolate(frame, [0, durationInFrames], [1, 0], { extrapolateRight: 'clamp' });

  const getTransitionStyle = () => {
    switch (type) {
      case 'fade_in':
      case 'fade_out':
        return { opacity: progress };

      case 'blur_slide':
        const blur = interpolate(progress, [0, 1], [20, 0]);
        const slideX = interpolate(progress, [0, 1], [-100, 0]);
        return {
          filter: `blur(${blur}px)`,
          transform: `translateX(${slideX}px)`,
        };

      case 'whip_pan_right':
        const whipProgress = progress < 0.5 
          ? interpolate(progress, [0, 0.5], [0, 1])
          : interpolate(progress, [0.5, 1], [1, 0]);
        const whipBlur = Math.sin(progress * Math.PI) * 30;
        const whipX = interpolate(progress, [0, 1], [-200, 200]);
        return {
          filter: `blur(${whipBlur}px)`,
          transform: `translateX(${whipX}px)`,
          opacity: whipProgress,
        };

      case 'scale_transition':
        const scale = interpolate(progress, [0, 1], [0.8, 1]);
        return { transform: `scale(${scale})` };

      default:
        return {};
    }
  };

  return (
    <AbsoluteFill
      style={{
        ...getTransitionStyle(),
        zIndex: 100,
        pointerEvents: 'none',
      }}
    />
  );
};

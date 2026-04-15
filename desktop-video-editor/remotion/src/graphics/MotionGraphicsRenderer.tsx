import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

interface MotionGraphicsRendererProps {
  config: any;
  progress: number;
}

export const MotionGraphicsRenderer: React.FC<MotionGraphicsRendererProps> = ({
  config,
  progress,
}) => {
  const frame = useCurrentFrame();

  if (!config?.graphic_type) return null;

  const renderGraphic = () => {
    switch (config.graphic_type) {
      case 'percentage_counter':
        const endValue = config.on_screen_elements?.[0]?.value || 100;
        const currentValue = Math.round(interpolate(progress, [0, 1], [0, endValue]));
        
        return (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: 120,
              fontWeight: 'bold',
              color: config.color_emphasis || '#00FF88',
              textShadow: '0 0 30px rgba(0, 255, 136, 0.5)',
            }}>
              {currentValue}{config.on_screen_elements?.[0]?.suffix || '%'}
            </div>
          </div>
        );

      case 'bar_chart_growth':
        const bars = config.on_screen_elements || [{ value: 50 }, { value: 75 }, { value: 100 }];
        return (
          <div style={{
            position: 'absolute',
            bottom: 100,
            left: 100,
            right: 100,
            display: 'flex',
            alignItems: 'flex-end',
            gap: 40,
          }}>
            {bars.map((bar: any, i: number) => {
              const barHeight = interpolate(progress, [0, 1], [0, (bar.value / 100) * 300]);
              return (
                <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{
                    height: `${barHeight}px`,
                    background: `linear-gradient(to top, ${config.color_emphasis || '#3b82f6'}, #60a5fa)`,
                    borderRadius: '8px 8px 0 0',
                    transition: 'height 0.1s ease-out',
                  }} />
                  <div style={{
                    marginTop: 10,
                    color: 'white',
                    fontSize: 18,
                    fontWeight: 600,
                  }}>
                    {bar.label || `${bar.value}%`}
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'text_emphasis':
        const scale = interpolate(progress, [0, 0.3, 1], [0.5, 1.1, 1]);
        const opacity = interpolate(progress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);
        
        return (
          <div style={{
            position: 'absolute',
            top: '40%',
            left: '50%',
            transform: `translate(-50%, -50%) scale(${scale})`,
            opacity,
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: 64,
              fontWeight: 'bold',
              color: 'white',
              textTransform: 'uppercase',
              letterSpacing: '4px',
            }}>
              {config.on_screen_text?.[0] || 'KEY POINT'}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <AbsoluteFill style={{ zIndex: 10 }}>
      {renderGraphic()}
    </AbsoluteFill>
  );
};

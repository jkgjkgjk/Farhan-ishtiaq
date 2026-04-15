import React from 'react';

interface SceneCompositionProps {
  scene: any;
}

export const SceneComposition: React.FC<SceneCompositionProps> = ({ scene }) => {
  // This is a simplified version for preview purposes
  // The actual rendering happens in MainComposition
  
  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#1a1a2e',
      color: 'white',
      flexDirection: 'column',
    }}>
      <div style={{ fontSize: 24, marginBottom: 20 }}>
        Scene Preview: {scene.scene_id}
      </div>
      <div style={{ 
        maxWidth: 600, 
        textAlign: 'center',
        padding: '0 40px',
        lineHeight: 1.6,
      }}>
        {scene.script_excerpt}
      </div>
      <div style={{ marginTop: 30, fontSize: 14, color: '#888' }}>
        Visual Type: {scene.visual_type} | Duration: {(scene.end_time - scene.start_time).toFixed(1)}s
      </div>
    </div>
  );
};

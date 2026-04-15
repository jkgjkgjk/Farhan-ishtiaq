interface Scene {
  scene_id: string;
  start_time: number;
  end_time: number;
  script_excerpt: string;
  visual_type: string;
  status: string;
  selected_asset?: any;
}

interface SceneListProps {
  scenes: Scene[];
  onSceneUpdate: (scene: Scene) => void;
  onRegenerate: (sceneId: string) => void;
}

export function SceneList({ scenes, onSceneUpdate, onRegenerate }: SceneListProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Scene Plan ({scenes.length} scenes)</h3>
        <div className="text-sm text-gray-400">
          Average duration: {(scenes.reduce((acc, s) => acc + (s.end_time - s.start_time), 0) / scenes.length).toFixed(1)}s
        </div>
      </div>

      <div className="space-y-3">
        {scenes.map((scene, index) => (
          <div 
            key={scene.scene_id}
            className="card hover:border-gray-600 transition-colors"
          >
            <div className="flex gap-4">
              {/* Scene Number */}
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-lg shrink-0">
                {index + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs font-mono text-gray-500">
                    {scene.start_time.toFixed(2)}s - {scene.end_time.toFixed(2)}s
                  </span>
                  <span className="text-xs px-2 py-1 bg-gray-700 rounded text-gray-300">
                    {scene.visual_type.replace('_', ' ')}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    scene.status === 'generated' ? 'bg-green-900 text-green-300' :
                    scene.status === 'asset_downloaded' ? 'bg-blue-900 text-blue-300' :
                    'bg-gray-700 text-gray-300'
                  }`}>
                    {scene.status}
                  </span>
                </div>

                <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                  "{scene.script_excerpt}"
                </p>

                {/* Asset Preview */}
                {scene.selected_asset ? (
                  <div className="flex items-center gap-3 mt-2 p-2 bg-gray-900 rounded">
                    <div className="w-20 h-12 bg-gray-800 rounded flex items-center justify-center text-xs text-gray-600">
                      Preview
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 truncate">
                        Source: {scene.selected_asset.source || 'Storyblocks'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {scene.selected_asset.url || 'Local asset'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500 italic">
                    No asset downloaded yet
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 shrink-0">
                <button
                  onClick={() => onRegenerate(scene.scene_id)}
                  className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                  title="Regenerate this scene with AI"
                >
                  🔄 Regenerate
                </button>
                <button
                  onClick={() => {/* Open edit modal */}}
                  className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                  title="Edit scene manually"
                >
                  ✏️ Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

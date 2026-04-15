interface ExportPanelProps {
  scenes: any[];
  onStartRender: () => void;
}

export function ExportPanel({ scenes, onStartRender }: ExportPanelProps) {
  const [format, setFormat] = useState('16:9');
  const [quality, setQuality] = useState('1080p');

  const assetsReady = scenes.filter(s => s.selected_asset).length;
  const assetsTotal = scenes.length;
  const isReady = assetsReady === assetsTotal && assetsTotal > 0;

  return (
    <div className="max-w-4xl mx-auto">
      <h3 className="text-2xl font-bold mb-6">Export Settings</h3>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Format Selection */}
        <div className="card">
          <h4 className="font-semibold mb-4">Output Format</h4>
          <div className="space-y-2">
            {[
              { id: '16:9', label: 'YouTube (16:9)', desc: '1920x1080' },
              { id: '9:16', label: 'Shorts/Reels (9:16)', desc: '1080x1920' },
              { id: '1:1', label: 'Square (1:1)', desc: '1080x1080' },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  format === opt.id ? 'bg-blue-900/50 border border-blue-500' : 'bg-gray-900 hover:bg-gray-800'
                }`}
              >
                <input
                  type="radio"
                  name="format"
                  value={opt.id}
                  checked={format === opt.id}
                  onChange={(e) => setFormat(e.target.value)}
                  className="accent-blue-500"
                />
                <div>
                  <p className="font-medium">{opt.label}</p>
                  <p className="text-xs text-gray-500">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Quality Settings */}
        <div className="card">
          <h4 className="font-semibold mb-4">Quality</h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Resolution</label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="input-dark w-full"
              >
                <option value="1080p">1080p (Full HD)</option>
                <option value="720p">720p (HD)</option>
                <option value="4k">4K (Ultra HD) - Slower render</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">Frame Rate</label>
              <select className="input-dark w-full" defaultValue="30">
                <option value="24">24 fps (Cinematic)</option>
                <option value="30">30 fps (Standard)</option>
                <option value="60">60 fps (Smooth)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="card mb-6">
        <h4 className="font-semibold mb-4">Project Summary</h4>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-blue-400">{scenes.length}</p>
            <p className="text-xs text-gray-500">Scenes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-green-400">{assetsReady}/{assetsTotal}</p>
            <p className="text-xs text-gray-500">Assets Ready</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-purple-400">
              {(scenes.reduce((acc, s) => acc + (s.end_time - s.start_time), 0) / 60).toFixed(1)}m
            </p>
            <p className="text-xs text-gray-500">Estimated Duration</p>
          </div>
        </div>
      </div>

      {/* Render Button */}
      <div className="text-center">
        {!isReady ? (
          <div className="text-yellow-500 mb-4">
            ⚠️ {assetsTotal - assetsReady} assets still need to be downloaded before rendering
          </div>
        ) : null}
        
        <button
          onClick={onStartRender}
          disabled={!isReady}
          className={`btn-primary text-lg px-12 py-4 ${!isReady ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          🎬 Start Rendering
        </button>
        
        <p className="text-xs text-gray-500 mt-4">
          Rendering time depends on video length and quality. Expect ~1-2x real-time for 1080p.
        </p>
      </div>
    </div>
  );
}

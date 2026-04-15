import { useState, useEffect } from 'react';

interface RenderScreenProps {
  projectId: string;
  onBack: () => void;
}

export function RenderScreen({ projectId, onBack }: RenderScreenProps) {
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentScene, setCurrentScene] = useState(0);
  const [estimatedTimeRemaining, setEtr] = useState<string>('Calculating...');
  const [outputPath, setOutputPath] = useState<string | null>(null);

  useEffect(() => {
    // @ts-ignore
    window.electronAPI.onRenderProgress((data: any) => {
      setProgress(data.progress.percent || 0);
      setCurrentScene(data.currentScene || 0);
      setEtr(data.estimatedTimeRemaining || 'Calculating...');
    });

    // @ts-ignore
    window.electronAPI.onRenderComplete((data: any) => {
      setIsRendering(false);
      setProgress(100);
      setOutputPath(data.outputPath);
    });

    // Start render automatically
    startRender();
  }, []);

  const startRender = async () => {
    setIsRendering(true);
    try {
      // Load project data and start render
      // @ts-ignore
      await window.electronAPI.startRender({ projectId }, '16:9');
    } catch (error) {
      console.error('Render failed:', error);
      alert('Rendering failed. Check console for details.');
      setIsRendering(false);
    }
  };

  const cancelRender = () => {
    // @ts-ignore
    window.electronAPI.cancelRender('current-job-id');
    setIsRendering(false);
  };

  const openOutputFolder = () => {
    if (outputPath) {
      // @ts-ignore
      window.electronAPI.openExternal(`file://${outputPath}`);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-900 p-8">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold mb-2">
            {isRendering ? 'Rendering Video...' : outputPath ? 'Render Complete!' : 'Render Failed'}
          </h2>
          <p className="text-gray-400">
            {isRendering 
              ? 'Please wait while your video is being generated' 
              : outputPath 
                ? 'Your video is ready to view' 
                : 'An error occurred during rendering'}
          </p>
        </div>

        {/* Progress Bar */}
        {isRendering && (
          <div className="card mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span>Progress</span>
              <span>{progress.toFixed(0)}%</span>
            </div>
            <div className="h-4 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-gray-500">Current Scene</p>
                <p className="font-mono">{currentScene}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">ETA</p>
                <p className="font-mono">{estimatedTimeRemaining}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Status</p>
                <p className="font-mono text-blue-400">Rendering</p>
              </div>
            </div>
          </div>
        )}

        {/* Success State */}
        {outputPath && (
          <div className="card mb-6 text-center">
            <div className="text-5xl mb-4">🎉</div>
            <p className="text-green-400 mb-4">Video rendered successfully!</p>
            <p className="text-sm text-gray-500 mb-6 break-all">{outputPath}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={openOutputFolder} className="btn-primary">
                📁 Show in Folder
              </button>
              <button onClick={onBack} className="btn-secondary">
                ← Back to Editor
              </button>
            </div>
          </div>
        )}

        {/* Cancel Button */}
        {isRendering && (
          <div className="text-center">
            <button onClick={cancelRender} className="btn-secondary">
              Cancel Render
            </button>
          </div>
        )}

        {/* Render Log Placeholder */}
        <div className="card mt-6">
          <h4 className="font-semibold mb-3 text-sm">Render Log</h4>
          <div className="bg-black rounded p-3 h-48 overflow-auto font-mono text-xs text-gray-400">
            <p>[INFO] Initializing Remotion renderer...</p>
            <p>[INFO] Loading composition...</p>
            {isRendering && (
              <>
                <p>[INFO] Rendering scene 1/{currentScene}...</p>
                <p>[INFO] Encoding frame {Math.floor(progress * 10)}...</p>
              </>
            )}
            {outputPath && (
              <p className="text-green-400">[SUCCESS] Output written to: {outputPath}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

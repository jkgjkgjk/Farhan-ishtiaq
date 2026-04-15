import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { ScriptImport } from './ScriptImport';
import { AudioImport } from './AudioImport';
import { SceneList } from './SceneList';
import { TimelinePreview } from './TimelinePreview';
import { ExportPanel } from './ExportPanel';

interface ProjectLayoutProps {
  projectId: string;
  onStartRender: () => void;
  onNewProject: () => void;
}

type EditorStep = 'import' | 'planning' | 'review' | 'assets' | 'export';

export function ProjectLayout({ projectId, onStartRender, onNewProject }: ProjectLayoutProps) {
  const [currentStep, setCurrentStep] = useState<EditorStep>('import');
  const [script, setScript] = useState<string>('');
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<any>(null);
  const [scenes, setScenes] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleScriptImported = (text: string) => {
    setScript(text);
  };

  const handleAudioImported = async (path: string) => {
    setAudioPath(path);
    setIsProcessing(true);
    
    try {
      // @ts-ignore
      const result = await window.electronAPI.transcribeAudio(path);
      setTranscription(result);
      setCurrentStep('planning');
    } catch (error) {
      console.error('Transcription failed:', error);
      alert('Transcription failed. Ensure Whisper is installed correctly.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateScenes = async () => {
    if (!script || !transcription) return;
    
    setIsProcessing(true);
    try {
      const payload = {
        script,
        transcription,
        settings: {
          targetSceneDuration: { min: 3, max: 5 },
          style: 'documentary'
        }
      };
      
      // @ts-ignore
      const result = await window.electronAPI.planScenes(payload);
      setScenes(result.scenes);
      setCurrentStep('review');
    } catch (error) {
      console.error('Scene planning failed:', error);
      alert('AI scene planning failed. Check API key and connection.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAssets = async () => {
    if (scenes.length === 0) return;
    
    setIsProcessing(true);
    try {
      // @ts-ignore
      window.electronAPI.onAssetProgress((progress: any) => {
        console.log('Asset download progress:', progress);
        // Update UI with progress
      });
      
      // @ts-ignore
      const updatedScenes = await window.electronAPI.downloadAssets(scenes);
      setScenes(updatedScenes);
      setCurrentStep('export');
    } catch (error) {
      console.error('Asset download failed:', error);
      alert('Asset download failed. Check Storyblocks credentials.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSceneUpdate = (updatedScene: any) => {
    setScenes(prev => prev.map(s => s.scene_id === updatedScene.scene_id ? updatedScene : s));
  };

  return (
    <div className="flex h-screen bg-gray-900">
      <Sidebar 
        currentStep={currentStep}
        onStepChange={setCurrentStep}
        onNewProject={onNewProject}
        disabled={isProcessing}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b border-gray-800 flex items-center justify-between px-6 bg-gray-900">
          <h2 className="font-semibold text-lg">
            {currentStep === 'import' && 'Import Media'}
            {currentStep === 'planning' && 'AI Scene Planning'}
            {currentStep === 'review' && 'Review & Edit Scenes'}
            {currentStep === 'assets' && 'Download Assets'}
            {currentStep === 'export' && 'Export Video'}
          </h2>
          
          <div className="flex items-center gap-3">
            {isProcessing && (
              <span className="text-sm text-gray-400 animate-pulse">Processing...</span>
            )}
            {currentStep === 'review' && (
              <button 
                onClick={() => setCurrentStep('assets')}
                className="btn-primary"
                disabled={scenes.length === 0}
              >
                Download Assets
              </button>
            )}
            {currentStep === 'export' && (
              <button 
                onClick={onStartRender}
                className="btn-primary"
              >
                Start Render
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          {currentStep === 'import' && (
            <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              <ScriptImport onScriptImported={handleScriptImported} />
              <AudioImport 
                onAudioImported={handleAudioImported} 
                isProcessing={isProcessing}
              />
            </div>
          )}

          {currentStep === 'planning' && (
            <div className="max-w-4xl mx-auto text-center py-12">
              <div className="text-6xl mb-6">🧠</div>
              <h3 className="text-2xl font-bold mb-4">Ready to Generate Scenes</h3>
              <p className="text-gray-400 mb-8">
                AI will analyze your script and audio to create a scene-by-scene plan 
                with visual suggestions, motion graphics, and transitions.
              </p>
              <button 
                onClick={handleGenerateScenes}
                className="btn-primary text-lg px-8 py-3"
              >
                Generate Scene Plan
              </button>
            </div>
          )}

          {currentStep === 'review' && (
            <SceneList 
              scenes={scenes} 
              onSceneUpdate={handleSceneUpdate}
              onRegenerate={(sceneId) => {
                // Implement single scene regeneration
                console.log('Regenerate scene:', sceneId);
              }}
            />
          )}

          {currentStep === 'assets' && (
            <div className="max-w-4xl mx-auto text-center py-12">
              <div className="text-6xl mb-6">📥</div>
              <h3 className="text-2xl font-bold mb-4">Download Stock Assets</h3>
              <p className="text-gray-400 mb-8">
                This will search Storyblocks for each scene and download matching videos/images.
                <br/>This may take several minutes depending on project length.
              </p>
              <button 
                onClick={handleDownloadAssets}
                className="btn-primary text-lg px-8 py-3"
              >
                Start Download ({scenes.length} scenes)
              </button>
            </div>
          )}

          {currentStep === 'export' && (
            <ExportPanel 
              scenes={scenes} 
              onStartRender={onStartRender}
            />
          )}
        </main>
      </div>
    </div>
  );
}

import { useState } from 'react';

interface WelcomeScreenProps {
  onCreateProject: (id: string) => void;
  onOpenProject: (id: string) => void;
}

export function WelcomeScreen({ onCreateProject, onOpenProject }: WelcomeScreenProps) {
  const [projectName, setProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!projectName.trim()) return;
    
    setIsCreating(true);
    try {
      // @ts-ignore - electronAPI injected by preload
      const outputPath = await window.electronAPI.openDirectory();
      if (!outputPath) return;
      
      // @ts-ignore
      const projectId = await window.electronAPI.createProject(projectName, outputPath);
      onCreateProject(projectId);
    } catch (error) {
      console.error('Failed to create project:', error);
      alert('Failed to create project. See console for details.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpen = async () => {
    try {
      // @ts-ignore
      const filePath = await window.electronAPI.openFile([
        { name: 'Project File', extensions: ['json'] }
      ]);
      if (!filePath) return;
      
      // Extract project ID from path or load logic
      const projectId = filePath.split('/').pop()?.replace('.json', '') || 'unknown';
      // @ts-ignore
      await window.electronAPI.openProject(projectId);
      onOpenProject(projectId);
    } catch (error) {
      console.error('Failed to open project:', error);
      alert('Failed to open project. See console for details.');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
      <div className="max-w-2xl w-full mx-auto p-8 text-center">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          AI Video Editor
        </h1>
        <p className="text-xl text-gray-400 mb-12">
          Transform scripts and audio into professional videos automatically
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Create New Project */}
          <div className="card p-8 hover:border-blue-500 transition-colors cursor-pointer group">
            <div className="text-4xl mb-4">🎬</div>
            <h3 className="text-xl font-semibold mb-2 group-hover:text-blue-400">Create New Project</h3>
            <p className="text-gray-400 text-sm mb-6">Start fresh with script and audio</p>
            
            <input
              type="text"
              placeholder="Project Name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="input-dark w-full mb-4"
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
            
            <button 
              onClick={handleCreate}
              disabled={isCreating || !projectName.trim()}
              className="btn-primary w-full"
            >
              {isCreating ? 'Creating...' : 'Create Project'}
            </button>
          </div>

          {/* Open Existing */}
          <div 
            onClick={handleOpen}
            className="card p-8 hover:border-purple-500 transition-colors cursor-pointer group"
          >
            <div className="text-4xl mb-4">📂</div>
            <h3 className="text-xl font-semibold mb-2 group-hover:text-purple-400">Open Project</h3>
            <p className="text-gray-400 text-sm mb-6">Continue working on existing project</p>
            <div className="btn-secondary w-full">Browse Files</div>
          </div>
        </div>

        <div className="mt-12 text-gray-500 text-sm">
          <p>Powered by Qwen AI • Storyblocks Integration • Local Whisper Transcription</p>
        </div>
      </div>
    </div>
  );
}

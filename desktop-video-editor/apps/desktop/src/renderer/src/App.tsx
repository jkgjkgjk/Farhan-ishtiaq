import { useState } from 'react';
import { ProjectLayout } from './components/ProjectLayout';
import { WelcomeScreen } from './components/WelcomeScreen';
import { EditorScreen } from './components/EditorScreen';
import { RenderScreen } from './components/RenderScreen';

type Screen = 'welcome' | 'editor' | 'render';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome');
  const [projectId, setProjectId] = useState<string | null>(null);

  const handleProjectCreated = (id: string) => {
    setProjectId(id);
    setCurrentScreen('editor');
  };

  const handleProjectOpened = (id: string) => {
    setProjectId(id);
    setCurrentScreen('editor');
  };

  const handleStartRender = () => {
    setCurrentScreen('render');
  };

  const handleBackToEditor = () => {
    setCurrentScreen('editor');
  };

  const handleNewProject = () => {
    setProjectId(null);
    setCurrentScreen('welcome');
  };

  return (
    <div className="app-container">
      {currentScreen === 'welcome' && (
        <WelcomeScreen 
          onCreateProject={handleProjectCreated}
          onOpenProject={handleProjectOpened}
        />
      )}
      
      {currentScreen === 'editor' && projectId && (
        <ProjectLayout 
          projectId={projectId}
          onStartRender={handleStartRender}
          onNewProject={handleNewProject}
        />
      )}

      {currentScreen === 'render' && projectId && (
        <RenderScreen 
          projectId={projectId}
          onBack={handleBackToEditor}
        />
      )}
    </div>
  );
}

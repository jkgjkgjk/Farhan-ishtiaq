import { contextBridge, ipcRenderer } from 'electron';

// Types for the exposed API
export interface ElectronAPI {
  // Project
  createProject: (name: string, outputPath: string) => Promise<string>;
  openProject: (projectId: string) => Promise<any>;
  saveProject: (projectData: any) => Promise<void>;
  
  // Dialogs
  openFile: (filters?: any) => Promise<string | null>;
  openDirectory: () => Promise<string | null>;
  
  // Media
  transcribeAudio: (audioPath: string) => Promise<any>;
  
  // AI
  planScenes: (payload: any) => Promise<any>;
  regenerateScene: (sceneId: string, context: any) => Promise<any>;
  
  // Assets
  downloadAssets: (scenes: any[]) => Promise<any>;
  onAssetProgress: (callback: (progress: any) => void) => void;
  
  // Render
  startRender: (projectData: any, format: string) => Promise<string>;
  cancelRender: (jobId: string) => void;
  onRenderProgress: (callback: (data: any) => void) => void;
  onRenderComplete: (callback: (data: any) => void) => void;
  
  // Utils
  openExternal: (url: string) => void;
}

const api: ElectronAPI = {
  // Project
  createProject: (name, outputPath) => ipcRenderer.invoke('project:create', name, outputPath),
  openProject: (projectId) => ipcRenderer.invoke('project:open', projectId),
  saveProject: (projectData) => ipcRenderer.invoke('project:save', projectData),
  
  // Dialogs
  openFile: (filters) => ipcRenderer.invoke('dialog:openFile', filters),
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  
  // Media
  transcribeAudio: (audioPath) => ipcRenderer.invoke('media:transcribe', audioPath),
  
  // AI
  planScenes: (payload) => ipcRenderer.invoke('ai:plan-scenes', payload),
  regenerateScene: (sceneId, context) => ipcRenderer.invoke('ai:regenerate-scene', sceneId, context),
  
  // Assets
  downloadAssets: (scenes) => ipcRenderer.invoke('assets:download-batch', scenes),
  onAssetProgress: (callback) => {
    ipcRenderer.on('asset:progress', (_, progress) => callback(progress));
  },
  
  // Render
  startRender: (projectData, format) => ipcRenderer.invoke('render:start', projectData, format),
  cancelRender: (jobId) => ipcRenderer.invoke('render:cancel', jobId),
  onRenderProgress: (callback) => {
    ipcRenderer.on('render:progress', (_, data) => callback(data));
  },
  onRenderComplete: (callback) => {
    ipcRenderer.on('render:complete', (_, data) => callback(data));
  },
  
  // Utils
  openExternal: (url) => ipcRenderer.send('shell:open-external', url),
};

contextBridge.exposeInMainWorld('electronAPI', api);

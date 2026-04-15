import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { ProjectManager } from './main/services/project-manager';
import { RenderQueue } from './main/services/render-queue';
import { CredentialManager } from '@video-editor/asset-service';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;
let projectManager: ProjectManager | null = null;
let renderQueue: RenderQueue | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      sandbox: false, // Required for FFmpeg/Whisper child processes
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#1a1a1a',
    titleBarStyle: 'hiddenInset', // macOS style, Windows uses frame: false if custom titlebar needed
  });

  // Load React App
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().async () => {
  projectManager = new ProjectManager();
  renderQueue = new RenderQueue();
  
  createWindow();

  // --- IPC Handlers ---

  // Project Management
  ipcMain.handle('project:create', async (_, name: string, outputPath: string) => {
    return await projectManager!.createProject(name, outputPath);
  });

  ipcMain.handle('project:open', async (_, projectId: string) => {
    return await projectManager!.loadProject(projectId);
  });

  ipcMain.handle('project:save', async (_, projectData: any) => {
    return await projectManager!.saveProject(projectData);
  });

  // File Selection
  ipcMain.handle('dialog:openFile', async (_, filters: any) => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: filters || [{ name: 'All Files', extensions: ['*'] }],
    });
    return result.filePaths[0];
  });

  ipcMain.handle('dialog:openDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory'],
    });
    return result.filePaths[0];
  });

  // Media Processing
  ipcMain.handle('media:transcribe', async (_, audioPath: string) => {
    // Calls LocalWhisperTranscriber
    const { LocalWhisperTranscriber } = await import('@video-editor/media-core');
    const transcriber = new LocalWhisperTranscriber();
    return await transcriber.transcribe(audioPath);
  });

  // AI Planning
  ipcMain.handle('ai:plan-scenes', async (_, payload: any) => {
    const { ScenePlanner } = await import('@video-editor/scene-planner');
    const planner = new ScenePlanner();
    return await planner.generateScenePlan(payload.script, payload.transcription, payload.settings);
  });

  ipcMain.handle('ai:regenerate-scene', async (_, sceneId: string, context: any) => {
     const { ScenePlanner } = await import('@video-editor/scene-planner');
     const planner = new ScenePlanner();
     return await planner.regenerateScene(sceneId, context);
  });

  // Asset Download
  ipcMain.handle('assets:download-batch', async (_, scenes: any[]) => {
    const { StoryblocksService } = await import('@video-editor/asset-service');
    const service = new StoryblocksService();
    
    // Ensure credentials are loaded
    const creds = await CredentialManager.getCredentials();
    if (!creds) {
      throw new Error('Storyblocks credentials not found. Please login in settings.');
    }

    return await service.downloadAssetsForScenes(scenes, (progress) => {
      mainWindow?.webContents.send('asset:progress', progress);
    });
  });

  // Rendering
  ipcMain.handle('render:start', async (_, projectData: any, outputFormat: string) => {
    if (!renderQueue) throw new Error('Render queue not initialized');
    
    const jobId = await renderQueue.addJob(projectData, outputFormat);
    
    renderQueue.onJobProgress(jobId, (progress) => {
      mainWindow?.webContents.send('render:progress', { jobId, progress });
    });

    renderQueue.onJobComplete(jobId, (outputPath) => {
      mainWindow?.webContents.send('render:complete', { jobId, outputPath });
    });

    return jobId;
  });

  ipcMain.handle('render:cancel', async (_, jobId: string) => {
    renderQueue?.cancelJob(jobId);
  });

  // Open external links
  ipcMain.on('shell:open-external', (_, url: string) => {
    shell.openExternal(url);
  });
};

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

import { Project } from '@video-editor/schema';
import fs from 'fs/promises';
import path from 'path';

export class ProjectManager {
  private projectsDir: string;

  constructor() {
    this.projectsDir = path.join(process.cwd(), 'projects');
  }

  async createProject(name: string, outputPath: string): Promise<string> {
    const projectId = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const projectPath = path.join(this.projectsDir, projectId);
    
    await fs.mkdir(projectPath, { recursive: true });
    await fs.mkdir(path.join(projectPath, 'assets'), { recursive: true });
    await fs.mkdir(path.join(projectPath, 'cache'), { recursive: true });
    await fs.mkdir(path.join(projectPath, 'output'), { recursive: true });

    const project: Project = {
      id: projectId,
      name,
      outputPath,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'draft',
      script: null,
      audioPath: null,
      transcription: null,
      scenes: [],
      settings: {
        targetSceneDuration: { min: 3, max: 5 },
        outputFormat: '16:9',
        quality: '1080p',
        fps: 30,
        style: 'documentary',
      },
    };

    await fs.writeFile(
      path.join(projectPath, 'project.json'),
      JSON.stringify(project, null, 2)
    );

    return projectId;
  }

  async loadProject(projectId: string): Promise<Project> {
    const projectPath = path.join(this.projectsDir, projectId, 'project.json');
    const content = await fs.readFile(projectPath, 'utf-8');
    return JSON.parse(content);
  }

  async saveProject(project: Project): Promise<void> {
    project.updatedAt = new Date().toISOString();
    const projectPath = path.join(this.projectsDir, project.id, 'project.json');
    await fs.writeFile(projectPath, JSON.stringify(project, null, 2));
  }

  async getProjectPath(projectId: string): Promise<string> {
    return path.join(this.projectsDir, projectId);
  }

  async getAssetsPath(projectId: string): Promise<string> {
    return path.join(this.projectsDir, projectId, 'assets');
  }
}

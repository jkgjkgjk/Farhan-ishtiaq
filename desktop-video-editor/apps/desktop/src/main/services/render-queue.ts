import { EventEmitter } from 'events';

interface RenderJob {
  id: string;
  projectId: string;
  status: 'pending' | 'rendering' | 'completed' | 'failed';
  progress: number;
  outputPath?: string;
  error?: string;
}

export class RenderQueue extends EventEmitter {
  private jobs: Map<string, RenderJob> = new Map();
  private currentJobId: string | null = null;

  async addJob(projectData: any, outputFormat: string): Promise<string> {
    const jobId = `render_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const job: RenderJob = {
      id: jobId,
      projectId: projectData.projectId || 'unknown',
      status: 'pending',
      progress: 0,
    };

    this.jobs.set(jobId, job);
    
    // Start rendering asynchronously
    this.processJob(jobId, projectData, outputFormat);

    return jobId;
  }

  private async processJob(jobId: string, projectData: any, outputFormat: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.status = 'rendering';
    this.currentJobId = jobId;

    try {
      // Simulate render progress (in real implementation, this calls Remotion)
      for (let i = 0; i <= 100; i += 5) {
        if (this.jobs.get(jobId)?.status !== 'rendering') {
          // Job was cancelled
          return;
        }

        job.progress = i;
        this.emit('progress', jobId, { 
          percent: i, 
          currentScene: Math.floor((i / 100) * (projectData.scenes?.length || 1)),
          estimatedTimeRemaining: `${Math.floor((100 - i) / 10)}s`
        });

        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate work
      }

      job.status = 'completed';
      job.outputPath = `/output/video_${jobId}.mp4`;
      
      this.emit('complete', jobId, { outputPath: job.outputPath });
    } catch (error: any) {
      job.status = 'failed';
      job.error = error.message;
      this.emit('error', jobId, { error: error.message });
    } finally {
      this.currentJobId = null;
    }
  }

  cancelJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (job && job.status === 'rendering') {
      job.status = 'failed';
      job.error = 'Cancelled by user';
    }
  }

  getJobStatus(jobId: string): RenderJob | undefined {
    return this.jobs.get(jobId);
  }

  onJobProgress(jobId: string, callback: (progress: any) => void): void {
    this.on('progress', (id, progress) => {
      if (id === jobId) callback(progress);
    });
  }

  onJobComplete(jobId: string, callback: (outputPath: string) => void): void {
    this.on('complete', (id, data) => {
      if (id === jobId) callback(data.outputPath);
    });
  }
}

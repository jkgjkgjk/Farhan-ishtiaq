import { chromium, Browser, Page } from 'playwright';
import { AssetSource, SelectedAsset, FallbackAsset } from '@video-editor/schema';
import axios from 'axios';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface StoryblocksCredentials {
  email: string;
  password: string;
}

export interface SearchFilters {
  resolution?: '1080p' | '4k';
  orientation?: 'landscape' | 'portrait' | 'square';
  minDuration?: number;
  maxDuration?: number;
}

export interface SearchResult {
  id: string;
  title: string;
  duration: number;
  resolution: string;
  previewUrl: string;
  downloadUrl: string;
  tags: string[];
  description: string;
  relevanceScore: number;
}

export interface AssetDownloadResult {
  success: boolean;
  localPath: string;
  validationScore: number;
  metadata: SearchResult;
}

export class StoryblocksService {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private isLoggedIn: boolean = false;

  /**
   * Initialize browser and login to Storyblocks
   */
  async login(credentials: StoryblocksCredentials): Promise<void> {
    try {
      this.browser = await chromium.launch({ 
        headless: false, // Visible for CAPTCHA handling
        args: ['--no-sandbox']
      });
      
      const context = await this.browser.newContext();
      this.page = await context.newPage();
      
      // Navigate to login
      await this.page.goto('https://www.storyblocks.com/login', { 
        waitUntil: 'networkidle',
        timeout: 30000
      });
      
      // Fill credentials
      await this.page.fill('input[name="email"]', credentials.email);
      await this.page.fill('input[name="password"]', credentials.password);
      await this.page.click('button[type="submit"]');
      
      // Wait for authentication (look for user dashboard)
      try {
        await this.page.waitForSelector('.user-dashboard, [data-testid="user-menu"]', { 
          timeout: 20000 
        });
        this.isLoggedIn = true;
        console.log('Storyblocks login successful');
      } catch (error) {
        // Check if we're on CAPTCHA page
        const url = this.page.url();
        if (url.includes('captcha') || url.includes('verify')) {
          console.warn('CAPTCHA detected. Please complete manually...');
          // Wait for user to complete CAPTCHA
          await this.page.waitForURL(url => !url.includes('captcha'), { 
            timeout: 120000 // 2 minutes for manual CAPTCHA
          });
          this.isLoggedIn = true;
        } else {
          throw new Error('Login failed - could not verify authentication');
        }
      }
    } catch (error) {
      await this.close();
      throw new Error(`Storyblocks login failed: ${error}`);
    }
  }

  /**
   * Search for videos with keywords and filters
   */
  async search(
    keywords: string[],
    filters: SearchFilters = {},
    maxResults: number = 10
  ): Promise<SearchResult[]> {
    if (!this.isLoggedIn || !this.page) {
      throw new Error('Not logged in to Storyblocks');
    }

    const allResults: SearchResult[] = [];

    for (const keyword of keywords) {
      try {
        // Navigate to search
        await this.page.goto(
          `https://www.storyblocks.com/video/search/${encodeURIComponent(keyword)}`,
          { waitUntil: 'networkidle', timeout: 30000 }
        );

        // Apply filters
        if (filters.resolution === '1080p') {
          await this.page.click('[data-filter="resolution-1080"]').catch(() => {});
        }
        if (filters.orientation === 'landscape') {
          await this.page.click('[data-filter="orientation-landscape"]').catch(() => {});
        }

        // Wait for results
        await this.page.waitForSelector('.video-result, [data-testid="video-card"]', { 
          timeout: 10000 
        }).catch(() => {});

        // Extract results
        const results = await this.page.evaluate((maxRes) => {
          const cards = document.querySelectorAll('.video-result, [data-testid="video-card"]');
          return Array.from(cards).slice(0, maxRes).map(card => ({
            id: card.getAttribute('data-id') || '',
            title: card.getAttribute('data-title') || card.querySelector('h3')?.textContent || '',
            duration: parseFloat(card.getAttribute('data-duration') || '0'),
            resolution: card.getAttribute('data-resolution') || '1080p',
            previewUrl: card.getAttribute('data-preview') || card.querySelector('img')?.src || '',
            downloadUrl: card.getAttribute('data-download') || '',
            tags: (card.getAttribute('data-tags') || '').split(',').filter(Boolean),
            description: card.querySelector('.description')?.textContent || ''
          }));
        }, maxResults);

        allResults.push(...results);
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.warn(`Search failed for keyword "${keyword}":`, error);
        continue;
      }
    }

    return allResults;
  }

  /**
   * Download a video from Storyblocks
   */
  async download(videoId: string, savePath: string): Promise<string> {
    if (!this.isLoggedIn || !this.page) {
      throw new Error('Not logged in to Storyblocks');
    }

    try {
      // Navigate to video page
      await this.page.goto(`https://www.storyblocks.com/video/${videoId}`, {
        waitUntil: 'networkidle',
        timeout: 30000
      });

      // Select 1080p quality
      await this.page.selectOption('select#quality', '1080p').catch(() => {});

      // Trigger download
      const downloadPromise = this.page.waitForEvent('download', { timeout: 60000 });
      await this.page.click('button.download-btn').catch(async () => {
        // Try alternative download button
        await this.page.click('[data-testid="download-button"]').catch(() => {});
      });
      
      const download = await downloadPromise;
      await download.saveAs(savePath);

      return savePath;
    } catch (error) {
      throw new Error(`Download failed: ${error}`);
    }
  }

  /**
   * Close browser session
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
      this.isLoggedIn = false;
    }
  }
}

export class PexelsService {
  private apiKey: string;
  private baseUrl = 'https://api.pexels.com/videos';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Search for videos on Pexels
   */
  async search(
    query: string,
    options: {
      per_page?: number;
      orientation?: 'landscape' | 'portrait' | 'square';
      size?: 'large' | 'medium' | 'small';
    } = {}
  ): Promise<SearchResult[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/search`, {
        headers: {
          'Authorization': this.apiKey
        },
        params: {
          query,
          per_page: options.per_page || 10,
          orientation: options.orientation,
          size: options.size
        }
      });

      return response.data.videos.map((video: any) => ({
        id: String(video.id),
        title: video.title || 'Untitled',
        duration: video.duration || 0,
        resolution: `${video.width}x${video.height}`,
        previewUrl: video.image || '',
        downloadUrl: video.video_files?.[0]?.link || '',
        tags: [],
        description: video.title || '',
        relevanceScore: 50 // Placeholder
      }));
    } catch (error) {
      console.error('Pexels search failed:', error);
      return [];
    }
  }

  /**
   * Download video from Pexels
   */
  async download(url: string, savePath: string): Promise<string> {
    const response = await axios.get(url, { 
      responseType: 'stream',
      timeout: 120000
    });

    const writer = fs.createWriteStream(savePath);
    
    return new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on('finish', () => resolve(savePath));
      writer.on('error', reject);
    });
  }
}

export class AssetService {
  private storyblocks: StoryblocksService;
  private pexels: PexelsService | null = null;
  private cacheDir: string;

  constructor(options: {
    storyblocksCredentials?: StoryblocksCredentials;
    pexelsApiKey?: string;
    cacheDir: string;
  }) {
    this.storyblocks = new StoryblocksService();
    this.cacheDir = options.cacheDir;
    
    if (options.pexelsApiKey) {
      this.pexels = new PexelsService(options.pexelsApiKey);
    }
  }

  /**
   * Initialize services
   */
  async initialize(): Promise<void> {
    await fs.mkdir(this.cacheDir, { recursive: true });
  }

  /**
   * Search and download best matching asset
   */
  async findAndDownloadAsset(
    keywords: string[],
    sceneId: string,
    targetDuration: number,
    primarySource: AssetSource = 'storyblocks'
  ): Promise<AssetDownloadResult> {
    let bestResult: SearchResult | null = null;
    let downloadPath: string = '';

    try {
      // Search primary source
      if (primarySource === 'storyblocks') {
        const results = await this.storyblocks.search(keywords, {
          resolution: '1080p',
          orientation: 'landscape',
          minDuration: Math.max(0, targetDuration - 2),
          maxDuration: targetDuration + 5
        });

        // Calculate relevance scores and sort
        results.forEach(r => {
          r.relevanceScore = this.calculateRelevance(r, targetDuration);
        });
        results.sort((a, b) => b.relevanceScore - a.relevanceScore);

        if (results.length > 0) {
          bestResult = results[0];
          downloadPath = path.join(this.cacheDir, `${sceneId}.mp4`);
          await this.storyblocks.download(bestResult.id, downloadPath);
        }
      }

      // Fallback to Pexels if needed
      if (!bestResult && this.pexels) {
        const results = await this.pexels!.search(keywords[0], {
          per_page: 5,
          orientation: 'landscape'
        });

        if (results.length > 0) {
          bestResult = results[0];
          downloadPath = path.join(this.cacheDir, `${sceneId}.mp4`);
          await this.pexels!.download(bestResult.downloadUrl, downloadPath);
        }
      }

      if (!bestResult) {
        throw new Error('No suitable assets found');
      }

      return {
        success: true,
        localPath: downloadPath,
        validationScore: bestResult.relevanceScore,
        metadata: bestResult
      };
    } catch (error) {
      throw new Error(`Asset download failed: ${error}`);
    }
  }

  /**
   * Calculate relevance score for an asset
   */
  private calculateRelevance(result: SearchResult, targetDuration: number): number {
    let score = 50; // Base score

    // Duration match (up to 30 points)
    const durationDiff = Math.abs(result.duration - targetDuration);
    if (durationDiff < 2) score += 30;
    else if (durationDiff < 5) score += 15;
    else if (durationDiff < 10) score += 5;

    // Resolution bonus (up to 20 points)
    if (result.resolution.includes('1920') || result.resolution.includes('3840')) {
      score += 20;
    }

    return Math.min(100, score);
  }

  /**
   * Login to Storyblocks
   */
  async loginToStoryblocks(credentials: StoryblocksCredentials): Promise<void> {
    await this.storyblocks.login(credentials);
  }

  /**
   * Cleanup
   */
  async cleanup(): Promise<void> {
    await this.storyblocks.close();
  }
}

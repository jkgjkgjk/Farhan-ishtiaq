import { 
  Scene, 
  Project, 
  TranscriptionSegment, 
  MotionStyleSchema,
  BrainDecisionSchema,
  safeValidateScene
} from '@video-editor/schema';
import { GeminiService } from '@video-editor/ai';
import { calculateRelevanceScore } from '@video-editor/media-core';

export interface ScenePlanningOptions {
  targetMinDuration: number;
  targetMaxDuration: number;
  targetAverageDuration: number;
  editingStyle: string;
}

export interface PlanningProgress {
  currentScene: number;
  totalScenes: number;
  status: 'segmenting' | 'planning_motion' | 'planning_sfx' | 'generating_keywords' | 'complete';
  message: string;
}

export class ScenePlanner {
  private geminiService: GeminiService;
  private options: ScenePlanningOptions;

  constructor(geminiService: GeminiService, options: ScenePlanningOptions) {
    this.geminiService = geminiService;
    this.options = options;
  }

  /**
   * Create complete scene plan from script and transcription
   */
  async createScenePlan(
    script: string,
    transcriptionSegments: TranscriptionSegment[],
    onProgress?: (progress: PlanningProgress) => void
  ): Promise<Scene[]> {
    const scenes: Scene[] = [];

    // Step 1: Segment into scenes using AI
    onProgress?.({
      currentScene: 0,
      totalScenes: 0,
      status: 'segmenting',
      message: 'Analyzing script and audio for scene segmentation...'
    });

    const segmentationResult = await this.geminiService.segmentScenes(
      script,
      transcriptionSegments
    );

    const rawScenes = segmentationResult.scenes;
    onProgress?.({
      currentScene: 0,
      totalScenes: rawScenes.length,
      status: 'planning_motion',
      message: `Found ${rawScenes.length} scenes. Planning motion graphics...`
    });

    // Step 2: Process each scene with detailed planning
    for (let i = 0; i < rawScenes.length; i++) {
      const rawScene = rawScenes[i];
      
      try {
        // Find matching transcription segment
        const matchingTranscript = this.findMatchingTranscript(
          rawScene.start_time,
          rawScene.end_time,
          transcriptionSegments
        );

        // Build base scene object
        const baseScene: Partial<Scene> = {
          sceneId: rawScene.scene_id,
          temporal: {
            startTime: rawScene.start_time,
            endTime: rawScene.end_time,
            duration: rawScene.duration
          },
          transcription: matchingTranscript || {
            id: rawScene.scene_id,
            startTime: rawScene.start_time,
            endTime: rawScene.end_time,
            duration: rawScene.duration,
            text: rawScene.script_excerpt,
            contentType: 'narrative',
            emotionalTone: 'neutral',
            emphasisWords: [],
            visualRequirement: 'stock_footage',
            urgency: 'medium'
          },
          brainDecision: {
            visualType: this.mapVisualType(rawScene.visual_type),
            reasoning: rawScene.notes || 'AI-generated scene plan',
            confidence: 0.85
          },
          assetSelection: {
            source: 'storyblocks',
            searchKeywords: rawScene.primary_keywords,
            selectedAsset: undefined,
            fallbackAssets: []
          },
          motion: {
            style: this.mapMotionStyle(rawScene.motion_style),
            intensity: 0.5,
            backgroundTreatment: 'gradient_solid'
          },
          subtitles: {
            enabled: true,
            highlightKeywords: matchingTranscript?.emphasisWords || []
          },
          status: 'generated'
        };

        // Step 3: Plan motion graphics if needed
        onProgress?.({
          currentScene: i + 1,
          totalScenes: rawScenes.length,
          status: 'planning_motion',
          message: `Planning motion graphics for scene ${i + 1}/${rawScenes.length}...`
        });

        const motionGraphicsPlan = await this.geminiService.planMotionGraphics(baseScene);
        
        if (motionGraphicsPlan.use_motion_graphics) {
          baseScene.motionGraphics = {
            enabled: true,
            graphicType: motionGraphicsPlan.graphic_type as any,
            reason: motionGraphicsPlan.reason,
            onScreenElements: motionGraphicsPlan.on_screen_elements.map((el, idx) => ({
              type: 'text_animation',
              content: el,
              position: 'center' as const,
              timing: idx * 0.5,
              duration: 2.0
            })),
            textLayers: motionGraphicsPlan.text_layers,
            iconKeywords: motionGraphicsPlan.icon_keywords,
            chartType: motionGraphicsPlan.chart_type || undefined,
            animationStyle: motionGraphicsPlan.animation_style,
            entryAnimation: motionGraphicsPlan.entry_animation,
            loopAnimation: motionGraphicsPlan.loop_animation,
            exitAnimation: motionGraphicsPlan.exit_animation,
            colorEmphasis: motionGraphicsPlan.color_emphasis,
            priority: motionGraphicsPlan.priority as any
          };
        }

        // Step 4: Plan SFX
        onProgress?.({
          currentScene: i + 1,
          totalScenes: rawScenes.length,
          status: 'planning_sfx',
          message: `Planning sound effects for scene ${i + 1}/${rawScenes.length}...`
        });

        const sfxPlan = await this.geminiService.planSFX(baseScene);
        
        if (sfxPlan.should_use_sfx && sfxPlan.category !== 'none') {
          baseScene.audioPlan = {
            sfx: [{
              type: sfxPlan.category,
              timing: sfxPlan.timing_offset,
              volume: 0.3
            }]
          };
        }

        // Step 5: Generate enhanced keywords
        onProgress?.({
          currentScene: i + 1,
          totalScenes: rawScenes.length,
          status: 'generating_keywords',
          message: `Generating search keywords for scene ${i + 1}/${rawScenes.length}...`
        });

        const keywordResult = await this.geminiService.generateImageKeywords(baseScene);
        
        baseScene.assetSelection = {
          source: 'storyblocks',
          searchKeywords: keywordResult.queries.length > 0 
            ? keywordResult.queries 
            : rawScene.primary_keywords,
          selectedAsset: undefined,
          fallbackAssets: []
        };

        // Add transitions
        baseScene.transitionPlan = {
          entry: {
            type: i === 0 ? 'fade_in' : 'cut',
            duration: i === 0 ? 0.5 : 0
          },
          exit: {
            type: this.mapTransitionType(rawScene.transition_out),
            duration: 0.4
          }
        };

        // Validate and add scene
        const validationResult = safeValidateScene(baseScene);
        if (validationResult.success && validationResult.data) {
          scenes.push(validationResult.data);
        } else {
          console.warn(`Scene ${i + 1} validation failed:`, validationResult.error);
          // Add with minimal valid structure
          scenes.push(this.createFallbackScene(baseScene));
        }

      } catch (error) {
        console.error(`Error processing scene ${i + 1}:`, error);
        // Create fallback scene to maintain continuity
        scenes.push(this.createFallbackScene({
          sceneId: rawScene.scene_id,
          temporal: {
            startTime: rawScene.start_time,
            endTime: rawScene.end_time,
            duration: rawScene.duration
          },
          transcription: {
            id: rawScene.scene_id,
            startTime: rawScene.start_time,
            endTime: rawScene.end_time,
            duration: rawScene.duration,
            text: rawScene.script_excerpt,
            contentType: 'narrative'
          } as any,
          brainDecision: {
            visualType: 'stock_footage',
            reasoning: 'Fallback due to processing error',
            confidence: 0.5
          },
          assetSelection: {
            source: 'storyblocks',
            searchKeywords: rawScene.primary_keywords
          },
          motion: {
            style: 'ken_burns_zoom_in',
            intensity: 0.4
          },
          subtitles: {
            enabled: true
          },
          status: 'generated'
        } as any));
      }
    }

    onProgress?.({
      currentScene: scenes.length,
      totalScenes: scenes.length,
      status: 'complete',
      message: 'Scene planning complete!'
    });

    return scenes;
  }

  /**
   * Find matching transcription segment for a time range
   */
  private findMatchingTranscript(
    startTime: number,
    endTime: number,
    segments: TranscriptionSegment[]
  ): TranscriptionSegment | undefined {
    // Find segment that overlaps most with the time range
    let bestMatch: TranscriptionSegment | undefined;
    let maxOverlap = 0;

    for (const segment of segments) {
      const overlapStart = Math.max(startTime, segment.startTime);
      const overlapEnd = Math.min(endTime, segment.endTime);
      const overlap = Math.max(0, overlapEnd - overlapStart);

      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        bestMatch = segment;
      }
    }

    return bestMatch;
  }

  /**
   * Map AI visual type to schema enum
   */
  private mapVisualType(aiType: string): any {
    const mapping: Record<string, any> = {
      'stock_image': 'stock_image',
      'stock photo': 'stock_image',
      'text animation': 'text_emphasis',
      'graph': 'motion_graphics',
      'chart': 'motion_graphics',
      'infographic': 'motion_graphics',
      'mixed media': 'mixed_media',
      'transition': 'abstract_transition'
    };
    return mapping[aiType.toLowerCase()] || 'stock_footage';
  }

  /**
   * Map AI motion style to schema enum
   */
  private mapMotionStyle(aiStyle: string): any {
    const style = aiStyle.toLowerCase().replace(/\s+/g, '_');
    
    // Check if it's a valid motion style
    const validStyles = MotionStyleSchema.options.map(s => s.value);
    if (validStyles.includes(style)) {
      return style;
    }

    // Default based on content
    if (style.includes('zoom')) return 'ken_burns_zoom_in';
    if (style.includes('pan')) return 'pan_left_to_right';
    if (style.includes('tilt')) return 'tilt_up';
    
    return 'ken_burns_zoom_in'; // Default
  }

  /**
   * Map AI transition type to schema enum
   */
  private mapTransitionType(aiType: string): any {
    const type = aiType.toLowerCase().replace(/\s+/g, '_');
    
    const validTypes = ['cut', 'fade_in', 'fade_out', 'blur_slide', 'whip_pan_right', 'whip_pan_left', 'scale_transition', 'directional_slide'];
    if (validTypes.includes(type)) {
      return type;
    }

    if (type.includes('whip')) return 'whip_pan_right';
    if (type.includes('blur')) return 'blur_slide';
    if (type.includes('fade')) return 'fade_out';
    
    return 'cut'; // Default
  }

  /**
   * Create a fallback scene when processing fails
   */
  private createFallbackScene(baseScene: Partial<Scene>): Scene {
    return {
      sceneId: baseScene.sceneId || `scene_${Date.now()}`,
      temporal: baseScene.temporal || {
        startTime: 0,
        endTime: 4,
        duration: 4
      },
      transcription: baseScene.transcription || {
        id: 'fallback',
        startTime: 0,
        endTime: 4,
        duration: 4,
        text: '',
        contentType: 'narrative'
      } as any,
      brainDecision: baseScene.brainDecision || {
        visualType: 'stock_footage',
        reasoning: 'Fallback scene',
        confidence: 0.5
      },
      assetSelection: baseScene.assetSelection || {
        source: 'storyblocks',
        searchKeywords: ['generic background'],
        selectedAsset: undefined,
        fallbackAssets: []
      },
      motion: baseScene.motion || {
        style: 'ken_burns_zoom_in',
        intensity: 0.4
      },
      motionGraphics: baseScene.motionGraphics,
      transitionPlan: baseScene.transitionPlan,
      audioPlan: baseScene.audioPlan,
      subtitles: baseScene.subtitles || { enabled: true },
      status: 'generated',
      notes: baseScene.notes || 'Created as fallback'
    };
  }

  /**
   * Regenerate a single scene
   */
  async regenerateScene(
    sceneIndex: number,
    scenes: Scene[],
    script: string
  ): Promise<Scene> {
    const scene = scenes[sceneIndex];
    
    // Re-run AI planning for this scene only
    const motionGraphicsPlan = await this.geminiService.planMotionGraphics(scene);
    const sfxPlan = await this.geminiService.planSFX(scene);
    const keywordResult = await this.geminiService.generateImageKeywords(scene);

    return {
      ...scene,
      motionGraphics: motionGraphicsPlan.use_motion_graphics ? {
        enabled: true,
        graphicType: motionGraphicsPlan.graphic_type as any,
        reason: motionGraphicsPlan.reason,
        onScreenElements: motionGraphicsPlan.on_screen_elements.map((el, idx) => ({
          type: 'text_animation',
          content: el,
          position: 'center' as const,
          timing: idx * 0.5,
          duration: 2.0
        })),
        textLayers: motionGraphicsPlan.text_layers,
        iconKeywords: motionGraphicsPlan.icon_keywords,
        chartType: motionGraphicsPlan.chart_type || undefined,
        animationStyle: motionGraphicsPlan.animation_style,
        entryAnimation: motionGraphicsPlan.entry_animation,
        loopAnimation: motionGraphicsPlan.loop_animation,
        exitAnimation: motionGraphicsPlan.exit_animation,
        colorEmphasis: motionGraphicsPlan.color_emphasis,
        priority: motionGraphicsPlan.priority as any
      } : undefined,
      audioPlan: sfxPlan.should_use_sfx && sfxPlan.category !== 'none' ? {
        sfx: [{
          type: sfxPlan.category,
          timing: sfxPlan.timing_offset,
          volume: 0.3
        }]
      } : undefined,
      assetSelection: {
        ...scene.assetSelection,
        searchKeywords: keywordResult.queries.length > 0 
          ? keywordResult.queries 
          : scene.assetSelection.searchKeywords
      },
      status: 'modified' as const
    };
  }
}

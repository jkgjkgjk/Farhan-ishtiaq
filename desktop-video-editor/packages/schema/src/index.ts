import { z } from 'zod';

// ==================== CORE SCHEMAS ====================

export const TemporalSchema = z.object({
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  duration: z.number().positive(),
  wordCount: z.number().int().min(0).optional()
});

export const TranscriptionWordSchema = z.object({
  text: z.string(),
  start: z.number().min(0),
  end: z.number().min(0)
});

export const TranscriptionSegmentSchema = z.object({
  id: z.string(),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  duration: z.number().positive(),
  text: z.string(),
  words: z.array(TranscriptionWordSchema).optional(),
  contentType: z.enum([
    'statistical',
    'narrative',
    'emotional',
    'instructional',
    'transitional',
    'comparative'
  ]),
  emotionalTone: z.string().optional(),
  emphasisWords: z.array(z.string()).optional(),
  visualRequirement: z.string().optional(),
  urgency: z.enum(['low', 'medium', 'high']).optional()
});

export const TranscriptionSchema = z.object({
  segments: z.array(TranscriptionSegmentSchema)
});

// ==================== ASSET SCHEMAS ====================

export const AssetSourceSchema = z.enum(['storyblocks', 'pexels', 'pixabay', 'local']);

export const SelectedAssetSchema = z.object({
  type: z.enum(['image', 'video']).optional(),
  source: AssetSourceSchema,
  id: z.string().optional(),
  url: z.string().url(),
  localPath: z.string(),
  duration: z.number().optional(),
  resolution: z.string().optional(),
  fps: z.number().optional(),
  fileSize: z.string().optional(),
  validationScore: z.number().min(0).max(100).optional(),
  downloadTimestamp: z.string().optional()
});

export const FallbackAssetSchema = z.object({
  source: AssetSourceSchema,
  url: z.string().url(),
  validationScore: z.number().min(0).max(100).optional()
});

export const AssetSelectionSchema = z.object({
  source: AssetSourceSchema,
  searchKeywords: z.array(z.string()),
  selectedAsset: SelectedAssetSchema.optional(),
  fallbackAssets: z.array(FallbackAssetSchema).optional()
});

// ==================== MOTION & ANIMATION SCHEMAS ====================

export const MotionStyleSchema = z.enum([
  'ken_burns_zoom_in',
  'ken_burns_zoom_out',
  'pan_left_to_right',
  'pan_right_to_left',
  'tilt_up',
  'tilt_down',
  'hook_zoom',
  'grid_background_parallax',
  'simple_static',
  'multi_layer_parallax',
  'rotate_subtle',
  'scale_pulse'
]);

export const BackgroundTreatmentSchema = z.enum([
  'grid_pattern',
  'gradient_solid',
  'blurred_footage',
  'particle_system',
  'abstract_geometric',
  'none_transparent'
]);

export const MotionPlanSchema = z.object({
  style: MotionStyleSchema,
  intensity: z.number().min(0).max(1).default(0.5),
  backgroundTreatment: BackgroundTreatmentSchema.optional()
});

// ==================== MOTION GRAPHICS SCHEMAS ====================

export const GraphicTypeSchema = z.enum([
  'bar_chart_animated',
  'line_graph_growth',
  'percentage_counter',
  'text_typewriter',
  'icon_assembly',
  'map_zoom_location',
  'timeline_horizontal',
  'comparison_split_screen',
  'none'
]);

export const OverlayElementSchema = z.object({
  type: z.enum(['text_animation', 'percentage_counter', 'icon', 'chart']),
  content: z.string().optional(),
  position: z.enum(['center', 'top-left', 'top-right', 'bottom-left', 'bottom-right']),
  entryAnimation: z.string().optional(),
  timing: z.number().min(0),
  duration: z.number().positive(),
  style: z.record(z.any()).optional()
});

export const MotionGraphicsPlanSchema = z.object({
  enabled: z.boolean(),
  graphicType: GraphicTypeSchema.optional(),
  reason: z.string().optional(),
  onScreenElements: z.array(OverlayElementSchema).optional(),
  textLayers: z.array(z.string()).optional(),
  iconKeywords: z.array(z.string()).optional(),
  chartType: z.string().optional(),
  animationStyle: z.string().optional(),
  entryAnimation: z.string().optional(),
  loopAnimation: z.string().optional(),
  exitAnimation: z.string().optional(),
  colorEmphasis: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional()
});

// ==================== TRANSITION SCHEMAS ====================

export const TransitionTypeSchema = z.enum([
  'cut',
  'fade_in',
  'fade_out',
  'blur_slide',
  'whip_pan_right',
  'whip_pan_left',
  'scale_transition',
  'directional_slide'
]);

export const TransitionPlanSchema = z.object({
  entry: z.object({
    type: TransitionTypeSchema,
    duration: z.number().positive()
  }).optional(),
  exit: z.object({
    type: TransitionTypeSchema,
    duration: z.number().positive()
  }).optional()
});

// ==================== AUDIO & SFX SCHEMAS ====================

export const SFXCategorySchema = z.enum([
  'whoosh',
  'soft_hit',
  'pop',
  'click',
  'riser',
  'impact',
  'glitch',
  'sweep',
  'digital_pop',
  'none'
]);

export const SFXCueSchema = z.object({
  type: SFXCategorySchema,
  timing: z.number().min(0),
  volume: z.number().min(0).max(1)
});

export const AudioPlanSchema = z.object({
  sfx: z.array(SFXCueSchema).optional(),
  musicBed: z.object({
    action: z.enum(['continue', 'start', 'stop', 'fade']),
    ducking: z.number().min(0).max(1).optional()
  }).optional()
});

// ==================== SUBTITLE SCHEMAS ====================

export const SubtitleModeSchema = z.object({
  enabled: z.boolean(),
  highlightKeywords: z.array(z.string()).optional(),
  style: z.string().optional()
});

// ==================== BRAIN DECISION SCHEMA ====================

export const BrainDecisionSchema = z.object({
  visualType: z.enum([
    'stock_footage',
    'stock_image',
    'motion_graphics',
    'text_emphasis',
    'mixed_media',
    'abstract_transition'
  ]),
  reasoning: z.string(),
  confidence: z.number().min(0).max(1)
});

// ==================== SCENE SCHEMA ====================

export const SceneSchema = z.object({
  sceneId: z.string(),
  temporal: TemporalSchema,
  transcription: TranscriptionSegmentSchema,
  brainDecision: BrainDecisionSchema,
  assetSelection: AssetSelectionSchema,
  motion: MotionPlanSchema,
  motionGraphics: MotionGraphicsPlanSchema.optional(),
  transitionPlan: TransitionPlanSchema.optional(),
  audioPlan: AudioPlanSchema.optional(),
  subtitles: SubtitleModeSchema,
  status: z.enum(['generated', 'validated', 'approved', 'modified', 'rendered']),
  notes: z.string().optional()
});

// ==================== PROJECT SCHEMA ====================

export const OutputFormatSchema = z.enum(['16:9', '9:16', '1:1']);

export const EditingStylePresetSchema = z.enum([
  'documentary',
  'business_explainer',
  'cinematic_facts',
  'finance_style',
  'educational_motion_graphics',
  'minimal_clean'
]);

export const ProjectSettingsSchema = z.object({
  outputFormat: OutputFormatSchema,
  editingStyle: EditingStylePresetSchema,
  targetSceneDuration: z.object({
    min: z.number().min(1),
    max: z.number().max(30),
    average: z.number()
  }),
  assetPreferences: z.object({
    primarySource: AssetSourceSchema,
    fallbackSource: AssetSourceSchema,
    minValidationScore: z.number().min(0).max(100),
    preferFootageOverImages: z.boolean()
  }),
  animationStyle: z.object({
    defaultIntensity: z.number().min(0).max(1),
    allowUserOverride: z.boolean(),
    presetMode: z.string()
  }),
  qualityControl: z.object({
    autoRejectBelowScore: z.number().min(0).max(100),
    requireManualReview: z.boolean(),
    enablePostRenderValidation: z.boolean()
  })
});

export const ProjectSchema = z.object({
  projectId: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  script: z.string(),
  audioPath: z.string(),
  settings: ProjectSettingsSchema,
  scenes: z.array(SceneSchema),
  geminiApiKey: z.string().optional(),
  storyblocksCredentials: z.object({
    email: z.string().email(),
    passwordEncrypted: z.string()
  }).optional(),
  status: z.enum(['draft', 'processing', 'ready', 'rendering', 'completed', 'error']),
  renderOutputPath: z.string().optional()
});

// ==================== EXPORT TYPES ====================

export type Temporal = z.infer<typeof TemporalSchema>;
export type TranscriptionWord = z.infer<typeof TranscriptionWordSchema>;
export type TranscriptionSegment = z.infer<typeof TranscriptionSegmentSchema>;
export type Transcription = z.infer<typeof TranscriptionSchema>;
export type AssetSource = z.infer<typeof AssetSourceSchema>;
export type SelectedAsset = z.infer<typeof SelectedAssetSchema>;
export type FallbackAsset = z.infer<typeof FallbackAssetSchema>;
export type AssetSelection = z.infer<typeof AssetSelectionSchema>;
export type MotionStyle = z.infer<typeof MotionStyleSchema>;
export type BackgroundTreatment = z.infer<typeof BackgroundTreatmentSchema>;
export type MotionPlan = z.infer<typeof MotionPlanSchema>;
export type GraphicType = z.infer<typeof GraphicTypeSchema>;
export type OverlayElement = z.infer<typeof OverlayElementSchema>;
export type MotionGraphicsPlan = z.infer<typeof MotionGraphicsPlanSchema>;
export type TransitionType = z.infer<typeof TransitionTypeSchema>;
export type TransitionPlan = z.infer<typeof TransitionPlanSchema>;
export type SFXCategory = z.infer<typeof SFXCategorySchema>;
export type SFXCue = z.infer<typeof SFXCueSchema>;
export type AudioPlan = z.infer<typeof AudioPlanSchema>;
export type SubtitleMode = z.infer<typeof SubtitleModeSchema>;
export type BrainDecision = z.infer<typeof BrainDecisionSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type OutputFormat = z.infer<typeof OutputFormatSchema>;
export type EditingStylePreset = z.infer<typeof EditingStylePresetSchema>;
export type ProjectSettings = z.infer<typeof ProjectSettingsSchema>;
export type Project = z.infer<typeof ProjectSchema>;

// ==================== VALIDATION HELPERS ====================

export function validateScene(scene: unknown): Scene {
  return SceneSchema.parse(scene);
}

export function validateProject(project: unknown): Project {
  return ProjectSchema.parse(project);
}

export function safeValidateScene(scene: unknown): { success: boolean; data?: Scene; error?: string } {
  const result = SceneSchema.safeParse(scene);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { 
      success: false, 
      error: result.error.errors.map(e => e.message).join(', ') 
    };
  }
}

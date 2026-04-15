import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { 
  TranscriptionSegment, 
  Scene, 
  MotionGraphicsPlan, 
  SFXCategory 
} from '@video-editor/schema';

export interface GeminiServiceConfig {
  apiKey: string;
  model?: string;
}

export interface SceneSegmentationResult {
  scenes: Array<{
    scene_id: string;
    start_time: number;
    end_time: number;
    duration: number;
    script_excerpt: string;
    narration_excerpt: string;
    scene_goal: string;
    visual_type: string;
    primary_keywords: string[];
    secondary_keywords: string[];
    motion_style: string;
    transition_in: string;
    transition_out: string;
    sfx_category: string;
    subtitle_mode: string;
    notes: string;
  }>;
}

export interface ImageKeywordResult {
  queries: string[];
  infographic_recommended: boolean;
  reason: string;
}

export interface MotionGraphicsPlanningResult {
  use_motion_graphics: boolean;
  graphic_type: string;
  reason: string;
  on_screen_elements: string[];
  text_layers: string[];
  icon_keywords: string[];
  chart_type: string;
  animation_style: string;
  entry_animation: string;
  loop_animation: string;
  exit_animation: string;
  color_emphasis: string;
  priority: 'low' | 'medium' | 'high';
}

export interface SFXPlanningResult {
  should_use_sfx: boolean;
  category: SFXCategory | 'none';
  reasoning: string;
  timing_offset: number;
}

export class GeminiService {
  private client: GoogleGenerativeAI;
  private model: GenerativeModel;

  constructor(config: GeminiServiceConfig) {
    this.client = new GoogleGenerativeAI(config.apiKey);
    this.model = this.client.getGenerativeModel({
      model: config.model || 'gemini-1.5-flash' // Use flash for cost efficiency
    });
  }

  /**
   * Segment script and audio into scenes with visual planning
   */
  async segmentScenes(
    script: string,
    alignmentData: TranscriptionSegment[]
  ): Promise<SceneSegmentationResult> {
    const prompt = `You are an expert video scene planner for narration-based videos.

Your task is to read the full script and the aligned narration timing data, then split the video into short scenes.

Rules:
- Target average scene duration: 3 to 5 seconds
- Keep each scene semantically coherent
- Match scene timing to spoken words
- Avoid long static visuals unless absolutely necessary
- For each scene, decide the best visual type
- Suggest whether the scene should use stock image, text animation, graph, chart, icon set, comparison card, timeline, map, or statistic overlay
- Suggest a transition style and sound effect category if needed
- Keep the pacing suitable for high-retention YouTube explainer videos

Return valid JSON only. No markdown, no code blocks.

JSON format:
{
  "scenes": [
    {
      "scene_id": "scene_001",
      "start_time": 0.0,
      "end_time": 4.2,
      "duration": 4.2,
      "script_excerpt": "",
      "narration_excerpt": "",
      "scene_goal": "",
      "visual_type": "",
      "primary_keywords": [],
      "secondary_keywords": [],
      "motion_style": "",
      "transition_in": "",
      "transition_out": "",
      "sfx_category": "",
      "subtitle_mode": "",
      "notes": ""
    }
  ]
}

Script:
${script}

Alignment data:
${JSON.stringify(alignmentData, null, 2)}`;

    const result = await this.model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from response (handle potential markdown wrapping)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from Gemini');
    }
    
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Generate stock image search keywords for a scene
   */
  async generateImageKeywords(scene: Partial<Scene>): Promise<ImageKeywordResult> {
    const prompt = `You are generating stock image search keywords for a video editing tool.

For each scene, create highly relevant, visual, searchable stock-photo queries.
Do not write abstract or poetic keywords unless visually searchable.
Prefer queries that can retrieve HD editorial-style or commercial-style images.

Rules:
- Output 3 to 5 search queries per scene
- Keep queries concise
- Match the script meaning exactly
- Prefer concrete nouns, locations, professions, actions, objects, settings, and visual concepts
- If a scene is better represented by infographic or text animation than by photo, say that clearly

Return valid JSON only. No markdown, no code blocks.

JSON format:
{
  "queries": ["query1", "query2", "query3"],
  "infographic_recommended": false,
  "reason": ""
}

Input scene:
${JSON.stringify(scene, null, 2)}`;

    const result = await this.model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from Gemini');
    }
    
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Plan motion graphics for a scene
   */
  async planMotionGraphics(scene: Partial<Scene>): Promise<MotionGraphicsPlanningResult> {
    const prompt = `You are a motion graphics planning assistant for a desktop AI video editor.

Your task is to detect whether this scene should use motion graphics instead of or in addition to stock images.

Use motion graphics when the scene includes:
- statistics
- percentages
- money
- growth/decline
- timelines
- rankings
- comparisons
- processes
- cause and effect
- key definitions
- emphasis statements
- important keywords

Return valid JSON only. No markdown, no code blocks.

JSON format:
{
  "use_motion_graphics": true,
  "graphic_type": "",
  "reason": "",
  "on_screen_elements": [],
  "text_layers": [],
  "icon_keywords": [],
  "chart_type": "",
  "animation_style": "",
  "entry_animation": "",
  "loop_animation": "",
  "exit_animation": "",
  "color_emphasis": "",
  "priority": "low|medium|high"
}

Scene:
${JSON.stringify(scene, null, 2)}`;

    const result = await this.model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from Gemini');
    }
    
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Plan sound effects for a scene
   */
  async planSFX(scene: Partial<Scene>): Promise<SFXPlanningResult> {
    const prompt = `You are planning subtle sound effects for a professional edited narration video.

Your goal is to suggest if a scene should have a sound effect and what category is best.

Allowed categories:
- whoosh
- soft_hit
- pop
- click
- riser
- impact
- glitch
- sweep
- digital_pop
- none

Rules:
- Be subtle
- Do not place SFX on every scene
- Use SFX for transitions, reveals, graph animations, important text, icon entrances, and emotional beats
- Avoid clutter

Return valid JSON only. No markdown, no code blocks.

JSON format:
{
  "should_use_sfx": true,
  "category": "whoosh",
  "reasoning": "",
  "timing_offset": 0.0
}

Scene:
${JSON.stringify(scene, null, 2)}`;

    const result = await this.model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from Gemini');
    }
    
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Classify content type for a transcription segment
   */
  async classifyContentType(text: string): Promise<{
    contentType: 'statistical' | 'narrative' | 'emotional' | 'instructional' | 'transitional' | 'comparative';
    confidence: number;
    reasoning: string;
  }> {
    const prompt = `Classify this narration segment by content type.

Types:
- statistical: Contains numbers, percentages, data, measurements
- narrative: Tells a story or describes events
- emotional: Evokes feelings, personal stories, dramatic moments
- instructional: Teaches, explains steps, gives directions
- transitional: Bridges between topics, time passes, topic shifts
- comparative: Compares two or more things

Return valid JSON only. No markdown, no code blocks.

JSON format:
{
  "contentType": "statistical",
  "confidence": 0.95,
  "reasoning": ""
}

Text: ${text}`;

    const result = await this.model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      // Fallback to simple heuristic
      return this.heuristicClassification(text);
    }
    
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Fallback heuristic classification when AI fails
   */
  private heuristicClassification(text: string): {
    contentType: 'statistical' | 'narrative' | 'emotional' | 'instructional' | 'transitional' | 'comparative';
    confidence: number;
    reasoning: string;
  } {
    const lowerText = text.toLowerCase();
    
    // Statistical indicators
    if (/\d+%|\d+ percent|\$\d+|\d+\s*(million|billion|thousand)|increased|decreased|growth|decline/.test(lowerText)) {
      return {
        contentType: 'statistical',
        confidence: 0.7,
        reasoning: 'Contains numerical data or percentage references'
      };
    }
    
    // Comparative indicators
    if (/(than|compared to|versus|vs\.|more than|less than|while|whereas)/.test(lowerText)) {
      return {
        contentType: 'comparative',
        confidence: 0.65,
        reasoning: 'Contains comparative language'
      };
    }
    
    // Instructional indicators
    if (/(first|then|next|finally|step|how to|to do|instructions|guide)/.test(lowerText)) {
      return {
        contentType: 'instructional',
        confidence: 0.65,
        reasoning: 'Contains instructional language'
      };
    }
    
    // Transitional indicators
    if (/(meanwhile|later|now|then|after|before|during|in contrast|on the other hand)/.test(lowerText)) {
      return {
        contentType: 'transitional',
        confidence: 0.6,
        reasoning: 'Contains transitional phrases'
      };
    }
    
    // Emotional indicators
    if (/(amazing|incredible|shocking|surprising|unfortunately|sadly|happily|devastating|wonderful)/.test(lowerText)) {
      return {
        contentType: 'emotional',
        confidence: 0.6,
        reasoning: 'Contains emotional language'
      };
    }
    
    // Default to narrative
    return {
      contentType: 'narrative',
      confidence: 0.5,
      reasoning: 'Default classification - descriptive content'
    };
  }
}

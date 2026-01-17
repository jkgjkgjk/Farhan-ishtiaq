
export interface ScriptLine {
  text: string;
  ssml: string;
  emotion: string;
}

export interface VoiceSettings {
  stability: number;
  similarity_boost: number;
  style: number;
  use_speaker_boost: boolean;
}

export interface ScriptAnalysis {
  language: string;
  languageCode: string;
  lines: ScriptLine[];
  recommendedModel: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  GENERATING = 'GENERATING',
  MERGING = 'MERGING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface GenerationState {
  status: GenerationStatus;
  progress: number;
  message: string;
  analysis: ScriptAnalysis | null;
  error: string | null;
  finalAudioUrl: string | null;
}

export type PresetType = 'storytelling' | 'news' | 'conversational' | 'custom';

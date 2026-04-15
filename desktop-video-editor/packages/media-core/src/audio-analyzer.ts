import ffmpeg from 'fluent-ffmpeg';
import { TranscriptionSegment, TranscriptionWord } from '@video-editor/schema';

export interface AudioInfo {
  duration: number;
  sampleRate: number;
  channels: number;
  codec: string;
  bitrate: number;
}

export interface WhisperTranscriptionResult {
  text: string;
  segments: Array<{
    id: number;
    start: number;
    end: number;
    text: string;
    words?: Array<{
      word: string;
      start: number;
      end: number;
      confidence?: number;
    }>;
  }>;
}

export class AudioAnalyzer {
  /**
   * Get audio file information using FFmpeg
   */
  async getAudioInfo(audioPath: string): Promise<AudioInfo> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
        if (!audioStream) {
          reject(new Error('No audio stream found in file'));
          return;
        }

        resolve({
          duration: metadata.format.duration || 0,
          sampleRate: audioStream.sample_rate || 44100,
          channels: audioStream.channels || 2,
          codec: audioStream.codec_name || 'unknown',
          bitrate: metadata.format.bit_rate || 0
        });
      });
    });
  }

  /**
   * Extract waveform data for visualization
   */
  async extractWaveform(
    audioPath: string, 
    outputPath: string, 
    options: {
      width?: number;
      height?: number;
      colors?: string;
      backgroundColor?: string;
    } = {}
  ): Promise<string> {
    const {
      width = 1920,
      height = 200,
      colors = '#00ff88',
      backgroundColor = '#1a1a1a'
    } = options;

    return new Promise((resolve, reject) => {
      ffmpeg(audioPath)
        .outputOptions([
          `-filter_complex`,
          `showwavespic=s=${width}x${height}:colors=${colors}:bg=${backgroundColor}`,
          `-frames:v`,
          `1`
        ])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    });
  }

  /**
   * Normalize audio levels
   */
  async normalizeAudio(
    inputPath: string, 
    outputPath: string, 
    targetLevel: number = -16
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .audioFilters(`loudnorm=I=${targetLevel}:TP=-1.5:LRA=11`)
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    });
  }

  /**
   * Convert audio to WAV format for Whisper processing
   */
  async convertToWAV(
    inputPath: string,
    outputPath: string,
    options: {
      sampleRate?: number;
      channels?: number;
    } = {}
  ): Promise<string> {
    const { sampleRate = 16000, channels = 1 } = options;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-acodec', 'pcm_s16le',
          '-ar', sampleRate.toString(),
          '-ac', channels.toString()
        ])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    });
  }

  /**
   * Extract audio segment
   */
  async extractSegment(
    inputPath: string,
    outputPath: string,
    startTime: number,
    duration: number
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(duration)
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    });
  }
}

export class LocalWhisperTranscriber {
  private whisperModelPath: string;

  constructor(modelPath: string = './models/whisper-large-v3') {
    this.whisperModelPath = modelPath;
  }

  /**
   * Transcribe audio using local Whisper installation
   * Requires Whisper to be installed separately
   */
  async transcribe(audioPath: string): Promise<WhisperTranscriptionResult> {
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);

    try {
      // Run Whisper CLI with word-level timestamps
      const { stdout } = await execAsync(
        `whisper "${audioPath}" --model ${this.whisperModelPath} --output_format json --word_timestamps True`
      );

      // Parse the JSON output
      const result: WhisperTranscriptionResult = JSON.parse(stdout);
      return result;
    } catch (error) {
      console.error('Whisper transcription failed:', error);
      throw new Error(`Local Whisper transcription failed: ${error}`);
    }
  }

  /**
   * Convert Whisper result to our schema format
   */
  convertToSchema(result: WhisperTranscriptionResult): {
    segments: TranscriptionSegment[];
    fullText: string;
  } {
    const segments: TranscriptionSegment[] = result.segments.map((seg, index) => ({
      id: `seg_${String(index).padStart(3, '0')}`,
      startTime: seg.start,
      endTime: seg.end,
      duration: seg.end - seg.start,
      text: seg.text.trim(),
      words: seg.words?.map(w => ({
        text: w.word,
        start: w.start,
        end: w.end
      })),
      contentType: 'narrative', // Will be classified later by AI
      emotionalTone: 'neutral',
      emphasisWords: [],
      visualRequirement: 'stock_footage',
      urgency: 'medium'
    }));

    return {
      segments,
      fullText: result.text
    };
  }
}

/**
 * Relevance score calculator for asset matching
 */
export function calculateRelevanceScore(
  transcriptionSegment: TranscriptionSegment,
  assetMetadata: {
    tags?: string[];
    description?: string;
    duration?: number;
  }
): number {
  // Extract key concepts from transcription
  const concepts = extractEntities(transcriptionSegment.text);
  
  // Extract visual tags from asset
  const visualTags = assetMetadata.tags || [];
  
  // Calculate exact keyword matches (40%)
  const exactMatches = concepts.filter(c => 
    visualTags.some(t => t.toLowerCase().includes(c.toLowerCase()))
  ).length;
  const keywordScore = concepts.length > 0 ? (exactMatches / concepts.length) * 40 : 0;
  
  // Semantic similarity would require embeddings (40%)
  // For now, use simple overlap as placeholder
  const semanticScore = 20; // Placeholder
  
  // Duration match (20%)
  let durationScore = 0;
  if (assetMetadata.duration) {
    const durationDiff = Math.abs(assetMetadata.duration - transcriptionSegment.duration);
    durationScore = durationDiff < 2 ? 20 : durationDiff < 5 ? 10 : 0;
  } else {
    durationScore = 20; // Assume good if not available
  }
  
  return keywordScore + semanticScore + durationScore;
}

/**
 * Extract entities/concepts from text for matching
 */
function extractEntities(text: string): string[] {
  const entities: string[] = [];
  
  // Extract numbers with units
  const numberMatches = text.match(/\d+\s*(percent|percentage|\$|million|billion|thousand|%)/gi);
  if (numberMatches) entities.push(...numberMatches);
  
  // Extract capitalized proper nouns (simple heuristic)
  const properNouns = text.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) || [];
  entities.push(...properNouns.slice(0, 5)); // Limit to 5
  
  // Extract key nouns (simple approach)
  const nouns = text.match(/\b[a-z]{5,}\b/g) || [];
  const commonWords = new Set(['about', 'there', 'their', 'which', 'would', 'could', 'should']);
  const significantNouns = nouns.filter(n => !commonWords.has(n)).slice(0, 5);
  entities.push(...significantNouns);
  
  return [...new Set(entities)]; // Remove duplicates
}

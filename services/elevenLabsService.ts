
import { ScriptLine, VoiceSettings } from "../types";

/**
 * Deterministic model selection to prevent 400 errors.
 * Ensures the correct model_id is used.
 */
function getModelId(text: string, suggestedLang: string): string {
  const lang = suggestedLang.toLowerCase();
  const hasUrduCharacters = /[\u0600-\u06FF]/.test(text);
  
  if (hasUrduCharacters || lang === 'ur' || lang === 'urdu') {
    return "eleven_v3"; // Eleven v3 (alpha) - Best for Urdu
  } else if (lang === 'en' || lang === 'english') {
    return "eleven_turbo_v2_5";
  } else {
    // Default to v3 for best multilingual support if specified, otherwise multilingual_v2
    return "eleven_v3";
  }
}

export async function generateAudioLine(
  apiKey: string,
  voiceId: string,
  line: ScriptLine,
  suggestedLang: string,
  settings: VoiceSettings
): Promise<Blob> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  
  const modelId = getModelId(line.text, suggestedLang);
  
  const payload: any = {
    text: line.ssml,
    model_id: modelId,
    voice_settings: {
      stability: settings.stability,
      similarity_boost: settings.similarity_boost,
      style: settings.style,
      use_speaker_boost: settings.use_speaker_boost
    }
  };

  // DO NOT include language_code for Eleven v3 or Turbo V2.5
  // These models rely on auto-detection or SSML hints.

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail?.message || errorData?.detail || response.statusText;
    
    if (response.status === 400) {
      throw new Error(`API Error (400): ${detail}. Hint: Ensure your Voice ID supports the Eleven v3 (alpha) model in the ElevenLabs dashboard.`);
    }
    
    throw new Error(`ElevenLabs API Error (${response.status}): ${detail}`);
  }

  return await response.blob();
}

/**
 * Merges multiple audio blobs into a single WAV file with silences.
 */
export async function mergeAudioBlobs(
  blobs: Blob[],
  pauseDurationMs: number = 800
): Promise<Blob> {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  const audioBuffers = await Promise.all(
    blobs.map(async (blob) => {
      const arrayBuffer = await blob.arrayBuffer();
      return await audioContext.decodeAudioData(arrayBuffer);
    })
  );

  if (audioBuffers.length === 0) throw new Error("No audio generated to merge.");

  const sampleRate = audioBuffers[0].sampleRate;
  const numChannels = audioBuffers[0].numberOfChannels;
  const pauseSamples = Math.floor((pauseDurationMs / 1000) * sampleRate);
  
  let totalLength = 0;
  for (let i = 0; i < audioBuffers.length; i++) {
    totalLength += audioBuffers[i].length;
    if (i < audioBuffers.length - 1) {
      totalLength += pauseSamples;
    }
  }

  const mainBuffer = audioContext.createBuffer(numChannels, totalLength, sampleRate);

  let offset = 0;
  for (let i = 0; i < audioBuffers.length; i++) {
    for (let channel = 0; channel < numChannels; channel++) {
      mainBuffer.getChannelData(channel).set(audioBuffers[i].getChannelData(channel), offset);
    }
    offset += audioBuffers[i].length + pauseSamples;
  }

  return bufferToWav(mainBuffer);
}

function bufferToWav(buffer: AudioBuffer): Blob {
  const length = buffer.length * buffer.numberOfChannels * 2 + 44;
  const view = new DataView(new ArrayBuffer(length));
  const channels = [];
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }

  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8);
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt "
  setUint32(16);
  setUint16(1); // PCM
  setUint16(buffer.numberOfChannels);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * buffer.numberOfChannels);
  setUint16(buffer.numberOfChannels * 2);
  setUint16(16);

  setUint32(0x61746164); // "data"
  setUint32(length - pos - 4);

  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (pos < length) {
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      let sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF);
      view.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([view], { type: 'audio/wav' });
}

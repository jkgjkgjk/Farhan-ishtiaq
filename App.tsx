
import React, { useState, useCallback, useEffect } from 'react';
import { analyzeScript } from './services/geminiService';
import { generateAudioLine, mergeAudioBlobs } from './services/elevenLabsService';
import { GenerationState, GenerationStatus, ScriptLine, VoiceSettings, PresetType } from './types';

/**
 * Eleven v3 (alpha) requires discrete stability values:
 * 0.0 = Creative
 * 0.5 = Natural
 * 1.0 = Robust
 */
const PRESETS: Record<Exclude<PresetType, 'custom'>, VoiceSettings> = {
  storytelling: {
    stability: 0.0, // Creative
    similarity_boost: 0.75,
    style: 0.7,
    use_speaker_boost: true
  },
  news: {
    stability: 1.0, // Robust
    similarity_boost: 0.8,
    style: 0.35,
    use_speaker_boost: true
  },
  conversational: {
    stability: 0.5, // Natural
    similarity_boost: 0.8,
    style: 0.5,
    use_speaker_boost: true
  }
};

// Utility: Normalize Urdu Text & Punctuation
function normalizeUrduText(text: string) {
  return text.trim()
    .replace(/\s+/g, ' ')
    // English to Urdu punctuation conversion
    .replace(/\./g, '۔')
    .replace(/\?/g, '؟')
    .replace(/,/g, '،')
    .replace(/;/g, '؛')
    // Ensure spacing after punctuation
    .replace(/([۔؟،؛])/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Utility: Enhance Urdu Grammar with SSML pauses and emphasis
function enhanceUrduGrammar(line: string) {
  let enhanced = line;
  // Add soft pauses after Urdu conjunctions
  const conjunctions = ['اور', 'لیکن', 'مگر', 'کیونکہ', 'جب', 'تو'];
  conjunctions.forEach(word => {
    enhanced = enhanced.replace(
      new RegExp(`(${word})`, 'g'),
      `$1<break time="200ms"/>`
    );
  });
  
  // Emphasize Urdu question words
  const questionWords = ['کیا', 'کیوں', 'کب', 'کہاں', 'کیسے', 'کون'];
  questionWords.forEach(word => {
    enhanced = enhanced.replace(
      new RegExp(`(${word})`, 'g'),
      `<emphasis level="moderate">$1</emphasis>`
    );
  });
  
  return enhanced;
}

// Components
const Header: React.FC = () => (
  <header className="py-8 text-center bg-white border-b border-slate-200">
    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">ElevenLabs Voiceover <span className="text-indigo-600">Pro</span></h1>
    <p className="mt-2 text-slate-500 max-w-lg mx-auto px-4">Eleven v3 (alpha) optimized for dashboard-matching quality with advanced Urdu synthesis.</p>
  </header>
);

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [voiceId, setVoiceId] = useState('');
  const [script, setScript] = useState('');
  const [pauseDuration, setPauseDuration] = useState(800);
  const [preset, setPreset] = useState<PresetType>('conversational');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(PRESETS.conversational);

  const [state, setState] = useState<GenerationState>({
    status: GenerationStatus.IDLE,
    progress: 0,
    message: '',
    analysis: null,
    error: null,
    finalAudioUrl: null
  });

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as PresetType;
    setPreset(val);
    if (val !== 'custom') {
      setVoiceSettings(PRESETS[val]);
    }
  };

  const handleSettingChange = (key: keyof VoiceSettings, val: number | boolean) => {
    setPreset('custom');
    setVoiceSettings(prev => ({ ...prev, [key]: val }));
  };

  const handleGenerate = async () => {
    if (!apiKey.trim() || !voiceId.trim() || !script.trim()) {
      setState(prev => ({ ...prev, error: 'Please provide API Key, Voice ID, and a Script.' }));
      return;
    }

    setState({
      status: GenerationStatus.ANALYZING,
      progress: 0,
      message: 'Analyzing script with sentence-level segmentation...',
      analysis: null,
      error: null,
      finalAudioUrl: null
    });

    try {
      // 1. Script Analysis & SSML Generation via Gemini
      const analysis = await analyzeScript(script);
      setState(prev => ({ 
        ...prev, 
        analysis, 
        message: `Detected ${analysis.language}. Optimizing for Eleven v3 (alpha)...` 
      }));

      const isUrduLang = analysis.languageCode.toLowerCase() === 'ur';

      // 2. Sequential Generation with Enhanced Processing
      const blobs: Blob[] = [];
      const totalLines = analysis.lines.length;
      setState(prev => ({ ...prev, status: GenerationStatus.GENERATING, progress: 0 }));

      for (let i = 0; i < totalLines; i++) {
        let line = analysis.lines[i];

        // Apply advanced Urdu-specific processing pipeline if Urdu
        if (isUrduLang) {
          const normalized = normalizeUrduText(line.text);
          const grammarEnhanced = enhanceUrduGrammar(normalized);
          line = {
            ...line,
            ssml: `<speak><lang xml:lang="ur-PK"><prosody rate="0.95">${grammarEnhanced}</prosody></lang></speak>`
          };
        }

        setState(prev => ({ 
          ...prev, 
          progress: Math.floor((i / totalLines) * 100),
          message: `Synthesizing line ${i + 1} of ${totalLines}...` 
        }));

        const blob = await generateAudioLine(
          apiKey, 
          voiceId, 
          line, 
          analysis.languageCode,
          voiceSettings
        );
        blobs.push(blob);
      }

      // 3. Merging
      setState(prev => ({ 
        ...prev, 
        status: GenerationStatus.MERGING, 
        progress: 100, 
        message: 'Merging audio chunks with natural pauses...' 
      }));
      
      const finalBlob = await mergeAudioBlobs(blobs, pauseDuration);
      const url = URL.createObjectURL(finalBlob);

      setState(prev => ({
        ...prev,
        status: GenerationStatus.COMPLETED,
        finalAudioUrl: url,
        message: 'Voiceover generated successfully!'
      }));

    } catch (err: any) {
      console.error("Generation error:", err);
      let displayError = err.message || 'An unexpected error occurred.';
      if (displayError.includes('xhr error') || displayError.includes('500')) {
        displayError = "The AI service is temporarily unavailable. Try splitting your script or re-submitting.";
      }

      setState(prev => ({
        ...prev,
        status: GenerationStatus.ERROR,
        error: displayError
      }));
    }
  };

  const handleReset = () => {
    setState({
      status: GenerationStatus.IDLE,
      progress: 0,
      message: '',
      analysis: null,
      error: null,
      finalAudioUrl: null
    });
  };

  const urduPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const isUrdu = state.analysis?.languageCode?.toLowerCase() === 'ur' || (script.match(urduPattern) && !state.analysis);

  const getStabilityLabel = (val: number) => {
    if (val <= 0.25) return 'Creative (0.0)';
    if (val <= 0.75) return 'Natural (0.5)';
    return 'Robust (1.0)';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Settings Section */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Core Settings
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">API Key</label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="ElevenLabs API Key"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Voice ID</label>
                  <input
                    type="text"
                    value={voiceId}
                    onChange={(e) => setVoiceId(e.target.value)}
                    placeholder="Voice ID"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                  <p className="mt-1 text-[10px] text-slate-400">Important: Voice MUST support Eleven v3 / Urdu in dashboard.</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                Voice Settings
              </h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Style Preset</label>
                  <select 
                    value={preset} 
                    onChange={handlePresetChange}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm appearance-none"
                  >
                    <option value="conversational">Conversational</option>
                    <option value="storytelling">Storytelling (Dramatic)</option>
                    <option value="news">News (Clear)</option>
                    <option value="custom">Custom Overrides</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-medium text-slate-500">Stability (Eleven v3)</label>
                    <span className="text-[10px] text-slate-400 font-mono">{getStabilityLabel(voiceSettings.stability)}</span>
                  </div>
                  <input 
                    type="range" min="0" max="1" step="0.5" 
                    value={voiceSettings.stability}
                    onChange={(e) => handleSettingChange('stability', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex justify-between text-[8px] text-slate-400 mt-1 uppercase tracking-tighter">
                    <span>Creative</span>
                    <span>Natural</span>
                    <span>Robust</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-medium text-slate-500">Similarity Boost</label>
                    <span className="text-[10px] text-slate-400 font-mono">{(voiceSettings.similarity_boost * 100).toFixed(0)}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="1" step="0.01" 
                    value={voiceSettings.similarity_boost}
                    onChange={(e) => handleSettingChange('similarity_boost', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-medium text-slate-500">Style Exaggeration</label>
                    <span className="text-[10px] text-slate-400 font-mono">{(voiceSettings.style * 100).toFixed(0)}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="1" step="0.01" 
                    value={voiceSettings.style}
                    onChange={(e) => handleSettingChange('style', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="text-xs font-medium text-slate-500">Speaker Boost</label>
                  <button 
                    onClick={() => handleSettingChange('use_speaker_boost', !voiceSettings.use_speaker_boost)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${voiceSettings.use_speaker_boost ? 'bg-indigo-600' : 'bg-slate-200'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${voiceSettings.use_speaker_boost ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Script & Generation Section */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full min-h-[500px]">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-slate-800">Voiceover Script</h2>
                  {isUrdu && <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded uppercase tracking-wider">Urdu Optimized</span>}
                </div>
                <div className="flex gap-2">
                   <button onClick={() => setScript('')} className="text-xs text-slate-400 hover:text-slate-600">Clear</button>
                </div>
              </div>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                dir={isUrdu ? 'rtl' : 'ltr'}
                placeholder="Enter your script here... (One sentence per line for best results)"
                className={`flex-1 w-full p-6 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-xl leading-relaxed resize-none ${isUrdu ? 'urdu-text' : ''}`}
              />
              <div className="mt-6 flex flex-col items-center gap-4">
                {state.status === GenerationStatus.IDLE || state.status === GenerationStatus.ERROR ? (
                  <button
                    onClick={handleGenerate}
                    disabled={!script.trim() || !apiKey.trim() || !voiceId.trim()}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-indigo-200/50 flex justify-center items-center gap-2 text-lg"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    </svg>
                    Synthesize Dashboard Quality Audio
                  </button>
                ) : (
                  <div className="w-full space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between text-sm font-semibold text-slate-700">
                      <span>{state.message}</span>
                      <span className="font-mono">{state.progress}%</span>
                    </div>
                    <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 transition-all duration-500 ease-out" 
                        style={{ width: `${state.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {state.error && (
                  <div className="w-full p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-start gap-3 shadow-sm">
                    <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-medium">{state.error}</p>
                  </div>
                )}
              </div>
            </div>

            {state.finalAudioUrl && (
              <div className="bg-white p-8 rounded-2xl shadow-xl border-2 border-emerald-500 animate-in zoom-in-95 duration-300">
                <div className="flex flex-col items-center text-center space-y-6">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Audio Optimized Successfully</h3>
                    <p className="text-slate-500 mt-1 max-w-md">The audio was generated using sentence-level segmentation and Urdu punctuation normalization using Eleven v3.</p>
                  </div>
                  <audio controls className="w-full h-14" src={state.finalAudioUrl} />
                  <div className="flex gap-4 w-full">
                    <a
                      href={state.finalAudioUrl}
                      download={`voiceover_${new Date().getTime()}.wav`}
                      className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-emerald-200/50 flex justify-center items-center gap-2"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download Mastering
                    </a>
                    <button
                      onClick={handleReset}
                      className="px-8 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all"
                    >
                      New Script
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-slate-400 text-[10px] border-t border-slate-200 bg-white uppercase tracking-widest font-semibold">
        <p>© {new Date().getFullYear()} Voiceover Pro • Professional Multilingual Synthesis</p>
      </footer>
    </div>
  );
};

export default App;

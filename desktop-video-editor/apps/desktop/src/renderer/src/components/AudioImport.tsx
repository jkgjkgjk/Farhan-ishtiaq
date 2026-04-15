interface AudioImportProps {
  onAudioImported: (path: string) => void;
  isProcessing: boolean;
}

export function AudioImport({ onAudioImported, isProcessing }: AudioImportProps) {
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [audioName, setAudioName] = useState('');

  const handleSelectFile = async () => {
    try {
      // @ts-ignore
      const path = await window.electronAPI.openFile([
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'aac'] }
      ]);
      
      if (path) {
        setAudioPath(path);
        setAudioName(path.split('/').pop() || 'Unknown');
        onAudioImported(path);
      }
    } catch (error) {
      console.error('Failed to select audio file:', error);
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <span>🎵</span> Audio Narration
      </h3>
      
      <p className="text-sm text-gray-400 mb-4">
        Upload your voiceover audio. The system will transcribe it and align it with your script for precise timing.
      </p>

      {audioPath ? (
        <div className="bg-gray-900 rounded-lg p-4 mb-4 border border-gray-700">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎧</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{audioName}</p>
              <p className="text-xs text-gray-500">Ready for transcription</p>
            </div>
            {isProcessing && (
              <span className="text-blue-400 animate-spin">⏳</span>
            )}
          </div>
          
          {/* Waveform placeholder */}
          <div className="mt-3 h-12 bg-gray-800 rounded flex items-center justify-center">
            <span className="text-gray-600 text-sm">Waveform visualization will appear here</span>
          </div>
        </div>
      ) : (
        <div 
          onClick={handleSelectFile}
          className="border-2 border-dashed border-gray-700 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
        >
          <span className="text-4xl mb-2 block">📁</span>
          <p className="text-gray-400 mb-2">Click to select audio file</p>
          <p className="text-xs text-gray-500">MP3, WAV, M4A, AAC supported</p>
        </div>
      )}

      <div className="mt-4 text-xs text-gray-500">
        <p>💡 Tip: Local Whisper will be used for transcription. First run may take longer as models are downloaded.</p>
      </div>
    </div>
  );
}

import { useState } from 'react';

interface ScriptImportProps {
  onScriptImported: (text: string) => void;
}

export function ScriptImport({ onScriptImported }: ScriptImportProps) {
  const [script, setScript] = useState('');

  const handleSave = () => {
    if (script.trim().length > 0) {
      onScriptImported(script);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    setScript(text);
    onScriptImported(text);
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <span>📄</span> Script Text
      </h3>
      
      <p className="text-sm text-gray-400 mb-4">
        Paste your narration script or upload a .txt file. This will be used as the source of truth for scene planning.
      </p>

      <textarea
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder="Paste your script here...&#10;&#10;Example:&#10;In 2024, global renewable energy capacity grew by 230 percent.&#10;This unprecedented growth was driven by solar and wind installations..."
        className="input-dark w-full h-64 font-mono text-sm resize-none mb-4"
      />

      <div className="flex gap-3">
        <label className="btn-secondary cursor-pointer">
          Upload .txt File
          <input
            type="file"
            accept=".txt"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
        
        <button 
          onClick={handleSave}
          disabled={!script.trim()}
          className="btn-primary"
        >
          Save Script
        </button>
      </div>
    </div>
  );
}

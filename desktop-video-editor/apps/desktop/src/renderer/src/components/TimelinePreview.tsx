// Placeholder components - to be implemented in next iteration

import { useState } from 'react';

export function TimelinePreview({ scenes }: { scenes: any[] }) {
  return (
    <div className="card h-full">
      <h3 className="font-semibold mb-4">Timeline Preview</h3>
      <div className="bg-gray-900 rounded h-64 flex items-center justify-center text-gray-500">
        Video preview player will appear here
      </div>
    </div>
  );
}

export function SettingsPanel() {
  return (
    <div className="card">
      <h3 className="font-semibold mb-4">Settings</h3>
      <p className="text-sm text-gray-400">Settings panel coming soon</p>
    </div>
  );
}

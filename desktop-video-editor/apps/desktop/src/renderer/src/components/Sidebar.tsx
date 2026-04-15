interface SidebarProps {
  currentStep: string;
  onStepChange: (step: any) => void;
  onNewProject: () => void;
  disabled: boolean;
}

export function Sidebar({ currentStep, onStepChange, onNewProject, disabled }: SidebarProps) {
  const steps = [
    { id: 'import', label: '1. Import', icon: '📁' },
    { id: 'planning', label: '2. Plan', icon: '🧠' },
    { id: 'review', label: '3. Review', icon: '👁️' },
    { id: 'assets', label: '4. Assets', icon: '📥' },
    { id: 'export', label: '5. Export', icon: '🎬' },
  ];

  return (
    <div className="w-20 bg-gray-950 border-r border-gray-800 flex flex-col items-center py-6">
      <div className="mb-8 text-2xl">🎬</div>
      
      <nav className="flex-1 flex flex-col gap-2">
        {steps.map((step) => (
          <button
            key={step.id}
            onClick={() => !disabled && onStepChange(step.id)}
            disabled={disabled}
            className={`
              w-14 h-14 rounded-lg flex flex-col items-center justify-center gap-1 transition-all
              ${currentStep === step.id 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
            title={step.label}
          >
            <span className="text-xl">{step.icon}</span>
            <span className="text-xs font-medium">{step.label.split('.')[0]}</span>
          </button>
        ))}
      </nav>

      <button
        onClick={onNewProject}
        className="mt-auto w-14 h-14 rounded-lg flex flex-col items-center justify-center gap-1 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
        title="New Project"
      >
        <span className="text-xl">➕</span>
        <span className="text-xs">New</span>
      </button>
    </div>
  );
}

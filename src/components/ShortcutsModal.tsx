import React from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['C'], description: 'Schedule a new event' },
  { keys: ['T'], description: 'Jump to today' },
  { keys: ['M'], description: 'Switch to Month view' },
  { keys: ['W'], description: 'Switch to Week view' },
  { keys: ['D'], description: 'Switch to Day view' },
  { keys: ['A'], description: 'Switch to Agenda view' },
  { keys: ['←', '→'], description: 'Previous or next period' },
  { keys: ['/'], description: 'Search events' },
  { keys: ['Esc'], description: 'Close open dialog' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div className="w-full max-w-[380px] bg-[#14171d] rounded-[6px] border border-white/[0.1] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="font-display text-[16px] font-bold text-[#f1f3f7]">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-3 divide-y divide-white/[0.05]">
          {SHORTCUTS.map((item) => (
            <div key={item.description} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-[13px] text-[#8b94a5]">{item.description}</span>
              <span className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded-[2px] bg-[#0d0f12] border border-white/[0.12] font-mono text-[10.5px] font-medium text-[#ff5c00]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

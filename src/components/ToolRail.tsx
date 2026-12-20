import {
  Flag,
  Flame,
  Hand,
  Maximize2,
  MousePointer2,
  MoveUpRight,
  Navigation,
  Redo2,
  Shield,
  Type,
  Undo2,
  UserSquare2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { ToolId } from '../types/battle';

interface ToolRailProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onEnterCinema: () => void;
}

const TOOLS: Array<{
  id: ToolId;
  label: string;
  shortcut: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Select & Move', shortcut: 'V', icon: MousePointer2 },
  { id: 'unit', label: 'Place Unit', shortcut: 'U', icon: Shield },
  { id: 'arrow', label: 'Draw Arrow', shortcut: 'A', icon: MoveUpRight },
  { id: 'flag', label: 'Place Flag', shortcut: 'F', icon: Flag },
  { id: 'portrait', label: 'Place Portrait', shortcut: 'P', icon: UserSquare2 },
  { id: 'label', label: 'Add Label', shortcut: 'T', icon: Type },
  { id: 'effect', label: 'Battle Effects', shortcut: 'E', icon: Flame },
  { id: 'order', label: 'March Order', shortcut: 'M', icon: Navigation },
  { id: 'pan', label: 'Pan Map', shortcut: 'Space', icon: Hand },
];

export function ToolRail({
  activeTool,
  onSelectTool,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  muted,
  onToggleMute,
  onEnterCinema,
}: ToolRailProps) {
  return (
    <aside
      aria-label="Mapping tools"
      className="w-14 shrink-0 bg-[#101216] border-r border-[#c8a65e]/15 flex flex-col items-center py-3 justify-between z-20 select-none"
    >
      <div className="flex flex-col items-center gap-1">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              title={`${tool.label} (${tool.shortcut})`}
              aria-label={tool.label}
              aria-pressed={active}
              className={`w-10 h-10 rounded flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#c8a65e]/20 text-[#dfc07b] ring-1 ring-inset ring-[#c8a65e]/55'
                  : 'text-[#9e9686] hover:text-[#f1ece1] hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-1 pt-2 border-t border-white/[0.07]">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="w-10 h-9 rounded flex items-center justify-center text-[#9e9686] hover:text-[#f1ece1] hover:bg-white/[0.04] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
          className="w-10 h-9 rounded flex items-center justify-center text-[#9e9686] hover:text-[#f1ece1] hover:bg-white/[0.04] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute Sound' : 'Mute Sound'}
          aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
          className="w-10 h-9 rounded flex items-center justify-center text-[#9e9686] hover:text-[#f1ece1] hover:bg-white/[0.04] cursor-pointer transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onEnterCinema}
          title="Hide Panels (H)"
          aria-label="Hide Panels"
          className="w-10 h-9 rounded flex items-center justify-center text-[#9e9686] hover:text-[#f1ece1] hover:bg-white/[0.04] cursor-pointer transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

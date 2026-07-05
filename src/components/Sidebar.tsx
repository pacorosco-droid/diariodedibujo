import React, { useState } from 'react';
import { Undo, Redo, RefreshCcw, Eye } from 'lucide-react';

interface SidebarProps {
  brushSize: number;
  onBrushSizeChange: (size: number) => void;
  brushOpacity: number;
  onBrushOpacityChange: (opacity: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onTriggerEyedropper: () => void;
  isRightHanded: boolean;
}

export default function Sidebar({
  brushSize,
  onBrushSizeChange,
  brushOpacity,
  onBrushOpacityChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onTriggerEyedropper,
  isRightHanded
}: SidebarProps) {
  const [showSizeBubble, setShowSizeBubble] = useState(false);
  const [showOpacityBubble, setShowOpacityBubble] = useState(false);

  return (
    <div
      id="sidebar"
      className={`absolute top-24 bottom-24 w-16 bg-zinc-950/80 border border-zinc-800 rounded-2xl flex flex-col items-center justify-between py-6 z-40 shadow-2xl backdrop-blur-md select-none ${
        isRightHanded ? 'right-6' : 'left-6'
      }`}
    >
      {/* Brush Size Slider Container */}
      <div className="relative group flex flex-col items-center flex-1 h-32 justify-center">
        {/* Floating value bubble on hover or drag */}
        {(showSizeBubble || false) && (
          <div 
            id="size-bubble"
            className={`absolute bg-orange-500 text-white font-mono font-bold text-[10px] px-2 py-1 rounded shadow-lg -translate-y-6 pointer-events-none transition-all ${
              isRightHanded ? '-left-16' : '-right-16'
            }`}
          >
            {brushSize}px
          </div>
        )}
        
        {/* Vertical input slider */}
        <div className="h-28 flex items-center justify-center relative">
          <input
            id="sidebar-size-slider"
            type="range"
            min="1"
            max="100"
            value={brushSize}
            onChange={(e) => onBrushSizeChange(parseInt(e.target.value))}
            onMouseEnter={() => setShowSizeBubble(true)}
            onMouseLeave={() => setShowSizeBubble(false)}
            onTouchStart={() => setShowSizeBubble(true)}
            onTouchEnd={() => setShowSizeBubble(false)}
            className="h-28 w-1.5 appearance-none rounded-lg bg-zinc-850 cursor-pointer accent-orange-500"
            style={{
              writingMode: 'vertical-lr',
              direction: 'rtl'
            }}
          />
        </div>
        <span className="text-[9px] text-zinc-500 font-bold uppercase mt-1.5 font-mono">SIZE</span>
      </div>

      {/* Square "Modify" / Eyedropper Button (A signature Procreate interface button) */}
      <div className="my-4">
        <button
          id="sidebar-eyedropper-btn"
          onClick={onTriggerEyedropper}
          className="w-10 h-10 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-orange-500/50 hover:text-orange-400 text-zinc-400 rounded-xl flex items-center justify-center transition-all shadow-md group relative"
          title="Eyedropper tool (Quick pick color)"
        >
          {/* Procreate iconic square modify button */}
          <div className="w-4 h-4 border border-zinc-400 group-hover:border-orange-400 rounded-sm transition-colors" />
          
          <span className={`absolute bg-zinc-900 border border-zinc-800 text-[9px] font-bold text-zinc-300 px-1.5 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap ${
            isRightHanded ? '-left-20' : '-right-20'
          }`}>
            Eyedropper
          </span>
        </button>
      </div>

      {/* Brush Opacity Slider Container */}
      <div className="relative group flex flex-col items-center flex-1 h-32 justify-center">
        {/* Floating value bubble on hover or drag */}
        {(showOpacityBubble || false) && (
          <div 
            id="opacity-bubble"
            className={`absolute bg-orange-500 text-white font-mono font-bold text-[10px] px-2 py-1 rounded shadow-lg -translate-y-6 pointer-events-none transition-all ${
              isRightHanded ? '-left-16' : '-right-16'
            }`}
          >
            {Math.round(brushOpacity * 100)}%
          </div>
        )}
        
        {/* Vertical input slider */}
        <div className="h-28 flex items-center justify-center relative">
          <input
            id="sidebar-opacity-slider"
            type="range"
            min="10"
            max="100"
            value={Math.round(brushOpacity * 100)}
            onChange={(e) => onBrushOpacityChange(parseInt(e.target.value) / 100)}
            onMouseEnter={() => setShowOpacityBubble(true)}
            onMouseLeave={() => setShowOpacityBubble(false)}
            onTouchStart={() => setShowOpacityBubble(true)}
            onTouchEnd={() => setShowOpacityBubble(false)}
            className="h-28 w-1.5 appearance-none rounded-lg bg-zinc-850 cursor-pointer accent-orange-500"
            style={{
              writingMode: 'vertical-lr',
              direction: 'rtl'
            }}
          />
        </div>
        <span className="text-[9px] text-zinc-500 font-bold uppercase mt-1.5 font-mono">OPAC</span>
      </div>

      {/* Separator line */}
      <div className="w-10 h-px bg-zinc-800 my-4" />

      {/* Undo/Redo pair */}
      <div className="flex flex-col gap-2.5">
        <button
          id="sidebar-undo-btn"
          disabled={!canUndo}
          onClick={onUndo}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
            canUndo
              ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-orange-500/30 hover:bg-zinc-850'
              : 'bg-zinc-950 border-zinc-900 text-zinc-700 cursor-not-allowed'
          }`}
          title="Undo"
        >
          <Undo className="w-4 h-4" />
        </button>

        <button
          id="sidebar-redo-btn"
          disabled={!canRedo}
          onClick={onRedo}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
            canRedo
              ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-orange-500/30 hover:bg-zinc-850'
              : 'bg-zinc-950 border-zinc-900 text-zinc-700 cursor-not-allowed'
          }`}
          title="Redo"
        >
          <Redo className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

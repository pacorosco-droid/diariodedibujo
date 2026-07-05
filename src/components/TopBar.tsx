import React from 'react';
import { Wrench, Sliders, Scissors, Move, Edit3, Trash2, Layers, Circle, Palette, Sparkles, LogOut, BookOpen } from 'lucide-react';
import { ToolType } from '../types';
import logo from '../assets/logo.png';

interface TopBarProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  activeMenu: 'actions' | 'adjustments' | 'layers' | 'color' | 'brush' | null;
  onToggleMenu: (menu: 'actions' | 'adjustments' | 'layers' | 'color' | 'brush' | null) => void;
  activeColor: string;
}

export default function TopBar({
  activeTool,
  onSelectTool,
  activeMenu,
  onToggleMenu,
  activeColor
}: TopBarProps) {
  return (
    <div id="topbar" className="h-16 bg-zinc-950 border-b border-zinc-800 px-6 flex items-center justify-between text-zinc-100 select-none z-40 relative">
      {/* Left controls: Gallery, Actions, Adjustments, Selection, Transform */}
      <div className="flex items-center gap-4">
        {/* Logo / Branding */}
        <div id="brand-logo" className="flex items-center gap-2.5 pr-4 border-r border-zinc-800 mr-1">
          <img src={logo} alt="Logo" className="w-9 h-9 object-contain shrink-0" />
          <div className="leading-tight">
            <span className="font-extrabold tracking-tight text-sm text-white block">Diario Creativo</span>
            <span className="text-[10px] block text-orange-400 font-bold uppercase tracking-wider -mt-1">en apuros ⚡️</span>
          </div>
        </div>

        {/* Action / Tool items */}
        <div className="flex items-center gap-1.5">
          {/* Actions Menu Trigger */}
          <button
            id="menu-actions-trigger"
            onClick={() => onToggleMenu(activeMenu === 'actions' ? null : 'actions')}
            className={`p-2.5 rounded-xl transition-all relative ${
              activeMenu === 'actions' 
                ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30' 
                : 'bg-zinc-900/60 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Actions (Wrench)"
          >
            <Wrench className="w-4 h-4" />
          </button>

          {/* Adjustments Menu Trigger */}
          <button
            id="menu-adjustments-trigger"
            onClick={() => onToggleMenu(activeMenu === 'adjustments' ? null : 'adjustments')}
            className={`p-2.5 rounded-xl transition-all relative ${
              activeMenu === 'adjustments' 
                ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30' 
                : 'bg-zinc-900/60 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Adjustments (Filters)"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Eyedropper Tool Trigger */}
          <button
            id="tool-eyedropper-trigger"
            onClick={() => onSelectTool('eyedropper')}
            className={`p-2.5 rounded-xl transition-all border ${
              activeTool === 'eyedropper' 
                ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' 
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Eyedropper Tool"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* Selection Tool Trigger */}
          <button
            id="tool-selection-trigger"
            onClick={() => {
              onToggleMenu(null);
              onSelectTool(activeTool === 'selection' ? 'brush' : 'selection');
            }}
            className={`p-2.5 rounded-xl transition-all border ${
              activeTool === 'selection' 
                ? 'bg-orange-500/15 text-orange-400 border-orange-500/30 font-bold' 
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Herramienta de Selección (Rectángulo / Lazo)"
          >
            <Scissors className="w-4 h-4" />
          </button>

          {/* Transform Tool Trigger */}
          <button
            id="tool-transform-trigger"
            onClick={() => {
              onToggleMenu(null);
              onSelectTool(activeTool === 'transform' ? 'brush' : 'transform');
            }}
            className={`p-2.5 rounded-xl transition-all border ${
              activeTool === 'transform' 
                ? 'bg-orange-500/15 text-orange-400 border-orange-500/30 font-bold' 
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Transform Layer (Move & Scale)"
          >
            <Move className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Title Placeholder */}
      <div id="art-title" className="hidden md:block text-center">
        <span className="text-xs font-bold font-mono tracking-wider text-zinc-500 block uppercase">DIARIO ACTIVO</span>
        <span className="text-sm font-bold text-white">Boceto del Día 📖</span>
      </div>

      {/* Right controls: Brush, Smudge, Eraser, Layers, Active Color */}
      <div className="flex items-center gap-3">
        {/* Brush, Smudge, Eraser Group */}
        <div className="flex items-center bg-zinc-900/80 border border-zinc-800 p-1 rounded-xl gap-0.5">
          {/* Brush */}
          <button
            id="tool-brush-trigger"
            onClick={() => {
              if (activeTool === 'brush') {
                onToggleMenu(activeMenu === 'brush' ? null : 'brush');
              } else {
                onSelectTool('brush');
                onToggleMenu(null);
              }
            }}
            className={`px-3.5 py-2 rounded-lg transition-all text-xs font-semibold flex items-center gap-2 ${
              activeTool === 'brush'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/10'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Paint Brush (Double click for Brush Library)"
          >
            <Edit3 className="w-4 h-4" />
            <span className="hidden sm:inline">Brush</span>
          </button>

          {/* Smudge */}
          <button
            id="tool-smudge-trigger"
            onClick={() => {
              onSelectTool('smudge');
              onToggleMenu(null);
            }}
            className={`px-3.5 py-2 rounded-lg transition-all text-xs font-semibold flex items-center gap-2 ${
              activeTool === 'smudge'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/10'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Smudge Brush"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">Smudge</span>
          </button>

          {/* Eraser */}
          <button
            id="tool-eraser-trigger"
            onClick={() => {
              onSelectTool('eraser');
              onToggleMenu(null);
            }}
            className={`px-3.5 py-2 rounded-lg transition-all text-xs font-semibold flex items-center gap-2 ${
              activeTool === 'eraser'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/10'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Eraser Tool"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Eraser</span>
          </button>
        </div>

        {/* Separator */}
        <div className="h-6 w-px bg-zinc-800" />

        {/* Layers Drawer Trigger */}
        <button
          id="menu-layers-trigger"
          onClick={() => onToggleMenu(activeMenu === 'layers' ? null : 'layers')}
          className={`p-2.5 rounded-xl transition-all border ${
            activeMenu === 'layers' 
              ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' 
              : 'bg-zinc-900/60 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
          title="Layers Menu"
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Active Color picker trigger — also draggable onto the canvas for Color Drop (flood fill) */}
        <button
          id="menu-color-trigger"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/x-procreate-color', activeColor);
            e.dataTransfer.effectAllowed = 'copy';
          }}
          onClick={() => onToggleMenu(activeMenu === 'color' ? null : 'color')}
          className={`p-1 rounded-full border-2 transition-all hover:scale-105 active:scale-95 cursor-grab active:cursor-grabbing ${
            activeMenu === 'color' ? 'border-orange-500 scale-105' : 'border-zinc-700'
          }`}
          title="Color Wheel disk — arrastra al lienzo para rellenar (Color Drop)"
        >
          <div
            id="topbar-color-dot"
            className="w-7 h-7 rounded-full shadow-inner"
            style={{ backgroundColor: activeColor }}
          />
        </button>
      </div>
    </div>
  );
}

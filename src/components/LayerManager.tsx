import React, { useState } from 'react';
import { Layer } from '../types';
import { Plus, Trash, Eye, EyeOff, Lock, Unlock, Copy, ArrowDown, RefreshCw, Edit2, Sliders, Grid2x2 } from 'lucide-react';

interface LayerManagerProps {
  layers: Layer[];
  activeLayerId: string;
  onSelectLayer: (id: string) => void;
  onCreateLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onUpdateLayer: (id: string, updates: Partial<Layer>) => void;
  onMergeDown: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onClearLayer: (id: string) => void;
  onReorderLayers: (fromIdx: number, toIdx: number) => void;
}

const BLEND_MODES: { label: string; value: GlobalCompositeOperation; shortcut: string }[] = [
  { label: 'Normal', value: 'source-over', shortcut: 'N' },
  { label: 'Multiply', value: 'multiply', shortcut: 'M' },
  { label: 'Screen', value: 'screen', shortcut: 'S' },
  { label: 'Overlay', value: 'overlay', shortcut: 'O' },
  { label: 'Color Burn', value: 'color-burn', shortcut: 'Cb' },
  { label: 'Color Dodge', value: 'color-dodge', shortcut: 'Cd' },
  { label: 'Lighten', value: 'lighten', shortcut: 'L' },
  { label: 'Darken', value: 'darken', shortcut: 'D' },
  { label: 'Difference', value: 'difference', shortcut: 'Df' },
  { label: 'Exclusion', value: 'exclusion', shortcut: 'E' }
];

export default function LayerManager({
  layers,
  activeLayerId,
  onSelectLayer,
  onCreateLayer,
  onDeleteLayer,
  onUpdateLayer,
  onMergeDown,
  onDuplicateLayer,
  onClearLayer,
  onReorderLayers
}: LayerManagerProps) {
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');
  const [showBlendDropdownId, setShowBlendDropdownId] = useState<string | null>(null);

  const activeLayer = layers.find(l => l.id === activeLayerId);

  const handleStartRename = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setTempName(layer.name);
  };

  const handleSaveRename = (id: string) => {
    if (tempName.trim()) {
      onUpdateLayer(id, { name: tempName.trim() });
    }
    setEditingLayerId(null);
  };

  return (
    <div id="layer-manager" className="w-[300px] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col h-[480px] overflow-hidden text-zinc-100 font-sans z-50 select-none">
      {/* Header */}
      <div className="px-4 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wider text-zinc-200">LAYERS</h3>
        <button
          id="new-layer-btn"
          onClick={onCreateLayer}
          className="p-1.5 bg-zinc-800 hover:bg-orange-500/10 border border-zinc-700 hover:border-orange-500/40 rounded-lg text-zinc-300 hover:text-orange-400 transition-all flex items-center gap-1.5 text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Layer
        </button>
      </div>

      {/* Layers List (Rendered from top layer to bottom layer, reverse order) */}
      <div id="layers-list-container" className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 min-h-0">
        {[...layers].reverse().map((layer, reverseIdx) => {
          const actualIdx = layers.length - 1 - reverseIdx;
          const isActive = layer.id === activeLayerId;
          const blendObj = BLEND_MODES.find(b => b.value === layer.blendMode) || BLEND_MODES[0];

          return (
            <div
              key={layer.id}
              id={`layer-row-${layer.id}`}
              className={`group flex flex-col rounded-xl border p-2.5 gap-2 transition-all ${
                isActive 
                  ? 'bg-zinc-850 border-orange-500/40 shadow-md shadow-orange-950/5 ring-1 ring-orange-500/20' 
                  : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-800/40 hover:border-zinc-700/60'
              }`}
              onClick={() => {
                if (!isActive) onSelectLayer(layer.id);
              }}
            >
              {/* Main row info */}
              <div className="flex items-center gap-3">
                {/* Thumbnail */}
                <div className="w-12 h-10 rounded bg-zinc-950 border border-zinc-800 relative flex-shrink-0 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,#121212_25%,transparent_25%),linear-gradient(-45deg,#121212_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#121212_75%),linear-gradient(-45deg,transparent_75%,#121212_75%)] bg-[size:8px_8px] bg-[#1a1a1a]" />
                  {layer.thumbnail ? (
                    <img
                      src={layer.thumbnail}
                      alt=""
                      className="absolute inset-0 object-contain w-full h-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-[9px] text-zinc-700 font-mono">Empty</span>
                  )}
                </div>

                {/* Layer Name / Edit */}
                <div className="flex-1 min-w-0">
                  {editingLayerId === layer.id ? (
                    <input
                      id={`rename-input-${layer.id}`}
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onBlur={() => handleSaveRename(layer.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(layer.id);
                        if (e.key === 'Escape') setEditingLayerId(null);
                      }}
                      autoFocus
                      className="bg-zinc-950 border border-orange-500/50 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none w-full font-medium"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                        {layer.name}
                      </span>
                      <button
                        id={`start-rename-btn-${layer.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartRename(layer);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-zinc-500 hover:text-white transition-opacity"
                        title="Rename Layer"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Active Blend mode indicator */}
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      id={`blend-mode-btn-${layer.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowBlendDropdownId(showBlendDropdownId === layer.id ? null : layer.id);
                      }}
                      className="px-1.5 py-0.5 bg-zinc-950/80 hover:bg-zinc-950 rounded border border-zinc-800 text-[9px] font-mono font-bold text-orange-400 hover:text-orange-300 flex items-center gap-1"
                      title="Click to change blend mode"
                    >
                      <span>{blendObj.label}</span>
                      <span className="opacity-60 bg-zinc-800 px-1 rounded-sm">{blendObj.shortcut}</span>
                    </button>
                  </div>
                </div>

                {/* Layer Controls (Visibility, Lock, Alpha Lock) */}
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    id={`alpha-lock-toggle-${layer.id}`}
                    onClick={() => onUpdateLayer(layer.id, { alphaLocked: !layer.alphaLocked })}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layer.alphaLocked ? 'text-orange-400 hover:text-orange-300 bg-orange-500/10' : 'text-zinc-600 hover:text-zinc-300'
                    }`}
                    title={layer.alphaLocked ? 'Alpha Lock activado (pintar solo dentro de lo ya pintado)' : 'Activar Alpha Lock'}
                  >
                    <Grid2x2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    id={`lock-toggle-${layer.id}`}
                    onClick={() => onUpdateLayer(layer.id, { locked: !layer.locked })}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layer.locked ? 'text-orange-400 hover:text-orange-300' : 'text-zinc-600 hover:text-zinc-300'
                    }`}
                    title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                  >
                    {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    id={`visibility-toggle-${layer.id}`}
                    onClick={() => onUpdateLayer(layer.id, { visible: !layer.visible })}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layer.visible ? 'text-zinc-300 hover:text-zinc-100' : 'text-zinc-600 hover:text-zinc-400'
                    }`}
                    title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                  >
                    {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Blend dropdown drawer if active */}
              {showBlendDropdownId === layer.id && (
                <div className="bg-zinc-950 p-2 rounded-lg border border-zinc-800 grid grid-cols-2 gap-1" onClick={(e) => e.stopPropagation()}>
                  {BLEND_MODES.map((b) => (
                    <button
                      key={b.value}
                      id={`blend-option-${b.value}-${layer.id}`}
                      onClick={() => {
                        onUpdateLayer(layer.id, { blendMode: b.value });
                        setShowBlendDropdownId(null);
                      }}
                      className={`text-[10px] py-1 px-1.5 rounded text-left flex items-center justify-between border ${
                        layer.blendMode === b.value
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400 font-bold'
                          : 'bg-zinc-900/50 border-transparent text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span>{b.label}</span>
                      <span className="opacity-50 text-[9px] font-mono bg-zinc-950 px-1 rounded">{b.shortcut}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Actions strip on selection */}
              {isActive && (
                <div className="flex items-center justify-between bg-zinc-950/50 rounded-lg p-1 mt-1 border border-zinc-800/40 text-[10px]" onClick={(e) => e.stopPropagation()}>
                  {/* Opacity slider */}
                  <div className="flex items-center gap-1.5 flex-1 px-2">
                    <Sliders className="w-3 h-3 text-zinc-500" />
                    <input
                      id={`layer-opacity-slider-${layer.id}`}
                      type="range"
                      min="0"
                      max="100"
                      value={Math.round(layer.opacity * 100)}
                      onChange={(e) => onUpdateLayer(layer.id, { opacity: parseInt(e.target.value) / 100 })}
                      disabled={layer.locked}
                      className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-orange-500"
                    />
                    <span className="font-mono text-zinc-400 text-[9px] w-6 text-right">
                      {Math.round(layer.opacity * 100)}%
                    </span>
                  </div>

                  {/* Operation Buttons */}
                  <div className="flex items-center gap-0.5 pr-1 border-l border-zinc-800/80 pl-1.5">
                    {/* Move Up */}
                    <button
                      id={`layer-up-${layer.id}`}
                      disabled={actualIdx === layers.length - 1}
                      onClick={() => onReorderLayers(actualIdx, actualIdx + 1)}
                      className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded disabled:opacity-30"
                      title="Move Up"
                    >
                      ▲
                    </button>
                    {/* Move Down */}
                    <button
                      id={`layer-down-${layer.id}`}
                      disabled={actualIdx === 0}
                      onClick={() => onReorderLayers(actualIdx, actualIdx - 1)}
                      className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded disabled:opacity-30"
                      title="Move Down"
                    >
                      ▼
                    </button>
                    {/* Duplicate */}
                    <button
                      id={`layer-duplicate-${layer.id}`}
                      onClick={() => onDuplicateLayer(layer.id)}
                      className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded"
                      title="Duplicate Layer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {/* Merge Down */}
                    <button
                      id={`layer-merge-down-${layer.id}`}
                      disabled={actualIdx === 0}
                      onClick={() => onMergeDown(layer.id)}
                      className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded disabled:opacity-30"
                      title="Merge Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {/* Clear */}
                    <button
                      id={`layer-clear-${layer.id}`}
                      onClick={() => onClearLayer(layer.id)}
                      className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded"
                      title="Clear Content"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    {/* Delete */}
                    <button
                      id={`layer-delete-${layer.id}`}
                      disabled={layers.length <= 1}
                      onClick={() => onDeleteLayer(layer.id)}
                      className="p-1 text-zinc-500 hover:text-red-400 hover:bg-red-950/20 rounded disabled:opacity-30"
                      title="Delete Layer"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

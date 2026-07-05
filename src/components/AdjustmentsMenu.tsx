import React, { useState } from 'react';
import { Sliders, Check, Eye, RefreshCw, Sparkles } from 'lucide-react';

interface AdjustmentsMenuProps {
  onApplyFilter: (filterStr: string) => void;
  onClearActiveLayer: () => void;
}

export default function AdjustmentsMenu({ onApplyFilter, onClearActiveLayer }: AdjustmentsMenuProps) {
  const [blurVal, setBlurVal] = useState(0);
  const [brightnessVal, setBrightnessVal] = useState(100);
  const [contrastVal, setContrastVal] = useState(100);
  const [saturateVal, setSaturateVal] = useState(100);
  const [hueRotateVal, setHueRotateVal] = useState(0);

  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);

  const handleApply = () => {
    let filterString = '';
    if (activeFilterId === 'blur') filterString = `blur(${blurVal}px)`;
    else if (activeFilterId === 'hsb') {
      filterString = `brightness(${brightnessVal}%) contrast(${contrastVal}%) saturate(${saturateVal}%) hue-rotate(${hueRotateVal}deg)`;
    } else if (activeFilterId === 'invert') filterString = 'invert(100%)';
    else if (activeFilterId === 'grayscale') filterString = 'grayscale(100%)';
    else if (activeFilterId === 'sepia') filterString = 'sepia(100%)';

    if (filterString) {
      onApplyFilter(filterString);
    }
    // Reset selection
    setActiveFilterId(null);
  };

  return (
    <div id="adjustments-menu" className="w-[300px] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100 font-sans z-50 select-none">
      <div className="px-4 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wider text-zinc-200">ADJUSTMENTS</h3>
        {activeFilterId && (
          <button
            id="apply-filter-btn"
            onClick={handleApply}
            className="flex items-center gap-1 bg-orange-500 hover:bg-orange-600 px-2 py-1 rounded text-xs font-semibold text-white transition-colors"
          >
            <Check className="w-3.5 h-3.5" /> Apply
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col gap-3.5">
        {!activeFilterId ? (
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Layer Adjustments</span>

            {/* HSB */}
            <button
              id="filter-hsb-btn"
              onClick={() => setActiveFilterId('hsb')}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <Sliders className="w-4 h-4 text-orange-400" />
              <div>
                <span className="text-xs font-semibold block">Hue, Sat, Brightness</span>
                <span className="text-[9px] text-zinc-500">Fine tune color, contrast & lights</span>
              </div>
            </button>

            {/* Blur */}
            <button
              id="filter-blur-btn"
              onClick={() => setActiveFilterId('blur')}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <div>
                <span className="text-xs font-semibold block">Gaussian Blur</span>
                <span className="text-[9px] text-zinc-500">Smoothen or diffuse the active layer</span>
              </div>
            </button>

            {/* Invert */}
            <button
              id="filter-invert-btn"
              onClick={() => {
                onApplyFilter('invert(100%)');
              }}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <RefreshCw className="w-4 h-4 text-purple-400" />
              <div>
                <span className="text-xs font-semibold block">Invert Colors</span>
                <span className="text-[9px] text-zinc-500">Instantly invert all layer colors</span>
              </div>
            </button>

            {/* Grayscale */}
            <button
              id="filter-grayscale-btn"
              onClick={() => {
                onApplyFilter('grayscale(100%)');
              }}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <Eye className="w-4 h-4 text-zinc-400" />
              <div>
                <span className="text-xs font-semibold block">Grayscale</span>
                <span className="text-[9px] text-zinc-500">Remove all color saturation</span>
              </div>
            </button>

            {/* Sepia */}
            <button
              id="filter-sepia-btn"
              onClick={() => {
                onApplyFilter('sepia(100%)');
              }}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <Sliders className="w-4 h-4 text-amber-500" />
              <div>
                <span className="text-xs font-semibold block">Sepia</span>
                <span className="text-[9px] text-zinc-500">Vintage warm brown tones</span>
              </div>
            </button>
          </div>
        ) : (
          /* Active Filter Sliders */
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
              <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                {activeFilterId === 'blur' ? 'Gaussian Blur' : 'HSB Adjustments'}
              </span>
              <button
                id="cancel-filter-btn"
                onClick={() => setActiveFilterId(null)}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
            </div>

            {activeFilterId === 'blur' && (
              <div className="flex flex-col gap-2">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Blur Radius</span>
                  <span className="font-mono text-cyan-400">{blurVal}px</span>
                </div>
                <input
                  id="blur-filter-slider"
                  type="range"
                  min="0"
                  max="20"
                  value={blurVal}
                  onChange={(e) => setBlurVal(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>
            )}

            {activeFilterId === 'hsb' && (
              <div className="flex flex-col gap-3">
                {/* Brightness */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-zinc-300">
                    <span>Brightness</span>
                    <span className="font-mono text-orange-400">{brightnessVal}%</span>
                  </div>
                  <input
                    id="brightness-filter-slider"
                    type="range"
                    min="20"
                    max="200"
                    value={brightnessVal}
                    onChange={(e) => setBrightnessVal(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                {/* Contrast */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-zinc-300">
                    <span>Contrast</span>
                    <span className="font-mono text-orange-400">{contrastVal}%</span>
                  </div>
                  <input
                    id="contrast-filter-slider"
                    type="range"
                    min="20"
                    max="200"
                    value={contrastVal}
                    onChange={(e) => setContrastVal(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                {/* Saturation */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-zinc-300">
                    <span>Saturation</span>
                    <span className="font-mono text-orange-400">{saturateVal}%</span>
                  </div>
                  <input
                    id="saturation-filter-slider"
                    type="range"
                    min="0"
                    max="200"
                    value={saturateVal}
                    onChange={(e) => setSaturateVal(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                {/* Hue Rotate */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-zinc-300">
                    <span>Hue Shift</span>
                    <span className="font-mono text-orange-400">{hueRotateVal}°</span>
                  </div>
                  <input
                    id="hue-filter-slider"
                    type="range"
                    min="0"
                    max="360"
                    value={hueRotateVal}
                    onChange={(e) => setHueRotateVal(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

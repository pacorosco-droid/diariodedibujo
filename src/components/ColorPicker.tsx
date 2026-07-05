import React, { useState, useEffect, useRef } from 'react';
import { ColorPalette } from '../types';
import { DEFAULT_PALETTES } from '../data';
import { Palette, Grid, Disc, Sliders, Plus, Trash, Check } from 'lucide-react';

interface ColorPickerProps {
  color: string; // Hex color
  onChange: (hex: string) => void;
  palettes: ColorPalette[];
  onUpdatePalettes: (newPalettes: ColorPalette[]) => void;
}

// Helper: Hex to HSV
function hexToHsv(hex: string): { h: number; s: number; v: number } {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;

  let max = Math.max(r, g, b);
  let min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let v = max;

  let d = max - min;
  s = max === 0 ? 0 : d / max;

  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
}

// Helper: HSV to Hex
function hsvToHex(h: number, s: number, v: number): string {
  h /= 360;
  s /= 100;
  v /= 100;

  let r = 0, g = 0, b = 0;
  let i = Math.floor(h * 6);
  let f = h * 6 - i;
  let p = v * (1 - s);
  let q = v * (1 - f * s);
  let t = v * (1 - (1 - f) * s);

  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }

  const toHex = (n: number) => {
    let hex = Math.round(n * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export default function ColorPicker({ color, onChange, palettes, onUpdatePalettes }: ColorPickerProps) {
  const [activeTab, setActiveTab] = useState<'disk' | 'classic' | 'palettes'>('disk');
  const [hsv, setHsv] = useState({ h: 0, s: 100, v: 100 });
  const [activePaletteId, setActivePaletteId] = useState<string>(palettes[0]?.id || 'pal-procreate');

  const diskCanvasRef = useRef<HTMLCanvasElement>(null);
  const classicSquareRef = useRef<HTMLDivElement>(null);

  // Synchronize when outer color changes
  useEffect(() => {
    const parsed = hexToHsv(color);
    // Avoid resetting Hue if saturation is zero, which is important for maintaining hue selection when choosing gray
    if (parsed.s > 0 || parsed.v > 0) {
      setHsv(parsed);
    } else {
      setHsv(prev => ({ ...parsed, h: prev.h }));
    }
  }, [color]);

  const updateColor = (newHsv: { h: number; s: number; v: number }) => {
    setHsv(newHsv);
    const hex = hsvToHex(newHsv.h, newHsv.s, newHsv.v);
    onChange(hex);
  };

  // Draw Disk Picker
  useEffect(() => {
    if (activeTab !== 'disk' || !diskCanvasRef.current) return;
    const canvas = diskCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const outerRadius = width / 2 - 10;
    const innerRadius = outerRadius - 20;

    ctx.clearRect(0, 0, width, height);

    // Draw Hue Ring
    for (let angle = 0; angle < 360; angle += 1) {
      const startAngle = (angle - 0.5) * Math.PI / 180;
      const endAngle = (angle + 1.5) * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(centerX, centerY, (outerRadius + innerRadius) / 2, startAngle, endAngle, false);
      ctx.lineWidth = outerRadius - innerRadius;
      ctx.strokeStyle = `hsl(${angle}, 100%, 50%)`;
      ctx.stroke();
    }

    // Draw Saturation/Value inner triangle or circle
    // To keep it simple and ultra high-performance, we'll draw a Saturation & Value square inside,
    // or a circular canvas gradient. Let's draw a nice 2D canvas content in the center square.
    const size = innerRadius * Math.SQRT1_2;
    const x = centerX - size / 2;
    const y = centerY - size / 2;

    // Draw Saturation (horizontal, white to color) and Value (vertical, transparent to black)
    const baseColor = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fillStyle = baseColor;
    ctx.fillRect(x, y, size, size);

    // Saturation gradient (white overlay from left to right)
    const satGrad = ctx.createLinearGradient(x, y, x + size, y);
    satGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    satGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = satGrad;
    ctx.fillRect(x, y, size, size);

    // Value gradient (black overlay from bottom to top)
    const valGrad = ctx.createLinearGradient(x, y + size, x, y);
    valGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    valGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = valGrad;
    ctx.fillRect(x, y, size, size);

    // Draw selector rings
    // 1. Hue selection dot
    const hAngle = hsv.h * Math.PI / 180;
    const hueMarkerRadius = (outerRadius + innerRadius) / 2;
    const hx = centerX + Math.cos(hAngle) * hueMarkerRadius;
    const hy = centerY + Math.sin(hAngle) * hueMarkerRadius;

    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, 2 * Math.PI);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fill();

    // 2. Sat/Value selection dot
    const sx = x + (hsv.s / 100) * size;
    const sy = y + (1 - hsv.v / 100) * size;

    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, 2 * Math.PI);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = hsvToHex(hsv.h, hsv.s, hsv.v);
    ctx.fill();

  }, [activeTab, hsv]);

  // Handle Disk mouse events
  const handleDiskInteraction = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!diskCanvasRef.current) return;
    const rect = diskCanvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const dx = x - centerX;
    const dy = y - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const outerRadius = rect.width / 2 - 10;
    const innerRadius = outerRadius - 20;
    const size = innerRadius * Math.SQRT1_2;

    // Check if interaction is in the hue ring
    if (dist >= innerRadius - 5 && dist <= outerRadius + 5) {
      let angle = Math.atan2(dy, dx) * 180 / Math.PI;
      if (angle < 0) angle += 360;
      updateColor({ ...hsv, h: Math.round(angle) });
    } else {
      // Check if interaction is in the Saturation/Value square
      const sqX = centerX - size / 2;
      const sqY = centerY - size / 2;

      let s = ((x - sqX) / size) * 100;
      let v = (1 - (y - sqY) / size) * 100;

      s = Math.max(0, Math.min(100, s));
      v = Math.max(0, Math.min(100, v));

      updateColor({ ...hsv, s: Math.round(s), v: Math.round(v) });
    }
  };

  const handleClassicSquareInteraction = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!classicSquareRef.current) return;
    const rect = classicSquareRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    let s = ((clientX - rect.left) / rect.width) * 100;
    let v = (1 - (clientY - rect.top) / rect.height) * 100;

    s = Math.max(0, Math.min(100, s));
    v = Math.max(0, Math.min(100, v));

    updateColor({ ...hsv, s: Math.round(s), v: Math.round(v) });
  };

  // Add current color to active palette
  const handleAddToPalette = () => {
    const updated = palettes.map(p => {
      if (p.id === activePaletteId) {
        // Limit to 30 colors per palette
        const colors = [...p.colors];
        if (colors.includes(color)) return p;
        if (colors.length >= 30) {
          colors.pop();
        }
        return { ...p, colors: [color, ...colors] };
      }
      return p;
    });
    onUpdatePalettes(updated);
  };

  // Delete color from palette
  const handleDeleteFromPalette = (colToDelete: string) => {
    const updated = palettes.map(p => {
      if (p.id === activePaletteId) {
        return { ...p, colors: p.colors.filter(c => c !== colToDelete) };
      }
      return p;
    });
    onUpdatePalettes(updated);
  };

  // Create new palette
  const handleCreatePalette = () => {
    const newPalette: ColorPalette = {
      id: `pal-${Date.now()}`,
      name: `Palette ${palettes.length + 1}`,
      colors: [color]
    };
    onUpdatePalettes([...palettes, newPalette]);
    setActivePaletteId(newPalette.id);
  };

  // Delete entire palette
  const handleDeletePalette = (id: string) => {
    if (palettes.length <= 1) return;
    const remaining = palettes.filter(p => p.id !== id);
    onUpdatePalettes(remaining);
    setActivePaletteId(remaining[0].id);
  };

  const activePalette = palettes.find(p => p.id === activePaletteId) || palettes[0];

  return (
    <div id="color-picker" className="w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100 font-sans z-50 select-none">
      {/* Active Color Preview & Hex Display */}
      <div className="p-4 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            id="color-preview"
            className="w-10 h-10 rounded-full border border-zinc-700 shadow-inner"
            style={{ backgroundColor: color }}
          />
          <div>
            <div className="text-xs text-zinc-400 font-mono tracking-wider">HEX CODE</div>
            <input 
              id="hex-input"
              type="text" 
              value={color}
              onChange={(e) => {
                const val = e.target.value;
                if (/^#[0-9A-F]{6}$/i.test(val)) {
                  onChange(val.toUpperCase());
                }
              }}
              className="bg-transparent text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-zinc-700 rounded px-1 w-20 font-mono uppercase"
            />
          </div>
        </div>
        <div className="text-xs text-zinc-500 font-mono">
          HSV: {hsv.h}°, {hsv.s}%, {hsv.v}%
        </div>
      </div>

      {/* Tabs */}
      <div id="color-picker-tabs" className="flex border-b border-zinc-800 bg-zinc-950">
        <button
          id="tab-disk"
          onClick={() => setActiveTab('disk')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-xs font-semibold tracking-wider transition-colors border-b-2 ${
            activeTab === 'disk' ? 'border-orange-500 text-white bg-zinc-900/50' : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <Disc className="w-4 h-4" />
          DISK
        </button>
        <button
          id="tab-classic"
          onClick={() => setActiveTab('classic')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-xs font-semibold tracking-wider transition-colors border-b-2 ${
            activeTab === 'classic' ? 'border-orange-500 text-white bg-zinc-900/50' : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          CLASSIC
        </button>
        <button
          id="tab-palettes"
          onClick={() => setActiveTab('palettes')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-xs font-semibold tracking-wider transition-colors border-b-2 ${
            activeTab === 'palettes' ? 'border-orange-500 text-white bg-zinc-900/50' : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <Palette className="w-4 h-4" />
          SWATCHES
        </button>
      </div>

      {/* Selector Area */}
      <div className="p-5 flex flex-col items-center justify-center min-h-[220px]">
        {activeTab === 'disk' && (
          <div className="relative cursor-crosshair">
            <canvas
              id="disk-canvas"
              ref={diskCanvasRef}
              width={200}
              height={200}
              onMouseDown={(e) => {
                handleDiskInteraction(e);
                const handleMouseMove = (me: MouseEvent) => {
                  handleDiskInteraction(me as any);
                };
                const handleMouseUp = () => {
                  window.removeEventListener('mousemove', handleMouseMove);
                  window.removeEventListener('mouseup', handleMouseUp);
                };
                window.addEventListener('mousemove', handleMouseMove);
                window.addEventListener('mouseup', handleMouseUp);
              }}
              onTouchStart={(e) => {
                handleDiskInteraction(e);
                const handleTouchMove = (te: TouchEvent) => {
                  handleDiskInteraction(te as any);
                };
                const handleTouchEnd = () => {
                  window.removeEventListener('touchmove', handleTouchMove);
                  window.removeEventListener('touchend', handleTouchEnd);
                };
                window.addEventListener('touchmove', handleTouchMove);
                window.addEventListener('touchend', handleTouchEnd);
              }}
              className="rounded-full shadow-lg"
            />
          </div>
        )}

        {activeTab === 'classic' && (
          <div className="w-full flex flex-col gap-4">
            {/* HSB Sat/Value Square */}
            <div
              id="classic-square"
              ref={classicSquareRef}
              onMouseDown={(e) => {
                handleClassicSquareInteraction(e);
                const handleMouseMove = (me: MouseEvent) => {
                  handleClassicSquareInteraction(me as any);
                };
                const handleMouseUp = () => {
                  window.removeEventListener('mousemove', handleMouseMove);
                  window.removeEventListener('mouseup', handleMouseUp);
                };
                window.addEventListener('mousemove', handleMouseMove);
                window.addEventListener('mouseup', handleMouseUp);
              }}
              onTouchStart={(e) => {
                handleClassicSquareInteraction(e);
                const handleTouchMove = (te: TouchEvent) => {
                  handleClassicSquareInteraction(te as any);
                };
                const handleTouchEnd = () => {
                  window.removeEventListener('touchmove', handleTouchMove);
                  window.removeEventListener('touchend', handleTouchEnd);
                };
                window.addEventListener('touchmove', handleTouchMove);
                window.addEventListener('touchend', handleTouchEnd);
              }}
              className="relative w-full h-36 rounded-lg overflow-hidden cursor-crosshair border border-zinc-700"
              style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
              {/* Marker */}
              <div
                id="classic-marker"
                className="absolute w-3 h-3 border-2 border-white rounded-full -translate-x-1/5 -translate-y-1/5 pointer-events-none"
                style={{
                  left: `${hsv.s}%`,
                  bottom: `${hsv.v}%`,
                  transform: 'translate(-50%, 50%)'
                }}
              />
            </div>

            {/* Sliders */}
            <div className="flex flex-col gap-3">
              {/* Hue Slider */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-zinc-400 font-mono w-4">H</span>
                <input
                  id="hue-slider"
                  type="range"
                  min="0"
                  max="359"
                  value={hsv.h}
                  onChange={(e) => updateColor({ ...hsv, h: parseInt(e.target.value) })}
                  className="flex-1 h-3 rounded-lg appearance-none cursor-pointer border border-zinc-700"
                  style={{
                    background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'
                  }}
                />
                <span className="text-xs text-zinc-300 font-mono w-8 text-right">{hsv.h}°</span>
              </div>

              {/* Saturation Slider */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-zinc-400 font-mono w-4">S</span>
                <input
                  id="sat-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={hsv.s}
                  onChange={(e) => updateColor({ ...hsv, s: parseInt(e.target.value) })}
                  className="flex-1 h-3 rounded-lg appearance-none cursor-pointer border border-zinc-700"
                  style={{
                    background: `linear-gradient(to right, ${hsvToHex(hsv.h, 0, hsv.v)}, ${hsvToHex(hsv.h, 100, hsv.v)})`
                  }}
                />
                <span className="text-xs text-zinc-300 font-mono w-8 text-right">{hsv.s}%</span>
              </div>

              {/* Value (Brightness) Slider */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-zinc-400 font-mono w-4">V</span>
                <input
                  id="val-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={hsv.v}
                  onChange={(e) => updateColor({ ...hsv, v: parseInt(e.target.value) })}
                  className="flex-1 h-3 rounded-lg appearance-none cursor-pointer border border-zinc-700"
                  style={{
                    background: `linear-gradient(to right, ${hsvToHex(hsv.h, hsv.s, 0)}, ${hsvToHex(hsv.h, hsv.s, 100)})`
                  }}
                />
                <span className="text-xs text-zinc-300 font-mono w-8 text-right">{hsv.v}%</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'palettes' && (
          <div className="w-full flex flex-col gap-4">
            {/* Palette Select & Actions */}
            <div className="flex items-center justify-between gap-2">
              <select
                id="palette-select"
                value={activePaletteId}
                onChange={(e) => setActivePaletteId(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none focus:ring-1 focus:ring-orange-500 flex-1"
              >
                {palettes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                id="add-palette-btn"
                onClick={handleCreatePalette}
                title="Create New Palette"
                className="p-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
              {palettes.length > 1 && (
                <button
                  id="delete-palette-btn"
                  onClick={() => handleDeletePalette(activePaletteId)}
                  title="Delete Active Palette"
                  className="p-1.5 bg-red-950/30 hover:bg-red-900/50 border border-red-900/50 rounded-lg text-red-400 hover:text-red-200 transition-colors"
                >
                  <Trash className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Current Swatches Grid */}
            <div id="swatches-container" className="flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
                  {activePalette.name} ({activePalette.colors.length}/30)
                </span>
                <button
                  id="save-color-btn"
                  onClick={handleAddToPalette}
                  className="text-[10px] text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1 bg-orange-950/20 hover:bg-orange-950/40 border border-orange-900/40 px-2 py-1 rounded"
                >
                  <Plus className="w-3 h-3" /> Add Current
                </button>
              </div>

              <div id="swatches-grid" className="grid grid-cols-6 gap-2 bg-zinc-950 p-3 rounded-lg border border-zinc-800 min-h-[110px] content-start">
                {activePalette.colors.map((c, idx) => {
                  const isCurrent = c.toUpperCase() === color.toUpperCase();
                  return (
                    <div
                      key={`${c}-${idx}`}
                      onClick={() => onChange(c)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        handleDeleteFromPalette(c);
                      }}
                      title="Left click to select, Right click to remove"
                      className="group relative aspect-square rounded-md cursor-pointer border border-zinc-800/80 hover:scale-105 active:scale-95 transition-all shadow-sm"
                      style={{ backgroundColor: c }}
                    >
                      {isCurrent && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-md">
                          <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />
                        </div>
                      )}
                    </div>
                  );
                })}
                {activePalette.colors.length === 0 && (
                  <div className="col-span-6 flex flex-col items-center justify-center py-6 text-xs text-zinc-600">
                    <Grid className="w-8 h-8 mb-1.5 stroke-[1.5]" />
                    Empty palette
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Predefined Small Bar / Footer Swatches */}
      <div id="quick-palette-footer" className="bg-zinc-950 p-3 border-t border-zinc-800 grid grid-cols-10 gap-1">
        {activePalette.colors.slice(0, 10).map((c, idx) => (
          <div
            key={`quick-${c}-${idx}`}
            onClick={() => onChange(c)}
            className="aspect-square rounded-sm cursor-pointer border border-zinc-800 hover:scale-110 active:scale-90 transition-all"
            style={{ backgroundColor: c }}
            title={c}
          />
        ))}
        {Array.from({ length: Math.max(0, 10 - activePalette.colors.length) }).map((_, i) => (
          <div
            key={`quick-empty-${i}`}
            className="aspect-square rounded-sm border border-zinc-800/40 bg-zinc-900/30"
          />
        ))}
      </div>
    </div>
  );
}

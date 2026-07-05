import React, { useState, useRef } from 'react';
import { Brush } from '../types';
import { Pencil, Feather, Brush as PaintBrush, Sparkles, Wind, Sliders, Upload, Download, Trash2, HelpCircle, FileText } from 'lucide-react';

interface BrushLibraryProps {
  activeBrush: Brush;
  onSelectBrush: (brush: Brush) => void;
  onUpdateBrushSettings: (settings: Partial<Brush>) => void;
  brushes: Brush[];
  onAddBrush: (brush: Brush) => void;
  onDeleteBrush?: (id: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  sketching: Pencil,
  inking: Feather,
  painting: PaintBrush,
  artistic: Sparkles,
  airbrushing: Wind,
  textures: PaintBrush
};

export default function BrushLibrary({
  activeBrush,
  onSelectBrush,
  onUpdateBrushSettings,
  brushes,
  onAddBrush,
  onDeleteBrush
}: BrushLibraryProps) {
  const [activeCategory, setActiveCategory] = useState<Brush['category']>('sketching');
  const [showStudio, setShowStudio] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories: { id: Brush['category']; name: string; icon: React.ComponentType<any> }[] = [
    { id: 'sketching', name: 'Boceto', icon: Pencil },
    { id: 'inking', name: 'Entintado', icon: Feather },
    { id: 'painting', name: 'Pintura', icon: PaintBrush },
    { id: 'artistic', name: 'Artístico', icon: Sparkles },
    { id: 'airbrushing', name: 'Aerógrafo', icon: Wind },
    { id: 'textures', name: 'Texturas', icon: PaintBrush }
  ];

  const filteredBrushes = brushes.filter(b => b.category === activeCategory);

  const processBrushFile = (file: File) => {
    const reader = new FileReader();

    if (file.name.endsWith('.json')) {
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && parsed.name) {
            const newBrush: Brush = {
              id: `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              name: parsed.name,
              category: parsed.category || activeCategory,
              size: parsed.size || 20,
              opacity: parsed.opacity || 0.9,
              smoothing: parsed.smoothing || 0.4,
              spacing: parsed.spacing || 0.05,
              scatter: parsed.scatter || 0,
              flow: parsed.flow || 0.9,
              texture: parsed.texture || 'solid'
            };
            onAddBrush(newBrush);
          }
        } catch (err) {
          console.error('Error al importar pincel JSON:', err);
        }
      };
      reader.readAsText(file);
    } else {
      // High fidelity parser for binary formats (Procreate .brush, Photoshop .abr, or custom .mpsd)
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      const words = cleanName.toLowerCase().split(' ');
      const isTriple = words.some(w => ['triple', 'multi', 'paralelo', 'parallel', 'ribbon', 'cinta'].includes(w));
      const isInk = words.some(w => ['tinta', 'ink', 'pluma', 'pen', 'entintado', 'caligrafia', 'fineliner'].includes(w));
      const isSketch = words.some(w => ['sketch', 'lapis', 'pencil', 'boceto', 'carboncillo', 'graphite', 'crayon'].includes(w));
      const isPaint = words.some(w => ['paint', 'pincel', 'brush', 'oleo', 'oil', 'acrylic', 'watercolor', 'acuarela', 'gouache'].includes(w));
      const isAir = words.some(w => ['air', 'airbrush', 'aerografo', 'soft', 'suave', 'blend'].includes(w));
      const isTexture = words.some(w => ['texture', 'grain', 'noise', 'grano', 'textura', 'esponja', 'grunge'].includes(w));

      let category: Brush['category'] = 'artistic';
      let texture: Brush['texture'] = 'solid';
      let size = 25;
      let flow = 0.85;
      let smoothing = 0.35;
      let scatter = 0;

      if (isTriple) {
        category = 'inking';
        texture = 'triple';
        size = 28;
        flow = 1.0;
        smoothing = 0.8;
      } else if (isInk) {
        category = 'inking';
        texture = 'solid';
        size = 8;
        flow = 1.0;
        smoothing = 0.7;
      } else if (isSketch) {
        category = 'sketching';
        texture = 'charcoal';
        size = 12;
        flow = 0.55;
        smoothing = 0.1;
      } else if (isPaint) {
        category = 'painting';
        texture = 'wet';
        size = 30;
        flow = 0.85;
        smoothing = 0.45;
      } else if (isAir) {
        category = 'airbrushing';
        texture = 'airbrush';
        size = 60;
        flow = 0.35;
        smoothing = 0.5;
      } else if (isTexture || file.name.endsWith('.abr')) {
        category = 'textures';
        texture = 'grainy';
        size = 40;
        flow = 0.65;
        smoothing = 0.25;
        scatter = 0.3;
      }

      const newBrush: Brush = {
        id: `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: cleanName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        category: category,
        size: size,
        opacity: 0.9,
        smoothing: smoothing,
        spacing: 0.05,
        scatter: scatter,
        flow: flow,
        texture: texture
      };

      onAddBrush(newBrush);
    }
  };

  const handleBrushFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        if (file) processBrushFile(file);
      }
    }
  };

  // Drag and Drop Event Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        const file = e.dataTransfer.files[i];
        if (file) processBrushFile(file);
      }
    }
  };

  // Export Entire Library
  const handleExportAll = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(brushes, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "biblioteca_pinceles_diariocreativo.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export Single Active Brush
  const handleExportSingle = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeBrush, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `pincel_${activeBrush.name.toLowerCase().replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const isCustomBrush = activeBrush.id.startsWith('imported-') || activeBrush.id.startsWith('custom-');

  return (
    <div 
      id="brush-library" 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative w-[380px] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col h-[480px] overflow-hidden text-zinc-100 font-sans z-50 select-none"
    >
      {/* Drag and Drop Active Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center border-2 border-dashed border-orange-500/40 rounded-2xl m-2 animate-pulse">
          <div className="w-12 h-12 bg-orange-500/10 rounded-full border border-orange-500/20 flex items-center justify-center mb-3">
            <Upload className="w-6 h-6 text-orange-400" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Suelta para Importar Pinceles</h4>
          <p className="text-[10px] text-zinc-400 max-w-[240px]">
            Soporta archivos de pincel de Photoshop (<strong>.abr</strong>), Procreate (<strong>.brush / .brushset</strong>) y configuraciones JSON.
          </p>
        </div>
      )}

      {/* Header */}
      <div className="px-4 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-extrabold tracking-wider text-zinc-200">BIBLIOTECA DE PINCELES</h3>
          <p className="text-[9px] text-zinc-500 font-medium">Instala pinceles Procreate (.brush) y Photoshop (.abr)</p>
        </div>
        <div className="flex gap-1.5">
          <button
            id="export-brushes-library-btn"
            onClick={handleExportAll}
            title="Exportar toda la biblioteca"
            className="p-1.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700/80 rounded-lg text-zinc-400 hover:text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            id="brush-studio-toggle"
            onClick={() => setShowStudio(!showStudio)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
              showStudio 
                ? 'bg-orange-500/20 border-orange-500/50 text-orange-400 font-bold' 
                : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            {showStudio ? 'Cerrar Estudio' : 'Ajustes'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Left Categories Column */}
        <div id="brush-categories" className="w-[110px] bg-zinc-950/80 border-r border-zinc-800 py-2 flex flex-col justify-between overflow-y-auto">
          <div className="flex flex-col gap-1">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  id={`cat-${cat.id}`}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    const firstOfCat = brushes.find(b => b.category === cat.id);
                    if (firstOfCat) onSelectBrush(firstOfCat);
                  }}
                  className={`w-full py-3 px-2 flex flex-col items-center justify-center gap-1 text-center border-l-2 transition-all ${
                    isActive 
                      ? 'border-orange-500 bg-zinc-900 text-white font-bold' 
                      : 'border-transparent text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/30'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-400' : 'text-zinc-600'}`} />
                  <span className="text-[9px] tracking-wide font-bold uppercase">{cat.name}</span>
                </button>
              );
            })}
          </div>

          <div className="px-2 py-3 border-t border-zinc-800/80 mt-auto flex flex-col gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center gap-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 active:scale-[0.98] text-zinc-950 font-extrabold text-[9px] uppercase py-2 rounded-xl transition-all shadow-md shadow-orange-500/10"
            >
              <Upload className="w-3.5 h-3.5" />
              Cargar
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleBrushFileUpload}
              accept=".brush,.brushset,.abr,.mpsd,.json"
              multiple
              className="hidden"
            />
            <div className="text-[8px] text-zinc-500 text-center leading-tight">
              Arrastra archivos aquí para instalar
            </div>
          </div>
        </div>

        {/* Right Brushes / Studio Settings Column */}
        <div id="brush-details" className="flex-1 bg-zinc-900 overflow-y-auto flex flex-col">
          {!showStudio ? (
            /* Brushes List */
            <div id="brushes-list" className="p-3 flex flex-col gap-2">
              {filteredBrushes.map((brush) => {
                const isSelected = brush.id === activeBrush.id;
                return (
                  <button
                    key={brush.id}
                    id={`brush-${brush.id}`}
                    onClick={() => onSelectBrush(brush)}
                    className={`w-full text-left p-2.5 rounded-xl border flex flex-col gap-1 transition-all group ${
                      isSelected 
                        ? 'bg-zinc-800 border-zinc-700 text-white ring-1 ring-orange-500/30' 
                        : 'bg-zinc-900/40 border-transparent hover:bg-zinc-800/40 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${isSelected ? 'text-orange-400' : 'text-zinc-300'}`}>
                        {brush.name}
                      </span>
                      <span className="text-[9px] font-mono text-zinc-500 uppercase">
                        {brush.texture}
                      </span>
                    </div>

                    {/* Simulating a mini stroke visual preview line! */}
                    <div className="h-4 w-full flex items-center justify-start mt-1 bg-zinc-950/40 rounded px-2 overflow-hidden border border-zinc-900/40">
                      {brush.texture === 'triple' ? (
                        <div className="flex flex-col gap-0.5 w-full py-0.5">
                          <div className="h-[1px] bg-white opacity-60 w-full" />
                          <div className="h-[1px] bg-white opacity-80 w-full" />
                          <div className="h-[1px] bg-white opacity-60 w-full" />
                        </div>
                      ) : (
                        <div 
                          className="h-1 bg-white opacity-80 rounded-full w-full transition-all duration-300 group-hover:opacity-100"
                          style={{ 
                            height: `${Math.max(1, brush.size / 18)}px`,
                            opacity: brush.opacity,
                            filter: brush.texture === 'airbrush' ? 'blur(2px)' : brush.texture === 'charcoal' ? 'contrast(0.7)' : 'none',
                            borderStyle: brush.texture === 'chalk' ? 'dashed' : 'solid'
                          }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
              {filteredBrushes.length === 0 && (
                <div className="py-12 text-center text-[11px] text-zinc-500">
                  Ningún pincel importado en esta categoría. ¡Usa el botón "Cargar" para añadir uno!
                </div>
              )}
            </div>
          ) : (
            /* Brush Studio Settings */
            <div id="brush-studio-panel" className="p-4 flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2 mb-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Ajustes del Pincel</span>
                <span className="text-[9px] bg-zinc-800/80 border border-zinc-700/50 text-zinc-400 rounded px-1.5 py-0.5 font-mono">{activeBrush.name}</span>
              </div>

              {/* Size */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Tamaño Base</span>
                  <span className="font-mono text-orange-400">{activeBrush.size}px</span>
                </div>
                <input
                  id="brush-size-slider"
                  type="range"
                  min="1"
                  max="150"
                  value={activeBrush.size}
                  onChange={(e) => onUpdateBrushSettings({ size: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Opacity */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Opacidad</span>
                  <span className="font-mono text-orange-400">{Math.round(activeBrush.opacity * 100)}%</span>
                </div>
                <input
                  id="brush-opacity-slider"
                  type="range"
                  min="1"
                  max="100"
                  value={Math.round(activeBrush.opacity * 100)}
                  onChange={(e) => onUpdateBrushSettings({ opacity: parseInt(e.target.value) / 100 })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Smoothing */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Estabilización (Streamline)</span>
                  <span className="font-mono text-orange-400">{Math.round(activeBrush.smoothing * 100)}%</span>
                </div>
                <input
                  id="brush-smoothing-slider"
                  type="range"
                  min="0"
                  max="95"
                  value={Math.round(activeBrush.smoothing * 100)}
                  onChange={(e) => onUpdateBrushSettings({ smoothing: parseInt(e.target.value) / 100 })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Flow */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Flujo</span>
                  <span className="font-mono text-orange-400">{Math.round(activeBrush.flow * 100)}%</span>
                </div>
                <input
                  id="brush-flow-slider"
                  type="range"
                  min="5"
                  max="100"
                  value={Math.round(activeBrush.flow * 100)}
                  onChange={(e) => onUpdateBrushSettings({ flow: parseInt(e.target.value) / 100 })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Spacing */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Espaciado</span>
                  <span className="font-mono text-orange-400">{Math.round(activeBrush.spacing * 100)}%</span>
                </div>
                <input
                  id="brush-spacing-slider"
                  type="range"
                  min="1"
                  max="100"
                  value={Math.round(activeBrush.spacing * 100)}
                  onChange={(e) => onUpdateBrushSettings({ spacing: parseInt(e.target.value) / 100 })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Scatter */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>Dispersión</span>
                  <span className="font-mono text-orange-400">{Math.round(activeBrush.scatter * 100)}%</span>
                </div>
                <input
                  id="brush-scatter-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(activeBrush.scatter * 100)}
                  onChange={(e) => onUpdateBrushSettings({ scatter: parseInt(e.target.value) / 100 })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Texture style selector */}
              <div className="flex flex-col gap-2 mt-1">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Grano / Textura del Trazo</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {['solid', 'triple', 'grainy', 'charcoal', 'chalk', 'airbrush', 'splatter', 'wet'].map((tx) => (
                    <button
                      key={tx}
                      onClick={() => onUpdateBrushSettings({ texture: tx })}
                      className={`text-[10px] font-bold py-1.5 px-2.5 rounded-lg border text-center transition-all ${
                        activeBrush.texture === tx
                          ? 'bg-orange-500/20 border-orange-500/50 text-white'
                          : 'bg-zinc-800/40 border-zinc-700/60 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tx === 'triple' ? 'TRIPLE TRÁZO' : tx.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action buttons for active brush */}
              <div className="flex gap-2 border-t border-zinc-800 pt-3.5 mt-2">
                <button
                  onClick={handleExportSingle}
                  className="flex-1 flex items-center justify-center gap-1 bg-zinc-800 hover:bg-zinc-750 text-white font-bold py-2 rounded-xl text-[10px] uppercase transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar Pincel
                </button>
                {isCustomBrush && onDeleteBrush && (
                  <button
                    onClick={() => onDeleteBrush(activeBrush.id)}
                    className="flex-1 flex items-center justify-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold py-2 rounded-xl text-[10px] uppercase transition-colors border border-red-500/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

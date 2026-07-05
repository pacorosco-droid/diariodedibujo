import React, { useRef } from 'react';
import { Image, FileText, FlipHorizontal, FlipVertical, Grid, HelpCircle, Download, Check, Settings, Sparkles } from 'lucide-react';
import { DocumentSettings } from '../types';

interface ActionsMenuProps {
  onInsertImage: (file: File) => void;
  onAddText: (text: string) => void;
  onFlipHorizontal: () => void;
  onFlipVertical: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onExport: (format: 'png' | 'jpeg' | 'webp' | 'svg' | 'tiff' | 'psd' | 'pdf', colorSpace: 'RGB' | 'CMYK', dpi: number) => void;
  isRightHanded: boolean;
  onToggleHandedness: () => void;
  brushCursor: boolean;
  onToggleBrushCursor: () => void;
  documentSettings: DocumentSettings;
  onOpenDocumentSetup: () => void;
}

export default function ActionsMenu({
  onInsertImage,
  onAddText,
  onFlipHorizontal,
  onFlipVertical,
  showGrid,
  onToggleGrid,
  onExport,
  isRightHanded,
  onToggleHandedness,
  brushCursor,
  onToggleBrushCursor,
  documentSettings,
  onOpenDocumentSetup
}: ActionsMenuProps) {
  const [activeTab, setActiveTab] = React.useState<'add' | 'canvas' | 'share' | 'prefs'>('add');
  const [textInput, setTextInput] = React.useState('');
  const [exportColorSpace, setExportColorSpace] = React.useState<'RGB' | 'CMYK'>(documentSettings.colorSpace);
  const [exportDpi, setExportDpi] = React.useState<72 | 300>(documentSettings.dpi === 72 ? 72 : 300);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onInsertImage(e.target.files[0]);
    }
  };

  return (
    <div id="actions-menu" className="w-[320px] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100 font-sans z-50 select-none">
      {/* Tabs */}
      <div id="actions-tabs" className="flex border-b border-zinc-800 bg-zinc-950">
        {(['add', 'canvas', 'share', 'prefs'] as const).map((tab) => (
          <button
            key={tab}
            id={`action-tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 text-center text-xs font-semibold tracking-wider transition-colors border-b-2 uppercase ${
              activeTab === tab ? 'border-orange-500 text-white bg-zinc-900/50' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="p-4 min-h-[180px] flex flex-col justify-start">
        {activeTab === 'add' && (
          <div className="flex flex-col gap-4">
            {/* Insert Image */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">File & Assets</span>
              <button
                id="insert-image-btn"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-3 p-3 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700/80 rounded-xl text-left transition-all"
              >
                <Image className="w-5 h-5 text-orange-400" />
                <div>
                  <div className="text-xs font-semibold text-white">Insert Image</div>
                  <div className="text-[10px] text-zinc-400">Import image as a new canvas layer</div>
                </div>
              </button>
              <input
                id="hidden-file-input"
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            {/* Add Text layer */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Typography</span>
              <div className="flex gap-2">
                <input
                  id="text-layer-input"
                  type="text"
                  placeholder="Enter text..."
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-orange-500/50 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
                />
                <button
                  id="add-text-btn"
                  onClick={() => {
                    if (textInput.trim()) {
                      onAddText(textInput.trim());
                      setTextInput('');
                    }
                  }}
                  className="bg-orange-500 hover:bg-orange-600 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
                >
                  Add Text
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'canvas' && (
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Canvas Modifiers</span>

            {/* Current Canvas Details Card */}
            <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 mb-1 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Lienzo Actual</span>
              <div className="text-xs text-white font-extrabold flex items-center justify-between">
                <span>{documentSettings.width} × {documentSettings.height} px</span>
                <span className="text-[9px] bg-orange-500/15 text-orange-400 font-bold font-mono px-1.5 py-0.5 rounded border border-orange-500/20">{documentSettings.colorSpace}</span>
              </div>
              <div className="text-[10px] text-zinc-400 flex justify-between items-center mt-0.5 font-mono">
                <span>Resolución: {documentSettings.dpi} DPI</span>
                <span className="flex items-center gap-1">
                  Fondo: 
                  <span className="w-2.5 h-2.5 rounded-full border border-zinc-700 inline-block" style={{ backgroundColor: documentSettings.backgroundColor }} />
                </span>
              </div>
              
              <button
                id="actions-setup-lienzo-btn"
                onClick={onOpenDocumentSetup}
                className="w-full flex items-center justify-center gap-1.5 mt-2 bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 font-bold py-1.5 px-3 rounded-lg text-[10px] uppercase transition-all shadow-md shadow-orange-500/10 hover:brightness-110 active:scale-[0.98]"
              >
                <Settings className="w-3.5 h-3.5" />
                Configurar Lienzo
              </button>
            </div>

            <button
              id="flip-h-btn"
              onClick={onFlipHorizontal}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <FlipHorizontal className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold">Flip Canvas Horizontally</span>
            </button>

            <button
              id="flip-v-btn"
              onClick={onFlipVertical}
              className="flex items-center gap-3 p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg text-left transition-colors border border-zinc-800"
            >
              <FlipVertical className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-semibold">Flip Canvas Vertically</span>
            </button>

            <button
              id="toggle-grid-btn"
              onClick={onToggleGrid}
              className={`flex items-center justify-between p-2.5 rounded-lg text-left transition-colors border ${
                showGrid 
                  ? 'bg-orange-500/15 border-orange-500/30 text-white font-semibold' 
                  : 'bg-zinc-800/40 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <Grid className="w-4 h-4 text-zinc-400" />
                <span className="text-xs">Drawing Guide Grid</span>
              </div>
              {showGrid && <Check className="w-4 h-4 text-orange-400" />}
            </button>
          </div>
        )}

        {activeTab === 'share' && (
          <div className="flex flex-col gap-2.5">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">Exportar Formato</span>

            {/* Color mode & DPI selectors, applied to every export below */}
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center bg-zinc-950 border border-zinc-800 rounded-lg p-0.5">
                {(['RGB', 'CMYK'] as const).map((cs) => (
                  <button
                    key={cs}
                    id={`export-colorspace-${cs.toLowerCase()}`}
                    onClick={() => setExportColorSpace(cs)}
                    className={`flex-1 py-1 rounded-md text-[10px] font-bold transition-all ${
                      exportColorSpace === cs ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cs}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex items-center bg-zinc-950 border border-zinc-800 rounded-lg p-0.5">
                {([72, 300] as const).map((d) => (
                  <button
                    key={d}
                    id={`export-dpi-${d}`}
                    onClick={() => setExportDpi(d)}
                    className={`flex-1 py-1 rounded-md text-[10px] font-bold transition-all ${
                      exportDpi === d ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {d} ppp
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[9px] text-zinc-500 leading-tight -mt-1">
              CMYK aplica de verdad en PSD, TIFF y PDF. PNG/JPEG/WebP salen en RGB (el navegador no genera CMYK).
            </span>

            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                id="export-png-btn"
                onClick={() => onExport('png', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">PNG Image</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Canales con transparencia</span>
              </button>

              <button
                id="export-jpeg-btn"
                onClick={() => onExport('jpeg', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">JPEG Photo</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Fondo sólido de color</span>
              </button>

              <button
                id="export-webp-btn"
                onClick={() => onExport('webp', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">WebP File</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Optimizado para la web</span>
              </button>

              <button
                id="export-pdf-btn"
                onClick={() => onExport('pdf', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">PDF Documento</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Listo para imprenta</span>
              </button>

              <button
                id="export-svg-btn"
                onClick={() => onExport('svg', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">SVG Vector</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Capas SVG escalables</span>
              </button>

              <button
                id="export-tiff-btn"
                onClick={() => onExport('tiff', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">TIFF Archivo</span>
                <span className="text-[8px] text-zinc-500 leading-tight">Sin comprimir, {exportDpi} ppp</span>
              </button>

              <button
                id="export-psd-btn"
                onClick={() => onExport('psd', exportColorSpace, exportDpi)}
                className="flex flex-col gap-1 p-2 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl text-left transition-all border border-zinc-800 hover:scale-[1.02]"
              >
                <span className="text-[11px] font-bold text-orange-400">PSD (Guardar)</span>
                <span className="text-[8px] text-zinc-500 leading-tight">{exportColorSpace} · {exportDpi} ppp</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'prefs' && (
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Interface & Gestures</span>

            {/* Left/Right hand layout toggle */}
            <button
              id="handedness-toggle"
              onClick={onToggleHandedness}
              className="flex items-center justify-between p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg border border-zinc-800 transition-colors"
            >
              <span className="text-xs font-semibold">Sidebar Placement</span>
              <span className="text-[10px] bg-zinc-950 font-bold px-2 py-0.5 rounded text-orange-400">
                {isRightHanded ? 'Right Side' : 'Left Side'}
              </span>
            </button>

            {/* Brush cursor toggle */}
            <button
              id="cursor-toggle"
              onClick={onToggleBrushCursor}
              className="flex items-center justify-between p-2.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-lg border border-zinc-800 transition-colors"
            >
              <span className="text-xs font-semibold">Brush Outline Cursor</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${brushCursor ? 'bg-orange-500/10 text-orange-400' : 'bg-zinc-950 text-zinc-500'}`}>
                {brushCursor ? 'Active' : 'Off'}
              </span>
            </button>

            <div className="p-2.5 bg-zinc-950/40 rounded-lg border border-zinc-800/60 mt-1">
              <span className="text-[9px] font-bold text-zinc-500 block uppercase tracking-wide">Procreate Gestures</span>
              <p className="text-[9px] text-zinc-400 mt-1 leading-normal">
                • <strong className="text-white">Undo:</strong> Double tap/click or 2-finger click on Canvas<br />
                • <strong className="text-white">Redo:</strong> 3-finger click or use sidebar buttons
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

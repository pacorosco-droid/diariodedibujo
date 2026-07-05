import React, { useState, useEffect } from 'react';
import { Layer, Brush, ToolType, ColorPalette, CanvasHistoryState, DocumentSettings } from './types';
import { DEFAULT_BRUSHES, DEFAULT_PALETTES } from './data';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import CanvasContainer from './components/CanvasContainer';
import ColorPicker from './components/ColorPicker';
import BrushLibrary from './components/BrushLibrary';
import LayerManager from './components/LayerManager';
import ActionsMenu from './components/ActionsMenu';
import AdjustmentsMenu from './components/AdjustmentsMenu';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, Layers, Sparkles, Wrench, Circle, Check, Info, Settings, Trash, X, RotateCcw } from 'lucide-react';
import { exportToTIFF, exportToPSD, exportToSVG, exportToPDF, injectPngDpi, injectJpegDpi } from './utils/exporters';

export default function App() {
  // Active state tools & values
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>('#FF3B30');
  const [brushSize, setBrushSize] = useState<number>(20);
  const [brushOpacity, setBrushOpacity] = useState<number>(0.9);
  
  // Custom or Default Brushes list and active brush selection with localStorage persistence
  const [brushes, setBrushes] = useState<Brush[]>(() => {
    const saved = localStorage.getItem('diariocreativo_brushes');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Error loading saved brushes:', e);
      }
    }
    return DEFAULT_BRUSHES;
  });
  const [activeBrush, setActiveBrush] = useState<Brush>(() => {
    const saved = localStorage.getItem('diariocreativo_brushes');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
      } catch (e) {}
    }
    return DEFAULT_BRUSHES[0];
  });

  // Automatically persist brushes when updated
  useEffect(() => {
    localStorage.setItem('diariocreativo_brushes', JSON.stringify(brushes));
  }, [brushes]);

  // Document settings configuration (with CMYK/RGB and customized size support)
  const [documentSettings, setDocumentSettings] = useState<DocumentSettings>({
    width: 1400,
    height: 1000,
    dpi: 300,
    colorSpace: 'RGB',
    backgroundColor: '#FAF6EE'
  });
  const [isDocumentSetupOpen, setIsDocumentSetupOpen] = useState<boolean>(false);

  // Temporary state for the setup modal inputs
  const [tempWidth, setTempWidth] = useState(1400);
  const [tempHeight, setTempHeight] = useState(1000);
  const [tempDpi, setTempDpi] = useState(300);
  const [tempColorSpace, setTempColorSpace] = useState<'RGB' | 'CMYK'>('RGB');
  const [tempBgColor, setTempBgColor] = useState('#FAF6EE');

  useEffect(() => {
    if (isDocumentSetupOpen) {
      setTempWidth(documentSettings.width);
      setTempHeight(documentSettings.height);
      setTempDpi(documentSettings.dpi);
      setTempColorSpace(documentSettings.colorSpace);
      setTempBgColor(documentSettings.backgroundColor);
    }
  }, [isDocumentSetupOpen, documentSettings]);

  const handleCreateNewDocument = (newSettings: DocumentSettings) => {
    setDocumentSettings(newSettings);
    
    // Reset layers with clean background
    const newLayers: Layer[] = [
      {
        id: 'layer-bg',
        name: 'Color de Fondo',
        visible: true,
        locked: true,
        opacity: 1,
        blendMode: 'source-over',
        thumbnail: ''
      },
      {
        id: 'layer-1',
        name: 'Capa 1',
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        thumbnail: ''
      }
    ];
    setLayers(newLayers);
    setActiveLayerId('layer-1');
    setIsDocumentSetupOpen(false);
    
    // Clear history
    setHistoryStack([]);
    setHistoryPointer(-1);

    setShowNotification(`Nuevo lienzo de ${newSettings.width}x${newSettings.height} px (${newSettings.colorSpace}) creado.`);
  };

  // Layer list configuration
  const [layers, setLayers] = useState<Layer[]>([
    {
      id: 'layer-bg',
      name: 'Background Color',
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: 'source-over',
      thumbnail: ''
    },
    {
      id: 'layer-1',
      name: 'Layer 1',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      thumbnail: ''
    }
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('layer-1');

  // Palette states
  const [palettes, setPalettes] = useState<ColorPalette[]>(DEFAULT_PALETTES);

  // Undo / Redo History Stack
  const [historyStack, setHistoryStack] = useState<CanvasHistoryState[]>([]);
  const [historyPointer, setHistoryPointer] = useState<number>(-1);
  const [historyTrigger, setHistoryTrigger] = useState<number>(0);

  // UI overlays: 'actions' | 'adjustments' | 'layers' | 'color' | 'brush' | null
  const [activeMenu, setActiveMenu] = useState<'actions' | 'adjustments' | 'layers' | 'color' | 'brush' | null>(null);

  // Custom Preferences
  const [isRightHanded, setIsRightHanded] = useState<boolean>(false);
  const [brushCursor, setBrushCursor] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [eyedropperActive, setEyedropperActive] = useState<boolean>(false);

  // Quick starter notification
  const [showNotification, setShowNotification] = useState<string | null>(
    '¡Bienvenido a tu Diario Creativo en Apuros! Dibuja, crea capas, cambia pinceles y exprésate con total libertad.'
  );

  useEffect(() => {
    if (showNotification) {
      const timer = setTimeout(() => setShowNotification(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [showNotification]);

  // Handle Layer Thumbnail Updates
  const handleUpdateLayerThumbnail = (id: string, thumbnail: string) => {
    setLayers(prev =>
      prev.map(l => (l.id === id ? { ...l, thumbnail } : l))
    );
  };

  // Create a new drawing layer
  const handleCreateLayer = () => {
    const nextNum = layers.filter(l => l.id.startsWith('layer-') && l.id !== 'layer-bg').length + 1;
    const newLayer: Layer = {
      id: `layer-${Date.now()}`,
      name: `Layer ${nextNum}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      thumbnail: ''
    };
    setLayers(prev => [...prev, newLayer]);
    setActiveLayerId(newLayer.id);
    setShowNotification(`Created ${newLayer.name}`);
  };

  // Delete drawing layer
  const handleDeleteLayer = (id: string) => {
    if (layers.filter(l => l.id !== 'layer-bg').length <= 1) return;
    setLayers(prev => prev.filter(l => l.id !== id));
    // Set active layer to remaining layer
    const remaining = layers.filter(l => l.id !== id && l.id !== 'layer-bg');
    if (remaining.length > 0) {
      setActiveLayerId(remaining[remaining.length - 1].id);
    }
    setShowNotification('Deleted layer');
  };

  // Update layer props
  const handleUpdateLayer = (id: string, updates: Partial<Layer>) => {
    setLayers(prev =>
      prev.map(l => (l.id === id ? { ...l, ...updates } : l))
    );
  };

  // Reorder layers list
  const handleReorderLayers = (fromIdx: number, toIdx: number) => {
    const nextLayers = [...layers];
    const [moved] = nextLayers.splice(fromIdx, 1);
    nextLayers.splice(toIdx, 0, moved);
    setLayers(nextLayers);
  };

  // Clear specific layer contents
  const handleClearLayer = (id: string) => {
    if (id === 'layer-bg') return;
    if (typeof (window as any).__clearCanvasLayer === 'function') {
      (window as any).__clearCanvasLayer(id);
      setShowNotification('Layer cleared');
    }
  };

  // Merge selected layer down into the one beneath it
  const handleMergeDown = (id: string) => {
    const idx = layers.findIndex(l => l.id === id);
    if (idx <= 1) return; // Cannot merge background or first visible layer down

    const lowerLayer = layers[idx - 1];
    if (typeof (window as any).__mergeCanvasLayers === 'function') {
      (window as any).__mergeCanvasLayers(id, lowerLayer.id);
      
      // Delete upper layer from state
      setLayers(prev => prev.filter(l => l.id !== id));
      setActiveLayerId(lowerLayer.id);
      setShowNotification(`Merged layer down into ${lowerLayer.name}`);
    }
  };

  // Duplicate layer and copy contents
  const handleDuplicateLayer = (id: string) => {
    const layerToDup = layers.find(l => l.id === id);
    if (!layerToDup) return;

    const newId = `layer-${Date.now()}`;
    const newLayer: Layer = {
      ...layerToDup,
      id: newId,
      name: `${layerToDup.name} Copy`,
      locked: false,
      thumbnail: ''
    };

    // Find position of the duplicated layer to insert right on top
    const idx = layers.findIndex(l => l.id === id);
    const updatedLayers = [...layers];
    updatedLayers.splice(idx + 1, 0, newLayer);

    setLayers(updatedLayers);
    setActiveLayerId(newId);

    if (typeof (window as any).__duplicateCanvasLayer === 'function') {
      (window as any).__duplicateCanvasLayer(id, newId);
    }
    setShowNotification(`Duplicated ${layerToDup.name}`);
  };

  // Undo/Redo State Recorder
  const handleSaveHistory = (canvasList: { id: string; canvas: HTMLCanvasElement }[]) => {
    const snapshot: CanvasHistoryState = {
      activeLayerId,
      layers: canvasList.map(item => {
        const matchingLayer = layers.find(l => l.id === item.id);
        return {
          id: item.id,
          imageData: item.canvas ? item.canvas.toDataURL() : '',
          opacity: matchingLayer?.opacity ?? 1,
          visible: matchingLayer?.visible ?? true,
          blendMode: matchingLayer?.blendMode ?? 'source-over'
        };
      })
    };

    const newHistory = historyStack.slice(0, historyPointer + 1);
    const updatedHistory = [...newHistory, snapshot].slice(-25); // Limit history to last 25 steps

    setHistoryStack(updatedHistory);
    setHistoryPointer(updatedHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyPointer > 0) {
      const nextPointer = historyPointer - 1;
      setHistoryPointer(nextPointer);
      setHistoryTrigger(prev => prev + 1);
      
      // Restore active layer ID
      const state = historyStack[nextPointer];
      setActiveLayerId(state.activeLayerId);
      setShowNotification('Undo');
    }
  };

  const handleRedo = () => {
    if (historyPointer < historyStack.length - 1) {
      const nextPointer = historyPointer + 1;
      setHistoryPointer(nextPointer);
      setHistoryTrigger(prev => prev + 1);

      const state = historyStack[nextPointer];
      setActiveLayerId(state.activeLayerId);
      setShowNotification('Redo');
    }
  };

  // Insert image file onto canvas as a new layer
  const handleInsertImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;

      const img = new Image();
      img.onload = () => {
        // Create new layer
        const newId = `layer-${Date.now()}`;
        const newLayer: Layer = {
          id: newId,
          name: file.name.substring(0, 12) || 'Inserted Image',
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'source-over',
          thumbnail: ''
        };

        setLayers(prev => [...prev, newLayer]);
        setActiveLayerId(newId);

        // Draw image onto canvas layer
        setTimeout(() => {
          const cvs = document.getElementById(`layer-canvas-${newId}`) as HTMLCanvasElement;
          if (cvs) {
            const ctx = cvs.getContext('2d');
            if (ctx) {
              // Scale image to fit perfectly inside canvas
              const scale = Math.min(cvs.width / img.width, cvs.height / img.height) * 0.8;
              const x = (cvs.width - img.width * scale) / 2;
              const y = (cvs.height - img.height * scale) / 2;
              ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
              
              // Trigger layer thumbnail render & save history
              if (typeof (window as any).__applyCanvasFilter === 'function') {
                (window as any).__applyCanvasFilter(''); // empty filter call triggers history save
              }
            }
          }
        }, 100);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    setActiveMenu(null);
    setShowNotification('Image inserted successfully');
  };

  // Add customized typography layer
  const handleAddText = (text: string) => {
    const cvs = document.getElementById(`layer-canvas-${activeLayerId}`) as HTMLCanvasElement;
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.fillStyle = activeColor;
        // Elegant display font
        ctx.font = 'bold 36px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 4;
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        
        ctx.fillText(text, cvs.width / 2, cvs.height / 2);
        ctx.restore();

        // Save state
        if (typeof (window as any).__applyCanvasFilter === 'function') {
          (window as any).__applyCanvasFilter('');
        }
        setShowNotification('Text layer added');
      }
    }
    setActiveMenu(null);
  };

  // Canvas flips
  const handleFlipHorizontal = () => {
    if (typeof (window as any).__flipCanvas === 'function') {
      (window as any).__flipCanvas('horizontal');
      setShowNotification('Flipped horizontally');
    }
  };

  const handleFlipVertical = () => {
    if (typeof (window as any).__flipCanvas === 'function') {
      (window as any).__flipCanvas('vertical');
      setShowNotification('Flipped vertically');
    }
  };

  // Export Canvas in multiple user-specified high-resolution formats
  const handleExport = async (
    format: 'png' | 'jpeg' | 'webp' | 'svg' | 'tiff' | 'psd' | 'pdf',
    exportColorSpace: 'RGB' | 'CMYK' = documentSettings.colorSpace,
    exportDpi: number = documentSettings.dpi
  ) => {
    const width = documentSettings.width;
    const height = documentSettings.height;
    
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Fill background color if exporting to a format without alpha, or background is active
    if (format === 'jpeg' || format === 'pdf' || documentSettings.backgroundColor) {
      ctx.fillStyle = documentSettings.backgroundColor || '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    // Draw all visible layers sequentially
    layers.forEach(layer => {
      if (layer.visible) {
        const layerCvs = document.getElementById(`layer-canvas-${layer.id}`) as HTMLCanvasElement;
        if (layerCvs) {
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.globalCompositeOperation = layer.blendMode;
          ctx.drawImage(layerCvs, 0, 0, width, height);
          ctx.restore();
        }
      }
    });

    const link = document.createElement('a');
    let blob: Blob | null = null;
    let extension = format;

    if (format === 'png' || format === 'jpeg' || format === 'webp') {
      // CMYK is not representable in a standard browser-encoded PNG/JPEG/WebP: these three
      // always come out as RGB. DPI, where the format supports it, is injected afterwards.
      const mimeType = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      blob = await new Promise<Blob | null>((resolve) => exportCanvas.toBlob(resolve, mimeType, 0.95));
      if (blob && format === 'png') blob = await injectPngDpi(blob, exportDpi);
      if (blob && format === 'jpeg') blob = await injectJpegDpi(blob, exportDpi);
      if (blob) link.href = URL.createObjectURL(blob);
    } else if (format === 'svg') {
      blob = await exportToSVG(layers, width, height);
      link.href = URL.createObjectURL(blob);
    } else if (format === 'tiff') {
      blob = exportToTIFF(exportCanvas, exportDpi, exportColorSpace);
      link.href = URL.createObjectURL(blob);
    } else if (format === 'psd') {
      blob = exportToPSD(exportCanvas, exportColorSpace, exportDpi);
      link.href = URL.createObjectURL(blob);
    } else if (format === 'pdf') {
      blob = exportToPDF(exportCanvas, exportDpi, exportColorSpace);
      link.href = URL.createObjectURL(blob);
    }

    link.download = `DiarioCreativo_Lienzo.${extension}`;
    link.click();

    // Revoke object URL to free memory
    if (blob) {
      setTimeout(() => URL.revokeObjectURL(link.href), 200);
    }

    setShowNotification(`¡Lienzo exportado como ${format.toUpperCase()} (${exportColorSpace}, ${exportDpi} ppp) con éxito!`);
    setActiveMenu(null);
  };


  // Color picker selection
  const handleColorSelection = (hex: string) => {
    setActiveColor(hex);
  };

  return (
    <div id="app-root" className="h-screen w-screen bg-zinc-950 flex flex-col overflow-hidden text-zinc-100 font-sans selection:bg-orange-500/30">
      
      {/* Top Navigation Bar */}
      <TopBar
        activeTool={activeTool}
        onSelectTool={(tool) => {
          setActiveTool(tool);
          if (tool === 'eyedropper') {
            setEyedropperActive(true);
          }
        }}
        activeMenu={activeMenu}
        onToggleMenu={setActiveMenu}
        activeColor={activeColor}
      />

      {/* Main Workspace Frame */}
      <div id="workspace-frame" className="flex-1 flex relative min-h-0 bg-zinc-950">
        
        {/* Dynamic Sidebar (Positionable Left or Right) */}
        <Sidebar
          brushSize={brushSize}
          onBrushSizeChange={setBrushSize}
          brushOpacity={brushOpacity}
          onBrushOpacityChange={setBrushOpacity}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyPointer > 0}
          canRedo={historyPointer < historyStack.length - 1}
          onTriggerEyedropper={() => setEyedropperActive(true)}
          isRightHanded={isRightHanded}
        />

        {/* Central Drawing Stage */}
        <CanvasContainer
          layers={layers}
          activeLayerId={activeLayerId}
          activeTool={activeTool}
          brush={activeBrush}
          color={activeColor}
          opacity={brushOpacity}
          size={brushSize}
          onUpdateLayerThumbnail={handleUpdateLayerThumbnail}
          onSaveHistory={handleSaveHistory}
          historyTrigger={historyTrigger}
          currentHistoryState={historyStack[historyPointer]}
          showGrid={showGrid}
          eyedropperActive={eyedropperActive}
          onColorPick={handleColorSelection}
          onExitEyedropper={() => setEyedropperActive(false)}
          documentSettings={documentSettings}
        />

        {/* Floating Side Drawer Panels */}
        <AnimatePresence>
          {activeMenu && (
            <motion.div
              id="floating-menu-drawer"
              initial={{ opacity: 0, x: isRightHanded ? -30 : 30, y: 10 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: isRightHanded ? -20 : 20, y: 5 }}
              transition={{ duration: 0.15 }}
              className={`absolute top-4 z-45 ${
                isRightHanded ? 'left-24' : 'right-24'
              }`}
            >
              {activeMenu === 'color' && (
                <ColorPicker
                  color={activeColor}
                  onChange={handleColorSelection}
                  palettes={palettes}
                  onUpdatePalettes={setPalettes}
                />
              )}

              {activeMenu === 'brush' && (
                <BrushLibrary
                  activeBrush={activeBrush}
                  onSelectBrush={setActiveBrush}
                  onUpdateBrushSettings={(settings) => {
                    setActiveBrush(prev => ({ ...prev, ...settings }));
                    setBrushes(prev => prev.map(b => b.id === activeBrush.id ? { ...b, ...settings } : b));
                  }}
                  brushes={brushes}
                  onAddBrush={(newBrush) => {
                    setBrushes(prev => [newBrush, ...prev]);
                    setActiveBrush(newBrush);
                    setShowNotification(`Pincel "${newBrush.name}" cargado con éxito.`);
                  }}
                  onDeleteBrush={(id) => {
                    const toDelete = brushes.find(b => b.id === id);
                    if (!toDelete) return;
                    const remaining = brushes.filter(b => b.id !== id);
                    setBrushes(remaining);
                    if (activeBrush.id === id) {
                      setActiveBrush(remaining[0] || DEFAULT_BRUSHES[0]);
                    }
                    setShowNotification(`Pincel "${toDelete.name}" eliminado.`);
                  }}
                />
              )}

              {activeMenu === 'layers' && (
                <LayerManager
                  layers={layers}
                  activeLayerId={activeLayerId}
                  onSelectLayer={setActiveLayerId}
                  onCreateLayer={handleCreateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onUpdateLayer={handleUpdateLayer}
                  onMergeDown={handleMergeDown}
                  onDuplicateLayer={handleDuplicateLayer}
                  onClearLayer={handleClearLayer}
                  onReorderLayers={handleReorderLayers}
                />
              )}

              {activeMenu === 'actions' && (
                <ActionsMenu
                  onInsertImage={handleInsertImage}
                  onAddText={handleAddText}
                  onFlipHorizontal={handleFlipHorizontal}
                  onFlipVertical={handleFlipVertical}
                  showGrid={showGrid}
                  onToggleGrid={() => setShowGrid(!showGrid)}
                  onExport={handleExport}
                  isRightHanded={isRightHanded}
                  onToggleHandedness={() => setIsRightHanded(!isRightHanded)}
                  brushCursor={brushCursor}
                  onToggleBrushCursor={() => setBrushCursor(!brushCursor)}
                  documentSettings={documentSettings}
                  onOpenDocumentSetup={() => setIsDocumentSetupOpen(true)}
                />
              )}

              {activeMenu === 'adjustments' && (
                <AdjustmentsMenu
                  onApplyFilter={(filterStr) => {
                    if (typeof (window as any).__applyCanvasFilter === 'function') {
                      (window as any).__applyCanvasFilter(filterStr);
                      setShowNotification('Adjustment filter applied');
                    }
                    setActiveMenu(null);
                  }}
                  onClearActiveLayer={() => handleClearLayer(activeLayerId)}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Quick Status Notification Overlay */}
        <AnimatePresence>
          {showNotification && (
            <motion.div
              id="notification-overlay"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-zinc-900/95 border border-zinc-800 rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-2.5 max-w-md z-50 text-xs text-zinc-300 backdrop-blur-md"
            >
              <Info className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <span>{showNotification}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Document Setup Modal Overlay (Configuración de Lienzo / Nuevo Documento) */}
        <AnimatePresence>
          {isDocumentSetupOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg p-5 shadow-2xl text-zinc-100 flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                      <Settings className="w-4 h-4 text-orange-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Ajustes del Lienzo</h3>
                      <p className="text-[10px] text-zinc-500 -mt-0.5">Define dimensiones, color y resolución</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsDocumentSetupOpen(false)}
                    className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  {/* Preconfigured sizes */}
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider">Plantillas Predefinidas</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { name: 'Cuadrado', w: 2048, h: 2048, label: '2048 x 2048 px' },
                        { name: 'Full HD', w: 1920, h: 1080, label: '1920 x 1080 px' },
                        { name: 'Ultra 4K', w: 3840, h: 2160, label: '3840 x 2160 px' },
                        { name: 'Papel A4', w: 2480, h: 3508, label: 'DINA4 (300 DPI)' },
                        { name: 'Instagram', w: 1080, h: 1350, label: '1080 x 1350 px' },
                        { name: 'Banner Web', w: 1200, h: 630, label: '1200 x 630 px' },
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setTempWidth(preset.w);
                            setTempHeight(preset.h);
                          }}
                          className="bg-zinc-950/40 hover:bg-zinc-800 p-2 rounded-xl text-left border border-zinc-800 transition-all hover:scale-[1.02]"
                        >
                          <span className="font-bold block text-white text-[10px]">{preset.name}</span>
                          <span className="text-[9px] text-zinc-500 font-mono block">{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dimensions */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Ancho (px)</label>
                      <input
                        type="number"
                        value={tempWidth}
                        onChange={(e) => setTempWidth(Math.max(100, parseInt(e.target.value) || 100))}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono font-bold text-xs focus:outline-none focus:border-orange-500/50"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Alto (px)</label>
                      <input
                        type="number"
                        value={tempHeight}
                        onChange={(e) => setTempHeight(Math.max(100, parseInt(e.target.value) || 100))}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono font-bold text-xs focus:outline-none focus:border-orange-500/50"
                      />
                    </div>
                  </div>

                  {/* DPI & Color Space */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Resolución (DPI)</label>
                      <select
                        value={tempDpi}
                        onChange={(e) => setTempDpi(parseInt(e.target.value))}
                        className="w-full h-[34px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-white text-xs font-semibold focus:outline-none focus:border-orange-500/50"
                      >
                        <option value="72">72 DPI (Web / Pantalla)</option>
                        <option value="150">150 DPI (Boceto / Borrador)</option>
                        <option value="300">300 DPI (Alta Calidad Imprenta)</option>
                        <option value="450">450 DPI (Ultra Resolución)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Perfil de Color</label>
                      <div className="grid grid-cols-2 gap-1.5 h-[34px]">
                        <button
                          type="button"
                          onClick={() => setTempColorSpace('RGB')}
                          className={`font-bold rounded-xl text-[10px] uppercase transition-all ${
                            tempColorSpace === 'RGB'
                              ? 'bg-orange-500 text-zinc-950'
                              : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                        >
                          RGB
                        </button>
                        <button
                          type="button"
                          onClick={() => setTempColorSpace('CMYK')}
                          className={`font-bold rounded-xl text-[10px] uppercase transition-all ${
                            tempColorSpace === 'CMYK'
                              ? 'bg-orange-500 text-zinc-950'
                              : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                        >
                          CMYK
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Background color selection */}
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider">Color de Fondo del Lienzo</label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {[
                        { name: 'Crema', val: '#FAF6EE' },
                        { name: 'Blanco', val: '#FFFFFF' },
                        { name: 'Gris', val: '#DCDCDC' },
                        { name: 'Oscuro', val: '#1E1E1E' },
                      ].map((bg) => (
                        <button
                          key={bg.val}
                          type="button"
                          onClick={() => setTempBgColor(bg.val)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all ${
                            tempBgColor === bg.val
                              ? 'border-orange-500 bg-orange-500/10 text-orange-400'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-zinc-700 block"
                            style={{ backgroundColor: bg.val }}
                          />
                          {bg.name}
                        </button>
                      ))}
                      <div className="flex items-center gap-1 bg-zinc-950 px-2.5 py-1 rounded-full border border-zinc-800">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase mr-1">Personalizado</span>
                        <input
                          type="color"
                          value={tempBgColor}
                          onChange={(e) => setTempBgColor(e.target.value)}
                          className="w-6 h-4 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit actions */}
                <div className="flex gap-2.5 border-t border-zinc-800 pt-4 mt-5">
                  <button
                    onClick={() => {
                      setDocumentSettings({
                        width: tempWidth,
                        height: tempHeight,
                        dpi: tempDpi,
                        colorSpace: tempColorSpace,
                        backgroundColor: tempBgColor
                      });
                      setIsDocumentSetupOpen(false);
                      setShowNotification(`Tamaño de lienzo actualizado a ${tempWidth}x${tempHeight}px.`);
                    }}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-750 text-white font-bold py-2 px-3 rounded-xl text-[10px] uppercase transition-colors"
                  >
                    Redimensionar Actual
                  </button>
                  <button
                    onClick={() => {
                      handleCreateNewDocument({
                        width: tempWidth,
                        height: tempHeight,
                        dpi: tempDpi,
                        colorSpace: tempColorSpace,
                        backgroundColor: tempBgColor
                      });
                    }}
                    className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-zinc-950 font-extrabold py-2 px-3 rounded-xl text-[10px] uppercase shadow-lg shadow-orange-500/10 transition-all"
                  >
                    Nuevo Lienzo Limpio
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

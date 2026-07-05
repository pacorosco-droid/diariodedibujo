import React, { useRef, useEffect, useState } from 'react';
import { Layer, Brush, ToolType, SelectionState, DocumentSettings } from '../types';
import { Sparkles, Eye, ZoomIn, ZoomOut, Move, Square, Lasso, X, Trash2 } from 'lucide-react';

interface CanvasContainerProps {
  layers: Layer[];
  activeLayerId: string;
  activeTool: ToolType;
  brush: Brush;
  color: string;
  opacity: number; // brush opacity slider (0 - 1)
  size: number; // brush size slider (1 - 100)
  onUpdateLayerThumbnail: (id: string, thumbnail: string) => void;
  onSaveHistory: (layerStates: { id: string; canvas: HTMLCanvasElement }[]) => void;
  historyTrigger: number; // changes when undo/redo occurs, signaling reload
  currentHistoryState: any; // the current state to restore
  showGrid: boolean;
  eyedropperActive: boolean;
  onColorPick: (hex: string) => void;
  onExitEyedropper: () => void;
  documentSettings: DocumentSettings;
}

export default function CanvasContainer({
  layers,
  activeLayerId,
  activeTool,
  brush,
  color,
  opacity,
  size,
  onUpdateLayerThumbnail,
  onSaveHistory,
  historyTrigger,
  currentHistoryState,
  showGrid,
  eyedropperActive,
  onColorPick,
  onExitEyedropper,
  documentSettings
}: CanvasContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // A dictionary of canvases, one for each layer
  const canvasesRef = useRef<Record<string, HTMLCanvasElement>>({});
  
  // The scratchpad/drawing canvas on top
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // Background grid canvas
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);

  const [canvasSize, setCanvasSize] = useState({ width: documentSettings.width, height: documentSettings.height });

  useEffect(() => {
    setCanvasSize({ width: documentSettings.width, height: documentSettings.height });
  }, [documentSettings.width, documentSettings.height]);

  const [isDrawing, setIsDrawing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // For brush stabilizers (Streamline)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const smoothedPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastDynamicSizeRef = useRef<number>(1);

  // For smudge tool snapshot
  const smudgeBufferRef = useRef<HTMLCanvasElement | null>(null);
  const smudgeLastSampleRef = useRef<{ x: number; y: number } | null>(null);

  // For selection tool
  const [selectionDrawMode, setSelectionDrawMode] = useState<'rectangle' | 'freehand'>('rectangle');
  const [selectionShape, setSelectionShape] = useState<'rectangle' | 'freehand' | null>(null);
  const [selectionActive, setSelectionActive] = useState(false);
  const [selectionRect, setSelectionRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [selectionPath, setSelectionPath] = useState<{ x: number; y: number }[] | null>(null);
  const [isDrawingSelection, setIsDrawingSelection] = useState(false);
  const [isMovingSelection, setIsMovingSelection] = useState(false);
  const [selectionMoveOffset, setSelectionMoveOffset] = useState({ x: 0, y: 0 });
  const selectionStartRef = useRef({ x: 0, y: 0 });
  const selectionMoveStartRef = useRef({ x: 0, y: 0 });
  const selectionLiftedRef = useRef<HTMLCanvasElement | null>(null);

  // For transform state
  const [transformActive, setTransformActive] = useState(false);
  const [transformOffset, setTransformOffset] = useState({ x: 0, y: 0 });
  const [transformScale, setTransformScale] = useState(1);
  const [isTransforming, setIsTransforming] = useState(false);
  const [transformStart, setTransformStart] = useState({ x: 0, y: 0 });

  // Auto-fit high-resolution canvas into physical viewport container on mount/resize
  useEffect(() => {
    if (!containerRef.current) return;
    
    const updateFit = () => {
      if (!containerRef.current) return;
      const containerW = containerRef.current.clientWidth || 800;
      const containerH = containerRef.current.clientHeight || 600;

      // Compute fit zoom with some padding
      const padding = 40;
      const fitZoom = Math.min(
        (containerW - padding) / documentSettings.width,
        (containerH - padding) / documentSettings.height
      );

      setZoom(Math.max(0.1, Math.min(3.0, fitZoom)));
      setPan({ x: 0, y: 0 });
    };

    updateFit();
    const observer = new ResizeObserver(updateFit);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [documentSettings.width, documentSettings.height]);

  // Update canvas sizing in actual DOM elements
  useEffect(() => {
    const { width, height } = canvasSize;
    
    // Resize drawing canvas
    if (drawingCanvasRef.current) {
      drawingCanvasRef.current.width = width;
      drawingCanvasRef.current.height = height;
    }

    // Resize grid canvas
    if (gridCanvasRef.current) {
      gridCanvasRef.current.width = width;
      gridCanvasRef.current.height = height;
      drawGrid();
    }

    // Resize individual layer canvases if needed
    layers.forEach(layer => {
      const cvs = canvasesRef.current[layer.id];
      if (cvs && (cvs.width !== width || cvs.height !== height)) {
        // Save current contents
        const temp = document.createElement('canvas');
        temp.width = cvs.width;
        temp.height = cvs.height;
        const tempCtx = temp.getContext('2d');
        if (tempCtx) {
          tempCtx.drawImage(cvs, 0, 0);
        }

        cvs.width = width;
        cvs.height = height;
        const ctx = cvs.getContext('2d');
        if (ctx && temp.width > 0) {
          ctx.drawImage(temp, 0, 0, width, height);
        }
      }
    });
  }, [canvasSize]);

  // Handle Undo/Redo - restore state
  useEffect(() => {
    if (!currentHistoryState) return;
    const { width, height } = canvasSize;

    currentHistoryState.layers.forEach((histLayer: any) => {
      const cvs = canvasesRef.current[histLayer.id];
      if (cvs) {
        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, width, height);
          const img = new Image();
          img.src = histLayer.imageData;
          img.onload = () => {
            ctx.drawImage(img, 0, 0, width, height);
            updateLayerThumb(histLayer.id);
          };
        }
      }
    });
  }, [historyTrigger]);

  // Initial fill of background color if canvases are empty
  useEffect(() => {
    if (layers.length > 0 && Object.keys(canvasesRef.current).length > 0) {
      const bgLayer = layers.find(l => l.id === 'layer-bg');
      if (bgLayer) {
        const cvs = canvasesRef.current[bgLayer.id];
        if (cvs) {
          const ctx = cvs.getContext('2d');
          if (ctx) {
            // Check if truly empty
            const data = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
            const isEmpty = !data.some(channel => channel !== 0);
            if (isEmpty) {
              ctx.fillStyle = documentSettings.backgroundColor || '#FAF6EE';
              ctx.fillRect(0, 0, cvs.width, cvs.height);
              updateLayerThumb(bgLayer.id);
            }
          }
        }
      }
    }
  }, [layers, canvasSize, documentSettings.backgroundColor]);

  // Drawing the grid guide pattern
  const drawGrid = () => {
    const canvas = gridCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!showGrid) return;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    const step = 40;

    for (let x = 0; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    drawGrid();
  }, [showGrid, canvasSize]);

  // Generate layer thumbnails dynamically
  const updateLayerThumb = (layerId: string) => {
    const cvs = canvasesRef.current[layerId];
    if (cvs) {
      // Generate a scaled down version for thumbnail (w: 48, h: 40)
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 48;
      thumbCanvas.height = 40;
      const thumbCtx = thumbCanvas.getContext('2d');
      if (thumbCtx) {
        thumbCtx.drawImage(cvs, 0, 0, 48, 40);
        onUpdateLayerThumbnail(layerId, thumbCanvas.toDataURL());
      }
    }
  };

  // Convert client coordinate to canvas coordinates, taking zoom & pan into account
  const getCanvasCoords = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches.length === 0) return lastPointRef.current || { x: 0, y: 0 };
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Coordinates relative to the canvas element bounds
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);

    return { x, y };
  };

  // Eyedropper logic
  const handleEyedropper = (coords: { x: number; y: number }) => {
    // Merge all visible canvases onto a temporary canvas to pick the absolute composite color
    const { width, height } = canvasSize;
    const tempCvs = document.createElement('canvas');
    tempCvs.width = width;
    tempCvs.height = height;
    const tempCtx = tempCvs.getContext('2d');
    if (!tempCtx) return;

    // Draw background grid or standard white background for transparency
    tempCtx.fillStyle = '#ffffff';
    tempCtx.fillRect(0, 0, width, height);

    layers.forEach(layer => {
      if (layer.visible) {
        const layerCvs = canvasesRef.current[layer.id];
        if (layerCvs) {
          tempCtx.save();
          tempCtx.globalAlpha = layer.opacity;
          tempCtx.globalCompositeOperation = layer.blendMode;
          tempCtx.drawImage(layerCvs, 0, 0);
          tempCtx.restore();
        }
      }
    });

    const pixel = tempCtx.getImageData(Math.floor(coords.x), Math.floor(coords.y), 1, 1).data;
    const r = pixel[0];
    const g = pixel[1];
    const b = pixel[2];
    
    const rgbToHex = (red: number, green: number, blue: number) => {
      const toHex = (c: number) => {
        const hex = c.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
      };
      return `#${toHex(red)}${toHex(green)}${toHex(blue)}`.toUpperCase();
    };

    const hexColor = rgbToHex(r, g, b);
    onColorPick(hexColor);
  };

  // Setup Smudge Buffer
  const setupSmudgeBuffer = (startCoords: { x: number; y: number }) => {
    const activeCvs = canvasesRef.current[activeLayerId];
    if (!activeCvs) return;

    if (!smudgeBufferRef.current) {
      smudgeBufferRef.current = document.createElement('canvas');
    }
    const brushRadius = Math.max(4, (size * brush.size) / 100);
    const bufferSize = brushRadius * 4;

    if (smudgeBufferRef.current.width !== bufferSize || smudgeBufferRef.current.height !== bufferSize) {
      smudgeBufferRef.current.width = bufferSize;
      smudgeBufferRef.current.height = bufferSize;
    }
    const bCtx = smudgeBufferRef.current.getContext('2d');
    if (!bCtx) return;

    bCtx.clearRect(0, 0, bufferSize, bufferSize);
    bCtx.save();
    
    // Draw a circular clip area of the active layer canvas content
    bCtx.beginPath();
    bCtx.arc(bufferSize / 2, bufferSize / 2, brushRadius, 0, Math.PI * 2);
    bCtx.clip();
    
    bCtx.drawImage(
      activeCvs,
      startCoords.x - brushRadius,
      startCoords.y - brushRadius,
      brushRadius * 2,
      brushRadius * 2,
      bufferSize / 2 - brushRadius,
      bufferSize / 2 - brushRadius,
      brushRadius * 2,
      brushRadius * 2
    );
    bCtx.restore();
  };

  // Build a Path2D representing the current active selection (rectangle or freehand)
  const buildSelectionPath2D = (): Path2D | null => {
    if (selectionShape === 'rectangle' && selectionRect && selectionRect.w > 0 && selectionRect.h > 0) {
      const p = new Path2D();
      p.rect(selectionRect.x, selectionRect.y, selectionRect.w, selectionRect.h);
      return p;
    }
    if (selectionShape === 'freehand' && selectionPath && selectionPath.length > 2) {
      const p = new Path2D();
      p.moveTo(selectionPath[0].x, selectionPath[0].y);
      for (let i = 1; i < selectionPath.length; i++) {
        p.lineTo(selectionPath[i].x, selectionPath[i].y);
      }
      p.closePath();
      return p;
    }
    return null;
  };

  // Point-in-selection hit test, to know if the user clicked inside the active selection (to move it)
  const isPointInSelection = (x: number, y: number): boolean => {
    if (selectionShape === 'rectangle' && selectionRect) {
      return x >= selectionRect.x && x <= selectionRect.x + selectionRect.w &&
        y >= selectionRect.y && y <= selectionRect.y + selectionRect.h;
    }
    if (selectionShape === 'freehand' && selectionPath && selectionPath.length > 2) {
      let inside = false;
      for (let i = 0, j = selectionPath.length - 1; i < selectionPath.length; j = i++) {
        const xi = selectionPath[i].x, yi = selectionPath[i].y;
        const xj = selectionPath[j].x, yj = selectionPath[j].y;
        const intersect = (yi > y) !== (yj > y) &&
          x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    }
    return false;
  };

  // Cut the selected pixels out of the active layer into a floating buffer, ready to be dragged
  const liftSelectionPixels = () => {
    const activeCvs = canvasesRef.current[activeLayerId];
    const path = buildSelectionPath2D();
    if (!activeCvs || !path) return;

    const lifted = document.createElement('canvas');
    lifted.width = activeCvs.width;
    lifted.height = activeCvs.height;
    const lCtx = lifted.getContext('2d');
    if (!lCtx) return;
    lCtx.save();
    lCtx.clip(path);
    lCtx.drawImage(activeCvs, 0, 0);
    lCtx.restore();
    selectionLiftedRef.current = lifted;

    const actx = activeCvs.getContext('2d');
    if (actx) {
      actx.save();
      actx.clip(path);
      actx.clearRect(0, 0, activeCvs.width, activeCvs.height);
      actx.restore();
    }
  };

  // Drop the floating buffer back onto the active layer at its dragged offset, and move the
  // selection outline itself so it keeps surrounding the moved content
  const bakeSelectionMove = () => {
    const activeCvs = canvasesRef.current[activeLayerId];
    const lifted = selectionLiftedRef.current;
    if (activeCvs && lifted) {
      const ctx = activeCvs.getContext('2d');
      if (ctx) {
        ctx.drawImage(lifted, selectionMoveOffset.x, selectionMoveOffset.y);
        triggerSaveHistory();
        updateLayerThumb(activeLayerId);
      }
    }
    selectionLiftedRef.current = null;

    if (selectionShape === 'rectangle' && selectionRect) {
      setSelectionRect({
        x: selectionRect.x + selectionMoveOffset.x,
        y: selectionRect.y + selectionMoveOffset.y,
        w: selectionRect.w,
        h: selectionRect.h
      });
    } else if (selectionShape === 'freehand' && selectionPath) {
      setSelectionPath(selectionPath.map(p => ({ x: p.x + selectionMoveOffset.x, y: p.y + selectionMoveOffset.y })));
    }
    setSelectionMoveOffset({ x: 0, y: 0 });

    const scratch = drawingCanvasRef.current;
    if (scratch) {
      const sctx = scratch.getContext('2d');
      if (sctx) sctx.clearRect(0, 0, scratch.width, scratch.height);
    }
  };

  const clearSelectionContents = () => {
    const activeCvs = canvasesRef.current[activeLayerId];
    const path = buildSelectionPath2D();
    if (!activeCvs || !path) return;
    const ctx = activeCvs.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.clip(path);
    ctx.clearRect(0, 0, activeCvs.width, activeCvs.height);
    ctx.restore();
    triggerSaveHistory();
    updateLayerThumb(activeLayerId);
  };

  const deselectAll = () => {
    setSelectionActive(false);
    setSelectionShape(null);
    setSelectionRect(null);
    setSelectionPath(null);
    setIsDrawingSelection(false);
    setIsMovingSelection(false);
  };

  // Drawing Actions
  const drawBrushStroke = (
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    brushSettings: Brush,
    brushColor: string,
    brushOpacity: number,
    brushSize: number
  ) => {
    const calculatedSize = Math.max(1, (brushSize * brushSettings.size) / 100);
    const calculatedOpacity = brushOpacity * brushSettings.opacity;

    ctx.save();

    if (selectionActive) {
      const clipPath = buildSelectionPath2D();
      if (clipPath) ctx.clip(clipPath);
    }

    if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      // Alpha Lock (Procreate): only meaningful here for the smudge tool, which paints
      // directly onto the real layer canvas (see handlePointerMove). Every other tool
      // paints onto a transparent scratchpad canvas first and gets merged onto the
      // layer afterwards (handlePointerUp) — that merge step is where Alpha Lock is
      // enforced for those, since 'source-atop' against an empty scratchpad would
      // wrongly block the stroke from drawing at all.
      const activeLayerForLock = layers.find(l => l.id === activeLayerId);
      const applyAlphaLockHere = activeTool === 'smudge' && activeLayerForLock?.alphaLocked;
      ctx.globalCompositeOperation = applyAlphaLockHere ? 'source-atop' : 'source-over';
      ctx.strokeStyle = brushColor;
    }

    ctx.lineWidth = calculatedSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = calculatedOpacity;

    // Apply specific brush textures
    if (brushSettings.texture === 'airbrush') {
      // Soft blurred edges
      ctx.shadowBlur = calculatedSize * 0.5;
      ctx.shadowColor = brushColor;
    }

    if (activeTool === 'smudge' && smudgeBufferRef.current) {
      // Drag & blend paint like Procreate's smudge tool: we now read from
      // and paint onto the active layer canvas directly (see
      // handlePointerMove), so re-sampling the buffer as we go picks up
      // color we just smudged earlier in the SAME stroke, creating a real
      // dragging effect instead of a flat repeated stamp. We only
      // re-sample every few pixels traveled (not on every dab) so this
      // stays smooth instead of freezing the tool.
      // IMPORTANT: this check must come before any brushSettings.texture
      // branches below — texture depends on whichever brush was last
      // selected and has nothing to do with the active tool, so without
      // this being first, a charcoal/chalk/splatter brush selected before
      // switching to Smudge would silently hijack this whole stroke.
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = Math.max(2, calculatedSize * 0.1);
      const steps = dist / step;
      const resampleDist = Math.max(2, calculatedSize * 0.35);

      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const cx = from.x + dx * t;
        const cy = from.y + dy * t;

        ctx.globalAlpha = 0.45; // stronger pull, closer to Procreate's drag feel
        ctx.drawImage(
          smudgeBufferRef.current,
          cx - calculatedSize,
          cy - calculatedSize,
          calculatedSize * 2,
          calculatedSize * 2
        );

        const last = smudgeLastSampleRef.current;
        const travelled = last ? Math.hypot(cx - last.x, cy - last.y) : Infinity;
        if (travelled >= resampleDist) {
          setupSmudgeBuffer({ x: cx, y: cy });
          smudgeLastSampleRef.current = { x: cx, y: cy };
        }
      }
    } else if (brushSettings.texture === 'charcoal' || brushSettings.texture === 'chalk' || brushSettings.texture === 'splatter') {
      // Draw dab-by-dab along the path to create textures!
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = Math.max(1, calculatedSize * brushSettings.spacing);
      
      const steps = dist / step;
      ctx.fillStyle = brushColor;

      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        let cx = from.x + dx * t;
        let cy = from.y + dy * t;

        // Apply scatter dynamics
        if (brushSettings.scatter > 0) {
          const scatterAmt = brushSettings.scatter * calculatedSize * 2;
          cx += (Math.random() - 0.5) * scatterAmt;
          cy += (Math.random() - 0.5) * scatterAmt;
        }

        if (brushSettings.texture === 'splatter') {
          // Splatter dabs
          for (let s = 0; s < 5; s++) {
            const rad = Math.random() * (calculatedSize * 0.4);
            const ox = (Math.random() - 0.5) * (calculatedSize * 1.5);
            const oy = (Math.random() - 0.5) * (calculatedSize * 1.5);
            ctx.beginPath();
            ctx.arc(cx + ox, cy + oy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (brushSettings.texture === 'charcoal') {
          // Speckled chalky look
          for (let s = 0; s < 12; s++) {
            const rx = (Math.random() - 0.5) * calculatedSize;
            const ry = (Math.random() - 0.5) * calculatedSize;
            ctx.fillRect(cx + rx, cy + ry, Math.max(1, calculatedSize * 0.08), Math.max(1, calculatedSize * 0.08));
          }
        } else {
          // Chalk
          ctx.beginPath();
          ctx.arc(cx, cy, calculatedSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (brushSettings.texture === 'triple') {
      // High-Fidelity 3 Parallel Strokes Brush (curves included flawlessly!)
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Normal vector of the stroke direction (perpendicular to stroke direction)
      let nx = 0;
      let ny = 0;
      if (dist > 0.05) {
        nx = -dy / dist;
        ny = dx / dist;
      } else {
        nx = -0.707;
        ny = 0.707;
      }

      // Small steps for continuous overlap and no gaps
      const step = Math.max(0.5, calculatedSize * 0.04);
      const steps = Math.max(1, dist / step);
      ctx.fillStyle = brushColor;

      // Adjust spacing of three lines based on brush size
      const separation = calculatedSize * 0.38;
      const dotSize = Math.max(1.2, calculatedSize * 0.2);

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = from.x + dx * t;
        const cy = from.y + dy * t;

        // 1. Center track
        ctx.beginPath();
        ctx.arc(cx, cy, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();

        // 2. Left offset track
        ctx.beginPath();
        ctx.arc(cx - nx * separation, cy - ny * separation, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();

        // 3. Right offset track
        ctx.beginPath();
        ctx.arc(cx + nx * separation, cy + ny * separation, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (brushSettings.texture === 'solid' && (brushSettings.category === 'inking' || brushSettings.category === 'painting' || brushSettings.id.includes('calligraphy') || brushSettings.id.includes('ribbon'))) {
      // High-Fidelity Calligraphy & Dynamic Curve Brush (Smooth Tapering and Ribbons!)
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      // Calculate dynamic speed factor based on length of this frame's segment
      const targetFactor = Math.max(0.2, Math.min(1.2, 1.25 - (dist / 35)));
      
      // Interpolate the size factor from the previous frame's size factor
      const prevFactor = lastDynamicSizeRef.current;
      const currentFactor = prevFactor + (targetFactor - prevFactor) * 0.25;
      lastDynamicSizeRef.current = currentFactor;

      // Small steps for high overlap and flawless continuity (like an authentic vector line)
      const step = Math.max(0.8, calculatedSize * 0.04);
      const steps = Math.max(1, dist / step);
      ctx.fillStyle = brushColor;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = from.x + dx * t;
        const cy = from.y + dy * t;
        
        // Size interpolation along this segment
        const segmentFactor = prevFactor + (currentFactor - prevFactor) * t;
        
        // Ribbon / Calligraphy angle modulation (creates incredibly gorgeous thicks and thins)
        const strokeAngle = Math.atan2(dy, dx);
        const calligAngle = Math.PI / 4; // 45 degrees calligraphic tilt
        const angleDiff = strokeAngle - calligAngle;
        const angleMod = 0.45 + 0.55 * Math.abs(Math.sin(angleDiff)); // varies from 0.45 to 1.0

        const finalSize = calculatedSize * segmentFactor * angleMod;

        ctx.beginPath();
        ctx.arc(cx, cy, finalSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Classic Solid Stroke with Bezier Smoothing
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Color Drop (Procreate): flood-fill the active layer starting at the drop point.
  const performColorDrop = (canvasX: number, canvasY: number, fillColorHex: string) => {
    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    const activeCvs = canvasesRef.current[activeLayerId];
    if (!activeCvs) return;
    const ctx = activeCvs.getContext('2d');
    if (!ctx) return;

    const w = activeCvs.width;
    const h = activeCvs.height;
    const startX = Math.floor(canvasX);
    const startY = Math.floor(canvasY);
    if (startX < 0 || startY < 0 || startX >= w || startY >= h) return;

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const idxAt = (x: number, y: number) => (y * w + x) * 4;
    const startIdx = idxAt(startX, startY);
    const startR = data[startIdx], startG = data[startIdx + 1], startB = data[startIdx + 2], startA = data[startIdx + 3];

    // Parse the incoming hex fill color
    const hex = fillColorHex.replace('#', '');
    const fillR = parseInt(hex.substring(0, 2), 16);
    const fillG = parseInt(hex.substring(2, 4), 16);
    const fillB = parseInt(hex.substring(4, 6), 16);
    const fillA = Math.round(opacity * 255);

    // Already the same color? Nothing to do.
    if (Math.abs(startR - fillR) < 2 && Math.abs(startG - fillG) < 2 && Math.abs(startB - fillB) < 2 && Math.abs(startA - fillA) < 2) return;

    const tolerance = 50; // color-distance threshold for what counts as "the same area"
    const toleranceSq = tolerance * tolerance;
    const matches = (i: number): boolean => {
      const dr = data[i] - startR, dg = data[i + 1] - startG, db = data[i + 2] - startB, da = data[i + 3] - startA;
      if (dr * dr + dg * dg + db * db + da * da > toleranceSq * 4) return false;
      if (activeLayer.alphaLocked && startA === 0) return false; // Alpha Lock: never spread into transparent area
      return true;
    };

    const selectionGuard = selectionActive ? isPointInSelection : null;
    const visited = new Uint8Array(w * h);
    const stack: number[] = [startX, startY];

    while (stack.length) {
      const y = stack.pop() as number;
      const x = stack.pop() as number;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const pIdx = y * w + x;
      if (visited[pIdx]) continue;
      if (selectionGuard && !selectionGuard(x, y)) continue;
      const i = pIdx * 4;
      if (!matches(i)) continue;

      visited[pIdx] = 1;
      data[i] = fillR;
      data[i + 1] = fillG;
      data[i + 2] = fillB;
      data[i + 3] = fillA;

      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }

    ctx.putImageData(imgData, 0, 0);
    triggerSaveHistory();
    updateLayerThumb(activeLayerId);
  };

  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);

    // If Eyedropper mode is active
    if (eyedropperActive || activeTool === 'eyedropper') {
      handleEyedropper(coords);
      if (eyedropperActive) onExitEyedropper();
      return;
    }

    // Check if layer is locked
    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (activeLayer?.locked) {
      return;
    }

    if (activeTool === 'transform') {
      setTransformActive(true);
      setIsTransforming(true);
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      setTransformStart({ x: clientX - transformOffset.x, y: clientY - transformOffset.y });
      return;
    }

    if (activeTool === 'selection') {
      if (selectionActive && isPointInSelection(coords.x, coords.y)) {
        // Clicked inside the current selection: pick it up to drag it
        setIsMovingSelection(true);
        selectionMoveStartRef.current = coords;
        liftSelectionPixels();
      } else {
        // Clicked elsewhere: start drawing a brand new selection
        setSelectionActive(false);
        setSelectionShape(null);
        setSelectionRect(null);
        setSelectionPath(null);
        setIsDrawingSelection(true);
        selectionStartRef.current = coords;
        if (selectionDrawMode === 'freehand') {
          setSelectionPath([coords]);
        } else {
          setSelectionRect({ x: coords.x, y: coords.y, w: 0, h: 0 });
        }
      }
      return;
    }

    setIsDrawing(true);
    lastPointRef.current = coords;
    smoothedPointRef.current = coords;
    lastDynamicSizeRef.current = 1.0;

    if (activeTool === 'smudge') {
      setupSmudgeBuffer(coords);
      smudgeLastSampleRef.current = coords;
    }

    // Set up scratchpad/drawing canvas ctx style
    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement> | MouseEvent | TouchEvent) => {
    const coords = getCanvasCoords(e);

    if (isTransforming && activeTool === 'transform') {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      setTransformOffset({
        x: clientX - transformStart.x,
        y: clientY - transformStart.y
      });
      return;
    }

    if (isDrawingSelection && activeTool === 'selection') {
      if (selectionDrawMode === 'rectangle') {
        const sx = selectionStartRef.current.x;
        const sy = selectionStartRef.current.y;
        setSelectionRect({
          x: Math.min(sx, coords.x),
          y: Math.min(sy, coords.y),
          w: Math.abs(coords.x - sx),
          h: Math.abs(coords.y - sy)
        });
      } else {
        setSelectionPath(prev => {
          const last = prev && prev.length ? prev[prev.length - 1] : null;
          if (last && Math.hypot(coords.x - last.x, coords.y - last.y) < 3) return prev;
          return [...(prev || []), coords];
        });
      }
      return;
    }

    if (isMovingSelection && activeTool === 'selection') {
      const offset = {
        x: coords.x - selectionMoveStartRef.current.x,
        y: coords.y - selectionMoveStartRef.current.y
      };
      setSelectionMoveOffset(offset);

      // Live-preview the dragged content on the scratchpad canvas
      const scratch = drawingCanvasRef.current;
      const lifted = selectionLiftedRef.current;
      if (scratch && lifted) {
        const sctx = scratch.getContext('2d');
        if (sctx) {
          sctx.clearRect(0, 0, scratch.width, scratch.height);
          sctx.drawImage(lifted, offset.x, offset.y);
        }
      }
      return;
    }

    if (!isDrawing) return;

    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (activeLayer?.locked) return;

    const canvas = activeTool === 'smudge' ? canvasesRef.current[activeLayerId] : drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Apply streamline/smoothing
    // smoothedPoint = lastSmoothed + (current - lastSmoothed) * (1 - smoothing)
    const smoothingAmt = brush.smoothing;
    const prevSmoothed = smoothedPointRef.current || lastPointRef.current || coords;
    
    const smoothedCoords = {
      x: prevSmoothed.x + (coords.x - prevSmoothed.x) * (1 - smoothingAmt),
      y: prevSmoothed.y + (coords.y - prevSmoothed.y) * (1 - smoothingAmt)
    };

    // Draw brush stroke on scratchpad canvas
    drawBrushStroke(
      ctx,
      lastPointRef.current || coords,
      smoothedCoords,
      brush,
      color,
      opacity,
      size
    );

    lastPointRef.current = smoothedCoords;
    smoothedPointRef.current = smoothedCoords;
  };

  const handlePointerUp = () => {
    if (isTransforming) {
      setIsTransforming(false);
      // Bake the transform permanently onto the active layer!
      const activeCvs = canvasesRef.current[activeLayerId];
      if (activeCvs) {
        const ctx = activeCvs.getContext('2d');
        if (ctx) {
          const temp = document.createElement('canvas');
          temp.width = activeCvs.width;
          temp.height = activeCvs.height;
          const tempCtx = temp.getContext('2d');
          if (tempCtx) {
            tempCtx.drawImage(activeCvs, 0, 0);
            ctx.clearRect(0, 0, activeCvs.width, activeCvs.height);
            ctx.save();
            ctx.translate(transformOffset.x, transformOffset.y);
            ctx.scale(transformScale, transformScale);
            ctx.drawImage(temp, 0, 0);
            ctx.restore();

            // Save history snapshot!
            triggerSaveHistory();
            updateLayerThumb(activeLayerId);
          }
        }
      }
      // Reset transform offsets
      setTransformOffset({ x: 0, y: 0 });
      setTransformScale(1);
      return;
    }

    if (isDrawingSelection) {
      setIsDrawingSelection(false);
      if (selectionDrawMode === 'rectangle' && selectionRect && selectionRect.w > 3 && selectionRect.h > 3) {
        setSelectionShape('rectangle');
        setSelectionActive(true);
      } else if (selectionDrawMode === 'freehand' && selectionPath && selectionPath.length > 2) {
        setSelectionShape('freehand');
        setSelectionActive(true);
      } else {
        setSelectionRect(null);
        setSelectionPath(null);
        setSelectionShape(null);
      }
      return;
    }

    if (isMovingSelection) {
      setIsMovingSelection(false);
      bakeSelectionMove();
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);

    const activeCvs = canvasesRef.current[activeLayerId];
    const drawCvs = drawingCanvasRef.current;
    if (activeCvs && drawCvs) {
      const activeCtx = activeCvs.getContext('2d');
      if (activeCtx) {
        activeCtx.save();
        // Blend modes on context level are handled when merging layers to render,
        // or baked onto the canvas permanently. In Procreate, each layer has a live
        // CSS blend mode, so drawing onto active layer keeps blend modes dynamic!
        // We can just draw the scratchpad stroke onto the active layer canvas.
        // Alpha Lock: keep the stroke confined to pixels that already exist on this
        // layer (skip for the eraser, which only removes paint and is always safe).
        const activeLayerForMerge = layers.find(l => l.id === activeLayerId);
        activeCtx.globalCompositeOperation = (activeLayerForMerge?.alphaLocked && activeTool !== 'eraser')
          ? 'source-atop'
          : 'source-over';
        activeCtx.drawImage(drawCvs, 0, 0);
        activeCtx.restore();

        // Clear scratchpad drawing canvas
        const drawCtx = drawCvs.getContext('2d');
        if (drawCtx) {
          drawCtx.clearRect(0, 0, drawCvs.width, drawCvs.height);
        }

        // Save history snapshot!
        triggerSaveHistory();
        updateLayerThumb(activeLayerId);
      }
    }

    lastPointRef.current = null;
    smoothedPointRef.current = null;
    smudgeLastSampleRef.current = null;
  };

  // Trigger parent save history flow
  const triggerSaveHistory = () => {
    const list = layers.map(layer => {
      return {
        id: layer.id,
        canvas: canvasesRef.current[layer.id]
      };
    });
    onSaveHistory(list);
  };

  // Apply Filter permanently to the active layer canvas
  const applyFilterToActiveLayer = (filterString: string) => {
    const activeCvs = canvasesRef.current[activeLayerId];
    if (!activeCvs) return;
    const ctx = activeCvs.getContext('2d');
    if (!ctx) return;

    const temp = document.createElement('canvas');
    temp.width = activeCvs.width;
    temp.height = activeCvs.height;
    const tempCtx = temp.getContext('2d');
    if (!tempCtx) return;

    // Draw current active canvas to temp with filter applied!
    tempCtx.filter = filterString;
    tempCtx.drawImage(activeCvs, 0, 0);

    // Clear and draw back
    ctx.clearRect(0, 0, activeCvs.width, activeCvs.height);
    ctx.drawImage(temp, 0, 0);

    triggerSaveHistory();
    updateLayerThumb(activeLayerId);
  };

  // Expose filter applier via window ref so outer App.tsx can trigger it!
  useEffect(() => {
    (window as any).__applyCanvasFilter = applyFilterToActiveLayer;
    return () => {
      delete (window as any).__applyCanvasFilter;
    };
  }, [activeLayerId, layers]);

  // Expose layer clearing via window
  useEffect(() => {
    (window as any).__clearCanvasLayer = (layerId: string) => {
      const cvs = canvasesRef.current[layerId];
      if (cvs) {
        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, cvs.width, cvs.height);
          triggerSaveHistory();
          updateLayerThumb(layerId);
        }
      }
    };
    return () => {
      delete (window as any).__clearCanvasLayer;
    };
  }, [layers]);

  // Expose duplicate layer logic
  useEffect(() => {
    (window as any).__duplicateCanvasLayer = (srcId: string, destId: string) => {
      // Need a small timeout to let the state register the new layer canvas first
      setTimeout(() => {
        const srcCvs = canvasesRef.current[srcId];
        const destCvs = canvasesRef.current[destId];
        if (srcCvs && destCvs) {
          const destCtx = destCvs.getContext('2d');
          if (destCtx) {
            destCtx.clearRect(0, 0, destCvs.width, destCvs.height);
            destCtx.drawImage(srcCvs, 0, 0);
            updateLayerThumb(destId);
            triggerSaveHistory();
          }
        }
      }, 50);
    };
    return () => {
      delete (window as any).__duplicateCanvasLayer;
    };
  }, [layers]);

  // Expose merge down logic
  useEffect(() => {
    (window as any).__mergeCanvasLayers = (upperId: string, lowerId: string) => {
      const upperCvs = canvasesRef.current[upperId];
      const lowerCvs = canvasesRef.current[lowerId];
      if (upperCvs && lowerCvs) {
        const lowerCtx = lowerCvs.getContext('2d');
        if (lowerCtx) {
          lowerCtx.save();
          // Draw upper canvas onto lower with its opacity and blendMode applied!
          const upperLayer = layers.find(l => l.id === upperId);
          if (upperLayer) {
            lowerCtx.globalAlpha = upperLayer.opacity;
            lowerCtx.globalCompositeOperation = upperLayer.blendMode;
          }
          lowerCtx.drawImage(upperCvs, 0, 0);
          lowerCtx.restore();

          updateLayerThumb(lowerId);
          triggerSaveHistory();
        }
      }
    };
    return () => {
      delete (window as any).__mergeCanvasLayers;
    };
  }, [layers]);

  // Expose global canvas transformation
  useEffect(() => {
    (window as any).__flipCanvas = (direction: 'horizontal' | 'vertical') => {
      layers.forEach(layer => {
        const cvs = canvasesRef.current[layer.id];
        if (cvs) {
          const ctx = cvs.getContext('2d');
          if (ctx) {
            const temp = document.createElement('canvas');
            temp.width = cvs.width;
            temp.height = cvs.height;
            const tempCtx = temp.getContext('2d');
            if (tempCtx) {
              tempCtx.drawImage(cvs, 0, 0);
              ctx.clearRect(0, 0, cvs.width, cvs.height);
              ctx.save();
              if (direction === 'horizontal') {
                ctx.translate(cvs.width, 0);
                ctx.scale(-1, 1);
              } else {
                ctx.translate(0, cvs.height);
                ctx.scale(1, -1);
              }
              ctx.drawImage(temp, 0, 0);
              ctx.restore();
              updateLayerThumb(layer.id);
            }
          }
        }
      });
      triggerSaveHistory();
    };
    return () => {
      delete (window as any).__flipCanvas;
    };
  }, [layers]);

  // Global listener for panning & pointer movements outside canvas bounds
  useEffect(() => {
    const handleGlobalPointerMove = (e: MouseEvent | TouchEvent) => {
      if (isDrawing) {
        handlePointerMove(e);
      }
    };

    const handleGlobalPointerUp = () => {
      if (isDrawing || isTransforming) {
        handlePointerUp();
      }
    };

    window.addEventListener('mousemove', handleGlobalPointerMove);
    window.addEventListener('mouseup', handleGlobalPointerUp);
    window.addEventListener('touchmove', handleGlobalPointerMove, { passive: false });
    window.addEventListener('touchend', handleGlobalPointerUp);

    return () => {
      window.removeEventListener('mousemove', handleGlobalPointerMove);
      window.removeEventListener('mouseup', handleGlobalPointerUp);
      window.removeEventListener('touchmove', handleGlobalPointerMove);
      window.removeEventListener('touchend', handleGlobalPointerUp);
    };
  }, [isDrawing, isDrawing, activeLayerId, brush, color, opacity, size, layers, isTransforming, transformOffset, transformScale]);

  return (
    <div
      id="canvas-stage-wrapper"
      ref={containerRef}
      className="flex-1 bg-zinc-950 flex items-center justify-center relative overflow-hidden select-none"
    >
      {/* Zoom / Pan Panel */}
      <div id="zoom-controls" className="absolute top-4 left-4 z-40 bg-zinc-900/95 border border-zinc-800 rounded-xl px-3 py-1.5 flex items-center gap-3.5 shadow-xl text-zinc-300">
        <div className="flex items-center gap-1">
          <button
            id="zoom-out-btn"
            onClick={() => setZoom(z => Math.max(0.5, z - 0.15))}
            className="p-1 hover:text-white hover:bg-zinc-850 rounded"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold w-12 text-center font-mono">{Math.round(zoom * 100)}%</span>
          <button
            id="zoom-in-btn"
            onClick={() => setZoom(z => Math.min(3, z + 0.15))}
            className="p-1 hover:text-white hover:bg-zinc-850 rounded"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
        <button
          id="reset-canvas-btn"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="text-[10px] font-bold text-orange-400 bg-orange-950/20 hover:bg-orange-950/40 border border-orange-900/30 px-2 py-0.5 rounded"
        >
          Reset View
        </button>
      </div>

      {/* Selection Tool Panel */}
      {activeTool === 'selection' && (
        <div id="selection-controls" className="absolute top-4 right-4 z-40 bg-zinc-900/95 border border-zinc-800 rounded-xl px-3 py-1.5 flex items-center gap-3 shadow-xl text-zinc-300">
          <div className="flex items-center bg-zinc-950/60 border border-zinc-800 rounded-lg p-0.5 gap-0.5">
            <button
              id="selection-mode-rectangle"
              onClick={() => setSelectionDrawMode('rectangle')}
              title="Selección rectangular"
              className={`p-1.5 rounded-md transition-all ${selectionDrawMode === 'rectangle' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              id="selection-mode-freehand"
              onClick={() => setSelectionDrawMode('freehand')}
              title="Selección a mano alzada (lazo)"
              className={`p-1.5 rounded-md transition-all ${selectionDrawMode === 'freehand' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              <Lasso className="w-4 h-4" />
            </button>
          </div>

          {selectionActive && (
            <>
              <div className="h-5 w-px bg-zinc-800" />
              <span className="text-[10px] text-zinc-500 hidden sm:inline">Arrastra dentro para mover</span>
              <button
                id="selection-clear-btn"
                onClick={clearSelectionContents}
                title="Borrar el contenido de la selección"
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-850"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                id="selection-deselect-btn"
                onClick={deselectAll}
                title="Deseleccionar"
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-850"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Interactive Stage Canvas Frame */}
      <div
        id="canvas-stage-frame"
        className="relative shadow-2xl transition-all duration-75 select-none"
        style={{
          width: `${canvasSize.width}px`,
          height: `${canvasSize.height}px`,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          cursor: eyedropperActive ? 'cell' : activeTool === 'eyedropper' ? 'cell' : 'crosshair'
        }}
        onMouseDown={(e) => {
          // Space bar or middle click for panning
          if (e.button === 1 || e.shiftKey) {
            setIsPanning(true);
            setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
          } else {
            handlePointerDown(e);
          }
        }}
        onMouseMove={(e) => {
          if (isPanning) {
            setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
          }
        }}
        onMouseUp={() => {
          if (isPanning) setIsPanning(false);
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            // Two-finger tap triggers Undo!
            // Handled at global gesture level if needed or here
          } else {
            handlePointerDown(e);
          }
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-procreate-color')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }
        }}
        onDrop={(e) => {
          const droppedColor = e.dataTransfer.getData('application/x-procreate-color');
          if (!droppedColor) return;
          e.preventDefault();
          const refCanvas = drawingCanvasRef.current;
          if (!refCanvas) return;
          const rect = refCanvas.getBoundingClientRect();
          const x = (e.clientX - rect.left) * (refCanvas.width / rect.width);
          const y = (e.clientY - rect.top) * (refCanvas.height / rect.height);
          performColorDrop(x, y, droppedColor);
        }}
      >
        {/* Transparent Checkerboard Canvas Layer Background */}
        <div className="absolute inset-0 bg-[linear-gradient(45deg,#1f1f1f_25%,transparent_25%),linear-gradient(-45deg,#1f1f1f_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#1f1f1f_75%),linear-gradient(-45deg,transparent_75%,#1f1f1f_75%)] bg-[size:16px_16px] bg-[#2d2d2d] rounded shadow-inner overflow-hidden" />

        {/* Individual Layer Canvas Elements (Drawn in bottom-to-top order) */}
        {layers.map((layer) => (
          <canvas
            key={layer.id}
            id={`layer-canvas-${layer.id}`}
            ref={(el) => {
              if (el) {
                canvasesRef.current[layer.id] = el;
              }
            }}
            width={canvasSize.width}
            height={canvasSize.height}
            className={`absolute inset-0 rounded pointer-events-none transition-transform duration-75`}
            style={{
              opacity: layer.opacity,
              display: layer.visible ? 'block' : 'none',
              mixBlendMode: layer.blendMode,
              transform: activeLayerId === layer.id && activeTool === 'transform'
                ? `translate(${transformOffset.x}px, ${transformOffset.y}px) scale(${transformScale})`
                : 'none'
            }}
          />
        ))}

        {/* Dynamic Stroke Scratchpad Canvas on Top */}
        <canvas
          id="drawing-scratchpad-canvas"
          ref={drawingCanvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          className="absolute inset-0 rounded pointer-events-none"
        />

        {/* Drawing grid guide line canvas */}
        <canvas
          id="grid-guide-canvas"
          ref={gridCanvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          className="absolute inset-0 rounded pointer-events-none"
          style={{ opacity: showGrid ? 1 : 0 }}
        />

        {/* Selection outline overlay (draft while dragging, marching ants once confirmed) */}
        <svg
          id="selection-overlay"
          className="absolute inset-0 pointer-events-none"
          width={canvasSize.width}
          height={canvasSize.height}
          viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
          style={{
            transform: isMovingSelection ? `translate(${selectionMoveOffset.x}px, ${selectionMoveOffset.y}px)` : 'none'
          }}
        >
          <style>{`
            @keyframes marching-ants { to { stroke-dashoffset: -16; } }
            .selection-outline-active { animation: marching-ants 0.6s linear infinite; }
          `}</style>

          {/* Draft outline while the user is actively drawing a new selection */}
          {isDrawingSelection && selectionDrawMode === 'rectangle' && selectionRect && (
            <rect
              x={selectionRect.x} y={selectionRect.y} width={selectionRect.w} height={selectionRect.h}
              fill="none" stroke="white" strokeWidth={1.5 / zoom} strokeDasharray="6 4"
            />
          )}
          {isDrawingSelection && selectionDrawMode === 'freehand' && selectionPath && selectionPath.length > 1 && (
            <polygon
              points={selectionPath.map(p => `${p.x},${p.y}`).join(' ')}
              fill="none" stroke="white" strokeWidth={1.5 / zoom} strokeDasharray="6 4"
            />
          )}

          {/* Finalized selection, shown with animated marching ants */}
          {selectionActive && selectionShape === 'rectangle' && selectionRect && (
            <rect
              x={selectionRect.x} y={selectionRect.y} width={selectionRect.w} height={selectionRect.h}
              fill="rgba(249,115,22,0.08)" stroke="white" strokeWidth={1.5 / zoom} strokeDasharray="6 4"
              className="selection-outline-active"
            />
          )}
          {selectionActive && selectionShape === 'freehand' && selectionPath && (
            <polygon
              points={selectionPath.map(p => `${p.x},${p.y}`).join(' ')}
              fill="rgba(249,115,22,0.08)" stroke="white" strokeWidth={1.5 / zoom} strokeDasharray="6 4"
              className="selection-outline-active"
            />
          )}
        </svg>

        {/* Eyedropper circular magnifying loupe if eyedropperActive */}
        {(eyedropperActive || activeTool === 'eyedropper') && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-4 border-white shadow-2xl bg-transparent pointer-events-none flex items-center justify-center animate-pulse">
            <div className="w-1.5 h-1.5 bg-red-500 rounded-full" />
          </div>
        )}

        {/* Selection/Transform marquee handles if active tool is transform */}
        {activeTool === 'transform' && (
          <div 
            id="transform-bounding-box"
            className="absolute border-2 border-dashed border-orange-500 pointer-events-none"
            style={{
              left: `${transformOffset.x}px`,
              top: `${transformOffset.y}px`,
              width: `${canvasSize.width * transformScale}px`,
              height: `${canvasSize.height * transformScale}px`,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.15)'
            }}
          >
            {/* Corner transform handles */}
            <div className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-orange-500 border border-white rounded-full pointer-events-auto cursor-nwse-resize" />
            <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-orange-500 border border-white rounded-full pointer-events-auto cursor-nesw-resize" />
            <div className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-orange-500 border border-white rounded-full pointer-events-auto cursor-nesw-resize" />
            <div className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-orange-500 border border-white rounded-full pointer-events-auto cursor-nwse-resize" />
            
            {/* Scale Slider on active transform */}
            <div 
              id="transform-scale-slider-container"
              className="absolute -bottom-12 left-1/2 -translate-x-1/2 bg-zinc-900/95 border border-zinc-800 rounded-lg px-3 py-1 flex items-center gap-2 pointer-events-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[10px] text-zinc-400 font-bold uppercase">Scale</span>
              <input
                id="transform-scale-slider"
                type="range"
                min="50"
                max="250"
                value={Math.round(transformScale * 100)}
                onChange={(e) => setTransformScale(parseInt(e.target.value) / 100)}
                className="w-24 h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-orange-500"
              />
              <span className="text-xs font-mono font-semibold text-orange-400 w-10 text-right">
                {Math.round(transformScale * 100)}%
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

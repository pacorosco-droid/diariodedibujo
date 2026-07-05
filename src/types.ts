export type ToolType = 'brush' | 'smudge' | 'eraser' | 'selection' | 'transform' | 'eyedropper';

export interface Brush {
  id: string;
  name: string;
  category: 'sketching' | 'inking' | 'painting' | 'artistic' | 'airbrushing' | 'textures';
  size: number; // default size (1 - 100)
  opacity: number; // default opacity (0 - 1)
  smoothing: number; // stabilizer (0 - 1)
  spacing: number; // distance between brush dabs (0.01 - 1.0)
  scatter: number; // particle scatter amount
  flow: number; // density multiplier
  texture: string; // solid, grainy, charcoal, wet, chalk, splatter, airbrush
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  alphaLocked?: boolean; // "Alpha Lock" (Procreate): painting stays within the layer's existing pixels
  opacity: number; // 0 to 1
  blendMode: GlobalCompositeOperation; // source-over (Normal), multiply, screen, overlay, color-dodge, difference, etc.
  thumbnail: string; // Base64 png data for thumbnail preview
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
}

export interface CanvasHistoryState {
  layers: {
    id: string;
    imageData: string; // Data URL of the layer's offscreen canvas
    opacity: number;
    visible: boolean;
    blendMode: GlobalCompositeOperation;
  }[];
  activeLayerId: string;
}

export type SelectionMode = 'none' | 'rectangle' | 'ellipse' | 'freehand';

export interface SelectionState {
  mode: SelectionMode;
  path: { x: number; y: number }[] | null;
  rect: { x: number; y: number; w: number; h: number } | null;
}

export interface DocumentSettings {
  width: number;
  height: number;
  dpi: number;
  colorSpace: 'RGB' | 'CMYK';
  backgroundColor: string;
}


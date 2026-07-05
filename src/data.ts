import { Brush, ColorPalette } from './types';

export const DEFAULT_BRUSHES: Brush[] = [
  // Sketching
  {
    id: 'pencil-6b',
    name: '6B Pencil',
    category: 'sketching',
    size: 25,
    opacity: 0.8,
    smoothing: 0.2,
    spacing: 0.05,
    scatter: 0.05,
    flow: 0.7,
    texture: 'charcoal'
  },
  {
    id: 'pencil-tech',
    name: 'Technical Pencil',
    category: 'sketching',
    size: 8,
    opacity: 0.6,
    smoothing: 0.1,
    spacing: 0.02,
    scatter: 0,
    flow: 0.5,
    texture: 'solid'
  },
  {
    id: 'pencil-procreate',
    name: 'Procreate Pencil',
    category: 'sketching',
    size: 15,
    opacity: 0.7,
    smoothing: 0.25,
    spacing: 0.04,
    scatter: 0.02,
    flow: 0.6,
    texture: 'grainy'
  },

  // Inking
  {
    id: 'ink-calligraphy',
    name: 'Caligrafía y Curvas',
    category: 'inking',
    size: 20,
    opacity: 1,
    smoothing: 0.88,
    spacing: 0.01,
    scatter: 0,
    flow: 1,
    texture: 'solid'
  },
  {
    id: 'ink-ribbon',
    name: 'Pincel de Cinta (Ribbon)',
    category: 'inking',
    size: 32,
    opacity: 0.95,
    smoothing: 0.75,
    spacing: 0.01,
    scatter: 0,
    flow: 1,
    texture: 'solid'
  },
  {
    id: 'ink-studio',
    name: 'Studio Pen',
    category: 'inking',
    size: 12,
    opacity: 1,
    smoothing: 0.65,
    spacing: 0.01,
    scatter: 0,
    flow: 1,
    texture: 'solid'
  },
  {
    id: 'ink-syrup',
    name: 'Syrup',
    category: 'inking',
    size: 20,
    opacity: 1,
    smoothing: 0.8,
    spacing: 0.01,
    scatter: 0,
    flow: 1,
    texture: 'solid'
  },
  {
    id: 'ink-tech',
    name: 'Technical Pen',
    category: 'inking',
    size: 6,
    opacity: 1,
    smoothing: 0.4,
    spacing: 0.01,
    scatter: 0,
    flow: 1,
    texture: 'solid'
  },
  {
    id: 'ink-triple-parallel',
    name: 'Triple Pincel Paralelo',
    category: 'inking',
    size: 28,
    opacity: 1.0,
    smoothing: 0.85,
    spacing: 0.01,
    scatter: 0,
    flow: 1.0,
    texture: 'triple'
  },
  {
    id: 'art-triple-ribbon',
    name: 'Cinta Triple Ondulada',
    category: 'artistic',
    size: 35,
    opacity: 0.9,
    smoothing: 0.9,
    spacing: 0.01,
    scatter: 0,
    flow: 0.95,
    texture: 'triple'
  },

  // Painting
  {
    id: 'paint-flat',
    name: 'Flat Brush',
    category: 'painting',
    size: 40,
    opacity: 0.9,
    smoothing: 0.3,
    spacing: 0.03,
    scatter: 0,
    flow: 0.9,
    texture: 'wet'
  },
  {
    id: 'paint-round',
    name: 'Round Brush',
    category: 'painting',
    size: 30,
    opacity: 0.95,
    smoothing: 0.4,
    spacing: 0.02,
    scatter: 0,
    flow: 0.9,
    texture: 'solid'
  },
  {
    id: 'paint-gouache',
    name: 'Gouache',
    category: 'painting',
    size: 35,
    opacity: 0.85,
    smoothing: 0.35,
    spacing: 0.05,
    scatter: 0.05,
    flow: 0.8,
    texture: 'chalk'
  },

  // Artistic
  {
    id: 'art-charcoal',
    name: 'Charcoal Block',
    category: 'artistic',
    size: 50,
    opacity: 0.7,
    smoothing: 0.15,
    spacing: 0.08,
    scatter: 0.12,
    flow: 0.65,
    texture: 'charcoal'
  },
  {
    id: 'art-chalk',
    name: 'Chalk Dust',
    category: 'artistic',
    size: 40,
    opacity: 0.75,
    smoothing: 0.2,
    spacing: 0.1,
    scatter: 0.2,
    flow: 0.5,
    texture: 'chalk'
  },

  // Airbrushing
  {
    id: 'air-soft',
    name: 'Soft Brush',
    category: 'airbrushing',
    size: 80,
    opacity: 0.5,
    smoothing: 0.5,
    spacing: 0.02,
    scatter: 0,
    flow: 0.4,
    texture: 'airbrush'
  },
  {
    id: 'air-medium',
    name: 'Medium Brush',
    category: 'airbrushing',
    size: 60,
    opacity: 0.7,
    smoothing: 0.4,
    spacing: 0.02,
    scatter: 0,
    flow: 0.6,
    texture: 'airbrush'
  },
  {
    id: 'air-hard',
    name: 'Hard Airbrush',
    category: 'airbrushing',
    size: 40,
    opacity: 1,
    smoothing: 0.3,
    spacing: 0.01,
    scatter: 0,
    flow: 0.9,
    texture: 'solid'
  },

  // Textures
  {
    id: 'tex-splatter',
    name: 'Splatter',
    category: 'textures',
    size: 70,
    opacity: 0.8,
    smoothing: 0.1,
    spacing: 0.2,
    scatter: 0.4,
    flow: 0.8,
    texture: 'splatter'
  },
  {
    id: 'tex-grainy',
    name: 'Noise Texture',
    category: 'textures',
    size: 100,
    opacity: 0.3,
    smoothing: 0,
    spacing: 0.05,
    scatter: 0.3,
    flow: 0.3,
    texture: 'grainy'
  }
];

export const DEFAULT_PALETTES: ColorPalette[] = [
  {
    id: 'pal-procreate',
    name: 'Procreate Palette',
    colors: [
      '#FF3B30', '#FF9500', '#FFCC00', '#4CD964', '#5AC8FA', '#007AFF', '#5856D6', '#FF2D55',
      '#FFFFFF', '#E5E5EA', '#D1D1D6', '#C7C7CC', '#AEAEB2', '#8E8E93', '#3A3A3C', '#1C1C1E',
      '#8B572A', '#F5A623', '#F8E71C', '#7ED321', '#417505', '#BD10E0', '#9013FE', '#4A90E2'
    ]
  },
  {
    id: 'pal-campfire',
    name: 'Campfire Glow',
    colors: [
      '#2F1B25', '#5E313D', '#A45D51', '#D4814C', '#E9A855', '#F5CD79', '#FFF3D1', '#FFFFFF',
      '#1E2022', '#2A363B', '#3F51B5', '#5C6BC0', '#8F94FB', '#E2B0FF', '#FF9999', '#FF4E50'
    ]
  },
  {
    id: 'pal-sweet-pastels',
    name: 'Sweet Pastels',
    colors: [
      '#FFB7B2', '#FFDAC1', '#E2F0CB', '#B5EAD7', '#C7CEEA', '#FFC6FF', '#E8AEFF', '#BFFCC6',
      '#FFC5A1', '#FFD1D1', '#FBF7F0', '#D9E4DD', '#CDC7BE', '#A99F95', '#F2E2D2', '#D3E0EA'
    ]
  },
  {
    id: 'pal-cyberpunk',
    name: 'Cyberpunk Neon',
    colors: [
      '#0D0221', '#0F172A', '#1E293B', '#F15BB5', '#EEEEFF', '#00F5D4', '#00BBF9', '#70E000',
      '#FF007F', '#FF7F00', '#FFDD00', '#8000FF', '#00FFCC', '#FF00CC', '#330033', '#1A1C29'
    ]
  }
];

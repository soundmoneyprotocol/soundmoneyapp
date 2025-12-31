export const colors = {
  // Background colors (dark mode)
  background: {
    primary: '#0A0A0A',
    secondary: '#1A1A1A',
    tertiary: '#2A2A2A',
    card: '#1F1F1F',
  },
  
  // Text colors
  text: {
    primary: '#FFFFFF',
    secondary: '#A0A0A0',
    tertiary: '#666666',
    inverse: '#000000',
  },
  
  // Brand colors (from the rainbow circles in design)
  brand: {
    primary: '#00D9FF', // Cyan
    secondary: '#FF00FF', // Magenta
    accent: '#00FF88', // Green
    yellow: '#FFD700',
    orange: '#FF6B35',
    purple: '#8B5CF6',
    pink: '#EC4899',
    success: '#00FF88', // Green (same as accent for success)
    error: '#FF4444', // Red for error states
  },
  
  // Gradient colors
  gradients: {
    rainbow: ['#FF00FF', '#FF6B35', '#FFD700', '#00FF88', '#00D9FF', '#8B5CF6'],
    greenToBlue: ['#00FF88', '#00D9FF'],
    pinkToOrange: ['#FF00FF', '#FF6B35'],
  },
  
  // Functional colors
  success: '#00FF88',
  warning: '#FFD700',
  error: '#FF4444',
  info: '#00D9FF',
  
  // Border colors
  border: {
    primary: '#333333',
    secondary: '#1F1F1F',
    accent: '#FFFFFF',
  },

  // Surface colors (for compatibility)
  surface: {
    secondary: '#1F1F1F',
  },
};

export const shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodyBold: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};

import { Dimensions, PixelRatio } from 'react-native';

const { width, height } = Dimensions.get('window');

// Base design width (iPhone 11 / Figma usually 375)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const SCREEN_WIDTH = width;
export const SCREEN_HEIGHT = height;
export const isSmallScreen = width < 360;
export const isTablet = width >= 768;

export const RW = (size) => {
  const scale = width / BASE_WIDTH;
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

export const RH = (size) => {
  const scale = height / BASE_HEIGHT;
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

export const RS = (size) => {
  const scale = Math.min(width / BASE_WIDTH, height / BASE_HEIGHT);
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

export const RF = (size) => {
  const scale = width / BASE_WIDTH;
  const fontScale = PixelRatio.getFontScale();
  const newSize = size * clamp(scale, 0.88, 1.18);
  return Math.round(PixelRatio.roundToNearestPixel(newSize / fontScale));
};

export const responsiveValue = (small, regular, large = regular) => {
  if (isSmallScreen) return small;
  if (isTablet) return large;
  return regular;
};

export const hitSlop = (size = 10) => ({
  top: size,
  right: size,
  bottom: size,
  left: size,
});

export const makeSquare = (size) => {
  const newSize = RS(size);
  return {
    width: newSize,
    height: newSize,
  };
};

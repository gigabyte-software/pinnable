export const DEFAULT_LONG_PRESS = {
  gracePeriodMs: 1000,
  ringDurationMs: 750,
  dragThreshold: 5,
};

export const DEFAULT_LONG_PRESS_RING = {
  radius: 40,
  lineWidth: 6,
  trackColor: 'rgba(0, 0, 0, 0.12)',
  dotRadius: 3,
  dotOpacity: 0.4,
};

export const DEFAULT_LABEL_STYLE = {
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: 12,
  fontWeight: 'normal',
  color: '#333333',
  background: 'rgba(255, 255, 255, 0.9)',
  padding: 4,
  borderRadius: 4,
  textStrokeColor: null,
  textStrokeWidth: 0,
  imageSmoothingQuality: null,
};

export function mergeLongPress(options = {}) {
  return { ...DEFAULT_LONG_PRESS, ...options };
}

export function mergeLongPressRing(options = {}) {
  return { ...DEFAULT_LONG_PRESS_RING, ...options };
}

export function mergeLabelStyle(options = {}) {
  return { ...DEFAULT_LABEL_STYLE, ...options };
}

export function buildLabelFont(style, sizeScale = 1) {
  const fontSize = style.fontSize * sizeScale;
  const weight = style.fontWeight && style.fontWeight !== 'normal'
    ? `${style.fontWeight} `
    : '';
  return `${weight}${fontSize}px ${style.fontFamily}`;
}

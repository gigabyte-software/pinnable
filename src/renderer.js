import { ViewTransform } from './transform.js';
import {
  buildLabelFont,
  mergeLabelStyle,
  mergeLongPressRing,
} from './defaults.js';

const PIN_RADIUS = 8;
const PIN_SELECTED_COLOR = '#1e88e5';
const PIN_BORDER_COLOR = '#ffffff';
const PIN_BORDER_WIDTH = 2;
const ICON_FONT_SIZE = 18;
const CUSTOM_ICON_SIZE = 20;
const CONNECTOR_WIDTH = 1.5;
const CONNECTOR_DASH = [4, 3];
const SELECTION_RING_RADIUS = 14;
const SELECTION_RING_WIDTH = 2;

export const MAP_PIN_RADIUS = 12;
export const MAP_PIN_TAIL_HEIGHT = 10;
const MAP_PIN_ICON_SIZE = 14;
const MAP_PIN_BORDER_WIDTH = 2;
const MAP_PIN_SELECTION_RING_RADIUS = 18;

export class Renderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.customIconMap = new Map();
    this.labelStyle = mergeLabelStyle(options.labelStyle);
    this.longPressRing = mergeLongPressRing(options.longPressRing);
  }

  setCustomIcons(map) {
    this.customIconMap = map;
  }

  clear() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawImage(image, transform) {
    const d = this.dpr;
    this.ctx.setTransform(
      transform.scale * d, 0,
      0, transform.scale * d,
      transform.offsetX * d,
      transform.offsetY * d,
    );
    this.ctx.drawImage(image, 0, 0);
  }

  drawPins(pins, transform, selectedPinId, sizeScale = 1) {
    const d = this.dpr;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);

    for (const pin of pins) {
      const pinScreen = transform.normalizedToScreen(pin.x, pin.y);
      const isSelected = pin.id === selectedPinId;

      let labelScreen = null;
      if (pin.labelVisible && pin.label) {
        labelScreen = transform.normalizedToScreen(
          pin.x + (pin.labelOffsetX || 0),
          pin.y + (pin.labelOffsetY || 0),
        );
      }

      if (labelScreen && pin.showConnector) {
        const dist = Math.hypot(labelScreen.x - pinScreen.x, labelScreen.y - pinScreen.y);
        if (dist > PIN_RADIUS * sizeScale + 4) {
          this._drawConnector(pinScreen, labelScreen, pin.color || '#e53935', sizeScale);
        }
      }

      this._drawPinMarker(pinScreen.x, pinScreen.y, pin, isSelected, sizeScale);

      if (labelScreen) {
        this._drawLabel(labelScreen.x, labelScreen.y, pin.label, sizeScale);
      }
    }
  }

  _drawPinMarker(x, y, pin, isSelected, sizeScale = 1) {
    if (pin.markerStyle === 'map-pin') {
      return this._drawMapPin(x, y, pin, isSelected, sizeScale);
    }

    const ctx = this.ctx;
    const color = pin.color || '#e53935';
    const icon = pin.icon;
    const radius = PIN_RADIUS * sizeScale;

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(x, y, SELECTION_RING_RADIUS * sizeScale, 0, Math.PI * 2);
      ctx.strokeStyle = PIN_SELECTED_COLOR;
      ctx.lineWidth = SELECTION_RING_WIDTH * sizeScale;
      ctx.stroke();
    }

    if (!icon) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = PIN_BORDER_WIDTH * sizeScale;
      ctx.strokeStyle = PIN_BORDER_COLOR;
      ctx.stroke();
    } else if (this.customIconMap.has(icon)) {
      const img = this.customIconMap.get(icon);
      const size = CUSTOM_ICON_SIZE * sizeScale;
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    } else {
      const fontSize = ICON_FONT_SIZE * sizeScale;
      ctx.font = `${fontSize}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, x, y);
    }
  }

  _drawMapPin(x, y, pin, isSelected, sizeScale = 1) {
    const ctx = this.ctx;
    const color = pin.color || '#e53935';
    const r = MAP_PIN_RADIUS * sizeScale;
    const tailH = MAP_PIN_TAIL_HEIGHT * sizeScale;
    const borderW = MAP_PIN_BORDER_WIDTH * sizeScale;

    // (x, y) is the tip of the tail — the actual floor-plan location.
    // The circle centre sits above the tip.
    const cx = x;
    const cy = y - tailH - r;

    // Selection ring wraps the circle portion
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(cx, cy, MAP_PIN_SELECTION_RING_RADIUS * sizeScale, 0, Math.PI * 2);
      ctx.strokeStyle = PIN_SELECTED_COLOR;
      ctx.lineWidth = SELECTION_RING_WIDTH * sizeScale;
      ctx.stroke();
    }

    // Draw teardrop: circle + triangular tail
    ctx.beginPath();
    const tailAngle = Math.asin(Math.min(1, (r * 0.4) / r));
    const startAngle = Math.PI / 2 + tailAngle;
    const endAngle = Math.PI / 2 - tailAngle + Math.PI * 2;
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.lineTo(x, y);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = borderW;
    ctx.strokeStyle = PIN_BORDER_COLOR;
    ctx.stroke();

    // Draw icon inside the circle (white tinted)
    if (pin.icon && this.customIconMap.has(pin.icon)) {
      const img = this.customIconMap.get(pin.icon);
      const iconSize = MAP_PIN_ICON_SIZE * sizeScale;
      this._drawTintedIcon(img, cx, cy, iconSize, '#ffffff');
    }
  }

  _drawTintedIcon(img, cx, cy, size, tintColor) {
    const d = this.dpr;
    const px = size * d;
    const offCanvas = document.createElement('canvas');
    offCanvas.width = px;
    offCanvas.height = px;
    const offCtx = offCanvas.getContext('2d');

    offCtx.drawImage(img, 0, 0, px, px);

    offCtx.globalCompositeOperation = 'source-in';
    offCtx.fillStyle = tintColor;
    offCtx.fillRect(0, 0, px, px);

    this.ctx.drawImage(offCanvas, cx - size / 2, cy - size / 2, size, size);
  }

  _drawLabel(x, y, text, sizeScale = 1) {
    const ctx = this.ctx;
    const style = this.labelStyle;
    const fontSize = style.fontSize * sizeScale;
    const padding = style.padding * sizeScale;
    const borderRadius = style.borderRadius * sizeScale;
    const font = buildLabelFont(style, sizeScale);

    if (style.imageSmoothingQuality) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = style.imageSmoothingQuality;
    }

    ctx.font = font;
    const metrics = ctx.measureText(text);
    const textWidth = metrics.width;
    const textHeight = fontSize + 2;

    const bgX = x - textWidth / 2 - padding;
    const bgY = y - textHeight / 2 - padding;
    const bgW = textWidth + padding * 2;
    const bgH = textHeight + padding * 2;

    ctx.fillStyle = style.background;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(bgX, bgY, bgW, bgH, borderRadius);
    } else {
      ctx.rect(bgX, bgY, bgW, bgH);
    }
    ctx.fill();

    ctx.fillStyle = style.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (style.textStrokeColor && style.textStrokeWidth > 0) {
      ctx.strokeStyle = style.textStrokeColor;
      ctx.lineWidth = style.textStrokeWidth * sizeScale;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }

    ctx.fillText(text, x, y);
  }

  _drawConnector(from, to, color, sizeScale = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = CONNECTOR_WIDTH * sizeScale;
    ctx.setLineDash(CONNECTOR_DASH.map((v) => v * sizeScale));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawLongPressRing(x, y, progress, color = '#1a73e8') {
    const d = this.dpr;
    const ctx = this.ctx;
    const ring = this.longPressRing;
    ctx.setTransform(d, 0, 0, d, 0, 0);

    const radius = ring.radius;
    const lineWidth = ring.lineWidth;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * progress;
    const prevLineCap = ctx.lineCap;

    ctx.lineCap = 'round';
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = ring.trackColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    if (progress > 0) {
      ctx.beginPath();
      ctx.arc(x, y, radius, startAngle, endAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x, y, ring.dotRadius, 0, Math.PI * 2);
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = ring.dotOpacity;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = prevAlpha;
    ctx.lineCap = prevLineCap;
  }

  render(image, pins, transform, selectedPinId) {
    this.clear();
    if (image) {
      this.drawImage(image, transform);
    }
    if (pins && pins.length > 0) {
      this.drawPins(pins, transform, selectedPinId);
    }
  }

  renderToOffscreen(image, pins, imageWidth, imageHeight, scale = 1) {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = imageWidth * scale;
    offCanvas.height = imageHeight * scale;

    const offRenderer = new Renderer(offCanvas, {
      labelStyle: this.labelStyle,
      longPressRing: this.longPressRing,
    });
    offRenderer.dpr = 1;
    offRenderer.customIconMap = this.customIconMap;

    const offTransform = new ViewTransform();
    offTransform.imageWidth = imageWidth;
    offTransform.imageHeight = imageHeight;
    offTransform.scale = scale;
    offTransform.offsetX = 0;
    offTransform.offsetY = 0;

    const sizeScale = Math.max(1, (imageWidth * scale) / 800);

    offRenderer.clear();
    if (image) {
      offRenderer.drawImage(image, offTransform);
    }
    if (pins && pins.length > 0) {
      offRenderer.drawPins(pins, offTransform, null, sizeScale);
    }

    return offCanvas;
  }

  resize(width, height) {
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = width * this.dpr;
    this.canvas.height = height * this.dpr;
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
  }

  measureLabel(text) {
    const style = this.labelStyle;
    this.ctx.font = buildLabelFont(style);
    const metrics = this.ctx.measureText(text);
    const padding = style.padding;
    const fontSize = style.fontSize;
    return {
      width: metrics.width + padding * 2,
      height: fontSize + 2 + padding * 2,
    };
  }
}

import type { ShapeKind, ShapeLayer } from '../model/types';

/**
 * SVG path data of a shape in a `width`×`height` box. The stage draws it in
 * an SVG; the export draws the same data with `Path2D`.
 */
export function shapePath(
  shape: ShapeKind,
  width: number,
  height: number,
  radius = 0,
): string {
  const w = width;
  const h = height;
  switch (shape) {
    case 'ellipse': {
      const rx = w / 2;
      const ry = h / 2;
      return `M0 ${ry}A${rx} ${ry} 0 1 0 ${w} ${ry}A${rx} ${ry} 0 1 0 0 ${ry}Z`;
    }
    case 'triangle':
      return `M${w / 2} 0L${w} ${h}L0 ${h}Z`;
    case 'arrow': {
      const head = Math.min(w * 0.45, h);
      const shaft = h * 0.4;
      const top = (h - shaft) / 2;
      return `M0 ${top}H${w - head}V0L${w} ${h / 2}L${w - head} ${h}V${top + shaft}H0Z`;
    }
    case 'line':
      return `M0 ${h / 2}H${w}`;
    case 'star': {
      const points: string[] = [];
      for (let i = 0; i < 10; i += 1) {
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const scale = i % 2 ? 0.4 : 1;
        const x = w / 2 + (Math.cos(angle) * scale * w) / 2;
        const y = h / 2 + (Math.sin(angle) * scale * h) / 2 + h * 0.05;
        points.push(`${round(x)} ${round(y)}`);
      }
      return `M${points.join('L')}Z`;
    }
    case 'rectangle':
    default: {
      const r = Math.max(0, Math.min(radius, w / 2, h / 2));
      if (!r) return `M0 0H${w}V${h}H0Z`;
      return (
        `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}` +
        `A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}` +
        `V${r}A${r} ${r} 0 0 1 ${r} 0Z`
      );
    }
  }
}

const round = (value: number) => Math.round(value * 100) / 100;

/** A line has no inside: it is drawn with its stroke, or its fill color. */
export function shapePaint(layer: ShapeLayer) {
  const strokeWidth = layer.strokeWidth ?? 0;
  if (layer.shape === 'line') {
    return {
      fill: null,
      stroke: layer.stroke ?? layer.fill ?? '#000000',
      strokeWidth: strokeWidth || Math.max(1, layer.height),
    };
  }
  return {
    fill: layer.fill ?? null,
    stroke: strokeWidth > 0 ? layer.stroke ?? null : null,
    strokeWidth,
  };
}

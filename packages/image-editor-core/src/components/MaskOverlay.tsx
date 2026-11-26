import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { FULL_CROP } from '../model/geometry';
import type { MaskSession } from '../model/editorState';
import type { ImageLayer } from '../model/types';
import { cssFilter } from '../render/filters';
import { loadImage } from '../render/images';
import {
  applySelectionToMask,
  drawWandPreview,
  floodFillMask,
  isOpaqueMask,
  paintBrushStroke,
} from '../render/mask';
import messages from '../i18n/messages';
import { useTranslate } from '../i18n/translator';
import { imageFrameStyle } from './LayerView';

export interface MaskOverlayProps {
  layer: ImageLayer;
  session: MaskSession;
  zoom: number;
  resolveUrl: (src: string) => string;
  onMaskChange: (alphaMask: string | undefined) => void;
  onEnd: () => void;
}

/**
 * Interactive alpha-mask editor rendered directly over the selected image
 * layer: supports magic-wand erase/restore (with hover selection preview) and
 * circular/square brush erase/restore (with live cursor preview).
 */
export default function MaskOverlay({
  layer,
  session,
  zoom,
  resolveUrl,
  onMaskChange,
  onEnd,
}: MaskOverlayProps) {
  const t = useTranslate();
  const rootRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLCanvasElement>(null);
  const srcDataRef = useRef<ImageData | null>(null);
  const maskDataRef = useRef<ImageData | null>(null);
  const dimsRef = useRef<{ width: number; height: number } | null>(null);
  const paintingRef = useRef<{ x: number; y: number } | null>(null);
  const dirtyRef = useRef(false);
  const wandSelectionRef = useRef<Uint8Array | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cursor, setCursor] = useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({ x: 0, y: 0, visible: false });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: Math.max(1, Math.round(layer.width)),
    h: Math.max(1, Math.round(layer.height)),
  });

  const isWand = session.tool === 'wandErase' || session.tool === 'wandRestore';
  const isErase = session.tool === 'wandErase' || session.tool === 'brushErase';

  const renderDisplay = useCallback(
    (wandSelection: Uint8Array | null = null) => {
      const canvas = displayRef.current;
      const src = srcDataRef.current;
      const mask = maskDataRef.current;
      if (!canvas || !src || !mask) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const out = ctx.createImageData(src.width, src.height);
      const outData = out.data;
      const srcData = src.data;
      const maskData = mask.data;
      for (let i = 0; i < outData.length; i += 4) {
        outData[i] = srcData[i];
        outData[i + 1] = srcData[i + 1];
        outData[i + 2] = srcData[i + 2];
        outData[i + 3] = Math.round((srcData[i + 3] * maskData[i + 3]) / 255);
      }
      if (wandSelection) {
        drawWandPreview(outData, wandSelection, src.width, src.height, isErase);
      }
      ctx.putImageData(out, 0, 0);
    },
    [isErase],
  );

  // Load source image and existing alphaMask into offscreen ImageData buffers.
  useEffect(() => {
    let active = true;
    const srcUrl = resolveUrl(layer.src);
    const maskUrl = layer.alphaMask ? resolveUrl(layer.alphaMask) : null;

    Promise.all([loadImage(srcUrl), maskUrl ? loadImage(maskUrl) : null])
      .then(([img, maskImg]) => {
        if (!active) return;
        const w = img.naturalWidth || Math.max(1, Math.round(layer.width));
        const h = img.naturalHeight || Math.max(1, Math.round(layer.height));
        dimsRef.current = { width: w, height: h };
        setNaturalSize({ w, h });

        const canvas = displayRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = h;
        }

        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        srcDataRef.current = ctx.getImageData(0, 0, w, h);

        ctx.clearRect(0, 0, w, h);
        if (maskImg) {
          ctx.drawImage(maskImg, 0, 0, w, h);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        maskDataRef.current = ctx.getImageData(0, 0, w, h);
        wandSelectionRef.current = null;
        renderDisplay(null);
      })
      .catch(() => {
        // Ignore transient image load errors while switching layers.
      });

    return () => {
      active = false;
    };
  }, [
    layer.src,
    layer.alphaMask,
    layer.width,
    layer.height,
    resolveUrl,
    renderDisplay,
  ]);

  // Clear wand preview when tool or tolerance changes.
  useEffect(() => {
    wandSelectionRef.current = null;
    renderDisplay(null);
  }, [session.tool, session.tolerance, renderDisplay]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /** Converts a screen pointer position into natural source-image pixels. */
  const toImagePoint = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    const dims = dimsRef.current;
    if (!root || !dims) return null;
    const rect = root.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    const rad = -((layer.rotation ?? 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let lx = (dx * cos - dy * sin) / zoom + layer.width / 2;
    let ly = (dx * sin + dy * cos) / zoom + layer.height / 2;
    if (layer.flipX) lx = layer.width - lx;
    if (layer.flipY) ly = layer.height - ly;

    const crop = layer.crop ?? FULL_CROP;
    const nx = Math.floor(
      (crop.x + (lx / layer.width) * crop.width) * dims.width,
    );
    const ny = Math.floor(
      (crop.y + (ly / layer.height) * crop.height) * dims.height,
    );
    return {
      x: Math.max(0, Math.min(dims.width - 1, nx)),
      y: Math.max(0, Math.min(dims.height - 1, ny)),
      screenX: event.clientX - rect.left,
      screenY: event.clientY - rect.top,
    };
  };

  const commitMask = () => {
    const mask = maskDataRef.current;
    if (!mask) return;
    if (isOpaqueMask(mask.data)) {
      onMaskChange(undefined);
      return;
    }
    const off = document.createElement('canvas');
    off.width = mask.width;
    off.height = mask.height;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(mask, 0, 0);
    onMaskChange(off.toDataURL('image/png'));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const point = toImagePoint(event);
    const src = srcDataRef.current;
    const mask = maskDataRef.current;
    if (!point || !src || !mask) return;

    if (isWand) {
      const selection = floodFillMask(
        src.data,
        src.width,
        src.height,
        point.x,
        point.y,
        session.tolerance,
      );
      if (!selection) return;
      if (applySelectionToMask(mask.data, selection, isErase)) {
        wandSelectionRef.current = null;
        renderDisplay(null);
        commitMask();
      }
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    paintingRef.current = { x: point.x, y: point.y };
    dirtyRef.current = paintBrushStroke(
      mask.data,
      mask.width,
      mask.height,
      point.x,
      point.y,
      point.x,
      point.y,
      session.brushSize,
      session.brushShape,
      isErase,
    );
    renderDisplay(null);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = toImagePoint(event);
    if (!point) return;

    if (!isWand) {
      setCursor({ x: point.screenX, y: point.screenY, visible: true });
      const prev = paintingRef.current;
      const mask = maskDataRef.current;
      if (!prev || !mask) return;
      const changed = paintBrushStroke(
        mask.data,
        mask.width,
        mask.height,
        prev.x,
        prev.y,
        point.x,
        point.y,
        session.brushSize,
        session.brushShape,
        isErase,
      );
      if (changed) dirtyRef.current = true;
      paintingRef.current = { x: point.x, y: point.y };
      renderDisplay(null);
      return;
    }

    const src = srcDataRef.current;
    if (!src) return;
    const idx = point.y * src.width + point.x;
    if (wandSelectionRef.current && wandSelectionRef.current[idx]) return;
    const selection = floodFillMask(
      src.data,
      src.width,
      src.height,
      point.x,
      point.y,
      session.tolerance,
    );
    wandSelectionRef.current = selection;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      renderDisplay(wandSelectionRef.current);
      rafRef.current = null;
    });
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!paintingRef.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    paintingRef.current = null;
    if (dirtyRef.current) {
      dirtyRef.current = false;
      commitMask();
    }
  };

  const onPointerLeave = () => {
    setCursor((prev) => ({ ...prev, visible: false }));
    if (isWand && wandSelectionRef.current) {
      wandSelectionRef.current = null;
      renderDisplay(null);
    }
  };

  const crop = layer.crop ?? FULL_CROP;
  const radius =
    layer.mask === 'circle'
      ? '50%'
      : layer.mask === 'rounded' && layer.radius
        ? `${layer.radius * zoom}px`
        : undefined;
  const brushScreenX =
    session.brushSize * 2 * zoom * (layer.width / (crop.width * naturalSize.w));
  const brushScreenY =
    session.brushSize *
    2 *
    zoom *
    (layer.height / (crop.height * naturalSize.h));

  return (
    // Interactive canvas region for mask painting and magic wand selection.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={rootRef}
      className={`ie-mask-overlay ie-mask-${session.tool}`}
      role="application"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      aria-label={t(messages.maskOverlay)}
      style={{
        left: layer.x * zoom,
        top: layer.y * zoom,
        width: layer.width * zoom,
        height: layer.height * zoom,
        transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          onEnd();
        }
      }}
    >
      <div className="ie-layer-clip" style={{ borderRadius: radius }}>
        <div
          className="ie-layer-flip"
          style={{
            transform:
              layer.flipX || layer.flipY
                ? `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`
                : undefined,
          }}
        >
          {!isErase && (
            <img
              src={resolveUrl(layer.src)}
              alt=""
              draggable={false}
              className="ie-mask-ghost"
              style={imageFrameStyle(crop)}
            />
          )}
          <canvas
            ref={displayRef}
            className="ie-mask-canvas"
            style={{
              ...imageFrameStyle(crop),
              filter: cssFilter(layer.filters),
            }}
          />
        </div>
      </div>
      {!isWand && cursor.visible && (
        <div
          className={`ie-brush-cursor${session.brushShape === 'square' ? ' ie-brush-cursor-square' : ''}${isErase ? ' ie-brush-cursor-erase' : ' ie-brush-cursor-restore'}`}
          aria-hidden="true"
          style={{
            left: cursor.x,
            top: cursor.y,
            width: Math.max(4, brushScreenX),
            height: Math.max(4, brushScreenY),
          }}
        />
      )}
    </div>
  );
}

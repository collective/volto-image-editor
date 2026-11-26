import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { HANDLES, clampCrop, resizeCrop, rotatePoint } from '../model/geometry';
import type { Handle } from '../model/geometry';
import type { Crop, ImageLayer } from '../model/types';
import { cssFilter } from '../render/filters';
import messages from '../i18n/messages';
import { useTranslate } from '../i18n/translator';
import { imageFrameStyle } from './LayerView';

export interface CropOverlayProps {
  layer: ImageLayer;
  /** The frame, as fractions of the image as shown. */
  draft: Crop;
  /** Width / height in image pixels, or null. */
  ratio: number | null;
  /** The whole image's width / height. */
  imageRatio: number;
  zoom: number;
  resolveUrl: (src: string) => string;
  onChange: (draft: Crop) => void;
  onApply: () => void;
  onCancel: () => void;
  /** The instructions of the crop mode. */
  describedBy?: string;
}

interface Drag {
  handle: Handle | 'move';
  pointerX: number;
  pointerY: number;
  start: Crop;
}

/**
 * The crop frame over the whole image. The image stays where it is; the
 * frame moves and resizes over it, by pointer or by keyboard.
 */
export default function CropOverlay({
  layer,
  draft,
  ratio,
  imageRatio,
  zoom,
  resolveUrl,
  onChange,
  onApply,
  onCancel,
  describedBy = '',
}: CropOverlayProps) {
  const t = useTranslate();
  const valueId = useId();
  const drag = useRef<Drag | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const current = layer.crop ?? { x: 0, y: 0, width: 1, height: 1 };
  // The whole image, on screen, in the layer's own (unrotated) frame.
  const fullWidth = (layer.width / current.width) * zoom;
  const fullHeight = (layer.height / current.height) * zoom;
  const shown = {
    x: layer.flipX ? 1 - current.x - current.width : current.x,
    y: layer.flipY ? 1 - current.y - current.height : current.y,
  };
  const rotation = layer.rotation ?? 0;
  const src = resolveUrl(layer.src);
  const flip =
    layer.flipX || layer.flipY
      ? `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`
      : undefined;

  useEffect(() => frameRef.current?.focus(), []);

  const toFractions = (dx: number, dy: number) => {
    const local = rotatePoint({ x: dx, y: dy }, -rotation);
    return { x: local.x / fullWidth, y: local.y / fullHeight };
  };

  const begin = (
    event: ReactPointerEvent<HTMLElement>,
    handle: Drag['handle'],
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      handle,
      pointerX: event.clientX,
      pointerY: event.clientY,
      start: draft,
    };
  };

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active) return;
    const delta = toFractions(
      event.clientX - active.pointerX,
      event.clientY - active.pointerY,
    );
    if (active.handle === 'move')
      onChange(
        clampCrop({
          ...active.start,
          x: active.start.x + delta.x,
          y: active.start.y + delta.y,
        }),
      );
    else
      onChange(
        resizeCrop(active.start, active.handle, delta, ratio, imageRatio),
      );
  };

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (event.key === 'Enter') {
      event.preventDefault();
      onApply();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    } else if (arrows[event.key]) {
      event.preventDefault();
      event.stopPropagation();
      const [dx, dy] = arrows[event.key];
      if (event.altKey)
        onChange(resizeCrop(draft, 'se', { x: dx, y: dy }, ratio, imageRatio));
      else onChange(clampCrop({ ...draft, x: draft.x + dx, y: draft.y + dy }));
    }
  };

  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <div
      className="ie-crop"
      style={{
        left: layer.x * zoom,
        top: layer.y * zoom,
        width: layer.width * zoom,
        height: layer.height * zoom,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
      }}
    >
      <div
        className="ie-crop-image"
        style={{
          left: -shown.x * fullWidth,
          top: -shown.y * fullHeight,
          width: fullWidth,
          height: fullHeight,
        }}
      >
        <img
          src={src}
          alt=""
          draggable={false}
          className="ie-crop-ghost"
          style={{ transform: flip, filter: cssFilter(layer.filters, zoom) }}
        />
        <span id={valueId} className="ie-visually-hidden">
          {`${percent(draft.x)}, ${percent(draft.y)}, ${percent(draft.width)} × ${percent(draft.height)}`}
        </span>
        {/* An application: screen readers pass the arrow keys to it, which
            move and resize the frame. jsx-a11y does not count the role as
            interactive. */}
        {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
        <div
          ref={frameRef}
          className="ie-crop-frame"
          role="application"
          tabIndex={0}
          aria-label={t(messages.cropFrame)}
          aria-describedby={`${valueId} ${describedBy}`}
          style={{
            left: draft.x * fullWidth,
            top: draft.y * fullHeight,
            width: draft.width * fullWidth,
            height: draft.height * fullHeight,
          }}
          onPointerDown={(event) => begin(event, 'move')}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onKeyDown={onKeyDown}
        >
          <div className="ie-crop-window" aria-hidden="true">
            <img
              src={src}
              alt=""
              draggable={false}
              style={{
                ...imageFrameStyle(draft),
                transform: flip,
                filter: cssFilter(layer.filters, zoom),
              }}
            />
          </div>
          <span className="ie-crop-grid" aria-hidden="true" />
          {HANDLES.map((handle) => (
            <span
              key={handle}
              aria-hidden="true"
              className={`ie-handle ie-handle-${handle}`}
              onPointerDown={(event) => begin(event, handle)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            />
          ))}
        </div>
        {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
      </div>
    </div>
  );
}

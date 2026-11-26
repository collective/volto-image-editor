import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  HANDLES,
  angleTo,
  center,
  resizeRect,
  snapAngle,
} from '../model/geometry';
import type { Handle, Rect } from '../model/geometry';
import type { Layer, LayerPatch } from '../model/types';

export interface SelectionOverlayProps {
  layer: Layer;
  zoom: number;
  onChange: (patch: LayerPatch, key: string) => void;
  onEnd: () => void;
}

interface Drag {
  kind: 'resize' | 'rotate';
  handle?: Handle;
  pointerX: number;
  pointerY: number;
  start: Rect;
  rotation: number;
  fontSize: number;
  key: string;
}

/** Text grows sideways from its sides, and scales from its corners. */
const handlesFor = (layer: Layer): Handle[] =>
  layer.type === 'text' ? ['nw', 'ne', 'e', 'se', 'sw', 'w'] : HANDLES;

/**
 * The frame of the selected layer, with handles to resize and rotate it by
 * pointer. The properties panel is the keyboard way to do the same.
 */
export default function SelectionOverlay({
  layer,
  zoom,
  onChange,
  onEnd,
}: SelectionOverlayProps) {
  const drag = useRef<Drag | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const rotation = layer.rotation ?? 0;

  const begin = (
    event: ReactPointerEvent<HTMLElement>,
    kind: Drag['kind'],
    handle?: Handle,
  ) => {
    if (event.button !== 0 || layer.locked) return;
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      kind,
      handle,
      pointerX: event.clientX,
      pointerY: event.clientY,
      start: {
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
      },
      rotation,
      fontSize: layer.type === 'text' ? layer.fontSize ?? 32 : 0,
      key: `${kind}:${layer.id}:${Date.now()}`,
    };
  };

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    if (current.kind === 'rotate') {
      const box = frame.current?.parentElement?.getBoundingClientRect();
      if (!box) return;
      const c = center(current.start);
      const angle = angleTo(
        { x: box.left + c.x * zoom, y: box.top + c.y * zoom },
        { x: event.clientX, y: event.clientY },
      );
      onChange(
        { rotation: event.shiftKey ? snapAngle(angle) : Math.round(angle) },
        current.key,
      );
      return;
    }
    const handle = current.handle as Handle;
    const delta = {
      x: (event.clientX - current.pointerX) / zoom,
      y: (event.clientY - current.pointerY) / zoom,
    };
    const corner = handle.length === 2;
    // Images and text keep their proportions from a corner; Shift frees
    // them. Shapes are free; Shift keeps the proportions.
    const proportional =
      layer.type === 'shape' ? event.shiftKey : corner && !event.shiftKey;
    const rect = resizeRect(
      current.start,
      current.rotation,
      handle,
      delta,
      proportional,
    );
    const patch: LayerPatch = {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
    if (layer.type === 'text') {
      delete patch.height;
      if (corner)
        patch.fontSize = Math.max(
          1,
          Math.round(
            current.fontSize * (rect.width / current.start.width) * 10,
          ) / 10,
        );
    }
    onChange(patch, current.key);
  };

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    drag.current = null;
    onEnd();
  };

  return (
    <div
      ref={frame}
      className={`ie-selection${layer.locked ? ' ie-selection-locked' : ''}`}
      aria-hidden="true"
      style={{
        left: layer.x * zoom,
        top: layer.y * zoom,
        width: layer.width * zoom,
        height: layer.height * zoom,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
      }}
    >
      {!layer.locked && (
        <>
          {handlesFor(layer).map((handle) => (
            <span
              key={handle}
              className={`ie-handle ie-handle-${handle}`}
              data-handle={handle}
              onPointerDown={(event) => begin(event, 'resize', handle)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            />
          ))}
          <span
            className="ie-handle ie-handle-rotate"
            data-handle="rotate"
            onPointerDown={(event) => begin(event, 'rotate')}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          />
        </>
      )}
    </div>
  );
}

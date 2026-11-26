import { Suspense, forwardRef, lazy, useRef, useState } from 'react';
import type { DragEvent, PointerEvent as ReactPointerEvent } from 'react';
import { boundingBox, snapMove } from '../model/geometry';
import type { Guides } from '../model/geometry';
import type { CropSession, MaskSession } from '../model/editorState';
import type { Crop, Design, ImageLayer, LayerPatch } from '../model/types';
import messages from '../i18n/messages';
import { useTranslate } from '../i18n/translator';
import CropOverlay from './CropOverlay';
import LayerView from './LayerView';
import SelectionOverlay from './SelectionOverlay';

// The erase and restore tools load when they are first used.
const MaskOverlay = lazy(() => import('./MaskOverlay'));

export interface StageProps {
  design: Design;
  zoom: number;
  selection: string | null;
  crop: CropSession | null;
  maskEdit: MaskSession | null;
  /** The whole image's width / height, for the layer being cropped. */
  cropImageRatio: number;
  snapTolerance: number;
  resolveUrl: (src: string) => string;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: LayerPatch, key: string) => void;
  onEndChange: () => void;
  onCropChange: (draft: Crop) => void;
  onCropApply: () => void;
  onCropCancel: () => void;
  onMaskChange: (id: string, alphaMask: string | undefined) => void;
  onMaskEnd: () => void;
  /** A layer was double-clicked: crop an image, edit a text. */
  onActivate: (id: string) => void;
  onFiles: (files: File[]) => void;
  describedBy?: string;
  cropDescribedBy?: string;
}

interface MoveDrag {
  id: string;
  pointerX: number;
  pointerY: number;
  x: number;
  y: number;
  key: string;
  moved: boolean;
}

/** The canvas: its layers, the selection frame and the crop frame. */
const Stage = forwardRef<HTMLDivElement, StageProps>(function Stage(
  {
    design,
    zoom,
    selection,
    crop,
    maskEdit,
    cropImageRatio,
    snapTolerance,
    resolveUrl,
    onSelect,
    onChange,
    onEndChange,
    onCropChange,
    onCropApply,
    onCropCancel,
    onMaskChange,
    onMaskEnd,
    onActivate,
    onFiles,
    describedBy,
    cropDescribedBy,
  },
  ref,
) {
  const t = useTranslate();
  const drag = useRef<MoveDrag | null>(null);
  const [guides, setGuides] = useState<Guides | null>(null);
  const [dropping, setDropping] = useState(false);
  const selected =
    design.layers.find((layer) => layer.id === selection) ?? null;
  const cropping =
    crop && selected?.id === crop.id && selected.type === 'image'
      ? (selected as ImageLayer)
      : null;
  const masking =
    maskEdit && selected?.id === maskEdit.id && selected.type === 'image'
      ? (selected as ImageLayer)
      : null;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || crop || masking) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-handle]')) return;
    const hit = target.closest<HTMLElement>('[data-layer-id]');
    const id = hit?.dataset.layerId ?? null;
    onSelect(id);
    const layer = design.layers.find((item) => item.id === id);
    if (!layer || layer.locked) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: layer.id,
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: layer.x,
      y: layer.y,
      key: `move:${layer.id}:${Date.now()}`,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!active) return;
    let dx = (event.clientX - active.pointerX) / zoom;
    let dy = (event.clientY - active.pointerY) / zoom;
    if (!active.moved && Math.hypot(dx * zoom, dy * zoom) < 3) return;
    active.moved = true;
    // Shift keeps the move on one axis.
    if (event.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    const layer = design.layers.find((item) => item.id === active.id);
    if (!layer) return;
    const box = boundingBox(
      {
        x: active.x + dx,
        y: active.y + dy,
        width: layer.width,
        height: layer.height,
      },
      layer.rotation,
    );
    const snap = event.altKey
      ? { dx: 0, dy: 0, guides: null }
      : snapMove(box, design, layer.id, snapTolerance / zoom);
    setGuides(snap.guides);
    onChange(
      layer.id,
      {
        x: Math.round(active.x + dx + snap.dx),
        y: Math.round(active.y + dy + snap.dy),
      },
      active.key,
    );
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    drag.current = null;
    setGuides(null);
    onEndChange();
  };

  const hasFiles = (event: DragEvent) =>
    Array.from(event.dataTransfer?.types ?? []).includes('Files');

  return (
    <div
      ref={ref}
      className={`ie-stage${dropping ? ' ie-stage-dropping' : ''}`}
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDropping(false);
        onFiles(Array.from(event.dataTransfer.files));
      }}
    >
      {/* Pointer work only: the layers list and the properties panel are
          the keyboard way to select, move and change layers. */}
      <div
        className={`ie-page${design.background ? '' : ' ie-page-transparent'}`}
        role="group"
        aria-label={t(messages.stage, {
          width: design.width,
          height: design.height,
        })}
        aria-describedby={describedBy}
        style={{ width: design.width * zoom, height: design.height * zoom }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(event) => {
          const hit = (event.target as HTMLElement).closest<HTMLElement>(
            '[data-layer-id]',
          );
          if (hit?.dataset.layerId) onActivate(hit.dataset.layerId);
        }}
      >
        <div
          className="ie-page-content"
          style={{
            width: design.width,
            height: design.height,
            transform: `scale(${zoom})`,
            background: design.background ?? undefined,
          }}
        >
          {design.layers.map((layer) => (
            <LayerView
              key={layer.id}
              layer={layer}
              resolveUrl={resolveUrl}
              hidden={cropping?.id === layer.id || masking?.id === layer.id}
            />
          ))}
        </div>
        {guides?.vertical.map((x) => (
          <div
            key={`v${x}`}
            className="ie-guide ie-guide-vertical"
            style={{ left: x * zoom }}
          />
        ))}
        {guides?.horizontal.map((y) => (
          <div
            key={`h${y}`}
            className="ie-guide ie-guide-horizontal"
            style={{ top: y * zoom }}
          />
        ))}
        {selected && !cropping && !masking && selected.visible !== false && (
          <SelectionOverlay
            layer={selected}
            zoom={zoom}
            onChange={(patch, key) => onChange(selected.id, patch, key)}
            onEnd={onEndChange}
          />
        )}
        {masking && maskEdit && (
          <Suspense fallback={null}>
            <MaskOverlay
              layer={masking}
              session={maskEdit}
              zoom={zoom}
              resolveUrl={resolveUrl}
              onMaskChange={(alphaMask) => onMaskChange(masking.id, alphaMask)}
              onEnd={onMaskEnd}
            />
          </Suspense>
        )}
        {cropping && crop && (
          <CropOverlay
            layer={cropping}
            draft={crop.draft}
            ratio={crop.ratio}
            imageRatio={cropImageRatio}
            zoom={zoom}
            resolveUrl={resolveUrl}
            onChange={onCropChange}
            onApply={onCropApply}
            onCancel={onCropCancel}
            describedBy={cropDescribedBy}
          />
        )}
      </div>
      {dropping && (
        <div className="ie-drop-hint" aria-hidden="true">
          {t(messages.dropHere)}
        </div>
      )}
    </div>
  );
});

export default Stage;

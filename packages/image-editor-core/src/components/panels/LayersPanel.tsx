import { useId, useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent } from 'react';
import type { Layer } from '../../model/types';
import messages from '../../i18n/messages';
import { useTranslate } from '../../i18n/translator';
import type { Translate } from '../../i18n/translator';
import { Icon } from '../icons';
import type { IconName } from '../icons';

export interface LayersPanelProps {
  layers: Layer[];
  selection: string | null;
  resolveUrl: (src: string) => string;
  onSelect: (id: string) => void;
  onToggle: (
    id: string,
    patch: { visible?: boolean; locked?: boolean },
  ) => void;
  /** Moves a layer a step, or to an index of the stack (0 = bottom). */
  onReorder: (id: string, target: 'up' | 'down' | number) => void;
}

const TYPE_ICONS: Record<Layer['type'], IconName> = {
  image: 'image',
  text: 'text',
  shape: 'shapes',
};

/** A layer's name: its own, the start of its text, or its type. */
export function layerName(layer: Layer, t: Translate): string {
  if (layer.name) return layer.name;
  if (layer.type === 'text' && layer.text.trim())
    return layer.text.trim().split('\n')[0].slice(0, 40);
  if (layer.type === 'shape') return t(messages[`shape_${layer.shape}`]);
  return t(messages[`type_${layer.type}`]);
}

function Thumbnail({
  layer,
  resolveUrl,
}: {
  layer: Layer;
  resolveUrl: LayersPanelProps['resolveUrl'];
}) {
  if (layer.type === 'image')
    return (
      <img
        className="ie-layer-thumb"
        src={resolveUrl(layer.src)}
        alt=""
        draggable={false}
      />
    );
  return (
    <span className="ie-layer-thumb ie-layer-thumb-icon">
      <Icon
        name={layer.type === 'shape' ? layer.shape : TYPE_ICONS[layer.type]}
        size={18}
      />
    </span>
  );
}

/**
 * The layers, top first. Selecting one here is the keyboard way to reach
 * it. Each row has buttons to move it up and down the stack; Alt with the up
 * or down arrow does the same, and a pointer can drag a row to its place.
 */
export default function LayersPanel({
  layers,
  selection,
  resolveUrl,
  onSelect,
  onToggle,
  onReorder,
}: LayersPanelProps) {
  const t = useTranslate();
  const titleId = useId();
  const hintId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const ordered = [...layers].reverse();
  const last = ordered.length - 1;

  const focusRow = (row: number) =>
    listRef.current
      ?.querySelectorAll<HTMLButtonElement>('.ie-layer-select')
      [row]?.focus();

  const move = (layer: Layer, direction: 'up' | 'down') => {
    onReorder(layer.id, direction);
    const row = ordered.indexOf(layer) + (direction === 'up' ? -1 : 1);
    // Keep the focus on the moved layer, in its new row.
    requestAnimationFrame(() => focusRow(Math.max(0, Math.min(last, row))));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, layer: Layer) => {
    const row = ordered.indexOf(layer);
    const arrow = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if (!arrow) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.altKey) move(layer, event.key === 'ArrowUp' ? 'up' : 'down');
    else
      focusRow(
        Math.max(0, Math.min(last, row + (event.key === 'ArrowUp' ? -1 : 1))),
      );
  };

  /** The row a pointer drop lands on, from the pointer's height. */
  const rowAt = (event: DragEvent<HTMLLIElement>, row: number) => {
    const box = event.currentTarget.getBoundingClientRect();
    return event.clientY > box.top + box.height / 2 ? row + 1 : row;
  };

  const drop = () => {
    if (dragging === null || dropAt === null) return;
    const from = ordered.findIndex((layer) => layer.id === dragging);
    // Rows count from the top; the stack counts from the bottom.
    const row = dropAt > from ? dropAt - 1 : dropAt;
    if (row !== from) onReorder(dragging, layers.length - 1 - row);
    setDragging(null);
    setDropAt(null);
  };

  return (
    <nav className="ie-layers" aria-labelledby={titleId}>
      <h2 id={titleId} className="ie-panel-title">
        {t(messages.layers)}
      </h2>
      {ordered.length === 0 ? (
        <p className="ie-muted">{t(messages.noLayers)}</p>
      ) : (
        <>
          <p id={hintId} className="ie-hint">
            {t(messages.layersHelp)}
          </p>
          <ol ref={listRef} aria-describedby={hintId}>
            {ordered.map((layer, row) => {
              const name = layerName(layer, t);
              const hidden = layer.visible === false;
              const selected = layer.id === selection;
              return (
                <li
                  key={layer.id}
                  className={[
                    'ie-layer-row',
                    selected && 'ie-layer-row-selected',
                    hidden && 'ie-layer-row-hidden',
                    dragging === layer.id && 'ie-layer-row-dragging',
                    dropAt === row && dragging && 'ie-layer-row-drop-before',
                    dropAt === row + 1 &&
                      row === last &&
                      dragging &&
                      'ie-layer-row-drop-after',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', layer.id);
                    setDragging(layer.id);
                  }}
                  onDragOver={(event) => {
                    if (!dragging) return;
                    event.preventDefault();
                    setDropAt(rowAt(event, row));
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    drop();
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setDropAt(null);
                  }}
                >
                  <span className="ie-layer-grip" aria-hidden="true">
                    <Icon name="drag" size={16} />
                  </span>
                  <button
                    type="button"
                    className="ie-layer-select"
                    aria-pressed={selected}
                    aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                    onClick={() => onSelect(layer.id)}
                    onKeyDown={(event) => onKeyDown(event, layer)}
                  >
                    <Thumbnail layer={layer} resolveUrl={resolveUrl} />
                    <span className="ie-layer-name">{name}</span>
                    <span className="ie-visually-hidden">
                      , {t(messages[`type_${layer.type}`])}
                    </span>
                  </button>
                  <span className="ie-layer-order">
                    <button
                      type="button"
                      className="ie-layer-step"
                      aria-label={t(messages.moveUp, { name })}
                      title={t(messages.moveUp, { name })}
                      disabled={row === 0}
                      onClick={() => move(layer, 'up')}
                    >
                      <Icon name="chevronUp" size={16} />
                    </button>
                    <button
                      type="button"
                      className="ie-layer-step"
                      aria-label={t(messages.moveDown, { name })}
                      title={t(messages.moveDown, { name })}
                      disabled={row === last}
                      onClick={() => move(layer, 'down')}
                    >
                      <Icon name="chevronDown" size={16} />
                    </button>
                  </span>
                  <button
                    type="button"
                    className="ie-layer-toggle"
                    aria-label={t(hidden ? messages.show : messages.hide, {
                      name,
                    })}
                    title={t(hidden ? messages.show : messages.hide, { name })}
                    onClick={() => onToggle(layer.id, { visible: hidden })}
                  >
                    <Icon name={hidden ? 'eyeOff' : 'eye'} size={18} />
                  </button>
                  <button
                    type="button"
                    className="ie-layer-toggle"
                    aria-label={t(
                      layer.locked ? messages.unlock : messages.lock,
                      { name },
                    )}
                    title={t(layer.locked ? messages.unlock : messages.lock, {
                      name,
                    })}
                    onClick={() =>
                      onToggle(layer.id, { locked: !layer.locked })
                    }
                  >
                    <Icon name={layer.locked ? 'lock' : 'unlock'} size={18} />
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </nav>
  );
}

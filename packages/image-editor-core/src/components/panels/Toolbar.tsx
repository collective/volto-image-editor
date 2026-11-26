import { useEffect, useId, useRef, useState } from 'react';
import type { ShapeKind } from '../../model/types';
import messages from '../../i18n/messages';
import { useTranslate } from '../../i18n/translator';
import { ToolButton } from '../controls/controls';
import { Icon } from '../icons';

export const SHAPES: ShapeKind[] = [
  'rectangle',
  'ellipse',
  'triangle',
  'arrow',
  'line',
  'star',
];

export interface ToolbarProps {
  tools: {
    images: boolean;
    siteImages: boolean;
    text: boolean;
    shapes: boolean;
  };
  hasSelection: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canForward: boolean;
  canBackward: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoom: number;
  saving: boolean;
  /** Most actions wait while a crop is in progress. */
  busy: boolean;
  onAddImage: () => void;
  onAddSiteImage: () => void;
  onAddText: () => void;
  onAddShape: (shape: ShapeKind) => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onForward: () => void;
  onBackward: () => void;
  onZoom: (direction: 1 | -1) => void;
  onFit: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** The shapes, in a menu that opens below its button. */
function ShapeMenu({
  onAdd,
  disabled,
}: {
  onAdd: (shape: ShapeKind) => void;
  disabled: boolean;
}) {
  const t = useTranslate();
  const id = useId();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    wrapper.current
      ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
      ?.focus();
    const close = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const closeAndFocus = () => {
    setOpen(false);
    wrapper.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };

  return (
    <div className="ie-menu-wrapper" ref={wrapper}>
      <ToolButton
        label={t(messages.addShape)}
        icon="shapes"
        disabled={disabled}
        expanded={open}
        controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          id={id}
          className="ie-menu"
          role="menu"
          tabIndex={-1}
          aria-label={t(messages.addShape)}
          onKeyDown={(event) => {
            const items = Array.from(
              wrapper.current?.querySelectorAll<HTMLButtonElement>(
                '[role="menuitem"]',
              ) ?? [],
            );
            const index = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const go = (next: number) =>
              items[(next + items.length) % items.length]?.focus();
            if (event.key === 'Escape') {
              event.stopPropagation();
              closeAndFocus();
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight')
              go(index + 1);
            else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
              go(index - 1);
            else if (event.key === 'Home') go(0);
            else if (event.key === 'End') go(items.length - 1);
            else if (event.key === 'Tab') setOpen(false);
            else return;
            if (event.key !== 'Tab') event.preventDefault();
          }}
        >
          {SHAPES.map((shape) => (
            <button
              key={shape}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="ie-menu-item"
              onClick={() => {
                onAdd(shape);
                closeAndFocus();
              }}
            >
              <Icon name={shape} size={20} />
              {t(messages[`shape_${shape}`])}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Adding layers, editing, zoom, and the cancel and save pair. */
export default function Toolbar(props: ToolbarProps) {
  const t = useTranslate();
  const { tools, busy } = props;
  return (
    <div className="ie-toolbar" role="toolbar" aria-label={t(messages.toolbar)}>
      <div className="ie-toolbar-group">
        {tools.images && (
          <ToolButton
            label={t(messages.addImage)}
            icon="image"
            onClick={props.onAddImage}
            disabled={busy}
          />
        )}
        {tools.siteImages && (
          <ToolButton
            label={t(messages.addSiteImage)}
            icon="siteImage"
            onClick={props.onAddSiteImage}
            disabled={busy}
          />
        )}
        {tools.text && (
          <ToolButton
            label={t(messages.addText)}
            icon="text"
            onClick={props.onAddText}
            disabled={busy}
          />
        )}
        {tools.shapes && <ShapeMenu onAdd={props.onAddShape} disabled={busy} />}
      </div>
      <div className="ie-toolbar-group">
        <ToolButton
          label={t(messages.undo)}
          icon="undo"
          shortcut="Control+Z"
          onClick={props.onUndo}
          disabled={!props.canUndo || busy}
        />
        <ToolButton
          label={t(messages.redo)}
          icon="redo"
          shortcut="Control+Shift+Z"
          onClick={props.onRedo}
          disabled={!props.canRedo || busy}
        />
        <ToolButton
          label={t(messages.duplicate)}
          icon="duplicate"
          shortcut="Control+D"
          onClick={props.onDuplicate}
          disabled={!props.hasSelection || busy}
        />
        <ToolButton
          label={t(messages.bringForward)}
          icon="forward"
          shortcut="Control+]"
          onClick={props.onForward}
          disabled={!props.canForward || busy}
        />
        <ToolButton
          label={t(messages.sendBackward)}
          icon="backward"
          shortcut="Control+["
          onClick={props.onBackward}
          disabled={!props.canBackward || busy}
        />
        <ToolButton
          label={t(messages.delete)}
          icon="delete"
          shortcut="Delete"
          onClick={props.onDelete}
          disabled={!props.hasSelection || busy}
        />
      </div>
      <div className="ie-toolbar-group">
        <ToolButton
          label={t(messages.zoomOut)}
          icon="zoomOut"
          shortcut="-"
          onClick={() => props.onZoom(-1)}
          disabled={!props.canZoomOut}
        />
        <span className="ie-zoom">
          {t(messages.zoomLevel, { percent: Math.round(props.zoom * 100) })}
        </span>
        <ToolButton
          label={t(messages.zoomIn)}
          icon="zoomIn"
          shortcut="+"
          onClick={() => props.onZoom(1)}
          disabled={!props.canZoomIn}
        />
        <ToolButton
          label={t(messages.zoomFit)}
          icon="fit"
          shortcut="0"
          onClick={props.onFit}
        />
      </div>
      <div className="ie-toolbar-group ie-toolbar-end">
        <ToolButton
          label={t(messages.cancel)}
          icon="close"
          onClick={props.onCancel}
          showLabel
        />
        <ToolButton
          label={t(props.saving ? messages.saving : messages.save)}
          icon="check"
          onClick={props.onSave}
          disabled={props.saving || busy}
          variant="primary"
          showLabel
        />
      </div>
    </div>
  );
}

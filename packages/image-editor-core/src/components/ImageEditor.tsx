import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  designFromImage,
  emptyDesign,
  mergeSettings,
  newImageLayer,
  newShapeLayer,
  newTextLayer,
} from '../model/defaults';
import { editorReducer, initEditor, nextZoom } from '../model/editorState';
import type { EditorAction } from '../model/editorState';
import { FULL_CROP } from '../model/geometry';
import { findLayer, reorderIndex, stackPosition } from '../model/ops';
import type { ReorderTarget } from '../model/ops';
import type {
  Design,
  EditorServices,
  EditorSettings,
  EditorSettingsInput,
  ImageSearchResult,
  Layer,
  LayerPatch,
  SaveResult,
  ShapeKind,
} from '../model/types';
import { exportDesign } from '../render/export';
import {
  ACCEPTED_TYPES,
  loadImage,
  naturalSize,
  readImageFile,
  urlToDataUrl,
} from '../render/images';
import { extractAlphaMask } from '../render/mask';
import messages from '../i18n/messages';
import type { Message } from '../i18n/messages';
import {
  TranslateContext,
  createTranslator,
  loadCatalog,
  useTranslate,
} from '../i18n/translator';
import type { Translate, Values } from '../i18n/translator';
import { EnvironmentContext } from './context';
import type { EditorComponents } from './context';
import ModalDialog from './ModalDialog';
import LayersPanel, { layerName } from './panels/LayersPanel';
import PropertiesPanel from './panels/PropertiesPanel';
import type { OutputOptions } from './panels/PropertiesPanel';
import Toolbar from './panels/Toolbar';
import SiteImageDialog from './SiteImageDialog';
import Stage from './Stage';

export interface ImageEditorProps {
  /** A design saved before, to edit its layers again. */
  design?: Design | null;
  /** The image to start from when there is no design. */
  src?: string | null;
  /** The image's content type, to save in the same format. */
  sourceType?: string;
  settings?: EditorSettingsInput;
  services?: EditorServices;
  /** The language of the editor, such as `pt-br`; English by default. */
  locale?: string;
  /** A translation function of the host, used instead of the catalogs. */
  translate?: Translate;
  /** The dialog's title. */
  title?: string;
  /** Parts of the editor replaced by the host's own, such as its color picker. */
  components?: EditorComponents;
  onSave: (result: SaveResult) => void | Promise<void>;
  onCancel: () => void;
}

const identity = (src: string) => src;

const isTypingTarget = (target: EventTarget | null) => {
  const node = target as HTMLElement | null;
  if (!node || !node.tagName) return false;
  if (node.isContentEditable) return true;
  if (node.tagName === 'TEXTAREA' || node.tagName === 'SELECT') return true;
  if (node.tagName !== 'INPUT') return false;
  const type = (node as HTMLInputElement).type;
  return !['button', 'checkbox', 'radio', 'range', 'color', 'file'].includes(
    type,
  );
};

/** Uses the host's translation, or loads the editor's own catalog. */
function useTranslator(locale?: string, translate?: Translate): Translate {
  const [catalogTranslate, setCatalogTranslate] = useState<Translate>(() =>
    createTranslator(),
  );
  useEffect(() => {
    if (translate) return undefined;
    let active = true;
    loadCatalog(locale).then((catalog) => {
      if (active) setCatalogTranslate(() => createTranslator(catalog));
    });
    return () => {
      active = false;
    };
  }, [locale, translate]);
  return translate ?? catalogTranslate;
}

/** Loads the starting design: the saved one, the image, or an empty canvas. */
function useInitialDesign(
  design: Design | null | undefined,
  src: string | null | undefined,
  resolveUrl: (src: string) => string,
  maxSize: number,
): { initial: Design | null; failed: boolean } {
  const [state, setState] = useState<{
    initial: Design | null;
    failed: boolean;
  }>(() => ({
    initial: design ?? (src ? null : emptyDesign()),
    failed: false,
  }));
  useEffect(() => {
    if (design || !src) return undefined;
    let active = true;
    naturalSize(resolveUrl(src))
      .then((natural) => {
        if (active)
          setState({
            initial: designFromImage(src, natural, maxSize),
            failed: false,
          });
      })
      .catch(() => {
        if (active) setState({ initial: null, failed: true });
      });
    return () => {
      active = false;
    };
    // The editor starts once; later changes of the props do not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

/**
 * A layered image editor in a modal dialog: images, text and shapes on a
 * canvas, saved as a flattened image and as a design to edit again.
 */
export default function ImageEditor(props: ImageEditorProps) {
  const t = useTranslator(props.locale, props.translate);
  const settings = useMemo(
    () => mergeSettings(props.settings),
    [props.settings],
  );
  const resolveUrl = props.services?.resolveUrl ?? identity;
  const { initial, failed } = useInitialDesign(
    props.design,
    props.src,
    resolveUrl,
    settings.maxCanvasSize,
  );
  const titleId = useId();
  // Escape asks the editor to cancel, as its Cancel button does.
  const cancelRef = useRef<(() => void) | null>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const environment = useMemo(
    () => ({
      components: props.components ?? {},
      palette: settings.colors,
      portalContainer: dialog,
    }),
    [props.components, settings.colors, dialog],
  );
  const editor = (
    <TranslateContext.Provider value={t}>
      <EnvironmentContext.Provider value={environment}>
        <ModalDialog
          ref={setDialog}
          className="ie-editor"
          labelledBy={titleId}
          onCancel={() => (cancelRef.current ?? props.onCancel)()}
        >
          {initial ? (
            <Editor
              {...props}
              titleId={titleId}
              initial={initial}
              settings={settings}
              resolveUrl={resolveUrl}
              cancelRef={cancelRef}
            />
          ) : (
            <div className="ie-loading">
              <h1 id={titleId} className="ie-title">
                {props.title ?? t(messages.editor)}
              </h1>
              <p role={failed ? 'alert' : 'status'}>
                {t(failed ? messages.imageError : messages.imageLoading)}
              </p>
              {failed && (
                <button
                  type="button"
                  className="ie-button"
                  onClick={props.onCancel}
                >
                  {t(messages.close)}
                </button>
              )}
            </div>
          )}
        </ModalDialog>
      </EnvironmentContext.Provider>
    </TranslateContext.Provider>
  );
  // Outside the host's page tree: the editor is often opened from a form,
  // and its fields and buttons must not belong to it.
  return typeof document === 'undefined'
    ? editor
    : createPortal(editor, document.body);
}

interface EditorProps extends Omit<ImageEditorProps, 'settings'> {
  titleId: string;
  cancelRef: { current: (() => void) | null };
  initial: Design;
  settings: EditorSettings;
  resolveUrl: (src: string) => string;
}

function Editor({
  titleId,
  initial,
  settings,
  resolveUrl,
  services,
  sourceType,
  title,
  onSave,
  onCancel,
  cancelRef,
}: EditorProps) {
  const t = useTranslate();
  const [state, dispatchRaw] = useReducer(editorReducer, initial, (design) =>
    initEditor(design, 1),
  );
  const design = state.history.present;
  const selected = findLayer(design, state.selection);
  const [announcement, setAnnouncement] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [siteImages, setSiteImages] = useState(false);
  const [output, setOutput] = useState<OutputOptions>({
    format: settings.exportFormat,
    quality: settings.exportQuality,
  });
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const helpId = useId();
  const textFieldId = useId();
  const cropHelpId = useId();
  const dirty = state.history.past.length > 0;

  const announce = useCallback(
    (message: Message, values?: Values) => {
      // A changed string is announced again, even with the same words.
      setAnnouncement((previous) => {
        const text = t(message, values);
        return previous === text ? `${text} ` : text;
      });
    },
    [t],
  );

  const dispatch = useCallback(
    (action: EditorAction) => dispatchRaw(action),
    [],
  );

  // Zoom to fit: the canvas fills the stage, as far as it can.
  const fit = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || stage.clientWidth <= 48 || stage.clientHeight <= 48) return;
    const zoom = Math.min(
      (stage.clientWidth - 48) / design.width,
      (stage.clientHeight - 48) / design.height,
    );
    dispatch({
      type: 'zoom',
      zoom: Math.max(0.02, Math.min(4, Math.floor(zoom * 100) / 100)),
    });
  }, [design.width, design.height, dispatch]);
  // Fit once the stage has its size: the dialog opens after this mounts.
  const fitted = useRef(false);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const first = () => {
      if (fitted.current || stage.clientWidth <= 48) return;
      fitted.current = true;
      fit();
    };
    if (typeof ResizeObserver === 'undefined') {
      first();
      return undefined;
    }
    const observer = new ResizeObserver(first);
    observer.observe(stage);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoomBy = useCallback(
    (direction: 1 | -1) => {
      const zoom = nextZoom(settings.zoomSteps, state.zoom, direction);
      dispatch({ type: 'zoom', zoom });
    },
    [settings.zoomSteps, state.zoom, dispatch],
  );

  // Control (or Command) and the wheel zoom the stage.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? 1 : -1);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const select = useCallback(
    (id: string | null) => {
      dispatch({ type: 'select', id });
      const layer = findLayer(design, id);
      if (layer)
        announce(messages.selected, {
          name: layerName(layer, t),
          position: stackPosition(design, layer.id),
          count: design.layers.length,
        });
    },
    [announce, design, dispatch, t],
  );

  const addLayer = useCallback(
    (layer: Layer) => {
      dispatch({ type: 'add', layer });
      announce(messages.added, { name: layerName(layer, t) });
    },
    [announce, dispatch, t],
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      const images = files.filter((file) => ACCEPTED_TYPES.includes(file.type));
      if (!images.length) {
        setError(t(messages.fileError));
        return;
      }
      setError(null);
      for (const file of images) {
        try {
          const read = await readImageFile(file, settings.maxCanvasSize);
          const layer = newImageLayer(design, read.src, read);
          addLayer({
            ...layer,
            name: file.name.replace(/\.[^.]+$/, '') || undefined,
          });
        } catch {
          setError(t(messages.imageError));
        }
      }
    },
    [addLayer, design, settings.maxCanvasSize, t],
  );

  const addSiteImage = useCallback(
    async (result: ImageSearchResult) => {
      setSiteImages(false);
      try {
        const natural = await naturalSize(resolveUrl(result.url));
        addLayer({
          ...newImageLayer(design, result.url, natural),
          name: result.title,
        });
      } catch {
        setError(t(messages.imageError));
      }
    },
    [addLayer, design, resolveUrl, t],
  );

  const remove = useCallback(() => {
    if (!selected) return;
    dispatch({ type: 'remove', id: selected.id });
    announce(messages.removed, { name: layerName(selected, t) });
  }, [announce, dispatch, selected, t]);

  const duplicate = useCallback(() => {
    if (!selected) return;
    dispatch({ type: 'duplicate', id: selected.id });
    announce(messages.duplicated, { name: layerName(selected, t) });
  }, [announce, dispatch, selected, t]);

  const reorder = useCallback(
    (id: string, target: ReorderTarget) => {
      const layer = findLayer(design, id);
      if (!layer) return;
      dispatch({ type: 'reorder', id, target });
      const to = reorderIndex(design, design.layers.indexOf(layer), target);
      announce(messages.movedTo, {
        name: layerName(layer, t),
        position: design.layers.length - to,
        count: design.layers.length,
      });
    },
    [announce, design, dispatch, t],
  );

  const changeLayer = useCallback(
    (patch: LayerPatch, key?: string) => {
      if (selected) dispatch({ type: 'update', id: selected.id, patch, key });
    },
    [dispatch, selected],
  );

  const cancel = useCallback(() => {
    if (state.crop) {
      dispatch({ type: 'cancelCrop' });
      return;
    }
    if (state.maskEdit) {
      dispatch({ type: 'endMask' });
      return;
    }
    // A blocking question is what discarding unsaved work calls for.
    // eslint-disable-next-line no-alert
    if (!dirty || window.confirm(t(messages.confirmDiscard))) onCancel();
  }, [dirty, dispatch, onCancel, state.crop, state.maskEdit, t]);
  useEffect(() => {
    cancelRef.current = cancel;
    return () => {
      cancelRef.current = null;
    };
  }, [cancel, cancelRef]);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const { dataUrl, contentType } = await exportDesign(design, {
        resolveUrl,
        format: output.format,
        quality: output.quality,
        sourceType,
      });
      await onSave({
        dataUrl,
        contentType,
        width: design.width,
        height: design.height,
        design,
      });
    } catch (reason) {
      const detail = (reason as Error)?.message ?? String(reason);
      setError(t(messages.saveError, { detail }));
      setSaving(false);
    }
  }, [design, onSave, output, resolveUrl, sourceType, t]);

  const removeBackground = useCallback(async () => {
    if (selected?.type !== 'image' || !services?.removeBackground) return;
    setRemoving(true);
    setError(null);
    announce(messages.removingBackground);
    try {
      const baseSrc = selected.originalSrc ?? selected.src;
      const source = await urlToDataUrl(resolveUrl(baseSrc));
      const result = await services.removeBackground(source);
      let alphaMask: string | null = null;
      try {
        const [origImg, outImg] = await Promise.all([
          loadImage(resolveUrl(baseSrc)),
          loadImage(result),
        ]);
        const w = origImg.naturalWidth || outImg.naturalWidth;
        const h = origImg.naturalHeight || outImg.naturalHeight;
        if (w > 0 && h > 0) alphaMask = extractAlphaMask(outImg, w, h);
      } catch {
        alphaMask = null;
      }
      dispatch({
        type: 'update',
        id: selected.id,
        patch: alphaMask
          ? {
              src: baseSrc,
              originalSrc: undefined,
              alphaMask,
            }
          : {
              src: result,
              originalSrc: baseSrc,
              alphaMask: undefined,
            },
      });
      announce(messages.backgroundRemoved);
    } catch (reason) {
      setError(
        t(messages.backgroundError, {
          detail: (reason as Error)?.message ?? '',
        }),
      );
    } finally {
      setRemoving(false);
    }
  }, [announce, dispatch, resolveUrl, selected, services, t]);

  const activate = useCallback(
    (id: string) => {
      const layer = findLayer(design, id);
      if (layer?.type === 'image' && settings.tools.crop)
        dispatch({ type: 'startCrop', id });
      if (layer?.type === 'text') document.getElementById(textFieldId)?.focus();
    },
    [design, dispatch, settings.tools.crop, textFieldId],
  );

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (isTypingTarget(event.target) || state.crop) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key;
    const inList = !!(event.target as HTMLElement).closest?.(
      '.ie-layers, [role="menu"]',
    );
    let handled = true;
    if (mod && key.toLowerCase() === 'z') {
      dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
      announce(event.shiftKey ? messages.redone : messages.undone);
    } else if (mod && key.toLowerCase() === 'y') {
      dispatch({ type: 'redo' });
      announce(messages.redone);
    } else if (mod && key.toLowerCase() === 'd') duplicate();
    else if (mod && key === ']' && selected) reorder(selected.id, 'up');
    else if (mod && key === '[' && selected) reorder(selected.id, 'down');
    else if (mod) handled = false;
    else if ((key === 'Delete' || key === 'Backspace') && selected) remove();
    else if (key === '+' || key === '=') zoomBy(1);
    else if (key === '-') zoomBy(-1);
    else if (key === '0') fit();
    else if (key.startsWith('Arrow') && selected && !inList && !event.altKey) {
      const step = event.shiftKey ? settings.bigNudge : settings.nudge;
      const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0;
      const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0;
      dispatch({ type: 'nudge', id: selected.id, dx, dy });
      announce(messages.position, {
        name: layerName(selected, t),
        x: Math.round(selected.x + dx),
        y: Math.round(selected.y + dy),
      });
    } else handled = false;
    if (handled) event.preventDefault();
  };

  // Images pasted while the editor is open become layers.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length) {
        event.preventDefault();
        addFiles(files);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addFiles]);

  const cropping = state.crop ? findLayer(design, state.crop.id) : null;
  const cropImageRatio = (() => {
    if (cropping?.type !== 'image') return 1;
    const crop = cropping.crop ?? FULL_CROP;
    return cropping.width / crop.width / (cropping.height / crop.height);
  })();
  const index = selected ? design.layers.indexOf(selected) : -1;
  const busy = !!state.crop;

  return (
    // The editor's keyboard shortcuts, for whatever has the focus in it.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="ie-shell" onKeyDown={onKeyDown}>
      <header className="ie-header">
        <h1 id={titleId} className="ie-title">
          {title ?? t(messages.editor)}
        </h1>
        <Toolbar
          tools={{
            images: settings.tools.images,
            siteImages: settings.tools.images && !!services?.searchImages,
            text: settings.tools.text,
            shapes: settings.tools.shapes,
          }}
          hasSelection={!!selected}
          canUndo={state.history.past.length > 0}
          canRedo={state.history.future.length > 0}
          canForward={index >= 0 && index < design.layers.length - 1}
          canBackward={index > 0}
          canZoomIn={
            state.zoom < settings.zoomSteps[settings.zoomSteps.length - 1]
          }
          canZoomOut={state.zoom > settings.zoomSteps[0]}
          zoom={state.zoom}
          saving={saving}
          busy={busy}
          onAddImage={() => fileInput.current?.click()}
          onAddSiteImage={() => setSiteImages(true)}
          onAddText={() =>
            addLayer(
              newTextLayer(design, t(messages.newText), settings.fonts[0]),
            )
          }
          onAddShape={(shape: ShapeKind) =>
            addLayer(newShapeLayer(design, shape))
          }
          onUndo={() => {
            dispatch({ type: 'undo' });
            announce(messages.undone);
          }}
          onRedo={() => {
            dispatch({ type: 'redo' });
            announce(messages.redone);
          }}
          onDuplicate={duplicate}
          onDelete={remove}
          onForward={() => selected && reorder(selected.id, 'up')}
          onBackward={() => selected && reorder(selected.id, 'down')}
          onZoom={zoomBy}
          onFit={fit}
          onCancel={cancel}
          onSave={save}
        />
      </header>
      <p id={helpId} className="ie-visually-hidden">
        {t(messages.editorHelp)}
      </p>
      <p className="ie-visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {state.crop && cropping && (
        <p id={cropHelpId} className="ie-visually-hidden" aria-live="polite">
          {t(messages.cropping, { name: layerName(cropping, t) })}
        </p>
      )}
      {error && (
        <div className="ie-banner" role="alert">
          {error}
        </div>
      )}
      <div className="ie-body">
        <LayersPanel
          layers={design.layers}
          selection={state.selection}
          resolveUrl={resolveUrl}
          onSelect={select}
          onToggle={(id, patch) => dispatch({ type: 'update', id, patch })}
          onReorder={reorder}
        />
        <Stage
          ref={stageRef}
          design={design}
          zoom={state.zoom}
          selection={state.selection}
          crop={state.crop}
          maskEdit={state.maskEdit}
          cropImageRatio={cropImageRatio}
          snapTolerance={settings.snapTolerance}
          resolveUrl={resolveUrl}
          describedBy={helpId}
          cropDescribedBy={cropHelpId}
          onSelect={select}
          onChange={(id, patch, key) =>
            dispatch({ type: 'update', id, patch, key })
          }
          onEndChange={() => dispatch({ type: 'seal' })}
          onCropChange={(draft) => dispatch({ type: 'cropDraft', draft })}
          onCropApply={() => dispatch({ type: 'applyCrop' })}
          onCropCancel={() => dispatch({ type: 'cancelCrop' })}
          onMaskChange={(id, alphaMask) =>
            dispatch({ type: 'update', id, patch: { alphaMask } })
          }
          onMaskEnd={() => dispatch({ type: 'endMask' })}
          onActivate={activate}
          onFiles={addFiles}
        />
        <PropertiesPanel
          design={design}
          layer={selected}
          settings={settings}
          crop={state.crop}
          maskEdit={state.maskEdit}
          cropImageRatio={cropImageRatio}
          output={output}
          canRemoveBackground={
            settings.tools.backgroundRemoval && !!services?.removeBackground
          }
          removingBackground={removing}
          textFieldId={textFieldId}
          onLayer={changeLayer}
          onCanvas={(patch, key) => dispatch({ type: 'canvas', patch, key })}
          onFitCanvas={() => dispatch({ type: 'fitCanvas' })}
          onSeal={() => dispatch({ type: 'seal' })}
          onOutput={setOutput}
          onStartCrop={() =>
            selected && dispatch({ type: 'startCrop', id: selected.id })
          }
          onCropRatio={(ratio, draft) =>
            dispatch({ type: 'cropRatio', ratio, draft })
          }
          onApplyCrop={() => dispatch({ type: 'applyCrop' })}
          onCancelCrop={() => dispatch({ type: 'cancelCrop' })}
          onStartMask={(tool) =>
            selected && dispatch({ type: 'startMask', id: selected.id, tool })
          }
          onMaskOptions={(patch) => dispatch({ type: 'maskOptions', patch })}
          onEndMask={() => dispatch({ type: 'endMask' })}
          onRemoveBackground={removeBackground}
          onRestoreBackground={() =>
            selected?.type === 'image' &&
            (selected.alphaMask || selected.originalSrc) &&
            dispatch({
              type: 'update',
              id: selected.id,
              patch: {
                ...(selected.originalSrc
                  ? { src: selected.originalSrc, originalSrc: undefined }
                  : {}),
                alphaMask: undefined,
              },
            })
          }
        />
      </div>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        multiple
        hidden
        tabIndex={-1}
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = '';
        }}
      />
      {siteImages && services?.searchImages && (
        <SiteImageDialog
          searchImages={services.searchImages}
          resolveUrl={resolveUrl}
          onPick={addSiteImage}
          onClose={() => setSiteImages(false)}
        />
      )}
    </div>
  );
}

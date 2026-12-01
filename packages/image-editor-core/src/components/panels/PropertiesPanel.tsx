import { useId, useState } from 'react';
import type {
  CropSession,
  MaskBrushShape,
  MaskSession,
  MaskTool,
} from '../../model/editorState';
import { fitCropRatio } from '../../model/geometry';
import type {
  Crop,
  Design,
  EditorSettings,
  ExportFormat,
  ImageLayer,
  ImageMask,
  Layer,
  LayerPatch,
  ShapeLayer,
  TextAlign,
  TextLayer,
} from '../../model/types';
import { NO_FILTERS } from '../../render/filters';
import messages from '../../i18n/messages';
import { useTranslate } from '../../i18n/translator';
import {
  ColorField,
  NumberField,
  Section,
  Segmented,
  SelectField,
  Slider,
  TextField,
  ToggleIcon,
  ToolButton,
} from '../controls/controls';
import { layerName } from './LayersPanel';

type Change = (patch: LayerPatch, key?: string) => void;

export interface OutputOptions {
  format: ExportFormat;
  quality: number;
}

export interface PropertiesPanelProps {
  design: Design;
  layer: Layer | null;
  settings: EditorSettings;
  crop: CropSession | null;
  maskEdit: MaskSession | null;
  /** The whole image's width / height, for the layer being cropped. */
  cropImageRatio: number;
  output: OutputOptions;
  canRemoveBackground: boolean;
  removingBackground: boolean;
  /** The id given to the text content field, to focus it. */
  textFieldId: string;
  onLayer: Change;
  onFitCanvas: () => void;
  onCanvas: (
    patch: Partial<Pick<Design, 'width' | 'height' | 'background'>>,
    key?: string,
  ) => void;
  onSeal: () => void;
  onOutput: (output: OutputOptions) => void;
  onStartCrop: () => void;
  onCropRatio: (ratio: number | null, draft: Crop) => void;
  onApplyCrop: () => void;
  onCancelCrop: () => void;
  onStartMask: (tool?: MaskTool) => void;
  onMaskOptions: (patch: Partial<Omit<MaskSession, 'id'>>) => void;
  onEndMask: () => void;
  onRemoveBackground: () => void;
  onRestoreBackground: () => void;
}

const RATIOS: Array<[string, number | null | 'original']> = [
  ['free', null],
  ['original', 'original'],
  ['1:1', 1],
  ['4:3', 4 / 3],
  ['3:4', 3 / 4],
  ['16:9', 16 / 9],
  ['9:16', 9 / 16],
];

function CanvasProperties({
  design,
  settings,
  output,
  onCanvas,
  onOutput,
  onFitCanvas,
}: Pick<
  PropertiesPanelProps,
  'design' | 'settings' | 'output' | 'onCanvas' | 'onOutput' | 'onFitCanvas'
>) {
  const t = useTranslate();
  const [keep, setKeep] = useState(false);
  const preset =
    settings.canvasPresets.find(
      (item) => item.width === design.width && item.height === design.height,
    )?.label ?? '';
  const max = settings.maxCanvasSize;
  const resize = (width: number, height: number) =>
    onCanvas(
      { width: Math.round(width), height: Math.round(height) },
      'canvas-size',
    );
  return (
    <>
      <Section title={t(messages.size)}>
        <SelectField
          label={t(messages.preset)}
          value={preset}
          options={[
            { value: '', label: t(messages.customSize) },
            ...settings.canvasPresets.map((item) => ({
              value: item.label,
              label: `${item.label} (${item.width} × ${item.height})`,
            })),
          ]}
          onChange={(label) => {
            const chosen = settings.canvasPresets.find(
              (item) => item.label === label,
            );
            if (chosen)
              onCanvas({ width: chosen.width, height: chosen.height });
          }}
        />
        <div className="ie-row">
          <NumberField
            label={t(messages.width)}
            value={design.width}
            min={1}
            max={max}
            unit={t(messages.pixels)}
            onChange={(width) =>
              resize(
                width,
                keep ? (width * design.height) / design.width : design.height,
              )
            }
          />
          <NumberField
            label={t(messages.height)}
            value={design.height}
            min={1}
            max={max}
            unit={t(messages.pixels)}
            onChange={(height) =>
              resize(
                keep ? (height * design.width) / design.height : design.width,
                height,
              )
            }
          />
        </div>
        <label className="ie-check">
          <input
            type="checkbox"
            checked={keep}
            onChange={(event) => setKeep(event.target.checked)}
          />
          {t(messages.keepProportions)}
        </label>
        <div className="ie-actions">
          <ToolButton
            label={t(messages.fitToContent)}
            icon="fit"
            showLabel
            disabled={!design.layers.length}
            onClick={onFitCanvas}
          />
        </div>
      </Section>
      <Section title={t(messages.background)}>
        <ColorField
          label={t(messages.color)}
          value={design.background}
          noneLabel={t(messages.transparent)}
          onChange={(background) =>
            onCanvas({ background }, 'canvas-background')
          }
        />
      </Section>
      <Section title={t(messages.output)}>
        <SelectField<ExportFormat>
          label={t(messages.format)}
          value={output.format}
          options={[
            { value: 'auto', label: t(messages.formatAuto) },
            { value: 'image/png', label: 'PNG' },
            { value: 'image/jpeg', label: 'JPEG' },
            { value: 'image/webp', label: 'WebP' },
            { value: 'image/gif', label: 'GIF' },
          ]}
          onChange={(format) => onOutput({ ...output, format })}
        />
        {output.format !== 'image/png' && output.format !== 'image/gif' && (
          <Slider
            label={t(messages.quality)}
            value={output.quality}
            min={1}
            max={100}
            unit={t(messages.percent)}
            onChange={(quality) => onOutput({ ...output, quality })}
          />
        )}
      </Section>
    </>
  );
}

function CommonProperties({
  design,
  layer,
  onLayer,
  onSeal,
}: {
  design: Design;
  layer: Layer;
  onLayer: Change;
  onSeal: () => void;
}) {
  const t = useTranslate();
  const px = t(messages.pixels);
  const isText = layer.type === 'text';
  return (
    <Section title={t(messages.positionAndSize)}>
      <div className="ie-row">
        <NumberField
          label={t(messages.x)}
          value={layer.x}
          unit={px}
          onChange={(x) => onLayer({ x }, `x:${layer.id}`)}
        />
        <NumberField
          label={t(messages.y)}
          value={layer.y}
          unit={px}
          onChange={(y) => onLayer({ y }, `y:${layer.id}`)}
        />
      </div>
      <div className="ie-row">
        <NumberField
          label={t(messages.width)}
          value={layer.width}
          min={1}
          unit={px}
          onChange={(width) => onLayer({ width }, `w:${layer.id}`)}
        />
        <NumberField
          label={t(messages.height)}
          value={layer.height}
          min={1}
          unit={px}
          disabled={isText}
          onChange={(height) => onLayer({ height }, `h:${layer.id}`)}
        />
      </div>
      <div className="ie-row">
        <NumberField
          label={t(messages.rotation)}
          value={layer.rotation ?? 0}
          min={-360}
          max={360}
          unit={t(messages.degrees)}
          onChange={(rotation) => onLayer({ rotation }, `r:${layer.id}`)}
        />
      </div>
      <Slider
        label={t(messages.opacity)}
        value={Math.round((layer.opacity ?? 1) * 100)}
        min={0}
        max={100}
        unit={t(messages.percent)}
        onChange={(value) =>
          onLayer({ opacity: value / 100 }, `opacity:${layer.id}`)
        }
        onCommit={onSeal}
      />
      <div className="ie-actions">
        <ToolButton
          label={t(messages.center)}
          icon="center"
          showLabel
          onClick={() =>
            onLayer({
              x: Math.round((design.width - layer.width) / 2),
              y: Math.round((design.height - layer.height) / 2),
            })
          }
        />
        {layer.type === 'image' && (
          <ToolButton
            label={t(messages.fill)}
            icon="fill"
            showLabel
            onClick={() => {
              const scale = Math.max(
                design.width / layer.width,
                design.height / layer.height,
              );
              const width = Math.round(layer.width * scale);
              const height = Math.round(layer.height * scale);
              onLayer({
                width,
                height,
                rotation: 0,
                x: Math.round((design.width - width) / 2),
                y: Math.round((design.height - height) / 2),
              });
            }}
          />
        )}
      </div>
    </Section>
  );
}

function CropControls({
  crop,
  imageRatio,
  onCropRatio,
  onApplyCrop,
  onCancelCrop,
}: {
  crop: CropSession;
  imageRatio: number;
  onCropRatio: PropertiesPanelProps['onCropRatio'];
  onApplyCrop: () => void;
  onCancelCrop: () => void;
}) {
  const t = useTranslate();
  const current =
    RATIOS.find(([, ratio]) =>
      ratio === 'original' ? crop.ratio === imageRatio : ratio === crop.ratio,
    )?.[0] ?? 'free';
  return (
    <Section title={t(messages.crop)}>
      <Segmented
        label={t(messages.aspectRatio)}
        value={current}
        options={RATIOS.map(([key]) => ({
          value: key,
          label:
            key === 'free'
              ? t(messages.ratioFree)
              : key === 'original'
                ? t(messages.ratioOriginal)
                : key,
        }))}
        onChange={(key) => {
          const found = RATIOS.find(([name]) => name === key)?.[1] ?? null;
          const ratio = found === 'original' ? imageRatio : found;
          onCropRatio(
            ratio,
            ratio ? fitCropRatio(crop.draft, ratio, imageRatio) : crop.draft,
          );
        }}
      />
      <div className="ie-actions">
        <ToolButton
          label={t(messages.resetCrop)}
          icon="reset"
          showLabel
          onClick={() =>
            onCropRatio(
              crop.ratio,
              crop.ratio
                ? fitCropRatio(
                    { x: 0, y: 0, width: 1, height: 1 },
                    crop.ratio,
                    imageRatio,
                  )
                : { x: 0, y: 0, width: 1, height: 1 },
            )
          }
        />
      </div>
      <div className="ie-actions">
        <ToolButton
          label={t(messages.cancelCrop)}
          icon="close"
          showLabel
          onClick={onCancelCrop}
        />
        <ToolButton
          label={t(messages.applyCrop)}
          icon="check"
          showLabel
          variant="primary"
          onClick={onApplyCrop}
        />
      </div>
    </Section>
  );
}

function MaskControls({
  layer,
  session,
  canRemoveBackground,
  removingBackground,
  onMaskOptions,
  onRemoveBackground,
  onRestoreBackground,
  onEndMask,
}: {
  layer: ImageLayer;
  session: MaskSession;
  canRemoveBackground: boolean;
  removingBackground: boolean;
  onMaskOptions: PropertiesPanelProps['onMaskOptions'];
  onRemoveBackground: () => void;
  onRestoreBackground: () => void;
  onEndMask: () => void;
}) {
  const t = useTranslate();
  const isWand = session.tool === 'wandErase' || session.tool === 'wandRestore';
  const hasEdits = !!(layer.alphaMask || layer.originalSrc);
  return (
    <Section title={t(messages.background)}>
      <p className="ie-hint">{t(messages.maskHelp)}</p>
      {canRemoveBackground && (
        <div className="ie-actions">
          <ToolButton
            label={t(
              removingBackground
                ? messages.removingBackground
                : messages.removeBackground,
            )}
            icon="magic"
            showLabel
            disabled={removingBackground || layer.locked}
            onClick={onRemoveBackground}
          />
        </div>
      )}
      <Segmented<MaskTool>
        label={t(messages.maskTool)}
        value={session.tool}
        options={[
          {
            value: 'wandErase',
            label: t(messages.wandErase),
            icon: 'magic',
          },
          {
            value: 'wandRestore',
            label: t(messages.wandRestore),
            icon: 'wandRestore',
          },
          {
            value: 'brushErase',
            label: t(messages.brushErase),
            icon: 'eraser',
          },
          {
            value: 'brushRestore',
            label: t(messages.brushRestore),
            icon: 'brush',
          },
        ]}
        onChange={(tool) => onMaskOptions({ tool })}
      />
      {isWand ? (
        <Slider
          label={t(messages.tolerance)}
          value={session.tolerance}
          min={0}
          max={100}
          unit={t(messages.percent)}
          onChange={(tolerance) => onMaskOptions({ tolerance })}
        />
      ) : (
        <>
          <Slider
            label={t(messages.brushSize)}
            value={session.brushSize}
            min={1}
            max={150}
            unit={t(messages.pixels)}
            onChange={(brushSize) => onMaskOptions({ brushSize })}
          />
          <Segmented<MaskBrushShape>
            label={t(messages.brushShape)}
            value={session.brushShape}
            options={[
              { value: 'circle', label: t(messages.mask_circle) },
              { value: 'square', label: t(messages.brushSquare) },
            ]}
            onChange={(brushShape) => onMaskOptions({ brushShape })}
          />
        </>
      )}
      <div className="ie-actions">
        {hasEdits && (
          <ToolButton
            label={t(messages.restoreBackground)}
            icon="restore"
            showLabel
            disabled={removingBackground || layer.locked}
            onClick={onRestoreBackground}
          />
        )}
        <ToolButton
          label={t(messages.done)}
          icon="check"
          showLabel
          variant="primary"
          onClick={onEndMask}
        />
      </div>
    </Section>
  );
}

function ImageProperties({
  layer,
  settings,
  canRemoveBackground,
  removingBackground,
  onLayer,
  onSeal,
  onStartCrop,
  onStartMask,
  onRemoveBackground,
  onRestoreBackground,
}: Pick<
  PropertiesPanelProps,
  | 'settings'
  | 'canRemoveBackground'
  | 'removingBackground'
  | 'onLayer'
  | 'onSeal'
  | 'onStartCrop'
  | 'onStartMask'
  | 'onRemoveBackground'
  | 'onRestoreBackground'
> & { layer: ImageLayer }) {
  const t = useTranslate();
  const filters = { ...NO_FILTERS, ...layer.filters };
  const filter = (name: keyof typeof NO_FILTERS, value: number) =>
    onLayer(
      { filters: { ...layer.filters, [name]: value } },
      `filter:${name}:${layer.id}`,
    );
  const rotate = (by: number) => {
    let rotation = ((layer.rotation ?? 0) + by) % 360;
    if (rotation > 180) rotation -= 360;
    if (rotation <= -180) rotation += 360;
    onLayer({ rotation });
  };
  return (
    <>
      <Section title={t(messages.transform)}>
        <div className="ie-actions ie-actions-icons">
          {settings.tools.crop && (
            <ToolButton
              label={t(messages.crop)}
              icon="crop"
              onClick={onStartCrop}
              disabled={layer.locked}
            />
          )}
          <ToolButton
            label={t(messages.rotateLeft)}
            icon="rotateLeft"
            onClick={() => rotate(-90)}
          />
          <ToolButton
            label={t(messages.rotateRight)}
            icon="rotateRight"
            onClick={() => rotate(90)}
          />
          <ToggleIcon
            label={t(messages.flipHorizontal)}
            icon="flipHorizontal"
            checked={!!layer.flipX}
            onChange={(flipX) => onLayer({ flipX })}
          />
          <ToggleIcon
            label={t(messages.flipVertical)}
            icon="flipVertical"
            checked={!!layer.flipY}
            onChange={(flipY) => onLayer({ flipY })}
          />
        </div>
        <Segmented<ImageMask>
          label={t(messages.shape)}
          value={layer.mask ?? 'none'}
          options={(['none', 'rounded', 'circle'] as ImageMask[]).map(
            (mask) => ({
              value: mask,
              label: t(messages[`mask_${mask}`]),
            }),
          )}
          onChange={(mask) =>
            onLayer({
              mask,
              radius:
                mask === 'rounded' && !layer.radius
                  ? Math.round(Math.min(layer.width, layer.height) / 10)
                  : layer.radius,
            })
          }
        />
        {layer.mask === 'rounded' && (
          <Slider
            label={t(messages.cornerRadius)}
            value={layer.radius ?? 0}
            min={0}
            max={Math.round(Math.min(layer.width, layer.height) / 2)}
            unit={t(messages.pixels)}
            onChange={(radius) => onLayer({ radius }, `radius:${layer.id}`)}
            onCommit={onSeal}
          />
        )}
      </Section>
      {settings.tools.filters && (
        <Section title={t(messages.adjustments)}>
          {(['brightness', 'contrast', 'saturation'] as const).map((name) => (
            <Slider
              key={name}
              label={t(messages[name])}
              value={filters[name]}
              min={-100}
              max={100}
              unit={t(messages.percent)}
              onChange={(value) => filter(name, value)}
              onCommit={onSeal}
            />
          ))}
          <Slider
            label={t(messages.hue)}
            value={filters.hue}
            min={-180}
            max={180}
            unit={t(messages.degrees)}
            onChange={(value) => filter('hue', value)}
            onCommit={onSeal}
          />
          <Slider
            label={t(messages.blur)}
            value={filters.blur}
            min={0}
            max={50}
            step={0.5}
            unit={t(messages.pixels)}
            onChange={(value) => filter('blur', value)}
            onCommit={onSeal}
          />
          <Slider
            label={t(messages.smooth)}
            value={filters.smooth}
            min={0}
            max={100}
            unit={t(messages.percent)}
            onChange={(value) => filter('smooth', value)}
            onCommit={onSeal}
          />
          <div className="ie-actions">
            <ToolButton
              label={t(messages.resetAdjustments)}
              icon="reset"
              showLabel
              onClick={() => onLayer({ filters: undefined })}
            />
          </div>
        </Section>
      )}
      {settings.tools.backgroundRemoval && (
        <Section title={t(messages.background)}>
          <div className="ie-actions">
            {canRemoveBackground && (
              <ToolButton
                label={t(
                  removingBackground
                    ? messages.removingBackground
                    : messages.removeBackground,
                )}
                icon="magic"
                showLabel
                disabled={removingBackground || layer.locked}
                onClick={onRemoveBackground}
              />
            )}
            <ToolButton
              label={t(messages.editBackground)}
              icon="eraser"
              showLabel
              disabled={removingBackground || layer.locked}
              onClick={() => onStartMask('wandErase')}
            />
            {(layer.alphaMask || layer.originalSrc) && (
              <ToolButton
                label={t(messages.restoreBackground)}
                icon="restore"
                showLabel
                disabled={removingBackground || layer.locked}
                onClick={onRestoreBackground}
              />
            )}
          </div>
        </Section>
      )}
    </>
  );
}

function TextProperties({
  layer,
  settings,
  textFieldId,
  onLayer,
}: Pick<PropertiesPanelProps, 'settings' | 'textFieldId' | 'onLayer'> & {
  layer: TextLayer;
}) {
  const t = useTranslate();
  const fonts = settings.fonts.includes(layer.fontFamily ?? '')
    ? settings.fonts
    : [layer.fontFamily ?? settings.fonts[0], ...settings.fonts].filter(
        Boolean,
      );
  return (
    <>
      <Section title={t(messages.text)}>
        <div className="ie-field">
          <label htmlFor={textFieldId}>{t(messages.content)}</label>
          <textarea
            id={textFieldId}
            value={layer.text}
            rows={3}
            onChange={(event) =>
              onLayer({ text: event.target.value }, `text:${layer.id}`)
            }
          />
        </div>
        <SelectField
          label={t(messages.font)}
          value={layer.fontFamily ?? fonts[0]}
          options={fonts.map((font) => ({
            value: font,
            label: font.split(',')[0].replace(/"/g, ''),
          }))}
          onChange={(fontFamily) => onLayer({ fontFamily })}
        />
        <div className="ie-row">
          <NumberField
            label={t(messages.fontSize)}
            value={layer.fontSize ?? 32}
            min={1}
            max={2000}
            unit={t(messages.pixels)}
            onChange={(fontSize) => onLayer({ fontSize }, `size:${layer.id}`)}
          />
          <NumberField
            label={t(messages.lineHeight)}
            value={layer.lineHeight ?? 1.2}
            min={0.5}
            max={4}
            step={0.05}
            onChange={(lineHeight) => onLayer({ lineHeight }, `lh:${layer.id}`)}
          />
        </div>
        <fieldset className="ie-field">
          <legend>{t(messages.textStyle)}</legend>
          <div className="ie-actions ie-actions-icons">
            <ToggleIcon
              label={t(messages.bold)}
              icon="bold"
              checked={!!layer.bold}
              onChange={(bold) => onLayer({ bold })}
            />
            <ToggleIcon
              label={t(messages.italic)}
              icon="italic"
              checked={!!layer.italic}
              onChange={(italic) => onLayer({ italic })}
            />
            <ToggleIcon
              label={t(messages.underline)}
              icon="underline"
              checked={!!layer.underline}
              onChange={(underline) => onLayer({ underline })}
            />
            <ToggleIcon
              label={t(messages.strikethrough)}
              icon="strikethrough"
              checked={!!layer.strikethrough}
              onChange={(strikethrough) => onLayer({ strikethrough })}
            />
          </div>
        </fieldset>
        <Segmented<TextAlign>
          label={t(messages.alignment)}
          value={layer.align ?? 'left'}
          iconsOnly
          options={[
            { value: 'left', label: t(messages.align_left), icon: 'alignLeft' },
            {
              value: 'center',
              label: t(messages.align_center),
              icon: 'alignCenter',
            },
            {
              value: 'right',
              label: t(messages.align_right),
              icon: 'alignRight',
            },
          ]}
          onChange={(align) => onLayer({ align })}
        />
        <ColorField
          label={t(messages.color)}
          value={layer.color ?? '#000000'}
          onChange={(color) =>
            onLayer({ color: color ?? '#000000' }, `color:${layer.id}`)
          }
        />
        <ColorField
          label={t(messages.highlight)}
          value={layer.highlight ?? null}
          noneLabel={t(messages.none)}
          onChange={(highlight) =>
            onLayer({ highlight }, `highlight:${layer.id}`)
          }
        />
      </Section>
    </>
  );
}

function ShapeProperties({
  layer,
  onLayer,
  onSeal,
}: Pick<PropertiesPanelProps, 'onLayer' | 'onSeal'> & { layer: ShapeLayer }) {
  const t = useTranslate();
  const isLine = layer.shape === 'line';
  return (
    <Section title={t(messages.shape)}>
      {!isLine && (
        <ColorField
          label={t(messages.fillColor)}
          value={layer.fill ?? null}
          noneLabel={t(messages.none)}
          onChange={(fill) => onLayer({ fill }, `fill:${layer.id}`)}
        />
      )}
      <ColorField
        label={isLine ? t(messages.color) : t(messages.strokeColor)}
        value={layer.stroke ?? null}
        noneLabel={isLine ? undefined : t(messages.none)}
        onChange={(stroke) =>
          onLayer(
            {
              stroke,
              strokeWidth:
                stroke && !layer.strokeWidth
                  ? Math.max(2, Math.round(layer.width / 50))
                  : layer.strokeWidth,
            },
            `stroke:${layer.id}`,
          )
        }
      />
      <Slider
        label={isLine ? t(messages.height) : t(messages.strokeWidth)}
        value={layer.strokeWidth ?? 0}
        min={0}
        max={Math.max(50, Math.round(Math.min(layer.width, layer.height) / 2))}
        unit={t(messages.pixels)}
        onChange={(strokeWidth) =>
          onLayer({ strokeWidth }, `stroke-width:${layer.id}`)
        }
        onCommit={onSeal}
      />
      {layer.shape === 'rectangle' && (
        <Slider
          label={t(messages.cornerRadius)}
          value={layer.radius ?? 0}
          min={0}
          max={Math.round(Math.min(layer.width, layer.height) / 2)}
          unit={t(messages.pixels)}
          onChange={(radius) => onLayer({ radius }, `radius:${layer.id}`)}
          onCommit={onSeal}
        />
      )}
    </Section>
  );
}

/** The canvas's properties, or the selected layer's. */
export default function PropertiesPanel(props: PropertiesPanelProps) {
  const t = useTranslate();
  const titleId = useId();
  const { layer, crop, maskEdit } = props;
  const masking =
    layer?.type === 'image' && maskEdit && maskEdit.id === layer.id;
  return (
    <aside className="ie-properties" aria-labelledby={titleId}>
      <h2 id={titleId} className="ie-panel-title">
        {layer ? layerName(layer, t) : t(messages.canvas)}
      </h2>
      {!layer && <CanvasProperties {...props} />}
      {layer && crop && crop.id === layer.id && (
        <CropControls
          crop={crop}
          imageRatio={props.cropImageRatio}
          onCropRatio={props.onCropRatio}
          onApplyCrop={props.onApplyCrop}
          onCancelCrop={props.onCancelCrop}
        />
      )}
      {masking && (
        <MaskControls
          layer={layer}
          session={maskEdit}
          canRemoveBackground={props.canRemoveBackground}
          removingBackground={props.removingBackground}
          onMaskOptions={props.onMaskOptions}
          onRemoveBackground={props.onRemoveBackground}
          onRestoreBackground={props.onRestoreBackground}
          onEndMask={props.onEndMask}
        />
      )}
      {layer && !crop && !masking && (
        <>
          <Section title={t(messages.layer)}>
            <TextField
              label={t(messages.name)}
              value={layer.name ?? ''}
              onChange={(name) =>
                props.onLayer({ name: name || undefined }, `name:${layer.id}`)
              }
            />
          </Section>
          {layer.type === 'image' && (
            <ImageProperties {...props} layer={layer} />
          )}
          {layer.type === 'text' && <TextProperties {...props} layer={layer} />}
          {layer.type === 'shape' && (
            <ShapeProperties {...props} layer={layer} />
          )}
          <CommonProperties
            design={props.design}
            layer={layer}
            onLayer={props.onLayer}
            onSeal={props.onSeal}
          />
        </>
      )}
    </aside>
  );
}

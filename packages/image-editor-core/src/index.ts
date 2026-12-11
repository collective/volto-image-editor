export { default as ImageEditor } from './components/ImageEditor';
export type { ImageEditorProps } from './components/ImageEditor';
export type {
  BaseLayer,
  CanvasPreset,
  Color,
  Crop,
  Design,
  EditorServices,
  EditorSettings,
  EditorSettingsInput,
  ExportFormat,
  ImageFilters,
  ImageLayer,
  ImageMask,
  ImageSearchResult,
  Layer,
  LayerPatch,
  LayerType,
  SaveResult,
  ShapeKind,
  ShapeLayer,
  TextAlign,
  TextLayer,
} from './model/types';
export {
  DEFAULT_SETTINGS,
  designFromImage,
  emptyDesign,
  mergeSettings,
} from './model/defaults';
export { embedSources, isDesign } from './model/embed';
export type { EmbedOptions } from './model/embed';
export {
  designHasTransparency,
  exportDesign,
  outputType,
  renderDesign,
} from './render/export';
export { applySmooth } from './render/smooth';
export type { RenderOptions } from './render/export';
export { blobToDataUrl, dataUrlBytes, urlToDataUrl } from './render/images';
export { catalogFor, createTranslator, loadCatalog } from './i18n/translator';
export type { Catalog, Translate } from './i18n/translator';
export { default as messages } from './i18n/messages';
export type { Message } from './i18n/messages';
export type { ColorPickerProps, EditorComponents } from './components/context';
export { default as ColorPicker } from './components/controls/ColorPicker';
export { default as LayersPanel } from './components/panels/LayersPanel';
export type { LayersPanelProps } from './components/panels/LayersPanel';
export { default as PropertiesPanel } from './components/panels/PropertiesPanel';
export type {
  OutputOptions,
  PropertiesPanelProps,
} from './components/panels/PropertiesPanel';
export { default as Toolbar } from './components/panels/Toolbar';
export type { ToolbarProps } from './components/panels/Toolbar';
export { TranslateContext } from './i18n/translator';
export { hexToHsv, hsvToHex, normalizeHex } from './render/color';
// The GIF codec is its own entry, `@plone-collective/image-editor-core/gif`,
// so the editor loads it only when a GIF is decoded or written.
export { isGifBytes, isGifSource } from './render/gifDetect';
export type { DecodedGif, GifFrame } from './render/gif';
export {
  applySelectionToMask,
  extractAlphaMask,
  floodFillMask,
  isOpaqueMask,
  paintBrushStroke,
} from './render/mask';
export type {
  CropSession,
  MaskBrushShape,
  MaskSession,
  MaskTool,
} from './model/editorState';

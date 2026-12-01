export interface Message {
  id: string;
  defaultMessage: string;
}

const define = <T extends Record<string, Message>>(messages: T) => messages;

/**
 * Every text the editor shows. The ids are the keys of the catalogs in
 * `locales/`; `{name}` stands for a value.
 */
const messages = define({
  editor: { id: 'editor', defaultMessage: 'Image editor' },
  editorHelp: {
    id: 'editorHelp',
    defaultMessage:
      'Select a layer in the list or on the canvas. Arrow keys move it, Shift with an arrow moves it further, Delete removes it.',
  },
  // Toolbar
  toolbar: { id: 'toolbar', defaultMessage: 'Editor tools' },
  addImage: {
    id: 'addImage',
    defaultMessage: 'Add an image from your computer',
  },
  addSiteImage: {
    id: 'addSiteImage',
    defaultMessage: 'Add an image from the site',
  },
  addText: { id: 'addText', defaultMessage: 'Add text' },
  addShape: { id: 'addShape', defaultMessage: 'Add a shape' },
  newText: { id: 'newText', defaultMessage: 'Your text' },
  undo: { id: 'undo', defaultMessage: 'Undo' },
  redo: { id: 'redo', defaultMessage: 'Redo' },
  duplicate: { id: 'duplicate', defaultMessage: 'Duplicate' },
  delete: { id: 'delete', defaultMessage: 'Delete' },
  bringForward: { id: 'bringForward', defaultMessage: 'Bring forward' },
  sendBackward: { id: 'sendBackward', defaultMessage: 'Send backward' },
  zoomIn: { id: 'zoomIn', defaultMessage: 'Zoom in' },
  zoomOut: { id: 'zoomOut', defaultMessage: 'Zoom out' },
  zoomFit: { id: 'zoomFit', defaultMessage: 'Fit to screen' },
  zoomLevel: { id: 'zoomLevel', defaultMessage: 'Zoom {percent}%' },
  cancel: { id: 'cancel', defaultMessage: 'Cancel' },
  save: { id: 'save', defaultMessage: 'Save' },
  saving: { id: 'saving', defaultMessage: 'Saving…' },
  confirmDiscard: {
    id: 'confirmDiscard',
    defaultMessage: 'Discard the changes to this image?',
  },
  // Shapes
  shape_rectangle: { id: 'shape_rectangle', defaultMessage: 'Rectangle' },
  shape_ellipse: { id: 'shape_ellipse', defaultMessage: 'Ellipse' },
  shape_triangle: { id: 'shape_triangle', defaultMessage: 'Triangle' },
  shape_arrow: { id: 'shape_arrow', defaultMessage: 'Arrow' },
  shape_line: { id: 'shape_line', defaultMessage: 'Line' },
  shape_star: { id: 'shape_star', defaultMessage: 'Star' },
  // Layers
  layers: { id: 'layers', defaultMessage: 'Layers' },
  layersHelp: {
    id: 'layersHelp',
    defaultMessage:
      'Top layer first. Drag a layer, or use its arrows, to change the order.',
  },
  noLayers: {
    id: 'noLayers',
    defaultMessage: 'No layers yet. Add an image, a text or a shape.',
  },
  type_image: { id: 'type_image', defaultMessage: 'Image' },
  type_text: { id: 'type_text', defaultMessage: 'Text' },
  type_shape: { id: 'type_shape', defaultMessage: 'Shape' },
  moveUp: { id: 'moveUp', defaultMessage: 'Move {name} up' },
  moveDown: { id: 'moveDown', defaultMessage: 'Move {name} down' },
  show: { id: 'show', defaultMessage: 'Show {name}' },
  hide: { id: 'hide', defaultMessage: 'Hide {name}' },
  lock: { id: 'lock', defaultMessage: 'Lock {name}' },
  unlock: { id: 'unlock', defaultMessage: 'Unlock {name}' },
  // Announcements
  selected: {
    id: 'selected',
    defaultMessage: '{name} selected, layer {position} of {count}.',
  },
  nothingSelected: {
    id: 'nothingSelected',
    defaultMessage: 'No layer selected.',
  },
  added: { id: 'added', defaultMessage: '{name} added.' },
  removed: { id: 'removed', defaultMessage: '{name} deleted.' },
  duplicated: { id: 'duplicated', defaultMessage: '{name} duplicated.' },
  movedTo: {
    id: 'movedTo',
    defaultMessage: '{name} is now layer {position} of {count}.',
  },
  position: { id: 'position', defaultMessage: '{name} at {x}, {y}.' },
  undone: { id: 'undone', defaultMessage: 'Undone.' },
  redone: { id: 'redone', defaultMessage: 'Redone.' },
  imageLoading: { id: 'imageLoading', defaultMessage: 'Loading the image…' },
  imageError: {
    id: 'imageError',
    defaultMessage: 'The image could not be loaded.',
  },
  fileError: {
    id: 'fileError',
    defaultMessage: 'Choose a PNG, JPEG, WebP or GIF image.',
  },
  saveError: {
    id: 'saveError',
    defaultMessage: 'The image could not be saved: {detail}',
  },
  // Canvas
  stage: { id: 'stage', defaultMessage: 'Canvas, {width} by {height} pixels' },
  canvas: { id: 'canvas', defaultMessage: 'Canvas' },
  size: { id: 'size', defaultMessage: 'Size' },
  preset: { id: 'preset', defaultMessage: 'Preset' },
  customSize: { id: 'customSize', defaultMessage: 'Custom' },
  width: { id: 'width', defaultMessage: 'Width' },
  height: { id: 'height', defaultMessage: 'Height' },
  keepProportions: {
    id: 'keepProportions',
    defaultMessage: 'Keep proportions',
  },
  background: { id: 'background', defaultMessage: 'Background' },
  transparent: { id: 'transparent', defaultMessage: 'Transparent' },
  fitToContent: {
    id: 'fitToContent',
    defaultMessage: 'Fit the canvas to the layers',
  },
  output: { id: 'output', defaultMessage: 'Output' },
  format: { id: 'format', defaultMessage: 'Format' },
  formatAuto: { id: 'formatAuto', defaultMessage: 'Same as the original' },
  quality: { id: 'quality', defaultMessage: 'Quality' },
  // Layer properties
  layer: { id: 'layer', defaultMessage: 'Layer' },
  name: { id: 'name', defaultMessage: 'Name' },
  positionAndSize: {
    id: 'positionAndSize',
    defaultMessage: 'Position and size',
  },
  x: { id: 'x', defaultMessage: 'X' },
  y: { id: 'y', defaultMessage: 'Y' },
  rotation: { id: 'rotation', defaultMessage: 'Rotation' },
  opacity: { id: 'opacity', defaultMessage: 'Opacity' },
  center: { id: 'center', defaultMessage: 'Center on the canvas' },
  fill: { id: 'fill', defaultMessage: 'Fill the canvas' },
  pixels: { id: 'pixels', defaultMessage: 'px' },
  degrees: { id: 'degrees', defaultMessage: '°' },
  percent: { id: 'percent', defaultMessage: '%' },
  // Image
  transform: { id: 'transform', defaultMessage: 'Transform' },
  crop: { id: 'crop', defaultMessage: 'Crop' },
  rotateLeft: { id: 'rotateLeft', defaultMessage: 'Rotate left' },
  rotateRight: { id: 'rotateRight', defaultMessage: 'Rotate right' },
  flipHorizontal: { id: 'flipHorizontal', defaultMessage: 'Flip horizontally' },
  flipVertical: { id: 'flipVertical', defaultMessage: 'Flip vertically' },
  shape: { id: 'shape', defaultMessage: 'Shape' },
  mask_none: { id: 'mask_none', defaultMessage: 'Square corners' },
  mask_rounded: { id: 'mask_rounded', defaultMessage: 'Rounded corners' },
  mask_circle: { id: 'mask_circle', defaultMessage: 'Circle' },
  cornerRadius: { id: 'cornerRadius', defaultMessage: 'Corner radius' },
  adjustments: { id: 'adjustments', defaultMessage: 'Adjustments' },
  brightness: { id: 'brightness', defaultMessage: 'Brightness' },
  contrast: { id: 'contrast', defaultMessage: 'Contrast' },
  saturation: { id: 'saturation', defaultMessage: 'Saturation' },
  hue: { id: 'hue', defaultMessage: 'Hue' },
  blur: { id: 'blur', defaultMessage: 'Blur' },
  smooth: { id: 'smooth', defaultMessage: 'Smooth' },
  resetAdjustments: {
    id: 'resetAdjustments',
    defaultMessage: 'Reset adjustments',
  },
  removeBackground: {
    id: 'removeBackground',
    defaultMessage: 'Remove background',
  },
  removingBackground: {
    id: 'removingBackground',
    defaultMessage: 'Removing the background…',
  },
  backgroundRemoved: {
    id: 'backgroundRemoved',
    defaultMessage: 'Background removed.',
  },
  restoreBackground: {
    id: 'restoreBackground',
    defaultMessage: 'Restore background',
  },
  backgroundError: {
    id: 'backgroundError',
    defaultMessage: 'The background could not be removed: {detail}',
  },
  editBackground: {
    id: 'editBackground',
    defaultMessage: 'Magic wand & eraser',
  },
  maskOverlay: {
    id: 'maskOverlay',
    defaultMessage: 'Background mask canvas',
  },
  maskHelp: {
    id: 'maskHelp',
    defaultMessage:
      'Click with the magic wand to erase or restore a color region, or paint with the brush. Press Escape when done.',
  },
  maskTool: { id: 'maskTool', defaultMessage: 'Tool' },
  wandErase: { id: 'wandErase', defaultMessage: 'Wand erase' },
  wandRestore: { id: 'wandRestore', defaultMessage: 'Wand restore' },
  brushErase: { id: 'brushErase', defaultMessage: 'Eraser' },
  brushRestore: { id: 'brushRestore', defaultMessage: 'Restore brush' },
  tolerance: { id: 'tolerance', defaultMessage: 'Tolerance' },
  brushSize: { id: 'brushSize', defaultMessage: 'Brush size' },
  brushShape: { id: 'brushShape', defaultMessage: 'Brush shape' },
  brushSquare: { id: 'brushSquare', defaultMessage: 'Square' },
  done: { id: 'done', defaultMessage: 'Done' },
  // Crop
  cropping: {
    id: 'cropping',
    defaultMessage:
      'Cropping {name}. Drag the frame or its handles, or use the arrow keys on the frame: arrows move it, Alt with an arrow resizes it. Enter applies, Escape cancels.',
  },
  cropFrame: { id: 'cropFrame', defaultMessage: 'Crop frame' },
  aspectRatio: { id: 'aspectRatio', defaultMessage: 'Aspect ratio' },
  ratioFree: { id: 'ratioFree', defaultMessage: 'Free' },
  ratioOriginal: { id: 'ratioOriginal', defaultMessage: 'Original' },
  applyCrop: { id: 'applyCrop', defaultMessage: 'Apply crop' },
  cancelCrop: { id: 'cancelCrop', defaultMessage: 'Cancel crop' },
  resetCrop: { id: 'resetCrop', defaultMessage: 'Show the whole image' },
  // Text
  text: { id: 'text', defaultMessage: 'Text' },
  content: { id: 'content', defaultMessage: 'Content' },
  font: { id: 'font', defaultMessage: 'Font' },
  fontSize: { id: 'fontSize', defaultMessage: 'Font size' },
  lineHeight: { id: 'lineHeight', defaultMessage: 'Line height' },
  bold: { id: 'bold', defaultMessage: 'Bold' },
  italic: { id: 'italic', defaultMessage: 'Italic' },
  underline: { id: 'underline', defaultMessage: 'Underline' },
  strikethrough: { id: 'strikethrough', defaultMessage: 'Strikethrough' },
  textStyle: { id: 'textStyle', defaultMessage: 'Style' },
  alignment: { id: 'alignment', defaultMessage: 'Alignment' },
  align_left: { id: 'align_left', defaultMessage: 'Left' },
  align_center: { id: 'align_center', defaultMessage: 'Center' },
  align_right: { id: 'align_right', defaultMessage: 'Right' },
  color: { id: 'color', defaultMessage: 'Color' },
  highlight: { id: 'highlight', defaultMessage: 'Highlight' },
  palette: { id: 'palette', defaultMessage: 'Palette' },
  hex: { id: 'hex', defaultMessage: 'Hex code' },
  none: { id: 'none', defaultMessage: 'None' },
  // Shape
  fillColor: { id: 'fillColor', defaultMessage: 'Fill' },
  strokeColor: { id: 'strokeColor', defaultMessage: 'Border' },
  strokeWidth: { id: 'strokeWidth', defaultMessage: 'Border width' },
  // Site images
  siteImages: { id: 'siteImages', defaultMessage: 'Images of the site' },
  searchImages: { id: 'searchImages', defaultMessage: 'Search images' },
  searching: { id: 'searching', defaultMessage: 'Searching…' },
  noResults: { id: 'noResults', defaultMessage: 'No images found.' },
  resultsCount: { id: 'resultsCount', defaultMessage: '{count} images found.' },
  close: { id: 'close', defaultMessage: 'Close' },
  dropHere: {
    id: 'dropHere',
    defaultMessage: 'Drop images to add them as layers',
  },
});

export type MessageKey = keyof typeof messages;

export default messages;

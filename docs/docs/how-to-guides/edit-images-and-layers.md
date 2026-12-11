---
myst:
  html_meta:
    "description": "Edit layers, text, shapes, crops, filters, and animated GIFs"
    "property=og:description": "Edit layers, text, shapes, crops, filters, and animated GIFs"
    "property=og:title": "Edit images, layers, and GIFs"
    "keywords": "layers, text, shapes, crop, filters, animated GIF"
---

# Edit images, layers, and GIFs

## Working with layers

- **Add layers**: Use the top toolbar to add images from your computer (or drag-and-drop / paste images from the clipboard), pick existing images from the Plone site, insert text, or add vector shapes.
- **Reorder layers**: In the **Layers** panel (top layer first):
  - Select the **up** / **down** chevron buttons on any row.
  - Drag a row by its grip handle to drop it above or below another layer.
  - Use `Alt+ArrowUp` / `Alt+ArrowDown` in the layers list, or `Ctrl+]` / `Ctrl+[` anywhere in the editor.
- **Hide & lock**: Toggle visibility (eye icon) or lock a layer (padlock icon) to prevent accidental moves or edits.
- **Move, resize, rotate**: Drag on the canvas with snapping guides (hold `Alt` to bypass snapping, `Shift` to constrain axis), use arrow keys (`Shift+Arrow` for larger steps), or type exact pixel values in the **Properties** panel.

## Styling text and colors

Select a text layer to edit its content, font family, size, line height, bold/italic/underline/strikethrough, alignment, text color, and highlight color.

Colors use Plone's `@plone/components` ColorPicker with:

- Quick swatches from the site palette (`settings.colors`)
- Interactive saturation/brightness area (`ColorArea`)
- Hue slider (`ColorSlider`)
- Direct hex input (`ColorField`)

## Cropping and adjustments

Select an image layer and select **Crop** (or double-click the image) to open the crop frame:

- Choose a preset aspect ratio (`Free`, `Original`, `1:1`, `4:3`, `3:4`, `16:9`, `9:16`).
- Move the frame with pointer or arrow keys; resize with handles or `Alt+Arrow`.
- Press `Enter` or select **Apply crop** to commit, or `Escape` to cancel.
- Adjust **Brightness**, **Contrast**, **Saturation**, **Hue**, and **Blur** non-destructively in the **Adjustments** section.

## Editing animated GIFs

Animated GIFs work as first-class layers:

1. Upload a `.gif` to an Image field or add a `.gif` layer onto the canvas.
2. Crop, rotate, apply color adjustments, edit its background mask, or overlay text and shapes.
3. Keep the canvas **Output format** as **Same as the original** (`auto`) or explicitly select **GIF**.
4. Select **Save**: the editor decodes every frame of the animated GIF, composites all layers on every frame, and encodes a looping GIF89a preserving delays and transparency.

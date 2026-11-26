---
myst:
  html_meta:
    "description": "Remove and refine image backgrounds with AI, magic wand, and brush tools"
    "property=og:description": "Remove and refine image backgrounds with AI, magic wand, and brush tools"
    "property=og:title": "Remove and refine backgrounds"
    "keywords": "background removal, rembg, magic wand, eraser, alphaMask"
---

# Remove and refine backgrounds

Every image layer includes a **Background** section in the **Properties** panel combining server-side AI background removal with client-side pixel refinement.

## Automatic AI background removal

When `collective.imageeditor[rembg]` is installed and **Background removal** is enabled in Site Setup (on by default):

1. Select an image layer.
2. Click **Remove background**.
3. The backend runs `rembg` (`@remove-background`) and the editor stores the resulting cutout non-destructively as the layer's `alphaMask`, keeping the original picture intact.

Because the original image is preserved, you can immediately refine missed edges or accidentally erased details with the magic wand and restore brush.

## Magic wand & eraser (works with or without backend AI)

Click **Magic wand & eraser** on any image layer to enter interactive mask editing mode:

- **Wand erase**: Hover over the image to preview the contiguous color region (outlined in red), then click to make that region transparent. Adjust **Tolerance** (0–100%) to narrow or widen color matching.
- **Wand restore**: Hover over an erased area (shown dimly through the ghost preview) and click to restore that color region back to opaque.
- **Eraser (brush)**: Paint directly to erase pixels. Choose **Brush size** (1 to 150 pixels) and **Brush shape** (**Circle** or **Square**).
- **Restore brush**: Paint over transparent areas to bring back the original pixels.

Every magic-wand click and brush stroke is an individual undo step (`Ctrl+Z` / `Ctrl+Shift+Z`). Press `Escape` or click **Done** to return to normal layer editing.

## Restoring the original background

Click **Restore background** at any time to clear the layer's `alphaMask` and restore the full original image.

```{tip}
To preserve transparency when saving an edited image with a removed background, set the canvas background to **Transparent** and export as **PNG**, **WebP**, or **GIF** (JPEG flattens transparency onto white).
```

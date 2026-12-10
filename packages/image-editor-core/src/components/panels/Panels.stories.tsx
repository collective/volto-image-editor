import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import LayersPanel from './LayersPanel';
import PropertiesPanel from './PropertiesPanel';
import type { OutputOptions } from './PropertiesPanel';
import Toolbar from './Toolbar';
import { DEFAULT_SETTINGS } from '../../model/defaults';
import type { MaskSession } from '../../model/editorState';
import type { Design, Layer } from '../../model/types';
import { SAMPLE_LAYERS } from '../../../.storybook/fixtures';
import { expect } from '../../../.storybook/test';
import '../../styles.css';

const meta = {
  title: 'Image Editor/Panels',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "The editor's panels, alone: the layers, the properties of the selected layer, and the toolbar. The editor gives them its state; here each story does.",
      },
    },
  },
} satisfies Meta;

export default meta;

function LayersReorderingStory() {
  const [layers, setLayers] = useState<Layer[]>(SAMPLE_LAYERS);
  const [selection, setSelection] = useState<string | null>('title');

  const onReorder = (id: string, target: 'up' | 'down' | number) => {
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const last = prev.length - 1;
      const to =
        typeof target === 'number'
          ? Math.max(0, Math.min(last, target))
          : target === 'up'
            ? Math.min(last, idx + 1)
            : Math.max(0, idx - 1);
      if (to === idx) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  return (
    <div
      className="ie-editor"
      style={{
        width: 300,
        border: '1px solid var(--ie-border)',
        borderRadius: 6,
      }}
    >
      <LayersPanel
        layers={layers}
        selection={selection}
        resolveUrl={(s) => s}
        onSelect={setSelection}
        onToggle={(id, patch) =>
          setLayers((prev) =>
            prev.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)),
          )
        }
        onReorder={onReorder}
      />
    </div>
  );
}

export const LayersReordering: StoryObj = {
  render: () => <LayersReorderingStory />,
  play: async ({ canvas, userEvent }) => {
    const up = canvas.getByRole('button', { name: 'Move Highlight star up' });
    await expect(up).toBeEnabled();
    await userEvent.click(up);
    // On top: the first row, which can't go higher.
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent(
      'Highlight star',
    );
    await expect(
      canvas.getByRole('button', { name: 'Move Highlight star up' }),
    ).toBeDisabled();
  },
};

export const EmptyLayers = () => (
  <div
    className="ie-editor"
    style={{
      width: 300,
      border: '1px solid var(--ie-border)',
      borderRadius: 6,
    }}
  >
    <LayersPanel
      layers={[]}
      selection={null}
      resolveUrl={(s) => s}
      onSelect={() => {}}
      onToggle={() => {}}
      onReorder={() => {}}
    />
  </div>
);

export const MaskProperties = () => {
  const [session, setSession] = useState<MaskSession>({
    id: 'photo',
    tool: 'wandErase',
    tolerance: 24,
    brushSize: 20,
    brushShape: 'circle',
  });
  const [output, setOutput] = useState<OutputOptions>({
    format: 'auto',
    quality: 92,
  });
  const layer: Layer = {
    id: 'photo',
    type: 'image',
    name: 'Portrait',
    x: 0,
    y: 0,
    width: 600,
    height: 600,
    src: 'data:image/png;base64,AA',
    alphaMask: 'data:image/png;base64,BB',
  };
  const design: Design = {
    version: 1,
    width: 600,
    height: 600,
    background: null,
    layers: [layer],
  };
  return (
    <div
      className="ie-editor"
      style={{
        width: 320,
        border: '1px solid var(--ie-border)',
        borderRadius: 6,
      }}
    >
      <PropertiesPanel
        design={design}
        layer={layer}
        settings={DEFAULT_SETTINGS}
        crop={null}
        maskEdit={session}
        cropImageRatio={1}
        output={output}
        canRemoveBackground
        removingBackground={false}
        textFieldId="demo-text"
        onLayer={() => {}}
        onCanvas={() => {}}
        onFitCanvas={() => {}}
        onSeal={() => {}}
        onOutput={setOutput}
        onStartCrop={() => {}}
        onCropRatio={() => {}}
        onApplyCrop={() => {}}
        onCancelCrop={() => {}}
        onStartMask={() => {}}
        onMaskOptions={(patch) => setSession((s) => ({ ...s, ...patch }))}
        onEndMask={() => {}}
        onRemoveBackground={() => {}}
        onRestoreBackground={() => {}}
      />
    </div>
  );
};

export const EditorToolbar = () => (
  <div
    className="ie-editor"
    style={{
      padding: '0.5rem',
      border: '1px solid var(--ie-border)',
      borderRadius: 6,
    }}
  >
    <Toolbar
      tools={{ images: true, siteImages: true, text: true, shapes: true }}
      hasSelection
      canUndo
      canRedo
      canForward
      canBackward
      canZoomIn
      canZoomOut
      zoom={0.75}
      saving={false}
      busy={false}
      onAddImage={() => {}}
      onAddSiteImage={() => {}}
      onAddText={() => {}}
      onAddShape={() => {}}
      onUndo={() => {}}
      onRedo={() => {}}
      onDuplicate={() => {}}
      onDelete={() => {}}
      onForward={() => {}}
      onBackward={() => {}}
      onZoom={() => {}}
      onFit={() => {}}
      onCancel={() => {}}
      onSave={() => {}}
    />
  </div>
);

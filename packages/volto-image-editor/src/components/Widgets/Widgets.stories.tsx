import { useEffect, useState } from 'react';
import { RealStoreWrapper } from '@plone/volto/storybook';
import FileWidget from './FileWidget';
import DesignWidget from './DesignWidget';

/** A small picture drawn on a canvas, as plone.restapi sends a new file. */
function useDemoImage() {
  const [value, setValue] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sky = ctx.createLinearGradient(0, 0, 480, 300);
    sky.addColorStop(0, '#0a5ca8');
    sky.addColorStop(1, '#69d2e7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 480, 300);
    ctx.fillStyle = '#fbe9a0';
    ctx.beginPath();
    ctx.arc(360, 90, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14394f';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(120, 150);
    ctx.lineTo(220, 220);
    ctx.lineTo(320, 140);
    ctx.lineTo(480, 260);
    ctx.lineTo(480, 300);
    ctx.lineTo(0, 300);
    ctx.fill();
    const dataUrl = canvas.toDataURL('image/png');
    setValue({
      data: dataUrl.slice(dataUrl.indexOf(',') + 1),
      encoding: 'base64',
      'content-type': 'image/png',
      filename: 'landscape.png',
    });
  }, []);
  return value;
}

const DESIGN = {
  version: 1,
  width: 480,
  height: 300,
  background: null,
  layers: [
    {
      id: 'photo',
      type: 'image',
      x: 0,
      y: 0,
      width: 480,
      height: 300,
      src: '',
    },
    {
      id: 'title',
      type: 'text',
      x: 40,
      y: 220,
      width: 400,
      height: 48,
      text: 'Hello',
    },
    {
      id: 'star',
      type: 'shape',
      shape: 'star',
      x: 380,
      y: 20,
      width: 60,
      height: 60,
    },
  ],
};

/** A content form whose type has the `image_design` field. */
const withDesignField = {
  schema: {
    schema: {
      properties: { image: { factory: 'Image' }, image_design: {} },
    },
  },
};

function FileWidgetStory({
  withImage = true,
  design = null,
}: {
  withImage?: boolean;
  design?: object | null;
}) {
  const demo = useDemoImage();
  const [form, setForm] = useState<Record<string, unknown>>({});
  useEffect(() => {
    if (!withImage || !demo) return;
    // The kept design shows the same picture as the field.
    const src = `data:image/png;base64,${demo.data}`;
    const kept = design && {
      ...design,
      layers: (design as typeof DESIGN).layers.map((layer) =>
        layer.type === 'image' ? { ...layer, src } : layer,
      ),
    };
    setForm({ image: demo, image_design: kept });
  }, [demo, design, withImage]);
  return (
    <RealStoreWrapper customStore={withDesignField}>
      <div className="ui form" style={{ maxWidth: 720, padding: '1rem' }}>
        <FileWidget
          id="image"
          title="Image"
          description="The picture of this Image."
          value={(form.image as never) ?? null}
          formData={form}
          onChange={(id: string, value: unknown) =>
            setForm((previous) => ({ ...previous, [id]: value }))
          }
        />
        <DesignWidget
          id="image_design"
          title="Image design"
          description="The layers of the image, to edit it again."
          value={(form.image_design as never) ?? null}
          onChange={(id: string, value: unknown) =>
            setForm((previous) => ({ ...previous, [id]: value }))
          }
        />
      </div>
    </RealStoreWrapper>
  );
}

const meta = {
  title: 'Image editor/Volto widgets',
  component: FileWidget,
  parameters: { layout: 'fullscreen' },
};

export default meta;

/** An empty image field: choose or drop a file. */
export const EmptyField = () => <FileWidgetStory withImage={false} />;

/** An image: "Edit image" opens the editor. */
export const WithAnImage = () => <FileWidgetStory />;

/** An image that keeps its layers, with the design widget below it. */
export const WithKeptLayers = () => <FileWidgetStory design={DESIGN} />;

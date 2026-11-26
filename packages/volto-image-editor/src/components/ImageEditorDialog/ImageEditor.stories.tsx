import { useMemo, useState } from 'react';
import { ImageEditor } from '@plone-collective/image-editor-core';
import {
  encodeGif,
  gifBytesToDataUrl,
} from '@plone-collective/image-editor-core/gif';
import type {
  Design,
  EditorServices,
  EditorSettingsInput,
  SaveResult,
} from '@plone-collective/image-editor-core';
import PloneColorPicker from './PloneColorPicker';
import '@plone-collective/image-editor-core/styles.css';
// In Volto, the CMS UI loads it; Storybook does not.
import '@plone/components/dist/basic.css';

/** A landscape drawn in SVG, so stories need no external image files. */
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a5ca8"/><stop offset="1" stop-color="#69d2e7"/>
    </linearGradient></defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <circle cx="900" cy="250" r="140" fill="#fbe9a0"/>
    <path d="M0 640 L300 420 L520 600 L760 380 L1200 700 L1200 800 L0 800Z" fill="#14394f"/>
  </svg>`,
)}`;

/** A subject on a solid background to demonstrate magic wand & background removal. */
const SUBJECT_PNG_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <rect width="600" height="600" fill="#e6f4fa"/>
    <circle cx="300" cy="300" r="180" fill="#007eb1"/>
    <circle cx="240" cy="260" r="32" fill="#ffffff"/>
    <circle cx="360" cy="260" r="32" fill="#ffffff"/>
    <path d="M210 350 Q300 430 390 350" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round"/>
  </svg>`,
)}`;

/** A mock AI-cutout version of the subject (transparent background). */
const SUBJECT_CUTOUT = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <circle cx="300" cy="300" r="180" fill="#007eb1"/>
    <circle cx="240" cy="260" r="32" fill="#ffffff"/>
    <circle cx="360" cy="260" r="32" fill="#ffffff"/>
    <path d="M210 350 Q300 430 390 350" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round"/>
  </svg>`,
)}`;

/** Generates a real 4-frame animated GIF in memory for the AnimatedGif story. */
function makeSampleGif(): string {
  const w = 160;
  const h = 120;
  const colors: [number, number, number][] = [
    [0, 126, 177],
    [46, 133, 64],
    [242, 159, 5],
    [224, 54, 122],
  ];
  const frames = colors.map(([r, g, b], idx) => {
    const data = new Uint8ClampedArray(w * h * 4);
    const cx = 35 + idx * 30;
    const cy = 60;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const inCircle = (x - cx) * (x - cx) + (y - cy) * (y - cy) <= 26 * 26;
        data[i] = inCircle ? r : 244;
        data[i + 1] = inCircle ? g : 247;
        data[i + 2] = inCircle ? b : 250;
        data[i + 3] = 255;
      }
    }
    return { width: w, height: h, data, delay: 250 };
  });
  return gifBytesToDataUrl(encodeGif(frames, 0));
}

const DESIGN: Design = {
  version: 1,
  width: 1200,
  height: 800,
  background: '#ffffff',
  layers: [
    {
      id: 'photo',
      type: 'image',
      name: 'Landscape',
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
      src: PICTURE,
    },
    {
      id: 'band',
      type: 'shape',
      shape: 'rectangle',
      name: 'Card',
      x: 80,
      y: 520,
      width: 620,
      height: 170,
      fill: '#ffffffd9',
      radius: 16,
    },
    {
      id: 'title',
      type: 'text',
      name: 'Headline',
      x: 110,
      y: 545,
      width: 560,
      height: 120,
      text: 'Plone Conference\nimage editor',
      fontSize: 50,
      bold: true,
      color: '#14394f',
      lineHeight: 1.2,
    },
  ],
};

const TRANSPARENT_DESIGN: Design = {
  version: 1,
  width: 800,
  height: 800,
  background: null,
  layers: [
    {
      id: 'badge',
      type: 'shape',
      shape: 'ellipse',
      name: 'Badge',
      x: 150,
      y: 150,
      width: 500,
      height: 500,
      fill: '#007eb1',
      stroke: '#ffffff',
      strokeWidth: 16,
    },
    {
      id: 'label',
      type: 'text',
      name: 'Label',
      x: 200,
      y: 345,
      width: 400,
      height: 110,
      text: 'PLONE 6',
      fontSize: 72,
      bold: true,
      align: 'center',
      color: '#ffffff',
    },
  ],
};

const MOCK_SERVICES: EditorServices = {
  searchImages: async (query) => {
    const all = [
      { id: '1', title: 'Landscape', url: PICTURE, thumbnail: PICTURE },
      {
        id: '2',
        title: 'Plone Mascot',
        url: SUBJECT_PNG_SVG,
        thumbnail: SUBJECT_PNG_SVG,
      },
    ];
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => i.title.toLowerCase().includes(q)) : all;
  },
  removeBackground: async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return SUBJECT_CUTOUT;
  },
};

const COMPONENTS = { ColorPicker: PloneColorPicker };

const meta = {
  title: 'Image Editor/Editor',
  component: ImageEditor,
  parameters: { layout: 'fullscreen' },
};

export default meta;

function Story({
  design,
  src,
  sourceType,
  title = 'landscape.png',
  locale,
  settings,
  services = MOCK_SERVICES,
}: {
  design?: Design;
  src?: string;
  sourceType?: string;
  title?: string;
  locale?: string;
  settings?: EditorSettingsInput;
  services?: EditorServices;
}) {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState<SaveResult | null>(null);
  return (
    <div style={{ padding: '1rem' }}>
      <button type="button" onClick={() => setOpen(true)}>
        Edit image
      </button>
      {result && (
        <div style={{ marginTop: '1rem' }}>
          <p>
            Saved {result.contentType} ({result.width}×{result.height})
          </p>
          <img
            src={result.dataUrl}
            alt="The saved result"
            style={{ maxWidth: 420, border: '1px solid #d0d4da' }}
          />
        </div>
      )}
      {open && (
        <ImageEditor
          design={design}
          src={design ? null : src ?? PICTURE}
          sourceType={sourceType}
          title={title}
          locale={locale}
          settings={settings}
          services={services}
          components={COMPONENTS}
          onCancel={() => setOpen(false)}
          onSave={(saved) => {
            setResult(saved);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

export const WithLayers = () => <Story design={DESIGN} />;
export const FromAnImage = () => <Story />;
export const WithBackgroundTools = () => (
  <Story
    title="mascot.png"
    design={{
      version: 1,
      width: 600,
      height: 600,
      background: null,
      layers: [
        {
          id: 'subject',
          type: 'image',
          name: 'Subject',
          x: 0,
          y: 0,
          width: 600,
          height: 600,
          src: SUBJECT_PNG_SVG,
        },
      ],
    }}
  />
);
export const AnimatedGif = () => {
  const gif = useMemo(() => makeSampleGif(), []);
  return (
    <Story
      title="animation.gif"
      sourceType="image/gif"
      design={{
        version: 1,
        width: 320,
        height: 240,
        background: '#ffffff',
        layers: [
          {
            id: 'gif',
            type: 'image',
            name: 'Bouncing dot',
            x: 0,
            y: 0,
            width: 320,
            height: 240,
            src: gif,
          },
          {
            id: 'caption',
            type: 'text',
            name: 'Caption',
            x: 20,
            y: 180,
            width: 280,
            height: 44,
            text: 'Animated GIF',
            fontSize: 32,
            bold: true,
            align: 'center',
            color: '#14394f',
          },
        ],
      }}
    />
  );
};
export const InPortuguese = () => <Story design={DESIGN} locale="pt-br" />;
export const TransparentCanvas = () => (
  <Story design={TRANSPARENT_DESIGN} title="badge.png" />
);
export const MinimalTools = () => (
  <Story
    title="restricted.png"
    settings={{
      tools: {
        images: false,
        shapes: false,
        filters: false,
        backgroundRemoval: false,
      },
    }}
  />
);

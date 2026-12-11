// The data of the stories: pictures drawn in SVG, so the stories need no
// image files, the designs the editor opens, and stand-ins for the site's
// services. The Volto add-on's stories show the same pictures and designs, so
// the stories of both Storybooks compare side by side.
import type { Design, EditorServices, Layer } from '../src';
import { encodeGif, gifBytesToDataUrl } from '../src/render/gif';

const svg = (markup: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(markup)}`;

/** A landscape. */
export const PICTURE = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a5ca8"/><stop offset="1" stop-color="#69d2e7"/>
    </linearGradient></defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <circle cx="900" cy="250" r="140" fill="#fbe9a0"/>
    <path d="M0 640 L300 420 L520 600 L760 380 L1200 700 L1200 800 L0 800Z" fill="#14394f"/>
  </svg>`,
);

const FACE = `<circle cx="300" cy="300" r="180" fill="#007eb1"/>
    <circle cx="240" cy="260" r="32" fill="#ffffff"/>
    <circle cx="360" cy="260" r="32" fill="#ffffff"/>
    <path d="M210 350 Q300 430 390 350" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round"/>`;

/** A subject on a plain background, for the magic wand and the background removal. */
export const SUBJECT = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <rect width="600" height="600" fill="#e6f4fa"/>
    ${FACE}
  </svg>`,
);

/** The subject without its background, as a background removal gives it. */
export const SUBJECT_CUTOUT = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    ${FACE}
  </svg>`,
);

/** An animated GIF of four frames, made in memory. */
export function makeSampleGif(): string {
  const width = 160;
  const height = 120;
  const colors: [number, number, number][] = [
    [0, 126, 177],
    [46, 133, 64],
    [242, 159, 5],
    [224, 54, 122],
  ];
  const frames = colors.map(([r, g, b], index) => {
    const data = new Uint8ClampedArray(width * height * 4);
    const cx = 35 + index * 30;
    const cy = 60;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const inCircle = (x - cx) ** 2 + (y - cy) ** 2 <= 26 * 26;
        data[i] = inCircle ? r : 244;
        data[i + 1] = inCircle ? g : 247;
        data[i + 2] = inCircle ? b : 250;
        data[i + 3] = 255;
      }
    }
    return { width, height, data, delay: 250 };
  });
  return gifBytesToDataUrl(encodeGif(frames, 0));
}

/** A picture with a card and a headline over it. */
export const DESIGN: Design = {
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

/** A badge on a transparent canvas. */
export const TRANSPARENT_DESIGN: Design = {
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

/** The subject alone, on a transparent canvas. */
export const SUBJECT_DESIGN: Design = {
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
      src: SUBJECT,
    },
  ],
};

/** The layers of the panels' stories. */
export const SAMPLE_LAYERS: Layer[] = [
  {
    id: 'bg',
    type: 'shape',
    shape: 'rectangle',
    name: 'Background band',
    x: 0,
    y: 0,
    width: 800,
    height: 450,
    fill: '#0a5ca8',
  },
  {
    id: 'star',
    type: 'shape',
    shape: 'star',
    name: 'Highlight star',
    x: 560,
    y: 40,
    width: 140,
    height: 140,
    fill: '#f29f05',
  },
  {
    id: 'title',
    type: 'text',
    name: 'Headline',
    x: 60,
    y: 160,
    width: 480,
    height: 90,
    text: 'Plone Layered Editor',
    fontSize: 44,
    bold: true,
    color: '#ffffff',
  },
];

/**
 * Stand-ins for the site's services: a search in two pictures, and a
 * background removal that gives the cutout after a moment.
 */
export const MOCK_SERVICES: EditorServices = {
  searchImages: async (query) => {
    const all = [
      { id: '1', title: 'Landscape', url: PICTURE, thumbnail: PICTURE },
      { id: '2', title: 'Plone Mascot', url: SUBJECT, thumbnail: SUBJECT },
    ];
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => i.title.toLowerCase().includes(q)) : all;
  },
  removeBackground: async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return SUBJECT_CUTOUT;
  },
};

import { memo, useState } from 'react';
import type { CSSProperties } from 'react';
import { FULL_CROP } from '../model/geometry';
import type {
  Crop,
  ImageLayer,
  Layer,
  ShapeLayer,
  TextLayer,
} from '../model/types';
import { cssFilter } from '../render/filters';
import { shapePaint, shapePath } from '../render/shapes';
import { decorationOffsets, layoutText, textDefaults } from '../render/text';

export interface LayerViewProps {
  layer: Layer;
  resolveUrl: (src: string) => string;
  /** Hide the layer (while the crop overlay draws it). */
  hidden?: boolean;
}

/** Where the whole image goes for a crop, in a box of the layer's size. */
export function imageFrameStyle(crop: Crop): CSSProperties {
  return {
    position: 'absolute',
    left: `${(-crop.x / crop.width) * 100}%`,
    top: `${(-crop.y / crop.height) * 100}%`,
    width: `${100 / crop.width}%`,
    height: `${100 / crop.height}%`,
    maxWidth: 'none',
  };
}

function ImageContent({
  layer,
  resolveUrl,
}: {
  layer: ImageLayer;
  resolveUrl: LayerViewProps['resolveUrl'];
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = resolveUrl(layer.src);
  const maskUrl = layer.alphaMask ? resolveUrl(layer.alphaMask) : null;
  const radius =
    layer.mask === 'circle'
      ? '50%'
      : layer.mask === 'rounded' && layer.radius
        ? `${layer.radius}px`
        : undefined;
  return (
    <div className="ie-layer-clip" style={{ borderRadius: radius }}>
      <div
        className="ie-layer-flip"
        style={{
          transform:
            layer.flipX || layer.flipY
              ? `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`
              : undefined,
        }}
      >
        {failed === src ? (
          <div className="ie-layer-broken" />
        ) : (
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              ...imageFrameStyle(layer.crop ?? FULL_CROP),
              filter: cssFilter(layer.filters),
              ...(maskUrl
                ? {
                    maskImage: `url("${maskUrl}")`,
                    WebkitMaskImage: `url("${maskUrl}")`,
                    maskSize: '100% 100%',
                    WebkitMaskSize: '100% 100%',
                    maskRepeat: 'no-repeat',
                    WebkitMaskRepeat: 'no-repeat',
                  }
                : {}),
            }}
            onError={() => setFailed(src)}
          />
        )}
      </div>
    </div>
  );
}

export function TextContent({ layer }: { layer: TextLayer }) {
  const { fontFamily, fontSize, color } = textDefaults(layer);
  const layout = layoutText(layer);
  const decoration = decorationOffsets(fontSize);
  return (
    <svg
      className="ie-layer-svg"
      width={layer.width}
      height={Math.max(layer.height, layout.height)}
      overflow="visible"
      aria-hidden="true"
    >
      {layer.highlight && (
        <rect
          width={layer.width}
          height={Math.max(layer.height, layout.height)}
          fill={layer.highlight}
        />
      )}
      <g
        fill={color}
        fontFamily={fontFamily}
        fontSize={fontSize}
        fontWeight={layer.bold ? 700 : 400}
        fontStyle={layer.italic ? 'italic' : 'normal'}
        style={{ whiteSpace: 'pre', fill: color }}
      >
        {layout.lines.map((line, index) => (
          // Lines have no identity of their own: their index is it.
          // eslint-disable-next-line react/no-array-index-key
          <g key={index}>
            <text x={line.x} y={line.baseline} fill={color}>
              {line.text}
            </text>
            {layer.underline && line.width > 0 && (
              <rect
                x={line.x}
                y={line.baseline + decoration.underline}
                width={line.width}
                height={decoration.thickness}
                fill={color}
              />
            )}
            {layer.strikethrough && line.width > 0 && (
              <rect
                x={line.x}
                y={line.baseline + decoration.strikethrough}
                width={line.width}
                height={decoration.thickness}
                fill={color}
              />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

function ShapeContent({ layer }: { layer: ShapeLayer }) {
  const paint = shapePaint(layer);
  return (
    <svg
      className="ie-layer-svg"
      width={layer.width}
      height={layer.height}
      overflow="visible"
      aria-hidden="true"
    >
      <path
        d={shapePath(layer.shape, layer.width, layer.height, layer.radius)}
        fill={paint.fill ?? 'none'}
        stroke={paint.stroke ?? 'none'}
        strokeWidth={paint.strokeWidth}
        strokeLinejoin="round"
        strokeLinecap={layer.shape === 'line' ? 'butt' : 'round'}
      />
    </svg>
  );
}

/** One layer on the stage, in canvas pixels (the page is scaled as a whole). */
function LayerView({ layer, resolveUrl, hidden = false }: LayerViewProps) {
  const style: CSSProperties = {
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity ?? 1,
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    visibility: layer.visible === false || hidden ? 'hidden' : undefined,
    cursor: layer.locked ? 'default' : undefined,
  };
  return (
    <div
      className={`ie-layer ie-layer-${layer.type}`}
      data-layer-id={layer.id}
      style={style}
    >
      {layer.type === 'image' && (
        <ImageContent layer={layer} resolveUrl={resolveUrl} />
      )}
      {layer.type === 'text' && <TextContent layer={layer} />}
      {layer.type === 'shape' && <ShapeContent layer={layer} />}
    </div>
  );
}

export default memo(LayerView);

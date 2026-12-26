import type {
  ArtboardPositionGuide,
  DistanceGuide,
  MoveGuides as MoveGuideModel,
  SnapGuideLine,
} from "../document/move-guides";

interface MoveGuidesProps {
  guides: MoveGuideModel;
  zoom: number;
}

const GUIDE_COLOR = "#e11d8a";
const COLUMN_LABEL_BAND_WORLD_PX = 22;
const ROTATE_HANDLE_CLEARANCE_WORLD_PX = 30;

export function MoveGuides({ guides, zoom }: MoveGuidesProps) {
  const strokeWidth = 1 / zoom;
  const tick = 5 / zoom;
  const fontSize = 10 / zoom;

  return (
    <g data-testid="move-guides" pointerEvents="none">
      {guides.snapLines.map((line) => (
        <SnapLine key={`${line.orientation}-${line.position}-${line.start}`} line={line} strokeWidth={strokeWidth} />
      ))}
      {guides.distances.map((guide) => (
        <DistanceMark
          key={`${guide.orientation}-${guide.x1}-${guide.y1}-${guide.x2}-${guide.y2}-${guide.label}`}
          guide={guide}
          strokeWidth={strokeWidth}
          tick={tick}
          fontSize={fontSize}
        />
      ))}
      {guides.position ? <ArtboardPositionBadge position={guides.position} zoom={zoom} /> : null}
    </g>
  );
}

function SnapLine({ line, strokeWidth }: { line: SnapGuideLine; strokeWidth: number }) {
  if (line.orientation === "vertical") {
    return <line x1={line.position} y1={line.start} x2={line.position} y2={line.end} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />;
  }
  return <line x1={line.start} y1={line.position} x2={line.end} y2={line.position} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />;
}

function ArtboardPositionBadge({ position, zoom }: { position: ArtboardPositionGuide; zoom: number }) {
  const fontSize = 11 / zoom;
  const padX = 7 / zoom;
  const padY = 4 / zoom;
  const gap = ROTATE_HANDLE_CLEARANCE_WORLD_PX;
  const width = position.label.length * fontSize * 0.56 + padX * 2;
  const height = fontSize + padY * 2;
  const { moving, artboard } = position;
  const topBand = artboard.y + COLUMN_LABEL_BAND_WORLD_PX;
  const aboveY = moving.y - gap - height;
  const belowY = moving.y + moving.height + gap;
  const fitsAbove = aboveY >= topBand;
  const fitsBelow = belowY + height <= artboard.y + artboard.height - 4 / zoom;
  const badgeY = fitsAbove ? aboveY : fitsBelow ? belowY : moving.y + gap;
  const unclampedX = moving.x + moving.width / 2 - width / 2;
  const badgeX = Math.min(
    Math.max(unclampedX, artboard.x + 4 / zoom),
    artboard.x + artboard.width - width - 4 / zoom,
  );

  return (
    <g data-testid="artboard-position">
      <rect
        x={badgeX}
        y={badgeY}
        width={width}
        height={height}
        rx={3 / zoom}
        fill="#ffffff"
        stroke={GUIDE_COLOR}
        strokeWidth={1 / zoom}
      />
      <text
        x={badgeX + width / 2}
        y={badgeY + height / 2 + fontSize * 0.35}
        textAnchor="middle"
        fill={GUIDE_COLOR}
        fontSize={fontSize}
        fontFamily="Arimo, Arial, sans-serif"
      >
        {position.label}
      </text>
    </g>
  );
}

function DistanceMark({
  guide,
  strokeWidth,
  tick,
  fontSize,
}: {
  guide: DistanceGuide;
  strokeWidth: number;
  tick: number;
  fontSize: number;
}) {
  const midX = (guide.x1 + guide.x2) / 2;
  const midY = (guide.y1 + guide.y2) / 2;
  const labelWidth = Math.max(36, guide.label.length * fontSize * 0.62);
  const labelHeight = fontSize + 4;

  return (
    <g>
      <line x1={guide.x1} y1={guide.y1} x2={guide.x2} y2={guide.y2} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />
      {guide.orientation === "horizontal" ? (
        <>
          <line x1={guide.x1} y1={guide.y1 - tick} x2={guide.x1} y2={guide.y1 + tick} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />
          <line x1={guide.x2} y1={guide.y2 - tick} x2={guide.x2} y2={guide.y2 + tick} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />
        </>
      ) : (
        <>
          <line x1={guide.x1 - tick} y1={guide.y1} x2={guide.x1 + tick} y2={guide.y1} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />
          <line x1={guide.x2 - tick} y1={guide.y2} x2={guide.x2 + tick} y2={guide.y2} stroke={GUIDE_COLOR} strokeWidth={strokeWidth} />
        </>
      )}
      <rect
        x={midX - labelWidth / 2}
        y={midY - labelHeight / 2}
        width={labelWidth}
        height={labelHeight}
        rx={2}
        fill="#ffffff"
        stroke={GUIDE_COLOR}
        strokeWidth={strokeWidth}
      />
      <text
        x={midX}
        y={midY + fontSize * 0.35}
        textAnchor="middle"
        fill={GUIDE_COLOR}
        fontSize={fontSize}
        fontFamily="Arimo, Arial, sans-serif"
      >
        {guide.label}
      </text>
    </g>
  );
}

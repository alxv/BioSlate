import type { ArtboardNode } from "../types/bioslate";
import { columnGuideLayout } from "../document/column-guides";

interface ColumnGuidesProps {
  artboard: ArtboardNode;
}

export function ColumnGuides({ artboard }: ColumnGuidesProps) {
  const layout = columnGuideLayout(artboard);
  if (!layout) {
    return null;
  }

  return (
    <g data-testid="column-guides" pointerEvents="none">
      {layout.columns.map((column) => (
        <g key={column.label}>
          <rect
            x={artboard.x + column.x}
            y={artboard.y}
            width={column.width}
            height={artboard.height}
            fill="rgba(15,110,107,0.04)"
            stroke="#0f6e6b"
            strokeWidth={1}
            strokeDasharray="6 4"
          />
          <text
            x={artboard.x + column.x + column.width / 2}
            y={artboard.y + 14}
            textAnchor="middle"
            fill="#0f6e6b"
            fontSize={10}
            fontFamily="Arimo, Arial, sans-serif"
          >
            {column.label}
          </text>
        </g>
      ))}
      {layout.gutter ? (
        <g>
          <rect
            x={artboard.x + layout.gutter.x}
            y={artboard.y}
            width={layout.gutter.width}
            height={artboard.height}
            fill="rgba(120,113,108,0.12)"
          />
          <text
            x={artboard.x + layout.gutter.x + layout.gutter.width / 2}
            y={artboard.y - 6}
            textAnchor="middle"
            fill="#78716c"
            fontSize={9}
            fontFamily="Arimo, Arial, sans-serif"
          >
            {layout.gutter.label}
          </text>
        </g>
      ) : null}
    </g>
  );
}

import type { ArtboardNode } from "../types/bioslate";
import { GRID_SPACING_MM, mmToPx } from "../document/constants";

interface GridOverlayProps {
  artboard: ArtboardNode;
}

export function GridOverlay({ artboard }: GridOverlayProps) {
  const spacing = mmToPx(GRID_SPACING_MM);
  const vertical: number[] = [];
  const horizontal: number[] = [];

  for (let x = artboard.x + spacing; x < artboard.x + artboard.width; x += spacing) {
    vertical.push(x);
  }
  for (let y = artboard.y + spacing; y < artboard.y + artboard.height; y += spacing) {
    horizontal.push(y);
  }

  return (
    <g data-testid="canvas-grid" pointerEvents="none">
      {vertical.map((x) => (
        <line
          key={`v-${x}`}
          x1={x}
          y1={artboard.y}
          x2={x}
          y2={artboard.y + artboard.height}
          stroke="#c4bfb4"
          strokeWidth={0.6}
        />
      ))}
      {horizontal.map((y) => (
        <line
          key={`h-${y}`}
          x1={artboard.x}
          y1={y}
          x2={artboard.x + artboard.width}
          y2={y}
          stroke="#c4bfb4"
          strokeWidth={0.6}
        />
      ))}
    </g>
  );
}

import { useEffect, useRef, useState } from "react";
import { isShapeKind, SHAPE_GROUPS, shapeLabel } from "../document/shapes";
import { useDocumentStore } from "../store/document-store";
import type { ShapeKind } from "../types/bioslate";
import { ShapeGraphic } from "../canvas/ShapeGraphic";

export function ShapesMenu() {
  const tool = useDocumentStore((state) => state.tool);
  const setTool = useDocumentStore((state) => state.setTool);
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isShapeTool = isShapeKind(tool);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function handleToggle() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPosition({ top: rect.bottom + 6, left: rect.left });
    }
    setIsOpen((open) => !open);
  }

  function handleSelect(shape: ShapeKind) {
    setTool(shape);
    setIsOpen(false);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-testid="tool-shapes"
        title="Shapes"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={handleToggle}
        className={`rounded px-2 py-1 text-xs ${isShapeTool ? "bg-[#0f6e6b] text-white" : "hover:bg-black/5"}`}
      >
        Shapes
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          data-testid="shapes-menu"
          className="fixed z-50 w-80 rounded-md border border-[#d6d1c7] bg-white p-2 text-[#1c1917] shadow-lg"
          style={{ top: menuPosition.top, left: menuPosition.left }}
        >
          <svg width="0" height="0" aria-hidden="true">
            <defs>
              <marker id="shapes-menu-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#0f6e6b" />
              </marker>
            </defs>
          </svg>
          {SHAPE_GROUPS.map((group) => (
            <div key={group.label} className="mb-2 last:mb-0">
              <p className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wide text-[#78716c]">{group.label}</p>
              <div className="grid grid-cols-3 gap-1">
                {group.shapes.map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    data-testid={`shape-${shape}`}
                    title={shapeLabel(shape)}
                    onClick={() => handleSelect(shape)}
                    className={`flex flex-col items-center rounded p-1 ${
                      tool === shape ? "bg-[#dceceb] text-[#0f6e6b]" : "hover:bg-black/5"
                    }`}
                  >
                    <ShapePreview shape={shape} />
                    <span className="mt-0.5 w-full text-center text-[9px] leading-tight">{shapeLabel(shape)}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

function ShapePreview({ shape }: { shape: ShapeKind }) {
  return (
    <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true">
      <g transform="translate(3 2)">
        <ShapeGraphic
          markerId="shapes-menu-arrow"
          node={{
            shape,
            width: 22,
            height: 18,
            fill: "#d9e8e7",
            stroke: "#0f6e6b",
            strokeWidth: 1.4,
          }}
        />
      </g>
    </svg>
  );
}

import { useState, type DragEvent, type ReactNode } from "react";
import type { CanvasNode } from "../types/bioslate";
import type { LayerDropPlacement } from "../document/layers";
import { useDocumentStore } from "../store/document-store";

const LAYER_DRAG_TYPE = "application/bioslate-layer";

interface DropTarget {
  nodeId: string;
  placement: LayerDropPlacement;
}

export function LayersPanel() {
  const nodes = useDocumentStore((state) => state.document.nodes);
  const selectedIds = useDocumentStore((state) => state.selectedIds);
  const setSelection = useDocumentStore((state) => state.setSelection);
  const toggleNodeLocked = useDocumentStore((state) => state.toggleNodeLocked);
  const toggleNodeHidden = useDocumentStore((state) => state.toggleNodeHidden);
  const reorderSelected = useDocumentStore((state) => state.reorderSelected);
  const reorderLayer = useDocumentStore((state) => state.reorderLayer);
  const clearArtboard = useDocumentStore((state) => state.clearArtboard);
  const hasArtboardContent = nodes.some((node) => node.type !== "artboard");
  const ordered = [...nodes].sort((left, right) => right.zIndex - left.zIndex);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  function handleDragStart(event: DragEvent<HTMLLIElement>, node: CanvasNode) {
    if (node.type === "artboard" || node.locked) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData(LAYER_DRAG_TYPE, node.nodeId);
    event.dataTransfer.effectAllowed = "move";
    setDraggingId(node.nodeId);
    setSelection([node.nodeId]);
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>, node: CanvasNode) {
    if (!isLayerDrag(event) || draggingId === node.nodeId) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTarget({ nodeId: node.nodeId, placement: dropPlacement(event, node) });
  }

  function handleDrop(event: DragEvent<HTMLLIElement>, node: CanvasNode) {
    event.preventDefault();
    const draggedId = event.dataTransfer.getData(LAYER_DRAG_TYPE) || draggingId;
    if (draggedId) {
      reorderLayer(draggedId, node.nodeId, dropPlacement(event, node));
    }
    setDraggingId(null);
    setDropTarget(null);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDropTarget(null);
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="layers-panel">
      <div className="flex gap-1 border-b border-[#ddd8ce] p-2">
        <button
          type="button"
          className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
          onClick={() => reorderSelected("forward")}
        >
          Forward
        </button>
        <button
          type="button"
          className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
          onClick={() => reorderSelected("backward")}
        >
          Backward
        </button>
        <button
          type="button"
          data-testid="clear-artboard-layers"
          disabled={!hasArtboardContent}
          className="ml-auto rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px] disabled:opacity-40"
          onClick={() => {
            if (!hasArtboardContent) {
              return;
            }
            if (window.confirm("Clear the artboard? This removes every object. You can undo.")) {
              clearArtboard();
            }
          }}
        >
          Clear
        </button>
      </div>
      <ul className="min-h-0 flex-1 overflow-auto p-2" data-testid="layers-list">
        {ordered.map((node) => {
          const isDropTarget = dropTarget?.nodeId === node.nodeId;
          const isArtboard = node.type === "artboard";
          return (
            <li
              key={node.nodeId}
              draggable={!isArtboard && !node.locked}
              data-testid={`layer-${node.nodeId}`}
              onDragStart={(event) => handleDragStart(event, node)}
              onDragOver={(event) => handleDragOver(event, node)}
              onDrop={(event) => handleDrop(event, node)}
              onDragEnd={handleDragEnd}
              className={`relative mb-1 ${draggingId === node.nodeId ? "opacity-50" : ""}`}
            >
              {isDropTarget && dropTarget.placement === "before" ? (
                <div className="absolute inset-x-1 -top-0.5 h-0.5 rounded bg-[#0f6e6b]" />
              ) : null}
              <div
                className={`flex w-full items-center rounded px-1 py-0.5 ${
                  selectedIds.includes(node.nodeId) ? "bg-[#dceceb] text-[#0f6e6b]" : "hover:bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelection([node.nodeId])}
                  className={`min-w-0 flex-1 truncate px-1 py-1 text-left text-xs ${
                    isArtboard || node.locked ? "cursor-default" : "cursor-grab active:cursor-grabbing"
                  } ${node.locked ? "text-[#78716c]" : ""}`}
                >
                  {node.name}
                </button>
                <LayerIconButton
                  testId={`layer-hide-${node.nodeId}`}
                  label={node.hidden ? `Show ${node.name}` : `Hide ${node.name}`}
                  pressed={node.hidden}
                  onClick={() => toggleNodeHidden(node.nodeId)}
                >
                  {node.hidden ? <EyeOffIcon /> : <EyeIcon />}
                </LayerIconButton>
                <LayerIconButton
                  testId={`layer-lock-${node.nodeId}`}
                  label={
                    isArtboard
                      ? `${node.name} stays locked`
                      : node.locked
                        ? `Unlock ${node.name}`
                        : `Lock ${node.name}`
                  }
                  pressed={node.locked}
                  disabled={isArtboard}
                  onClick={() => toggleNodeLocked(node.nodeId)}
                >
                  {node.locked ? <LockIcon /> : <UnlockIcon />}
                </LayerIconButton>
              </div>
              {isDropTarget && dropTarget.placement === "after" ? (
                <div className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded bg-[#0f6e6b]" />
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LayerIconButton({
  testId,
  label,
  pressed,
  disabled = false,
  onClick,
  children,
}: {
  testId: string;
  label: string;
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded p-1 ${
        pressed ? "text-[#0f6e6b]" : "text-[#78716c] hover:bg-black/5 hover:text-[#1c1917]"
      } disabled:cursor-default disabled:opacity-70`}
    >
      {children}
    </button>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" fill="currentColor" />
      <path
        d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UnlockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M5.2 7V5.2a2.8 2.8 0 0 1 5.4-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        d="M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="8" cy="8" r="1.7" fill="currentColor" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        d="M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path d="M3 13 13 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function isLayerDrag(event: DragEvent<HTMLLIElement>): boolean {
  return Array.from(event.dataTransfer.types).includes(LAYER_DRAG_TYPE);
}

function dropPlacement(event: DragEvent<HTMLLIElement>, node: CanvasNode): LayerDropPlacement {
  if (node.type === "artboard") {
    return "before";
  }
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientY < rect.top + rect.height / 2 ? "before" : "after";
}

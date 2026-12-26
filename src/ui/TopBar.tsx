import { ARTBOARD_PRESETS, pxToMm } from "../document/constants";
import { generateFigureCredits } from "../export/credits";
import { serializeProject } from "../document/serialize";
import { downloadTextFile } from "../persist/storage";
import { useDocumentStore } from "../store/document-store";
import type { ArtboardPresetId, EditorTool } from "../types/bioslate";
import { ShapesMenu } from "./ShapesMenu";
import { TemplatesMenu } from "./TemplatesMenu";

const PRESET_GROUPS = [...new Set(ARTBOARD_PRESETS.map((preset) => preset.group))];

interface TopBarProps {
  showColumnGuides: boolean;
  showGrid: boolean;
  onToggleGuides: () => void;
  onToggleGrid: () => void;
  onOpenExport: () => void;
  onOpenProject: () => void;
  onImportImage: () => void;
}

const TOOLS: Array<{ id: EditorTool; label: string; shortcut: string }> = [
  { id: "select", label: "Select", shortcut: "V" },
  { id: "hand", label: "Hand", shortcut: "H" },
  { id: "text", label: "Text", shortcut: "T" },
  { id: "connector", label: "Connector", shortcut: "C" },
];

export function TopBar({
  showColumnGuides,
  showGrid,
  onToggleGuides,
  onToggleGrid,
  onOpenExport,
  onOpenProject,
  onImportImage,
}: TopBarProps) {
  const tool = useDocumentStore((state) => state.tool);
  const setTool = useDocumentStore((state) => state.setTool);
  const undo = useDocumentStore((state) => state.undo);
  const redo = useDocumentStore((state) => state.redo);
  const clearArtboard = useDocumentStore((state) => state.clearArtboard);
  const insertPanelLabel = useDocumentStore((state) => state.insertPanelLabel);
  const nodes = useDocumentStore((state) => state.document.nodes);
  const hasArtboardContent = useDocumentStore((state) => state.document.nodes.some((node) => node.type !== "artboard"));
  const applyArtboardPreset = useDocumentStore((state) => state.applyArtboardPreset);
  const setArtboardSizeMm = useDocumentStore((state) => state.setArtboardSizeMm);
  const artboardPresetId = useDocumentStore((state) => {
    const artboard = state.document.nodes.find((node) => node.type === "artboard");
    return artboard?.type === "artboard" ? artboard.presetId : "nature-double";
  });
  const artboardWidthMm = useDocumentStore((state) => {
    const artboard = state.document.nodes.find((node) => node.type === "artboard");
    return artboard?.type === "artboard" ? Number(pxToMm(artboard.width).toFixed(1)) : 183;
  });
  const artboardHeightMm = useDocumentStore((state) => {
    const artboard = state.document.nodes.find((node) => node.type === "artboard");
    return artboard?.type === "artboard" ? Number(pxToMm(artboard.height).toFixed(1)) : 120;
  });

  return (
    <header
      className="flex min-h-12 flex-wrap items-center gap-2 border-b border-[#ddd8ce] bg-[#f7f4ee] px-3 py-1 text-[#1c1917]"
    >
      <strong className="mr-1 shrink-0 tracking-tight" data-testid="app-brand">
        BioSlate
      </strong>
      {TOOLS.map((item) => (
        <button
          key={item.id}
          type="button"
          data-testid={`tool-${item.id}`}
          title={`${item.label} (${item.shortcut})`}
          onClick={() => setTool(item.id)}
          className={`rounded px-2 py-1 text-xs ${tool === item.id ? "bg-[#0f6e6b] text-white" : "hover:bg-black/5"}`}
        >
          {item.label}
        </button>
      ))}
      <ShapesMenu />
      <TemplatesMenu />
      <button type="button" data-testid="import-image" className="rounded px-2 py-1 text-xs" onClick={onImportImage}>
        Import
      </button>
      <button
        type="button"
        data-testid="insert-panel-label"
        className="rounded px-2 py-1 text-xs"
        onClick={() => insertPanelLabel(nextPanelLetter(nodes))}
      >
        Panel
      </button>
      <button type="button" onClick={undo} className="rounded px-2 py-1 text-xs">
        Undo
      </button>
      <button type="button" onClick={redo} className="rounded px-2 py-1 text-xs">
        Redo
      </button>
      <button
        type="button"
        data-testid="clear-artboard"
        disabled={!hasArtboardContent}
        title="Clear artboard"
        onClick={() => {
          if (!hasArtboardContent) {
            return;
          }
          if (window.confirm("Clear the artboard? This removes every object. You can undo.")) {
            clearArtboard();
          }
        }}
        className="rounded px-2 py-1 text-xs disabled:opacity-40"
      >
        Clear
      </button>
      <select
        data-testid="artboard-preset"
        value={artboardPresetId}
        onChange={(event) => applyArtboardPreset(event.target.value as ArtboardPresetId)}
        className="ml-auto rounded border border-[#d6d1c7] bg-white px-2 py-1 text-xs text-[#1c1917]"
      >
        {PRESET_GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {ARTBOARD_PRESETS.filter((preset) => preset.group === group).map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {artboardPresetId === "custom" ? (
        <div className="flex items-center gap-1 text-xs">
          <label className="flex items-center gap-1">
            W
            <input
              type="number"
              data-testid="artboard-width-mm"
              min={10}
              max={1000}
              step={1}
              value={artboardWidthMm}
              onChange={(event) => setArtboardSizeMm(Number(event.target.value), artboardHeightMm)}
              className="w-14 rounded border border-[#d6d1c7] bg-white px-1 py-1 text-[#1c1917]"
            />
          </label>
          <label className="flex items-center gap-1">
            H
            <input
              type="number"
              data-testid="artboard-height-mm"
              min={10}
              max={1000}
              step={1}
              value={artboardHeightMm}
              onChange={(event) => setArtboardSizeMm(artboardWidthMm, Number(event.target.value))}
              className="w-14 rounded border border-[#d6d1c7] bg-white px-1 py-1 text-[#1c1917]"
            />
          </label>
          <span>mm</span>
        </div>
      ) : null}
      <button
        type="button"
        data-testid="save-project"
        className="rounded px-2 py-1 text-xs"
        onClick={() => {
          const documentState = useDocumentStore.getState().document;
          downloadTextFile(`${documentState.name}.bioslate.json`, serializeProject(documentState), "application/json");
        }}
      >
        Save
      </button>
      <button type="button" data-testid="open-project" className="rounded px-2 py-1 text-xs" onClick={onOpenProject}>
        Open
      </button>
      <button
        type="button"
        data-testid="copy-credits-top"
        className="rounded px-2 py-1 text-xs"
        onClick={() => navigator.clipboard.writeText(generateFigureCredits(useDocumentStore.getState().document.nodes))}
      >
        Credits
      </button>
      <button type="button" data-testid="open-export" className="rounded bg-[#0f6e6b] px-2 py-1 text-xs text-white" onClick={onOpenExport}>
        Export
      </button>
      <button
        type="button"
        data-testid="toggle-guides"
        onClick={onToggleGuides}
        className={`rounded px-2 py-1 text-xs ${showColumnGuides ? "bg-[#dceceb] text-[#0f6e6b]" : ""}`}
      >
        Guides
      </button>
      <button
        type="button"
        data-testid="toggle-grid"
        onClick={onToggleGrid}
        className={`rounded px-2 py-1 text-xs ${showGrid ? "bg-[#dceceb] text-[#0f6e6b]" : ""}`}
      >
        Grid
      </button>
    </header>
  );
}

function nextPanelLetter(nodes: Array<{ type: string; text?: string }>): string {
  const used = new Set(
    nodes.filter((node) => node.type === "text" && node.text && /^[A-Z]$/.test(node.text)).map((node) => node.text),
  );
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    if (!used.has(letter)) {
      return letter;
    }
  }
  return "A";
}

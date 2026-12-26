import { useEffect, useRef, useState } from "react";
import type { BioIconMetadata } from "./types/bioslate";
import { AUTOSAVE_DELAY_MS, NUDGE_LARGE_STEP_PX, NUDGE_STEP_PX } from "./document/constants";
import { isImportableImage, readImportedImage } from "./document/image-import";
import { formatArtboardSize } from "./document/column-guides";
import { parseProject, projectFileErrorMessage } from "./document/serialize";
import { loadIconIndex } from "./icons/catalog";
import { loadSession, saveSession } from "./persist/storage";
import { useDocumentStore } from "./store/document-store";
import { SvgCanvas } from "./canvas/SvgCanvas";
import { fitCanvasToArtboard, zoomCanvasIn, zoomCanvasOut } from "./canvas/viewport-actions";
import { BioIconSidebar } from "./ui/BioIconSidebar";
import { CanvasZoomControls } from "./ui/CanvasZoomControls";
import { ExportModal } from "./ui/ExportModal";
import { RightSidebar } from "./ui/RightSidebar";
import { TopBar } from "./ui/TopBar";

export default function App() {
  const [icons, setIcons] = useState<BioIconMetadata[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [showColumnGuides, setShowColumnGuides] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const insertImage = useDocumentStore((state) => state.insertImage);
  const replaceDocument = useDocumentStore((state) => state.replaceDocument);
  const setReady = useDocumentStore((state) => state.setReady);
  const isReady = useDocumentStore((state) => state.isReady);
  const artboardLabel = useDocumentStore((state) => {
    const artboard = state.document.nodes.find((node) => node.type === "artboard");
    if (!artboard || artboard.type !== "artboard") {
      return "Canvas";
    }
    return `${artboard.name} · ${formatArtboardSize(artboard)}`;
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadIconIndex(), loadSession()])
      .then(([loadedIcons, session]) => {
        if (cancelled) {
          return;
        }
        setIcons(loadedIcons);
        if (session) {
          replaceDocument(session, false);
        }
        setReady(true);
      })
      .catch((error: unknown) => {
        console.error(error);
        setLoadError(error instanceof Error ? error.message : "Unable to start BioSlate.");
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [replaceDocument, setReady]);

  useEffect(() => {
    if (!isReady) {
      return;
    }
    let timer = 0;
    const unsubscribe = useDocumentStore.subscribe((state, previous) => {
      if (state.document === previous.document) {
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        saveSession(state.document).catch((error: unknown) => {
          console.error("Autosave failed", error);
        });
      }, AUTOSAVE_DELAY_MS);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, [isReady]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const store = useDocumentStore.getState();
      if ((event.metaKey || event.ctrlKey) && (event.key === "=" || event.key === "+" || event.code === "Equal")) {
        event.preventDefault();
        zoomCanvasIn();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && (event.key === "-" || event.key === "_" || event.code === "Minus")) {
        event.preventDefault();
        zoomCanvasOut();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "0") {
        event.preventDefault();
        fitCanvasToArtboard();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          store.redo();
        } else {
          store.undo();
        }
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e") {
        event.preventDefault();
        setExportOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        fileInputRef.current?.blur();
        const blob = new Blob([JSON.stringify(store.document, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = window.document.createElement("a");
        anchor.href = url;
        anchor.download = `${store.document.name}.bioslate.json`;
        anchor.click();
        URL.revokeObjectURL(url);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
        event.preventDefault();
        store.copySelected();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "v") {
        event.preventDefault();
        store.pasteClipboard();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
        event.preventDefault();
        store.duplicateSelected();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "g") {
        event.preventDefault();
        if (event.shiftKey) {
          store.ungroupSelected();
        } else {
          store.groupSelected();
        }
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        store.deleteSelected();
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const step = event.shiftKey ? NUDGE_LARGE_STEP_PX : NUDGE_STEP_PX;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        store.nudgeSelected(dx, dy);
        return;
      }
      if (event.metaKey || event.ctrlKey) {
        return;
      }
      if (event.key.toLowerCase() === "v") store.setTool("select");
      if (event.key.toLowerCase() === "h") store.setTool("hand");
      if (event.key.toLowerCase() === "t") store.setTool("text");
      if (event.key.toLowerCase() === "c") store.setTool("connector");
      if (event.key.toLowerCase() === "r") store.setTool("rectangle");
      if (event.key.toLowerCase() === "o") store.setTool("ellipse");
      if (event.key.toLowerCase() === "g") store.setTool("triangle");
      if (event.key.toLowerCase() === "l") store.setTool("line");
      if (event.key === "=" || event.key === "+") zoomCanvasIn();
      if (event.key === "-" || event.key === "_") zoomCanvasOut();
      if (event.key === "0") fitCanvasToArtboard();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function openProjectFile(file: File) {
    try {
      const text = await file.text();
      replaceDocument(parseProject(text));
      setLoadError(null);
    } catch (error: unknown) {
      console.error(error);
      setLoadError(projectFileErrorMessage(error));
    }
  }

  async function importImageFile(file: File, center?: { x: number; y: number }) {
    const image = await readImportedImage(file);
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    const fallback = artboard
      ? { x: artboard.x + artboard.width / 2, y: artboard.y + artboard.height / 2 }
      : { x: 240, y: 180 };
    insertImage(image, center ?? fallback);
  }

  return (
    <div
      className="flex h-full flex-col overflow-hidden bg-[#efebe3] text-[#1c1917]"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        const file = event.dataTransfer.files[0];
        if (file && file.name.endsWith(".bioslate.json")) {
          event.preventDefault();
          void openProjectFile(file);
          return;
        }
        if (file && isImportableImage(file)) {
          event.preventDefault();
          importImageFile(file).catch((error: unknown) => {
            console.error(error);
            setLoadError(error instanceof Error ? error.message : "Unable to import the image.");
          });
        }
      }}
    >
      <TopBar
        showColumnGuides={showColumnGuides}
        showGrid={showGrid}
        onToggleGuides={() => setShowColumnGuides((value) => !value)}
        onToggleGrid={() => setShowGrid((value) => !value)}
        onOpenExport={() => setExportOpen(true)}
        onOpenProject={() => fileInputRef.current?.click()}
        onImportImage={() => imageInputRef.current?.click()}
      />
      <div className="flex min-h-0 flex-1">
        <BioIconSidebar icons={icons} />
        <main className="relative min-w-0 flex-1">
          <SvgCanvas icons={icons} showColumnGuides={showColumnGuides} showGrid={showGrid} />
          <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/80 px-2 py-1 text-[11px] text-[#57534e]">
            {artboardLabel}
          </div>
          <CanvasZoomControls />
          {loadError ? (
            <div
              className="absolute left-3 top-3 z-10 flex max-w-sm items-start gap-2 rounded bg-red-50 px-2 py-1 text-xs text-red-800"
              data-testid="load-error"
              role="alert"
            >
              <p className="min-w-0 flex-1">{loadError}</p>
              <button
                type="button"
                className="shrink-0 rounded px-1 text-red-800 hover:bg-red-100"
                aria-label="Dismiss error"
                onClick={() => setLoadError(null)}
              >
                ×
              </button>
            </div>
          ) : null}
        </main>
        <RightSidebar icons={icons} />
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.bioslate.json,application/json"
        className="hidden"
        data-testid="open-project-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void openProjectFile(file);
          }
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
        className="hidden"
        data-testid="import-image-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            importImageFile(file).catch((error: unknown) => {
              console.error(error);
              setLoadError(error instanceof Error ? error.message : "Unable to import the image.");
            });
          }
        }}
      />
      {exportOpen ? <ExportModal icons={icons} onClose={() => setExportOpen(false)} /> : null}
    </div>
  );
}

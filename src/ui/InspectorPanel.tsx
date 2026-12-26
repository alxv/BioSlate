import { useState, type ReactNode } from "react";
import type {
  ArtboardBackground,
  BioIconMetadata,
  CanvasNode,
  ConnectorMarker,
  PathwayConnectorNode,
  TextBorderStyle,
  TextFontFamily,
} from "../types/bioslate";
import {
  ARTBOARD_GRADIENT_PRESETS,
  LINEAR_ANGLE_PRESETS,
  artboardFillCss,
  artboardPrimaryColor,
  normalizeArtboardBackground,
} from "../document/artboard-fill";
import { NATURE_CELL_PALETTE, OKABE_ITO } from "../document/constants";
import { TEXT_FONTS, fontStack } from "../document/fonts";
import { isStrokeShape } from "../document/shapes";
import { resolveTextStyle } from "../document/text-style";
import { canFlipNode } from "../document/flip";
import { appendSymbol, GREEK_LETTERS, toSubscript, toSuperscript } from "../document/scientific-text";
import type { AlignEdge, DistributeAxis } from "../document/align";
import { useDocumentStore } from "../store/document-store";

const MARKERS: ConnectorMarker[] = ["none", "arrow", "t-bar", "circle"];
const ALIGN_EDGES: AlignEdge[] = ["left", "center", "right", "top", "middle", "bottom"];
const DISTRIBUTE_AXES: DistributeAxis[] = ["horizontal", "vertical"];

interface InspectorPanelProps {
  icons: BioIconMetadata[];
}

export function InspectorPanel({ icons }: InspectorPanelProps) {
  const selectedIds = useDocumentStore((state) => state.selectedIds);
  const nodes = useDocumentStore((state) => state.document.nodes);
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  const flipSelected = useDocumentStore((state) => state.flipSelected);
  const alignSelected = useDocumentStore((state) => state.alignSelected);
  const distributeSelected = useDocumentStore((state) => state.distributeSelected);
  const groupSelected = useDocumentStore((state) => state.groupSelected);
  const ungroupSelected = useDocumentStore((state) => state.ungroupSelected);
  const selected = nodes.filter((node) => selectedIds.includes(node.nodeId));
  const node = selected[0];

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="inspector">
      {!node ? (
        <p className="p-3 text-sm text-[#78716c]">Select a layer to edit its properties.</p>
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3 text-sm">
          {selected.length > 1 ? (
            <div className="space-y-2">
              <p className="text-xs text-[#78716c]">Align</p>
              <div className="grid grid-cols-3 gap-1">
                {ALIGN_EDGES.map((edge) => (
                  <button
                    key={edge}
                    type="button"
                    className="rounded border border-[#d6d1c7] bg-white px-1 py-1 text-[11px]"
                    onClick={() => alignSelected(edge)}
                  >
                    {edge}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#78716c]">Distribute</p>
              <div className="grid grid-cols-2 gap-1">
                {DISTRIBUTE_AXES.map((axis) => (
                  <button
                    key={axis}
                    type="button"
                    className="rounded border border-[#d6d1c7] bg-white px-1 py-1 text-[11px]"
                    onClick={() => distributeSelected(axis)}
                  >
                    {axis}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
                onClick={() => groupSelected()}
              >
                Group
              </button>
            </div>
          ) : null}
          {node.type === "group" ? (
            <button
              type="button"
              className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
              onClick={() => ungroupSelected()}
            >
              Ungroup
            </button>
          ) : null}
          <Field label="Name">
            <input
              value={node.name}
              onChange={(event) => updateNodes([node.nodeId], { name: event.target.value })}
              className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
            />
          </Field>
          {node.type !== "pathway-connector" ? (
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="X" value={node.x} onChange={(value) => updateNodes([node.nodeId], { x: value })} />
              <NumberField label="Y" value={node.y} onChange={(value) => updateNodes([node.nodeId], { y: value })} />
              <NumberField
                label="W"
                value={node.width}
                onChange={(value) => updateNodes([node.nodeId], lockedSizePatch(node, "width", value))}
              />
              <NumberField
                label="H"
                value={node.height}
                onChange={(value) => updateNodes([node.nodeId], lockedSizePatch(node, "height", value))}
              />
              <NumberField
                label="Rotation"
                value={node.rotation}
                onChange={(value) => updateNodes([node.nodeId], { rotation: value })}
              />
            </div>
          ) : null}
          {canFlipNode(node) ? (
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="flip-horizontal"
                className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
                onClick={() => flipSelected("x")}
              >
                Flip H
              </button>
              <button
                type="button"
                data-testid="flip-vertical"
                className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
                onClick={() => flipSelected("y")}
              >
                Flip V
              </button>
            </div>
          ) : null}
          {node.type === "bio-icon" || node.type === "image" || node.type === "shape" || node.type === "text" ? (
            <label className="flex items-center gap-2 text-xs text-[#78716c]">
              <input
                type="checkbox"
                data-testid="lock-aspect"
                checked={isAspectLocked(node)}
                onChange={(event) => updateNodes([node.nodeId], { lockAspect: event.target.checked })}
              />
              Lock proportions
            </label>
          ) : null}
          {node.type === "artboard" ? <ArtboardInspector node={node} /> : null}
          {node.type === "bio-icon" ? <IconInspector node={node} icons={icons} /> : null}
          {node.type === "pathway-connector" ? <ConnectorInspector node={node} /> : null}
          {node.type === "text" ? <TextInspector node={node} /> : null}
          {node.type !== "artboard" ? (
            <NumberField
              label="Opacity"
              value={node.opacity}
              min={0}
              max={1}
              onChange={(value) => updateNodes([node.nodeId], { opacity: value })}
            />
          ) : null}
          {node.type === "shape" ? <ShapeInspector node={node} /> : null}
        </div>
      )}
    </div>
  );
}

function ArtboardInspector({ node }: { node: Extract<CanvasNode, { type: "artboard" }> }) {
  const setArtboardFill = useDocumentStore((state) => state.setArtboardFill);
  const fill = normalizeArtboardBackground(node.background);
  const start = artboardPrimaryColor(fill);
  const end = fill.type === "solid" ? "#e7e4dc" : fill.end;

  function updateFill(next: ArtboardBackground) {
    setArtboardFill(next);
  }

  return (
    <div className="space-y-3">
      <Field label="Background">
        <div className="mb-2 h-8 rounded border border-[#d6d1c7]" style={{ background: artboardFillCss(fill) }} />
        <div className="grid grid-cols-3 gap-1">
          {(["solid", "linear", "radial"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              data-testid={`artboard-fill-${mode}`}
              onClick={() => {
                if (mode === "solid") {
                  updateFill({ type: "solid", color: start });
                  return;
                }
                if (mode === "linear") {
                  updateFill({
                    type: "linear",
                    angle: fill.type === "linear" ? fill.angle : 180,
                    start,
                    end,
                  });
                  return;
                }
                updateFill({ type: "radial", start, end });
              }}
              className={`rounded border px-1 py-1 text-[11px] capitalize ${
                fill.type === mode ? "border-[#0f6e6b] bg-[#dceceb]" : "border-[#d6d1c7] bg-white"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </Field>
      {fill.type === "solid" ? (
        <ColorField
          label="Color"
          value={fill.color}
          testId="artboard-background"
          onChange={(color) => updateFill({ type: "solid", color })}
        />
      ) : (
        <>
          <ColorField
            label={fill.type === "radial" ? "Center" : "Start"}
            value={fill.start}
            testId="artboard-background"
            onChange={(color) => updateFill({ ...fill, start: color })}
          />
          <ColorField
            label={fill.type === "radial" ? "Edge" : "End"}
            value={fill.end}
            testId="artboard-background-end"
            onChange={(color) => updateFill({ ...fill, end: color })}
          />
        </>
      )}
      {fill.type === "linear" ? (
        <Field label="Direction">
          <div className="grid grid-cols-4 gap-1">
            {LINEAR_ANGLE_PRESETS.map((preset) => (
              <button
                key={preset.angle}
                type="button"
                data-testid={`artboard-gradient-angle-${preset.angle}`}
                onClick={() => updateFill({ ...fill, angle: preset.angle })}
                className={`rounded border px-1 py-1 text-[11px] ${
                  fill.angle === preset.angle ? "border-[#0f6e6b] bg-[#dceceb]" : "border-[#d6d1c7] bg-white"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </Field>
      ) : null}
      <Field label="Gradient presets">
        <div className="grid grid-cols-3 gap-1">
          {ARTBOARD_GRADIENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`artboard-gradient-${preset.id}`}
              title={preset.label}
              onClick={() => updateFill(preset.fill)}
              className="h-8 rounded border border-[#d6d1c7]"
              style={{ background: artboardFillCss(preset.fill) }}
            >
              <span className="sr-only">{preset.label}</span>
            </button>
          ))}
        </div>
      </Field>
    </div>
  );
}

function IconInspector({
  node,
  icons,
}: {
  node: Extract<CanvasNode, { type: "bio-icon" }>;
  icons: BioIconMetadata[];
}) {
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  const metadata = icons.find((icon) => icon.id === node.iconId);
  const isRecolorable = metadata?.recolorable ?? true;

  return (
    <div className="space-y-3">
      <p className="text-xs text-[#78716c]">
        {node.attribution.source} · {node.attribution.author} · {node.attribution.license}
      </p>
      {isRecolorable ? (
        <>
          <ColorField
            label="Fill override"
            value={node.fillOverride ?? "#0f6e6b"}
            onChange={(value) => updateNodes([node.nodeId], { fillOverride: value })}
          />
          <ColorField
            label="Stroke override"
            value={node.strokeOverride ?? "#1c1917"}
            onChange={(value) => updateNodes([node.nodeId], { strokeOverride: value })}
          />
        </>
      ) : (
        <p className="text-xs text-[#78716c]">This illustration keeps its source colors. Attribution still travels with the figure.</p>
      )}
    </div>
  );
}

function ConnectorInspector({ node }: { node: PathwayConnectorNode }) {
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  return (
    <div className="space-y-3">
      <Field label="Route">
        <select
          value={node.route}
          onChange={(event) =>
            updateNodes([node.nodeId], { route: event.target.value as PathwayConnectorNode["route"] })
          }
          className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
        >
          <option value="straight">Straight</option>
          <option value="quadratic">Quadratic</option>
          <option value="orthogonal">Orthogonal</option>
        </select>
      </Field>
      <Field label="Line style">
        <select
          value={node.lineStyle}
          onChange={(event) =>
            updateNodes([node.nodeId], { lineStyle: event.target.value as PathwayConnectorNode["lineStyle"] })
          }
          className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
        >
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </select>
      </Field>
      <MarkerPicker
        label="Start marker"
        value={node.startMarker}
        onChange={(value) => updateNodes([node.nodeId], { startMarker: value })}
      />
      <MarkerPicker
        label="End marker"
        value={node.endMarker}
        onChange={(value) => updateNodes([node.nodeId], { endMarker: value })}
      />
      <ColorField
        label="Stroke"
        value={node.strokeColor}
        onChange={(value) => updateNodes([node.nodeId], { strokeColor: value })}
      />
      <NumberField
        label="Stroke width"
        value={node.strokeWidth}
        min={0.5}
        onChange={(value) => updateNodes([node.nodeId], { strokeWidth: value })}
      />
    </div>
  );
}

function ShapeInspector({ node }: { node: Extract<CanvasNode, { type: "shape" }> }) {
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  return (
    <div className="space-y-3">
      {!isStrokeShape(node.shape) ? (
        <>
          <label className="flex items-center gap-2 text-xs text-[#78716c]">
            <input
              type="checkbox"
              checked={node.fill === "none"}
              onChange={(event) => updateNodes([node.nodeId], { fill: event.target.checked ? "none" : "#d9e8e7" })}
            />
            No fill
          </label>
          {node.fill !== "none" ? (
            <ColorField label="Fill" value={node.fill} onChange={(value) => updateNodes([node.nodeId], { fill: value })} />
          ) : null}
        </>
      ) : null}
      <label className="flex items-center gap-2 text-xs text-[#78716c]">
        <input
          type="checkbox"
          data-testid="shape-no-stroke"
          checked={node.stroke === "none"}
          onChange={(event) => updateNodes([node.nodeId], { stroke: event.target.checked ? "none" : "#0f6e6b" })}
        />
        No stroke
      </label>
      {node.stroke !== "none" ? (
        <>
          <ColorField label="Stroke" value={node.stroke} onChange={(value) => updateNodes([node.nodeId], { stroke: value })} />
          <NumberField
            label="Stroke width"
            value={node.strokeWidth}
            min={0.5}
            onChange={(value) => updateNodes([node.nodeId], { strokeWidth: value })}
          />
        </>
      ) : null}
    </div>
  );
}

function TextInspector({ node }: { node: Extract<CanvasNode, { type: "text" }> }) {
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  const style = resolveTextStyle(node);
  const patch = (next: Partial<Extract<CanvasNode, { type: "text" }>>) => updateNodes([node.nodeId], next);

  return (
    <div className="space-y-3">
      <Field label="Text">
        <textarea
          value={node.text}
          onChange={(event) => patch({ text: event.target.value })}
          className="h-20 w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
        />
      </Field>
      <Field label="Scientific">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            data-testid="text-superscript"
            className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
            onClick={() => patch({ text: toSuperscript(node.text) })}
          >
            Superscript
          </button>
          <button
            type="button"
            data-testid="text-subscript"
            className="rounded border border-[#d6d1c7] bg-white px-2 py-1 text-[11px]"
            onClick={() => patch({ text: toSubscript(node.text) })}
          >
            Subscript
          </button>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {GREEK_LETTERS.map((letter) => (
            <button
              key={letter}
              type="button"
              data-testid={`text-greek-${letter}`}
              className="h-7 w-7 rounded border border-[#d6d1c7] bg-white text-xs"
              onClick={() => patch({ text: appendSymbol(node.text, letter) })}
            >
              {letter}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Font">
        <select
          data-testid="text-font"
          value={style.fontFamily}
          onChange={(event) => patch({ fontFamily: event.target.value as TextFontFamily })}
          className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
          style={{ fontFamily: fontStack(style.fontFamily) }}
        >
          {TEXT_FONTS.map((font) => (
            <option key={font.id} value={font.id} style={{ fontFamily: font.stack }}>
              {font.label}
            </option>
          ))}
        </select>
      </Field>
      <NumberField label="Size" value={node.fontSize} min={8} onChange={(value) => patch({ fontSize: value })} />
      <div className="grid grid-cols-3 gap-1">
        <ToggleButton
          label="Bold"
          testId="text-bold"
          pressed={node.fontWeight === 700}
          onClick={() => patch({ fontWeight: node.fontWeight === 700 ? 400 : 700 })}
        />
        <ToggleButton
          label="Italic"
          testId="text-italic"
          pressed={style.fontStyle === "italic"}
          onClick={() => patch({ fontStyle: style.fontStyle === "italic" ? "normal" : "italic" })}
        />
        <ToggleButton
          label="Underline"
          testId="text-underline"
          pressed={style.underline}
          onClick={() => patch({ underline: !style.underline })}
        />
      </div>
      <Field label="Alignment">
        <div className="grid grid-cols-3 gap-1">
          {(["left", "center", "right"] as const).map((align) => (
            <ToggleButton
              key={align}
              label={align}
              testId={`text-align-${align}`}
              pressed={node.align === align}
              onClick={() => patch({ align })}
            />
          ))}
        </div>
      </Field>
      <NumberField
        label="Line height"
        value={style.lineHeight}
        min={0.8}
        max={3}
        onChange={(value) => patch({ lineHeight: value })}
      />
      <NumberField
        label="Padding"
        value={style.padding}
        min={0}
        onChange={(value) => patch({ padding: value })}
      />
      <ColorField label="Color" value={node.color} onChange={(value) => patch({ color: value })} />
      <label className="flex items-center gap-2 text-xs text-[#78716c]">
        <input
          type="checkbox"
          data-testid="text-no-fill"
          checked={style.fill === "none"}
          onChange={(event) => patch({ fill: event.target.checked ? "none" : "#ffffff" })}
        />
        No fill
      </label>
      {style.fill !== "none" ? (
        <ColorField label="Box fill" value={style.fill} onChange={(value) => patch({ fill: value })} />
      ) : null}
      <ColorField label="Border" value={style.borderColor} onChange={(value) => patch({ borderColor: value })} />
      <NumberField
        label="Border width"
        value={style.borderWidth}
        min={0}
        onChange={(value) => patch({ borderWidth: value })}
      />
      <Field label="Border style">
        <select
          data-testid="text-border-style"
          value={style.borderStyle}
          onChange={(event) => patch({ borderStyle: event.target.value as TextBorderStyle })}
          className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
        >
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </select>
      </Field>
      <NumberField
        label="Corner radius"
        value={style.cornerRadius}
        min={0}
        onChange={(value) => patch({ cornerRadius: value })}
      />
    </div>
  );
}

function ToggleButton({
  label,
  testId,
  pressed,
  onClick,
}: {
  label: string;
  testId: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded border px-1 py-1 text-[11px] capitalize ${
        pressed ? "border-[#0f6e6b] bg-[#dceceb]" : "border-[#d6d1c7] bg-white"
      }`}
    >
      {label}
    </button>
  );
}

function MarkerPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ConnectorMarker;
  onChange: (value: ConnectorMarker) => void;
}) {
  return (
    <Field label={label}>
      <div className="grid grid-cols-4 gap-1">
        {MARKERS.map((marker) => (
          <button
            key={marker}
            type="button"
            data-testid={`${label}-${marker}`}
            onClick={() => onChange(marker)}
            className={`rounded border px-1 py-1 text-[11px] ${
              value === marker ? "border-[#0f6e6b] bg-[#dceceb]" : "border-[#d6d1c7] bg-white"
            }`}
          >
            {marker}
          </button>
        ))}
      </div>
    </Field>
  );
}

function ColorField({
  label,
  value,
  onChange,
  testId,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  testId?: string;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          data-testid={testId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          value={value}
          data-testid={testId ? `${testId}-hex` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {[...OKABE_ITO, ...NATURE_CELL_PALETTE].map((color) => (
          <button
            key={`${label}-${color}`}
            type="button"
            aria-label={color}
            onClick={() => onChange(color)}
            className="h-5 w-5 rounded-sm ring-1 ring-[#d6d1c7]"
            style={{ background: color }}
          />
        ))}
      </div>
    </Field>
  );
}

function isAspectLocked(node: Extract<CanvasNode, { type: "bio-icon" | "image" | "shape" | "text" }>): boolean {
  if (node.type === "bio-icon" || node.type === "image") {
    return node.lockAspect !== false;
  }
  return Boolean(node.lockAspect);
}

function lockedSizePatch(
  node: Extract<CanvasNode, { width: number; height: number }>,
  axis: "width" | "height",
  value: number,
): Partial<CanvasNode> {
  const nextValue = Math.max(1, value);
  if (!("lockAspect" in node) || !isAspectLocked(node as Extract<CanvasNode, { type: "bio-icon" | "image" | "shape" | "text" }>)) {
    return { [axis]: nextValue };
  }
  if (node.width <= 0 || node.height <= 0) {
    return { [axis]: nextValue };
  }
  const ratio = node.width / node.height;
  if (axis === "width") {
    return { width: nextValue, height: nextValue / ratio };
  }
  return { height: nextValue, width: nextValue * ratio };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-[#78716c]">{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const formatted = formatInspectorNumber(value);

  function commit(raw: string) {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(null);
      return;
    }
    onChange(clampInspectorNumber(parsed, min, max));
    setDraft(null);
  }

  return (
    <Field label={label}>
      <input
        type="number"
        data-testid={`inspector-${label.toLowerCase()}`}
        value={draft ?? formatted}
        min={min}
        max={max}
        onFocus={() => setDraft(formatted)}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          const parsed = Number(raw);
          if (raw.trim() === "" || !Number.isFinite(parsed)) {
            return;
          }
          if ((min !== undefined && parsed < min) || (max !== undefined && parsed > max)) {
            return;
          }
          onChange(parsed);
        }}
        onBlur={() => commit(draft ?? formatted)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        className="w-full rounded border border-[#d6d1c7] bg-white px-2 py-1"
      />
    </Field>
  );
}

function formatInspectorNumber(value: number): string {
  return String(Number(value.toFixed(1)));
}

function clampInspectorNumber(value: number, min?: number, max?: number): number {
  const aboveMin = min === undefined ? value : Math.max(min, value);
  return max === undefined ? aboveMin : Math.min(max, aboveMin);
}

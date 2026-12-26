import { useState } from "react";
import type { BioIconMetadata } from "../types/bioslate";
import { InspectorPanel } from "./InspectorPanel";
import { LayersPanel } from "./LayersPanel";

type RightTab = "inspector" | "layers";

interface RightSidebarProps {
  icons: BioIconMetadata[];
}

const TABS: Array<{ id: RightTab; label: string }> = [
  { id: "inspector", label: "Inspector" },
  { id: "layers", label: "Layers" },
];

export function RightSidebar({ icons }: RightSidebarProps) {
  const [tab, setTab] = useState<RightTab>("inspector");

  return (
    <aside
      className="flex h-full w-72 shrink-0 flex-col border-l border-[#ddd8ce] bg-[#f7f4ee] max-[1000px]:w-52"
      data-testid="right-sidebar"
    >
      <div className="flex border-b border-[#ddd8ce]" role="tablist" aria-label="Right panel">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            data-testid={`right-tab-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`flex-1 px-3 py-2 text-xs font-semibold uppercase tracking-wide ${
              tab === item.id ? "border-b-2 border-[#0f6e6b] text-[#0f6e6b]" : "text-[#78716c] hover:bg-black/5"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">{tab === "inspector" ? <InspectorPanel icons={icons} /> : <LayersPanel />}</div>
    </aside>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { BioIconMetadata, IconCategory } from "../types/bioslate";
import { ICON_CATEGORIES } from "../document/constants";
import { createIconSearch, filterIcons } from "../icons/catalog";
import { IconThumbnail } from "../canvas/IconGraphic";
import {
  loadFavoriteIconIds,
  loadRecentIconIds,
  saveFavoriteIconIds,
  toggleFavoriteIconId,
} from "../persist/icon-prefs";
import { useDocumentStore } from "../store/document-store";

interface BioIconSidebarProps {
  icons: BioIconMetadata[];
}

type SidebarCategory = IconCategory | "All" | "Favorites" | "Recent";

const COLUMN_COUNT = 2;
const ROW_HEIGHT = 118;

export function BioIconSidebar({ icons }: BioIconSidebarProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SidebarCategory>("All");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteIconIds());
  const [categoryOverflow, setCategoryOverflow] = useState(false);
  const [categoryCanScrollBack, setCategoryCanScrollBack] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);
  const categoryBarRef = useRef<HTMLDivElement>(null);
  const insertIcon = useDocumentStore((state) => state.insertIcon);
  const recentStamp = useDocumentStore((state) =>
    state.document.nodes.filter((node) => node.type === "bio-icon").map((node) => node.iconId).join(","),
  );
  const fuse = useMemo(() => createIconSearch(icons), [icons]);
  const recentIds = useMemo(() => {
    void recentStamp;
    return loadRecentIconIds();
  }, [recentStamp]);
  const filtered = useMemo(
    () => filterSidebarIcons(icons, fuse, query, category, favoriteIds, recentIds),
    [icons, fuse, query, category, favoriteIds, recentIds],
  );
  const rowCount = Math.ceil(filtered.length / COLUMN_COUNT);
  const categories: SidebarCategory[] = ["All", "Favorites", "Recent", ...ICON_CATEGORIES];

  useEffect(() => {
    parentRef.current?.scrollTo({ top: 0 });
  }, [category, query]);

  useEffect(() => {
    const bar = categoryBarRef.current;
    if (!bar) {
      return;
    }

    const updateOverflow = () => {
      const remaining = bar.scrollWidth - bar.clientWidth - bar.scrollLeft;
      setCategoryOverflow(remaining > 4);
      setCategoryCanScrollBack(bar.scrollLeft > 4);
    };

    updateOverflow();
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(bar);
    bar.addEventListener("scroll", updateOverflow);
    return () => {
      observer.disconnect();
      bar.removeEventListener("scroll", updateOverflow);
    };
  }, [categories.length]);

  useEffect(() => {
    const selected = categoryBarRef.current?.querySelector<HTMLElement>("[aria-selected='true']");
    selected?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [category]);

  // TanStack Virtual returns unstable function identities; the grid still virtualizes correctly.
  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });

  function insertAtArtboardCenter(icon: BioIconMetadata) {
    const nodes = useDocumentStore.getState().document.nodes;
    const artboard = nodes.find((node) => node.type === "artboard");
    const center = artboard
      ? { x: artboard.x + artboard.width / 2, y: artboard.y + artboard.height / 2 }
      : { x: 240, y: 180 };
    const placedIcons = nodes.filter((node) => node.type === "bio-icon").length;
    insertIcon(icon, { x: center.x + placedIcons * 24, y: center.y + placedIcons * 24 });
  }

  function handleToggleFavorite(iconId: string) {
    const next = toggleFavoriteIconId(favoriteIds, iconId);
    saveFavoriteIconIds(next);
    setFavoriteIds(next);
  }

  function scrollCategories(direction: -1 | 1) {
    const bar = categoryBarRef.current;
    if (!bar) {
      return;
    }
    bar.scrollBy({ left: direction * Math.max(96, bar.clientWidth * 0.7), behavior: "smooth" });
  }

  return (
    <aside
      className="flex h-full w-72 shrink-0 flex-col border-r border-[#ddd8ce] bg-[#f7f4ee] max-[1000px]:w-52"
      data-testid="icon-sidebar"
    >
      <div className="border-b border-[#ddd8ce] p-3">
        <label className="sr-only" htmlFor="icon-search">
          Search icons
        </label>
        <input
          id="icon-search"
          data-testid="icon-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search icons…"
          className="w-full rounded-md border border-[#d6d1c7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f6e6b]"
        />
      </div>
      <div className="flex items-stretch border-b border-[#ddd8ce]">
        {categoryCanScrollBack ? (
          <button
            type="button"
            data-testid="icon-category-prev"
            aria-label="Show earlier categories"
            className="shrink-0 px-1 text-xs text-[#57534e] hover:bg-black/5"
            onClick={() => scrollCategories(-1)}
          >
            ‹
          </button>
        ) : null}
        <div
          ref={categoryBarRef}
          className="min-w-0 flex-1 overflow-x-auto"
          data-testid="icon-category-bar"
          data-overflow={categoryOverflow ? "true" : "false"}
          role="tablist"
          aria-label="Icon categories"
        >
          <div className="flex min-w-max">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={category === item}
                data-testid={`icon-category-${item.toLowerCase().replaceAll(" ", "-").replaceAll("&", "and")}`}
                onClick={() => setCategory(item)}
                className={`shrink-0 border-b-2 px-3 py-2 text-[11px] whitespace-nowrap ${
                  category === item
                    ? "border-[#0f6e6b] font-semibold text-[#0f6e6b]"
                    : "border-transparent text-[#57534e] hover:bg-black/5"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {categoryOverflow ? (
          <button
            type="button"
            data-testid="icon-category-next"
            aria-label="Show more categories"
            className="shrink-0 px-1 text-xs text-[#57534e] hover:bg-black/5"
            onClick={() => scrollCategories(1)}
          >
            ›
          </button>
        ) : null}
      </div>
      <div className="flex items-baseline justify-between border-b border-[#ddd8ce] px-3 py-2">
        <h2 className="text-xs font-semibold text-[#1c1917]">{category === "All" ? "All icons" : category}</h2>
        <span className="text-[11px] text-[#78716c]">{filtered.length}</span>
      </div>
      <div ref={parentRef} className="min-h-0 flex-1 overflow-auto p-2" data-testid="icon-grid">
        {filtered.length === 0 ? (
          <p className="px-2 py-4 text-xs text-[#78716c]">
            {category === "Favorites"
              ? "Star an icon to keep it here."
              : category === "Recent"
                ? "Icons you place will appear here."
                : "No icons match this search."}
          </p>
        ) : (
          <div className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
            {virtualizer.getVirtualItems().map((row) => {
              const rowIcons = filtered.slice(row.index * COLUMN_COUNT, row.index * COLUMN_COUNT + COLUMN_COUNT);
              return (
                <div
                  key={row.key}
                  className="absolute left-0 grid w-full grid-cols-2 gap-2 px-1"
                  style={{ transform: `translateY(${row.start}px)`, height: `${ROW_HEIGHT}px` }}
                >
                  {rowIcons.map((icon) => {
                    const isFavorite = favoriteIds.includes(icon.id);
                    return (
                      <div key={icon.id} className="relative">
                        <button
                          type="button"
                          draggable
                          data-testid={`icon-${icon.id}`}
                          title={`${icon.name} · ${icon.license}`}
                          onClick={() => insertAtArtboardCenter(icon)}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("application/bioslate-icon", icon.id);
                            event.dataTransfer.effectAllowed = "copy";
                          }}
                          className="flex h-[110px] w-full flex-col items-center justify-center rounded-md bg-white p-1.5 text-center ring-1 ring-[#e7e1d6] hover:ring-[#0f6e6b]"
                        >
                          <IconThumbnail svgPath={icon.svgPath} name={icon.name} />
                          <span className="mt-1 line-clamp-1 w-full text-[11px] text-[#57534e]">{icon.name}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`favorite-${icon.id}`}
                          aria-label={isFavorite ? `Remove ${icon.name} from favorites` : `Favorite ${icon.name}`}
                          aria-pressed={isFavorite}
                          onClick={() => handleToggleFavorite(icon.id)}
                          className={`absolute right-1 top-1 rounded px-1 text-[11px] ${
                            isFavorite ? "text-[#0f6e6b]" : "text-[#a8a29e] hover:text-[#0f6e6b]"
                          }`}
                        >
                          {isFavorite ? "★" : "☆"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

function filterSidebarIcons(
  icons: BioIconMetadata[],
  fuse: ReturnType<typeof createIconSearch>,
  query: string,
  category: SidebarCategory,
  favoriteIds: string[],
  recentIds: string[],
): BioIconMetadata[] {
  if (category === "Favorites" || category === "Recent") {
    const ids = category === "Favorites" ? favoriteIds : recentIds;
    const byId = new Map(icons.map((icon) => [icon.id, icon]));
    const listed = ids.map((id) => byId.get(id)).filter((icon): icon is BioIconMetadata => Boolean(icon));
    if (!query.trim()) {
      return listed;
    }
    const matched = new Set(filterIcons(listed, fuse, query, "All").map((icon) => icon.id));
    return listed.filter((icon) => matched.has(icon.id));
  }
  return filterIcons(icons, fuse, query, category);
}

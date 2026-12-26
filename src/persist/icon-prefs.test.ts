import { beforeEach, describe, expect, it } from "vitest";
import {
  clearIconPrefsForTests,
  loadFavoriteIconIds,
  loadRecentIconIds,
  rememberRecentIconId,
  saveFavoriteIconIds,
  toggleFavoriteIconId,
} from "./icon-prefs";

describe("icon preferences", () => {
  beforeEach(() => {
    clearIconPrefsForTests();
  });

  it("toggles and persists favorite icon ids", () => {
    const next = toggleFavoriteIconId([], "mito");
    saveFavoriteIconIds(next);
    expect(loadFavoriteIconIds()).toEqual(["mito"]);
    expect(toggleFavoriteIconId(next, "mito")).toEqual([]);
  });

  it("keeps the most recently used icons first", () => {
    rememberRecentIconId([], "dna");
    rememberRecentIconId(loadRecentIconIds(), "mito");
    rememberRecentIconId(loadRecentIconIds(), "dna");
    expect(loadRecentIconIds()).toEqual(["dna", "mito"]);
  });
});

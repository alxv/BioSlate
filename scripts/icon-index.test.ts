import { readFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

describe("built icon index", () => {
  it("contains at least 50 icons with viewBox and no scripts", async () => {
    const indexPath = path.resolve("public/assets/icons-index.json");
    const index = JSON.parse(await readFile(indexPath, "utf8")) as Array<{
      id: string;
      name: string;
      svgPath: string;
      category: string;
    }>;
    expect(index.length).toBeGreaterThanOrEqual(400);

    const counts = new Map<string, number>();
    for (const icon of index) {
      counts.set(icon.category, (counts.get(icon.category) ?? 0) + 1);
    }
    expect(counts.get("Lab Equipment") ?? 0).toBeGreaterThanOrEqual(50);
    expect(counts.get("Model Organisms") ?? 0).toBeGreaterThanOrEqual(50);
    expect(index.some((icon) => icon.category === "Lab Equipment" && /well plate/i.test(icon.name))).toBe(true);
    expect(index.some((icon) => icon.category === "Lab Equipment" && /petri/i.test(icon.name))).toBe(true);
    expect(
      index.some(
        (icon) =>
          icon.category === "Lab Equipment" && /embryo|zygote|fold stage/i.test(icon.name),
      ),
    ).toBe(false);
    for (const category of [
      "Cells",
      "Organelles",
      "Nucleic Acids",
      "Proteins & Receptors",
      "Clinical & Anatomy",
      "Arrows & Pathways",
    ]) {
      expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(8);
    }

    for (const icon of index) {
      const svg = await readFile(path.resolve(`public${icon.svgPath}`), "utf8");
      expect(svg).toMatch(/viewBox=/);
      expect(svg).not.toMatch(/<script/i);
    }
  });

  it("keeps the gzipped icon index under 500 KB", async () => {
    const raw = await readFile(path.resolve("public/assets/icons-index.json"));
    expect(gzipSync(raw).byteLength).toBeLessThan(500 * 1024);
  });
});

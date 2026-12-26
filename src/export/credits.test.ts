import { describe, expect, it } from "vitest";
import type { BioIconNode } from "../types/bioslate";
import { generateFigureCredits } from "./credits";

function icon(partial: Partial<BioIconNode> & Pick<BioIconNode, "nodeId" | "attribution">): BioIconNode {
  return {
    type: "bio-icon",
    iconId: "icon",
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex: 1,
    name: "Icon",
    ...partial,
  };
}

describe("generateFigureCredits", () => {
  it("updates when a CC-BY icon is added and removed", () => {
    const servier = icon({
      nodeId: "a",
      attribution: {
        source: "Servier Medical Art",
        author: "Servier",
        license: "CC-BY-3.0",
        licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
      },
    });
    const bioicons = icon({
      nodeId: "b",
      attribution: {
        source: "Bioicons",
        author: "jaiganesh",
        license: "CC0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      },
    });

    const withBoth = generateFigureCredits([servier, bioicons]);
    expect(withBoth).toContain("Servier Medical Art");
    expect(withBoth).toContain("CC-BY 3.0");
    expect(withBoth).toContain("Bioicons");

    const afterDelete = generateFigureCredits([bioicons]);
    expect(afterDelete).not.toContain("Servier Medical Art");
    expect(afterDelete).toContain("Bioicons");
  });
});

import { describe, expect, it } from "vitest";
import { createBioIconNode, createConnectorNode, createEmptyDocument, createPanelLabelNode } from "./factory";
import { cloneDocument, INVALID_PROJECT_MESSAGE, parseProject, serializeProject } from "./serialize";
import { fittedTextWidth } from "./text-layout";
import { mmToPx } from "./constants";
import { reflowConnectors } from "./connectors";

describe("project serialization", () => {
  it("round-trips icons, connectors, and positions", () => {
    const document = createEmptyDocument();
    const icon = createBioIconNode(
      {
        id: "bioicons-mitochondria",
        name: "mitochondria",
        category: "Organelles",
        tags: ["mito"],
        source: "Bioicons",
        author: "jaiganesh",
        license: "CC0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        svgPath: "/assets/icons/organelles/bioicons-mitochondria.svg",
        recolorable: true,
      },
      { x: 200, y: 160 },
      1,
    );
    icon.fillOverride = "#0072B2";
    const connector = createConnectorNode({ x: 10, y: 10 }, { x: 40, y: 40 }, 2, icon.nodeId);
    document.nodes.push(icon, connector);

    const restored = parseProject(serializeProject(document));
    expect(restored.nodes).toHaveLength(3);
    expect(restored.nodes[1]).toMatchObject({ iconId: "bioicons-mitochondria", fillOverride: "#0072B2" });
    expect(restored.nodes[2]).toMatchObject({ type: "pathway-connector", startNodeId: icon.nodeId });
  });

  it("round-trips an imported image node", () => {
    const document = createEmptyDocument();
    document.nodes.push({
      nodeId: "image-1",
      type: "image",
      x: 20,
      y: 24,
      width: 80,
      height: 40,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      zIndex: 2,
      name: "plot",
      src: "data:image/png;base64,abc",
      lockAspect: true,
    });
    const restored = parseProject(serializeProject(document));
    expect(restored.nodes[1]).toMatchObject({ type: "image", src: "data:image/png;base64,abc", name: "plot" });
  });

  it("loads a legacy hex artboard background as a solid fill", () => {
    const document = createEmptyDocument();
    const legacy = {
      ...document,
      nodes: document.nodes.map((node) => (node.type === "artboard" ? { ...node, background: "#ffffff" } : node)),
    };
    const restored = parseProject(JSON.stringify(legacy));
    expect(restored.nodes[0]).toMatchObject({ type: "artboard", background: { type: "solid", color: "#ffffff" } });
  });

  it("rejects invalid JSON with a project error", () => {
    expect(() => parseProject("{not-json")).toThrow(INVALID_PROJECT_MESSAGE);
    expect(() => parseProject(JSON.stringify({ name: "Nope" }))).toThrow(INVALID_PROJECT_MESSAGE);
  });

  it("fits a legacy panel label so the letter sits in equal padding", () => {
    const document = createEmptyDocument();
    const panel = createPanelLabelNode("A", { x: 24, y: 24 }, 1);
    document.nodes.push({ ...panel, width: 36, autoWidth: false });
    const restored = parseProject(serializeProject(document));
    const loaded = restored.nodes.find((node) => node.nodeId === panel.nodeId);
    expect(loaded?.type).toBe("text");
    if (loaded?.type === "text") {
      expect(loaded.autoWidth).toBe(true);
      expect(loaded.width).toBe(
        fittedTextWidth("A", 18, 700, { fontFamily: "Arimo", fontStyle: "normal", padding: 8 }),
      );
      expect(loaded.width).toBeLessThan(36);
    }
  });

  it("clones a document without sharing node objects", () => {
    const document = createEmptyDocument();
    const cloned = cloneDocument(document);
    cloned.nodes[0].name = "Changed";
    expect(document.nodes[0]?.name).not.toBe("Changed");
  });
});

describe("artboard units", () => {
  it("converts Nature double-column millimetres to CSS pixels", () => {
    expect(mmToPx(183)).toBeCloseTo(691.653, 2);
    expect(mmToPx(120)).toBeCloseTo(453.543, 2);
  });
});

describe("connector reflow", () => {
  it("moves connector endpoints when a snapped node moves", () => {
    const document = createEmptyDocument();
    const icon = createBioIconNode(
      {
        id: "bioicons-dna",
        name: "DNA",
        category: "Nucleic Acids",
        tags: ["dna"],
        source: "Bioicons",
        author: "Kumar",
        license: "CC0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        svgPath: "/dna.svg",
        recolorable: true,
      },
      { x: 100, y: 100 },
      1,
    );
    const connector = createConnectorNode({ x: 0, y: 0 }, { x: 10, y: 10 }, 2, icon.nodeId);
    connector.startAnchor = "right";
    const moved = { ...icon, x: icon.x + 30 };
    const [, , updated] = reflowConnectors([document.nodes[0], moved, connector]);
    expect(updated.type).toBe("pathway-connector");
    if (updated.type === "pathway-connector") {
      expect(updated.points[0].x).toBeCloseTo(moved.x + moved.width);
    }
  });
});

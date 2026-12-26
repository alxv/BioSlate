import type { BioIconNode, CanvasNode } from "../types/bioslate";

interface CreditGroup {
  source: string;
  license: string;
  authors: Set<string>;
}

export function generateFigureCredits(nodes: CanvasNode[]): string {
  const iconNodes = nodes.filter((node): node is BioIconNode => node.type === "bio-icon");
  if (iconNodes.length === 0) {
    return "Figure created with BioSlate (open-source).";
  }

  const groups = new Map<string, CreditGroup>();
  for (const node of iconNodes) {
    const key = `${node.attribution.source}|${node.attribution.license}`;
    const existing = groups.get(key);
    if (existing) {
      existing.authors.add(node.attribution.author);
      continue;
    }
    groups.set(key, {
      source: node.attribution.source,
      license: node.attribution.license,
      authors: new Set([node.attribution.author]),
    });
  }

  const ordered = [...groups.values()].sort((left, right) => {
    const leftNeedsCredit = left.license.startsWith("CC-BY") ? 0 : 1;
    const rightNeedsCredit = right.license.startsWith("CC-BY") ? 0 : 1;
    return leftNeedsCredit - rightNeedsCredit || left.source.localeCompare(right.source);
  });

  const parts = ordered.map((group) => {
    const authors = [...group.authors].sort().join(", ");
    const licenseLabel = group.license.replace("CC-BY-", "CC-BY ");
    return `${group.source} (${authors}, ${licenseLabel})`;
  });

  return `Figure created with BioSlate (open-source). Icons adapted from ${joinEnglish(parts)}.`;
}

function joinEnglish(parts: string[]): string {
  if (parts.length === 1) {
    return parts[0] ?? "";
  }
  if (parts.length === 2) {
    return `${parts[0]} and ${parts[1]}`;
  }
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  n: "ⁿ",
};

const SUBSCRIPT: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
};

export const GREEK_LETTERS = ["α", "β", "γ", "δ", "ε", "μ", "π", "σ", "ω", "Δ"] as const;

export function toSuperscript(value: string): string {
  return [...value].map((character) => SUPERSCRIPT[character] ?? character).join("");
}

export function toSubscript(value: string): string {
  return [...value].map((character) => SUBSCRIPT[character] ?? character).join("");
}

export function appendSymbol(text: string, symbol: string): string {
  return `${text}${symbol}`;
}

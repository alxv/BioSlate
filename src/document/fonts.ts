import type { TextFontFamily } from "../types/bioslate";

export interface TextFontDefinition {
  id: TextFontFamily;
  label: string;
  stack: string;
  kind: "sans" | "serif";
  pdfFiles: {
    regular: string;
    bold: string;
    italic: string;
    boldItalic: string;
  };
}

export const TEXT_FONTS: TextFontDefinition[] = [
  {
    id: "Arimo",
    label: "Arimo",
    stack: "Arimo, Arial, sans-serif",
    kind: "sans",
    pdfFiles: {
      regular: "Arimo-Regular.ttf",
      bold: "Arimo-Bold.ttf",
      italic: "Arimo-Italic.ttf",
      boldItalic: "Arimo-BoldItalic.ttf",
    },
  },
  {
    id: "Source Sans 3",
    label: "Source Sans 3",
    stack: "'Source Sans 3', 'Source Sans Pro', sans-serif",
    kind: "sans",
    pdfFiles: {
      regular: "SourceSans3-Regular.ttf",
      bold: "SourceSans3-Bold.ttf",
      italic: "SourceSans3-Italic.ttf",
      boldItalic: "SourceSans3-BoldItalic.ttf",
    },
  },
  {
    id: "IBM Plex Sans",
    label: "IBM Plex Sans",
    stack: "'IBM Plex Sans', sans-serif",
    kind: "sans",
    pdfFiles: {
      regular: "IBMPlexSans-Regular.ttf",
      bold: "IBMPlexSans-Bold.ttf",
      italic: "IBMPlexSans-Italic.ttf",
      boldItalic: "IBMPlexSans-BoldItalic.ttf",
    },
  },
  {
    id: "Tinos",
    label: "Tinos",
    stack: "Tinos, Times, serif",
    kind: "serif",
    pdfFiles: {
      regular: "Tinos-Regular.ttf",
      bold: "Tinos-Bold.ttf",
      italic: "Tinos-Italic.ttf",
      boldItalic: "Tinos-BoldItalic.ttf",
    },
  },
  {
    id: "Merriweather",
    label: "Merriweather",
    stack: "Merriweather, Georgia, serif",
    kind: "serif",
    pdfFiles: {
      regular: "Merriweather-Regular.ttf",
      bold: "Merriweather-Bold.ttf",
      italic: "Merriweather-Italic.ttf",
      boldItalic: "Merriweather-BoldItalic.ttf",
    },
  },
];

export const DEFAULT_TEXT_FONT: TextFontFamily = "Arimo";

export function isTextFontFamily(value: unknown): value is TextFontFamily {
  return TEXT_FONTS.some((font) => font.id === value);
}

export function getTextFont(family: TextFontFamily | undefined): TextFontDefinition {
  return TEXT_FONTS.find((font) => font.id === family) ?? TEXT_FONTS[0];
}

export function fontStack(family: TextFontFamily | undefined): string {
  return getTextFont(family).stack;
}

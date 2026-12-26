import { describe, expect, it } from "vitest";
import { appendSymbol, toSubscript, toSuperscript } from "./scientific-text";

describe("scientific text helpers", () => {
  it("converts digits to superscript and subscript glyphs", () => {
    expect(toSuperscript("Ca2+")).toBe("Ca²⁺");
    expect(toSubscript("H2O")).toBe("H₂O");
  });

  it("appends a greek letter to the current label", () => {
    expect(appendSymbol("TNF", "α")).toBe("TNFα");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("tokens.css", () => {
  it("est une copie exacte de design/tokens.css (plan, 7.4)", () => {
    const design = readFileSync(new URL("../../../design/tokens.css", import.meta.url));
    const copie = readFileSync(new URL("./tokens.css", import.meta.url));
    expect(copie.equals(design)).toBe(true);
  });
});

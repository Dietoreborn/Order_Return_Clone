import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface ConfigVercel {
  rewrites: { source: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

const config = JSON.parse(
  readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"),
) as ConfigVercel;
const motifs = [...config.rewrites, ...config.headers].map((r) => r.source);

/** Profondeur maximale des groupes entre parenthèses d'un motif (les parenthèses échappées ne comptent pas). */
function profondeurGroupes(motif: string): number {
  let profondeur = 0;
  let maximum = 0;
  for (let i = 0; i < motif.length; i++) {
    if (motif[i] === "\\") i++;
    else if (motif[i] === "(") maximum = Math.max(maximum, ++profondeur);
    else if (motif[i] === ")") profondeur--;
  }
  return maximum;
}

describe("vercel.json", () => {
  it("n'utilise que des motifs acceptés par Vercel : aucun groupe imbriqué", () => {
    // Refus constaté le 30/11/2026 : « invalid `source` pattern "/(sw\.js|workbox-(.*)\.js|…)" ».
    for (const motif of motifs) expect(profondeurGroupes(motif), motif).toBeLessThanOrEqual(1);
  });

  it("ne met pas en cache le service worker, le manifeste ni index.html", () => {
    const sansCache = config.headers
      .filter((h) => h.headers.some((e) => e.key === "Cache-Control" && e.value === "no-cache"))
      .map((h) => h.source);
    expect(sansCache).toEqual(expect.arrayContaining(["/sw.js", "/manifest.webmanifest", "/index.html"]));
    expect(sansCache.some((s) => s.startsWith("/workbox-"))).toBe(true);
  });
});

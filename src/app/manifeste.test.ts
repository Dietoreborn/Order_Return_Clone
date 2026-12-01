import { describe, expect, it } from "vitest";
import { manifeste } from "./manifeste";

describe("manifeste", () => {
  it("décrit une application française en plein écran", () => {
    expect(manifeste).toMatchObject({
      name: "Butoir",
      short_name: "Butoir",
      lang: "fr",
      display: "standalone",
      start_url: "/",
      scope: "/",
      id: "/",
    });
    expect(manifeste.icons?.map((i) => i.sizes)).toEqual(["192x192", "512x512", "512x512"]);
    expect(manifeste.icons?.some((i) => i.purpose === "maskable")).toBe(true);
  });

  it("utilise le blanc du thème clair comme fond et couleur de thème", () => {
    expect(manifeste).toMatchObject({ background_color: "#FFFFFF", theme_color: "#FFFFFF" });
  });
});

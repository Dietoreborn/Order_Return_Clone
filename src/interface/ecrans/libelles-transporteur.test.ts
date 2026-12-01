import { describe, expect, it } from "vitest";
import { resumeTransporteur } from "./libelles-transporteur";

describe("resumeTransporteur (transporteurs.html)", () => {
  it("montre le modèle, ou signale le code postal exigé", () => {
    expect(resumeTransporteur("https://suivi.transporteur.exemple/{numero}")).toBe(
      "https://suivi.transporteur.exemple/{numero}",
    );
    expect(resumeTransporteur("https://suivi.transporteur.exemple/{numero}?cp={code_postal}")).toBe(
      "Exige le code postal · {numero}?cp={code_postal}",
    );
    expect(resumeTransporteur(null)).toBe("Pas de lien de suivi");
  });
});

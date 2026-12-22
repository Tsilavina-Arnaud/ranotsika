import { describe, expect, it } from "vitest";
import { slugify, waterPointSlug } from "@/lib/slug";

describe("slug", () => {
  it("normalizes Malagasy accents and punctuation", () => {
    expect(slugify("Toerana rano Ambohidratrimo (Demo)")).toBe("toerana-rano-ambohidratrimo-demo");
    expect(slugify("Analamanga—Antananarivo")).toBe("analamanga-antananarivo");
  });

  it("prefers an explicit stored slug", () => {
    expect(waterPointSlug({ id: "1", name: "Analamanga", slug: "analakely" })).toBe("analakely");
    expect(waterPointSlug({ id: "1", name: "Analamanga" })).toBe("analamanga");
  });
});

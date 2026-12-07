import { describe, expect, it, vi } from "vitest";
import { parseHomeboxUrl } from "../composables/use-barcode-detector";

describe("AR scanner location URLs", () => {
  const id = "a3b8c103-f6ad-4ac8-82f5-ae8489881a22";
  const origin = "https://home.example";

  it("recognizes short and legacy location paths", () => {
    vi.stubGlobal("location", { origin });
    try {
      for (const prefix of ["/l/", "/location/", `${origin}/l/`, `${origin}/location/`]) {
        expect(parseHomeboxUrl(`${prefix}${id}`)).toEqual({ entityType: "location", id });
      }
      expect(parseHomeboxUrl(`https://other.example/l/${id}`)).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

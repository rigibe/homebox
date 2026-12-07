import { describe, expect, it } from "vitest";
import { locationIdFromQR } from "../lib/location-qr";

describe("location QR selection", () => {
  const id = "a3b8c103-f6ad-4ac8-82f5-ae8489881a22";
  const origin = "https://home.example";
  it("accepts local location URLs and relative paths", () => {
    expect(locationIdFromQR(`/location/${id}`, origin)).toBe(id);
    expect(locationIdFromQR(`${origin}/location/${id}`, origin)).toBe(id);
    expect(locationIdFromQR(`/l/${id}`, origin)).toBe(id);
    expect(locationIdFromQR(`${origin}/l/${id}`, origin)).toBe(id);
  });
  it("rejects external URLs, other entity types and malformed paths", () => {
    for (const value of [
      `https://evil.example/location/${id}`,
      `https://evil.example/l/${id}`,
      `//evil.example/location/${id}`,
      `/item/${id}`,
      `/location/${id}/edit`,
      `/location/not-a-uuid`,
      `/location/${id}?x=1`,
      `/l/${id}?x=1`,
      `/l/${id}/edit`,
    ]) {
      expect(locationIdFromQR(value, origin)).toBeNull();
    }
  });
});

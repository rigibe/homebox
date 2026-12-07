import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../components/App/ScannerModal.vue", import.meta.url), "utf8");
const code = source.match(/const text = result\.getText\(\);[\s\S]*?const url = [^;]+;/)?.[0];
assert.ok(code, "scanner URL parsing code must be present");
const parse = new Function("result", "window", `${code} return url;`);
const origin = "https://homebox.example";
const parseText = text => parse({ getText: () => text }, { location: { origin } });

for (const [input, pathname] of [
  ["/", "/"],
  ["/item/abc", "/item/abc"],
  ["/item/abc?view=1#title", "/item/abc"],
  ["https://other.example/item/abc?x=1#part", "/item/abc"],
  ["/item/%20test", "/item/%20test"],
]) {
  test(`parses ${input}`, () => assert.equal(parseText(input).pathname, pathname));
}
for (const input of ["//evil.example/item", "/\\evil.example/item", "/\n/evil.example/item", "item/abc", "?query=1", "#fragment", "not a URL"]) {
  test(`rejects ${JSON.stringify(input)}`, () => assert.throws(() => parseText(input)));
}
test("relative paths stay on the original origin", () => assert.equal(parseText("/item/abc").origin, origin));

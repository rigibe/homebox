import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the permission probe releases its camera before opening the scanner", async () => {
  const source = readFileSync(new URL("../layouts/default.vue", import.meta.url), "utf8");
  const body = source.match(/const openScanner = \(\) => \{([\s\S]*?)\n {2}\};/)?.[1];
  assert.ok(body, "scanner entry point must exist");

  let live = true;
  let opened = false;
  const navigator = {
    mediaDevices: {
      getUserMedia: async () => ({
        getTracks: () => [
          {
            stop: () => {
              live = false;
            },
          },
        ],
      }),
    },
  };
  const openDialog = () => {
    opened = true;
    assert.equal(live, false, "probe still owns the camera when the scanner opens");
  };
  const openScanner = new Function("navigator", "openDialog", "DialogID", "toast", "t", `return () => {${body}\n}`)(
    navigator,
    openDialog,
    { Scanner: "scanner" },
    { error: () => {} },
    value => value
  );
  openScanner();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(opened, true);
  assert.equal(live, false, "permission probe must release its track");
});

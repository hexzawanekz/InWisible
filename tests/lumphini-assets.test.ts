import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import {
  ASSET_FILES,
  buildLumphiniAssets,
} from "../scripts/build-lumphini-background";

test("Lumphini builder emits the complete lossless WebP set under 600 KiB", async () => {
  const output = await mkdtemp(path.join(os.tmpdir(), "lumphini-assets-"));

  try {
    const built = await buildLumphiniAssets(output);
    assert.deepEqual(
      built.map((asset) => asset.file),
      ASSET_FILES,
    );
    assert.ok(
      built.reduce((total, asset) => total + asset.bytes, 0) < 614_400,
      "combined background assets exceed 600 KiB",
    );

    for (const asset of built) {
      const metadata = await sharp(path.join(output, asset.file)).metadata();
      assert.equal(metadata.format, "webp");
      if (asset.file === "varanus-sprite.webp") {
        assert.equal(metadata.width, 512);
        assert.equal(metadata.height, 128);
      } else {
        assert.equal(metadata.width, 960);
        assert.equal(metadata.height, 540);
      }
    }
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

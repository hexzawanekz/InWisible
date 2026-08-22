import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import {
  ASSET_FILES,
  buildLumphiniAssets,
} from "../scripts/build-lumphini-background";

const SHIPPING_DIR = path.join(
  process.cwd(),
  "public",
  "background",
  "lumphini",
);

function sha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

const SPRITE_FRAME_WIDTH = 128;
const SPRITE_FRAME_HEIGHT = 64;
const MIN_CELEBRATION_CHANGE_RATIO = 0.1;

async function changedPixelRatio(
  spritePath: string,
  leftA: number,
  leftB: number,
): Promise<number> {
  const frame = async (left: number) =>
    sharp(spritePath)
      .extract({
        left,
        top: SPRITE_FRAME_HEIGHT,
        width: SPRITE_FRAME_WIDTH,
        height: SPRITE_FRAME_HEIGHT,
      })
      .ensureAlpha()
      .raw()
      .toBuffer();
  const [a, b] = await Promise.all([frame(leftA), frame(leftB)]);
  let changedPixels = 0;

  for (let pixel = 0; pixel < SPRITE_FRAME_WIDTH * SPRITE_FRAME_HEIGHT; pixel += 1) {
    const channelOffset = pixel * 4;
    if (
      a[channelOffset] !== b[channelOffset] ||
      a[channelOffset + 1] !== b[channelOffset + 1] ||
      a[channelOffset + 2] !== b[channelOffset + 2] ||
      a[channelOffset + 3] !== b[channelOffset + 3]
    ) {
      changedPixels += 1;
    }
  }

  return changedPixels / (SPRITE_FRAME_WIDTH * SPRITE_FRAME_HEIGHT);
}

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

test("sunbather celebration frames make perceptible full-body changes", async () => {
  const output = await mkdtemp(path.join(os.tmpdir(), "lumphini-celebration-"));

  try {
    await buildLumphiniAssets(output);
    const spritePath = path.join(output, "varanus-sprite.webp");

    for (let frameIndex = 1; frameIndex < 4; frameIndex += 1) {
      const ratio = await changedPixelRatio(
        spritePath,
        0,
        frameIndex * SPRITE_FRAME_WIDTH,
      );
      assert.ok(
        ratio >= MIN_CELEBRATION_CHANGE_RATIO,
        `sunbather frame ${frameIndex} changes only ${(ratio * 100).toFixed(2)}% of pixels`,
      );
    }
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test("committed Lumphini shipping WebPs match a fresh deterministic rebuild", async () => {
  const output = await mkdtemp(path.join(os.tmpdir(), "lumphini-shipping-"));

  try {
    await buildLumphiniAssets(output);

    for (const file of ASSET_FILES) {
      const shipping = await readFile(path.join(SHIPPING_DIR, file));
      const rebuilt = await readFile(path.join(output, file));
      assert.equal(
        sha256(shipping),
        sha256(rebuilt),
        `${file} shipping bytes differ from a fresh deterministic rebuild`,
      );
      assert.deepEqual(
        shipping,
        rebuilt,
        `${file} shipping buffer differs from a fresh deterministic rebuild`,
      );
    }
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

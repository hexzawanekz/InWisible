import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

export const ASSET_FILES = [
  "skyline.webp",
  "trees.webp",
  "lake.webp",
  "foreground.webp",
  "varanus-sprite.webp",
] as const;

export type BuiltAsset = {
  file: (typeof ASSET_FILES)[number];
  bytes: number;
};

const LAYER_WIDTH = 960;
const LAYER_HEIGHT = 540;
const DEFAULT_OUTPUT = path.join(
  process.cwd(),
  "public",
  "background",
  "lumphini",
);

function svg(width: number, height: number, body: string): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
      `viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`,
  );
}

function rect(x: number, y: number, width: number, height: number, fill: string): string {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
}

function polygon(points: string, fill: string): string {
  return `<polygon points="${points}" fill="${fill}"/>`;
}

function monitorFrame(
  offsetX: number,
  offsetY: number,
  tailLift: number,
  tongueLength: number,
): string {
  return [
    `<g transform="translate(${offsetX} ${offsetY})">`,
    polygon(`8,41 31,23 82,18 112,28 122,37 105,49 39,52`, "#263a2c"),
    polygon(`4,42 0,${49 - tailLift} 34,46 45,35`, "#263a2c"),
    polygon(`33,29 79,24 105,31 81,41 37,42`, "#526a45"),
    rect(44, 27, 9, 6, "#c2aa5f"),
    rect(68, 24, 8, 6, "#c2aa5f"),
    rect(102, 28, 7, 7, "#e1c968"),
    rect(106, 30, 3, 4, "#151b15"),
    tongueLength > 0 ? rect(120, 38, tongueLength, 3, "#d06d72") : "",
    rect(40, 47, 10, 13, "#263a2c"),
    rect(86, 45, 10, 15, "#263a2c"),
    "</g>",
  ].join("");
}

function skylineLayer(): Buffer {
  const buildings = Array.from({ length: 28 }, (_, index) => {
    const width = 18 + (index % 4) * 6;
    const height = 60 + ((index * 29) % 100);
    const x = index * 38 - 20;
    return rect(x, 330 - height, width, height, index % 3 === 0 ? "#708c98" : "#829da4");
  }).join("");
  return svg(
    LAYER_WIDTH,
    LAYER_HEIGHT,
    rect(0, 0, 960, 540, "#8fcfe5") +
      rect(0, 250, 960, 290, "#b7ddd5") +
      rect(792, 54, 54, 54, "#ffe06b") +
      buildings,
  );
}

function treesLayer(): Buffer {
  const trunks = [56, 164, 760, 866]
    .map((x, index) => rect(x, 225 + (index % 2) * 18, 24, 238, "#63482f"))
    .join("");
  const canopy = Array.from({ length: 18 }, (_, index) => {
    const x = index * 62 - 35;
    const y = 172 + ((index * 23) % 52);
    const colour = ["#2d7449", "#3d8751", "#4b965a"][index % 3];
    return rect(x, y, 96, 72, colour);
  }).join("");
  return svg(LAYER_WIDTH, LAYER_HEIGHT, trunks + canopy);
}

function lakeLayer(): Buffer {
  const ripples = Array.from({ length: 18 }, (_, index) =>
    rect((index * 83) % 920, 338 + (index % 7) * 22, 56 + (index % 3) * 22, 5, "#75bdca"),
  ).join("");
  return svg(
    LAYER_WIDTH,
    LAYER_HEIGHT,
    rect(0, 294, 960, 246, "#55a4ba") +
      rect(0, 320, 960, 7, "#68b5c5") +
      rect(0, 382, 960, 6, "#4897ae") +
      ripples,
  );
}

function foregroundLayer(): Buffer {
  const reeds = Array.from({ length: 70 }, (_, index) => {
    const x = (index * 47) % 960;
    const height = 30 + ((index * 17) % 82);
    const colour = ["#326d37", "#438143", "#57944c"][index % 3];
    return rect(x, 540 - height, 7 + (index % 2) * 3, height, colour);
  }).join("");
  return svg(
    LAYER_WIDTH,
    LAYER_HEIGHT,
    polygon("0,443 90,414 186,438 282,405 430,432 566,401 720,436 842,408 960,430 960,540 0,540", "#4b8b48") +
      reeds,
  );
}

function monitorSprite(): Buffer {
  const peekFrames = [
    monitorFrame(0, 0, 0, 0),
    monitorFrame(128, 0, 2, 5),
    monitorFrame(256, 0, 1, 11),
    monitorFrame(384, 0, 0, 4),
  ].join("");
  const sunFrames = [
    monitorFrame(0, 64, 0, 0),
    monitorFrame(128, 64, 4, 0),
    monitorFrame(256, 64, 8, 7),
    monitorFrame(384, 64, 3, 0),
  ].join("");
  return svg(512, 128, peekFrames + sunFrames);
}

const SOURCES: Record<(typeof ASSET_FILES)[number], Buffer> = {
  "skyline.webp": skylineLayer(),
  "trees.webp": treesLayer(),
  "lake.webp": lakeLayer(),
  "foreground.webp": foregroundLayer(),
  "varanus-sprite.webp": monitorSprite(),
};

export async function buildLumphiniAssets(outputDir = DEFAULT_OUTPUT): Promise<BuiltAsset[]> {
  await mkdir(outputDir, { recursive: true });
  const built: BuiltAsset[] = [];
  for (const file of ASSET_FILES) {
    const output = path.join(outputDir, file);
    await sharp(SOURCES[file]).webp({ lossless: true, effort: 6 }).toFile(output);
    built.push({ file, bytes: (await stat(output)).size });
  }
  return built;
}

async function main(): Promise<void> {
  const built = await buildLumphiniAssets();
  for (const asset of built) console.log(`${asset.file}: ${asset.bytes} bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}

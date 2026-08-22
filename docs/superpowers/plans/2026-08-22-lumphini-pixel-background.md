# Lumphini Park Pixel Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generic grassland with a performant 2.5D pixel-art Lumphini Park lakeside and four friendly, recognisable `Varanus salvator`.

**Architecture:** A deterministic Sharp script generates four committed lossless WebP scene layers and one two-row sprite sheet. A focused `LumphiniBackground` component composes those layers with CSS, staggers three reed-peeking animals, and retriggers one sunbather's tail animation from the game's existing `celebrateToken`.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules, Sharp, Node test runner.

## Global Constraints

- Keep the central lesson corridor clear; wildlife must never cover controls or the vocabulary card.
- Include only the approved behaviours: three alternating reed peeks and one sunbather.
- Use bright-morning Lumphini colours and an anatomically recognisable, friendly water monitor.
- Add no dependency; Sharp is already present.
- Keep all five generated background assets below 614,400 bytes combined.
- Mark the scene decorative with `aria-hidden="true"` and `pointer-events: none`.
- Stop decorative motion under `prefers-reduced-motion: reduce`, leaving two static animals.
- Keep imports at module scope.

---

## File map

- Create `scripts/build-lumphini-background.ts`: deterministic pixel geometry, WebP rendering, exported build API, and CLI entry point.
- Modify `package.json`: add the `build:background` command.
- Create `tests/lumphini-assets.test.ts`: dimensions, format, required filenames, and total-size budget.
- Generate `public/background/lumphini/skyline.webp`.
- Generate `public/background/lumphini/trees.webp`.
- Generate `public/background/lumphini/lake.webp`.
- Generate `public/background/lumphini/foreground.webp`.
- Generate `public/background/lumphini/varanus-sprite.webp`.
- Create `app/components/LumphiniBackground.tsx`: semantic layer and animal markup.
- Create `app/components/LumphiniBackground.module.css`: composition, sprite frames, motion schedules, responsive rules, and fallback colours.
- Create `tests/lumphini-background.test.ts`: decorative/reduced-motion and page-integration guards.
- Modify `app/page.tsx`: replace the old background and pass `celebrateToken`.
- Delete `app/components/GrasslandBackground.tsx`.
- Delete `app/components/GrasslandBackground.module.css`.
- Modify `README.md`: document the scene and asset command.

---

### Task 1: Generate the committed pixel-art asset set

**Files:**
- Create: `scripts/build-lumphini-background.ts`
- Modify: `package.json`
- Create: `tests/lumphini-assets.test.ts`
- Generate: `public/background/lumphini/*.webp`

**Interfaces:**
- Produces: `ASSET_FILES: readonly string[]`
- Produces: `buildLumphiniAssets(outputDir?: string): Promise<BuiltAsset[]>`
- Produces: five WebP paths consumed by `LumphiniBackground.module.css`

- [ ] **Step 1: Write the failing asset test**

Create `tests/lumphini-assets.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run the new test and confirm the missing module failure**

Run:

```bash
node --import tsx --test tests/lumphini-assets.test.ts
```

Expected: FAIL with `Cannot find module '../scripts/build-lumphini-background'`.

- [ ] **Step 3: Implement the deterministic renderer**

Create `scripts/build-lumphini-background.ts` with this public shape:

```typescript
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
```

The implementer should review and adjust only integer coordinates and the
approved palette while keeping the exported API and dimensions unchanged.

- [ ] **Step 4: Add the build command and generate committed files**

Add to `package.json`:

```json
"build:background": "tsx scripts/build-lumphini-background.ts"
```

Run:

```bash
npm run build:background
```

Expected: five filenames and byte sizes; total remains below 614,400 bytes.

- [ ] **Step 5: Run the asset test**

Run:

```bash
node --import tsx --test tests/lumphini-assets.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit the asset pipeline**

```bash
git add package.json scripts/build-lumphini-background.ts tests/lumphini-assets.test.ts public/background/lumphini
git commit -m "Add Lumphini pixel art assets"
```

---

### Task 2: Build the decorative Lumphini component

**Files:**
- Create: `app/components/LumphiniBackground.tsx`
- Create: `app/components/LumphiniBackground.module.css`
- Create: `tests/lumphini-background.test.ts`

**Interfaces:**
- Consumes: `celebrateToken: number`
- Consumes: the five generated assets under `/background/lumphini/`
- Produces: `LumphiniBackground({ celebrateToken }: LumphiniBackgroundProps)`

- [ ] **Step 1: Write the failing component contract test**

Create `tests/lumphini-background.test.ts`:

```typescript
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

const componentPath = path.join(
  process.cwd(),
  "app",
  "components",
  "LumphiniBackground.tsx",
);
const cssPath = path.join(
  process.cwd(),
  "app",
  "components",
  "LumphiniBackground.module.css",
);

test("Lumphini background is decorative and supports celebration", async () => {
  const source = await readFile(componentPath, "utf8");
  assert.match(source, /celebrateToken: number/);
  assert.match(source, /aria-hidden="true"/);
  assert.match(source, /key=\{celebrateToken\}/);
  assert.match(source, /PEEK_SPOTS\.map/);
});

test("Lumphini background defines reduced-motion and safe interaction rules", async () => {
  const css = await readFile(cssPath, "utf8");
  assert.match(css, /pointer-events:\s*none/);
  assert.match(css, /image-rendering:\s*pixelated/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@keyframes peekReveal/);
});
```

- [ ] **Step 2: Run the contract test and confirm missing-file failure**

Run:

```bash
node --import tsx --test tests/lumphini-background.test.ts
```

Expected: FAIL with `ENOENT` for `LumphiniBackground.tsx`.

- [ ] **Step 3: Create the component markup**

Create `app/components/LumphiniBackground.tsx`:

```tsx
"use client";

import styles from "./LumphiniBackground.module.css";

export type LumphiniBackgroundProps = {
  celebrateToken: number;
};

const PEEK_SPOTS = [
  { id: "left", className: styles.peekLeft, spriteClassName: "" },
  { id: "right", className: styles.peekRight, spriteClassName: styles.mirrorSprite },
  { id: "distant", className: styles.peekDistant, spriteClassName: styles.distantSprite },
] as const;

export default function LumphiniBackground({
  celebrateToken,
}: LumphiniBackgroundProps) {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={`${styles.layer} ${styles.skyline}`} />
      <div className={`${styles.layer} ${styles.trees}`} />
      <div className={`${styles.layer} ${styles.lake}`} />
      <div className={`${styles.layer} ${styles.foreground}`} />

      {PEEK_SPOTS.map((spot) => (
        <span key={spot.id} className={`${styles.peeker} ${spot.className}`}>
          <span
            className={`${styles.monitorSprite} ${styles.peekSprite} ${spot.spriteClassName}`}
          />
        </span>
      ))}

      <span className={styles.sunbather}>
        <span
          key={celebrateToken}
          className={`${styles.monitorSprite} ${styles.sunSprite} ${
            celebrateToken > 0 ? styles.celebrate : ""
          }`}
        />
      </span>
    </div>
  );
}
```

- [ ] **Step 4: Implement CSS layers and animation schedules**

Create `app/components/LumphiniBackground.module.css` with these required
values:

```css
.scene {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(180deg, #8fcfe5 0 52%, #55a4ba 52% 76%, #4b8b48 76%);
}

.layer {
  position: absolute;
  inset: 0;
  background-position: center bottom;
  background-repeat: no-repeat;
  background-size: cover;
  image-rendering: pixelated;
}

.skyline { background-image: url("/background/lumphini/skyline.webp"); }
.trees { background-image: url("/background/lumphini/trees.webp"); }
.lake { background-image: url("/background/lumphini/lake.webp"); }
.foreground { background-image: url("/background/lumphini/foreground.webp"); z-index: 4; }

.monitorSprite {
  display: block;
  width: 128px;
  height: 64px;
  background-image: url("/background/lumphini/varanus-sprite.webp");
  background-size: 400% 200%;
  background-repeat: no-repeat;
  image-rendering: pixelated;
}

.peekSprite {
  background-position-y: 0;
  animation: peekFrames 1.4s steps(3) infinite;
}

.sunSprite { background-position-y: 100%; }

.peeker,
.sunbather {
  position: absolute;
  z-index: 5;
}

.peeker {
  opacity: 0;
  animation: peekReveal 42s linear infinite;
}

.peekLeft { left: -22px; bottom: 4%; }
.peekRight { right: -18px; bottom: 10%; animation-delay: -14s; }
.peekDistant { left: 18%; bottom: 18%; animation-delay: -28s; }
.mirrorSprite { transform: scaleX(-1) scale(.82); }
.distantSprite { transform: scale(.56); }
.sunbather { right: 12%; bottom: 2%; transform: scale(1.04); }

.celebrate {
  animation: rewardFrames 900ms steps(3) 1;
}

@keyframes peekFrames {
  from { background-position-x: 0; }
  to { background-position-x: 100%; }
}

@keyframes rewardFrames {
  from { background-position-x: 0; }
  to { background-position-x: 100%; }
}

@keyframes peekReveal {
  0%, 9% { opacity: 1; transform: translateY(0); }
  12%, 100% { opacity: 0; transform: translateY(18px); }
}

@media (max-width: 640px) {
  .peekDistant { display: none; }
  .sunbather { right: 2%; transform: scale(.75); }
}

@media (max-height: 650px) {
  .peekDistant { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .peeker,
  .monitorSprite {
    animation: none;
  }
  .peeker { opacity: 0; }
  .peekLeft { opacity: 1; }
}
```

- [ ] **Step 5: Run component and compiler checks**

Run:

```bash
node --import tsx --test tests/lumphini-background.test.ts
npm run typecheck
npm run lint
```

Expected: all pass.

- [ ] **Step 6: Commit the component**

```bash
git add app/components/LumphiniBackground.tsx app/components/LumphiniBackground.module.css tests/lumphini-background.test.ts
git commit -m "Add animated Lumphini background"
```

---

### Task 3: Integrate with the lesson and remove the generic scene

**Files:**
- Modify: `app/page.tsx`
- Modify: `tests/lumphini-background.test.ts`
- Delete: `app/components/GrasslandBackground.tsx`
- Delete: `app/components/GrasslandBackground.module.css`
- Modify: `README.md`

**Interfaces:**
- Consumes: `LumphiniBackgroundProps.celebrateToken`
- Preserves: all speech, scoring, 3D cow, and 2D fallback behaviour

- [ ] **Step 1: Add a failing page-integration assertion**

Append to `tests/lumphini-background.test.ts`:

```typescript
test("game page mounts Lumphini background with the celebration token", async () => {
  const page = await readFile(path.join(process.cwd(), "app", "page.tsx"), "utf8");
  assert.match(page, /import LumphiniBackground/);
  assert.match(page, /<LumphiniBackground celebrateToken=\{celebrateToken\} \/>/);
  assert.doesNotMatch(page, /GrasslandBackground/);
});
```

- [ ] **Step 2: Run the integration test and confirm it fails**

Run:

```bash
node --import tsx --test tests/lumphini-background.test.ts
```

Expected: FAIL because `app/page.tsx` still imports `GrasslandBackground`.

- [ ] **Step 3: Replace the page integration**

In `app/page.tsx`, replace:

```tsx
import GrasslandBackground from "./components/GrasslandBackground";
```

with:

```tsx
import LumphiniBackground from "./components/LumphiniBackground";
```

Replace:

```tsx
<GrasslandBackground />
```

with:

```tsx
<LumphiniBackground celebrateToken={celebrateToken} />
```

Delete `app/components/GrasslandBackground.tsx` and
`app/components/GrasslandBackground.module.css`.

- [ ] **Step 4: Update documentation**

In `README.md`:

- Add `npm run build:background` to the command table.
- Add `LumphiniBackground.tsx` and `scripts/build-lumphini-background.ts` to the
  structure list.
- State that the decorative backdrop is a bright-morning, layered Lumphini
  lakeside with three peeking and one sunbathing water monitor.
- State that background generation is deterministic and not required for normal
  `npm run build` because generated files are committed.

- [ ] **Step 5: Run integration and stale-reference checks**

Run:

```bash
node --import tsx --test tests/lumphini-background.test.ts
rg "GrasslandBackground|strollReverse|lizardTrack" app README.md
```

Expected: test PASS; `rg` returns no matches.

- [ ] **Step 6: Commit integration**

```bash
git add app/page.tsx app/components tests/lumphini-background.test.ts README.md
git commit -m "Integrate Lumphini background into game"
```

---

### Task 4: Verify responsive, reduced-motion, and production behaviour

**Files:**
- Modify only if verification finds a defect: `app/components/LumphiniBackground.module.css`

**Interfaces:**
- Verifies the complete UI path; introduces no new public API.

- [ ] **Step 1: Run the full automated suite**

Run:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Expected: all commands exit 0; Next.js generates `/`, `/speech`, `/api/chat`, and
`/api/listen`.

- [ ] **Step 2: Confirm the asset budget**

Run:

```bash
du -cb public/background/lumphini/*.webp
```

Expected: total below 614,400 bytes.

- [ ] **Step 3: Start the app for browser verification**

Start `npm run dev` in a dedicated tmux session. Keep it running after
verification.

- [ ] **Step 4: Verify desktop and mobile UI with the computer-use agent**

Check:

- Desktop viewport shows skyline, trees, lake, and foreground depth.
- Mobile viewport keeps every button and vocabulary card unobstructed.
- Exactly one peeking monitor appears at a time.
- Correct-answer celebration retriggers the sunbather tail.
- 3D cow and 2D loading fallback both remain above the scene.

Capture a short successful video beginning immediately before the correct-answer
interaction and ending after the cow dance and sunbather tail response.

- [ ] **Step 5: Verify reduced motion**

Emulate `prefers-reduced-motion: reduce`. Confirm all three reveal schedules and
sprite animation stop, one peeker and the sunbather remain visible, and the page
is readable at desktop and mobile widths.

- [ ] **Step 6: Apply and commit verification fixes only if required**

If CSS changes are necessary, rerun Task 4 Steps 1–5, then:

```bash
git add app/components/LumphiniBackground.module.css
git commit -m "Polish Lumphini background responsiveness"
```

If no changes are necessary, leave the branch clean after the Task 3 commit.


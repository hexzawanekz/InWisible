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

test("sunbather celebration displays all four sprite frames", async () => {
  const css = await readFile(cssPath, "utf8");
  assert.match(css, /animation:\s*rewardFrames 1200ms steps\(4\) 1/);
  assert.match(
    css,
    /@keyframes rewardFrames\s*{[^}]*from\s*{[^}]*background-position-x:\s*0[^}]*}[^}]*to\s*{[^}]*background-position-x:\s*133\.3333%/,
  );
});

test("game page mounts Lumphini background with the celebration token", async () => {
  const page = await readFile(path.join(process.cwd(), "app", "page.tsx"), "utf8");
  assert.match(page, /import LumphiniBackground/);
  assert.match(page, /<LumphiniBackground celebrateToken=\{celebrateToken\} \/>/);
  assert.doesNotMatch(page, /GrasslandBackground/);
});

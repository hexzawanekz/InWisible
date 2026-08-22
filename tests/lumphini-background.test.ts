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

test("game page mounts Lumphini background with the celebration token", async () => {
  const page = await readFile(path.join(process.cwd(), "app", "page.tsx"), "utf8");
  assert.match(page, /import LumphiniBackground/);
  assert.match(page, /<LumphiniBackground celebrateToken=\{celebrateToken\} \/>/);
  assert.doesNotMatch(page, /GrasslandBackground/);
});

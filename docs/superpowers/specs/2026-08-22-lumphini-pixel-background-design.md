# Lumphini Park 2.5D Pixel Background Design

## Goal

Replace the generic grassland backdrop with a recognisable morning scene at
Lumphini Park. The new background should feel like layered 2.5D pixel art,
feature Asian water monitors (`Varanus salvator`) as the park's signature
wildlife, and remain subordinate to the Chinese-learning interaction.

## Approved visual direction

- Viewpoint: the shore of Lumphini Park's lake, looking across the water toward
  a softened Bangkok skyline.
- Time and palette: bright morning, with clear cyan sky, saturated tropical
  greens, blue water, and warm cream UI surfaces.
- Rendering: intentionally pixelated edges and a limited palette. It should not
  look like smooth vector art with a pixel filter.
- Composition: the lesson interface and 3D cow occupy a protected central
  corridor. Trees, reeds, and wildlife frame that corridor rather than covering
  it.
- Monitor-lizard style: anatomically recognisable long snout, low body, strong
  tail, and yellow spotting, with slightly clearer eyes and occasional tongue
  movement so the animal feels friendly without becoming a chibi mascot.

## Layer structure

The scene uses four independent image layers:

1. Morning sky and a low-contrast Bangkok skyline.
2. Tropical tree canopy and trunks associated with the park.
3. Lake surface and blocky reflections.
4. Shore, reeds, and foreground vegetation.

The layers are exported as lossless or lossless-WebP pixel-art assets with
transparent regions where needed. CSS positions and scales them to fill the
viewport while preserving a safe central area. Differing scale, overlap, and
very subtle ambient motion create depth; pointer tracking is deliberately
excluded because it would distract from a child-facing speaking exercise.

The combined background and wildlife assets should remain below approximately
600 KB. The implementation adds no runtime dependency.

## Wildlife motion

Four monitor-lizard instances provide two approved behaviours:

- Three hidden lizards take turns peeking from reeds at the left shore, right
  shore, and a smaller distant position. Only one peeking lizard is visible at a
  time. Each appearance lasts roughly two to four seconds, with staggered
  twelve-to-twenty-two-second cycles.
- One foreground lizard remains sunbathing as a visual landmark. It has subtle
  idle breathing and tongue movement. Its tail-wag animation retriggers when
  the child answers correctly and the cow celebrates.

Swimming and full-width running behaviours are explicitly excluded. No animal
crosses the lesson controls or vocabulary card.

Animation schedules are fixed in CSS rather than randomised during render, so
server and client markup remain deterministic. The background accepts the
game's existing `celebrateToken` to retrigger the sunbather's reward reaction.

## Component boundary

`LumphiniBackground.tsx` replaces `GrasslandBackground.tsx`.

Its public interface is:

```typescript
type LumphiniBackgroundProps = {
  celebrateToken: number;
};
```

The component is decorative and self-contained. It owns only background markup
and animation classes. Game state, scoring, speech recognition, audio, and the
3D cow remain unchanged. `app/page.tsx` passes `celebrateToken` into the
background.

`LumphiniBackground.module.css` owns viewport fitting, z-index layers,
pixel-preserving scaling, the three reveal schedules, the sunbather animation,
and responsive behaviour. Pixel-art files live under
`public/background/lumphini/`.

## Accessibility and fallback

- The full scene is `aria-hidden="true"` and uses `pointer-events: none`.
- With `prefers-reduced-motion: reduce`, reveal cycles and tail movement stop.
  Two lizards remain visible as static decoration.
- Base colours and gradients remain in CSS, so a missing image produces a
  coherent park-coloured fallback rather than a blank page.
- Mobile and short viewports reduce or hide peripheral foliage before allowing
  it to overlap controls.
- Foreground contrast is tuned so headings, speech balloons, vocabulary cards,
  and buttons remain readable without depending on the background.

## Asset workflow

`scripts/build-lumphini-background.ts` uses the repository's existing Sharp
dependency to render hand-authored, integer-grid pixel geometry into four
960×540 lossless WebP layers and one monitor-lizard sprite sheet. Generated
files are reviewed at native pixel resolution and committed under
`public/background/lumphini/`; generation never runs in the browser or during a
normal application build. Browser CSS uses nearest-neighbour presentation
(`image-rendering: pixelated`) and integer `steps()` transitions for sprite
frames.

The old generic hill and lizard SVG implementation is removed after the new
assets are integrated. It is not kept as a second runtime theme.

## Verification

Automated checks:

- Existing unit and API-route tests remain green.
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- A repository check confirms the old `GrasslandBackground` import and files are
  gone.
- Built asset sizes remain within the approximate 600 KB background budget.

Browser acceptance checks:

- Desktop and mobile views show the Lumphini lake composition without covering
  controls.
- Only one of the three peeking lizards appears at a time.
- The sunbather tail reacts to a correct-answer celebration.
- Reduced-motion mode stops decorative movement and preserves readable layout.
- The 2D cow fallback and the loaded 3D cow both remain correctly layered above
  the background.


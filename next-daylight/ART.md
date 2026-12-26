# How the 3D pictures are made

Every person on this site is fictional and every picture is generated art. No real person is depicted.

## Portraits (public/relief)
Each sitter ships as four files: the photograph (-c.webp), surface direction and matte (-n.webp), the room behind them (-b.webp) and measured depth (-z.bin).
1. `crop.py` frames head and shoulders. Real-ESRGAN (BSD) adds resolution.
2. `matte.swift` cuts out the sitter with Apple Vision.
3. `fit.py` finds 478 face points with MediaPipe (Apache 2.0).
4. `depth.py` measures depth with Depth Anything Large (LiheYoung/depth-anything-large-hf, Apache 2.0), a coarse pass for shape and a fine pass for features.
5. `pack.py` scales every face to the same depth, half the face height, so all ten match.

Models with non-commercial weights (MoGe 2 and 3, Depth Anything V2 Large) were left out on purpose.

## Darnell and the double helix

The two full-length costume plates in `public/relief` use the same 887 × 1774 frame. Day uses `darnell-harvard.webp` and Night uses `darnell-military.webp`. Both are original illustrations of the same fictional character. Keep the crown, eye line and soles aligned across costumes when updating the artwork.

### Reproduce the transformation

Use the locked dependencies in `next-daylight`. Run these commands from that directory.

1. `node scripts/bundle-room.mjs` compiles both costumes and the browser renderer. The production build also runs this step. Generated cell maps are ignored by Git.
2. `node --test scripts/cells.test.mjs` recompiles each map and compares its decompressed bytes. It checks the pixel count, area and sample inside every cell.
3. `node scripts/render-melt.mjs` renders both 300-frame films and the matching WebP stills into `public/video`. It requires Playwright Chromium and ffmpeg with libx264. Pass a directory argument for a separate preview. The renderer runs on a fixed clock and uses the same camera as Watch the melt.
4. Run `npm run build`, serve `out` on loopback and set `READER_URL` to that origin for `node --test scripts/*.test.mjs`. The browser tests inspect the rendered colors, loose particles, direction of travel, return path and costume switch.

### From source pixels to cells

`room/body.mjs` constructs the body in sections with a separate raised arm and pack for Day. `scripts/art/cells.mjs` finds the front surface at the coordinates of each costume, then partitions its silhouette using a fixed set of jittered Voronoi seeds. Each pixel with alpha of at least 16 belongs to one cell. The cell stores its own source pixel, surface depth, area and variations. The eyes release last. Each pixel carries the same cell identity as its moving counterpart.

`room/figure.js` opens each region when its cell leaves. `room/pour.js` follows that same cell in 3D from its original color to a permanent place on a red or blue strand or one of 49 white bonds. The release order drives the vertical descent in `room/vertical.mjs`. Reversing the scroll runs the same paths in reverse. Neither film loads the older facial simulation.

## Scenes (public/scenes)
Generated with Gemini image generation, then measured by `scenes.py`. `src/lib/depth.ts` draws all of them through one WebGL context and frees the ones that scroll away.

President McNulty uses the approved fictional portrait only. The older portrait in the repository resembles a real person and must not be used.

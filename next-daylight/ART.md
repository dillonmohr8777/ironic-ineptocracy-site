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

The heads were re-photographed on December 26, 2026 with the GPT image tool in Codex, each as an edit of the original head so the pose and light stay put. `scripts/art/relief/heads-prompts.md` has every prompt. `scripts/art/relief/heads.py` registers the results and writes the plates plus three closer pictures for each costume: his head (`-face`), five centimetres of cheek (`-cheek`) and seven millimetres of skin (`-pore`). Each one is at least four times sharper than the one above it, and all of them use the pixels of the costume plate.

### Reproduce the transformation

Use the locked dependencies in `next-daylight`. Run these commands from that directory.

1. `node scripts/bundle-room.mjs` compiles both costumes and the browser renderer. The production build also runs this step. Generated cell maps are ignored by Git.
2. `node --test scripts/cells.test.mjs` recompiles each map and compares its decompressed bytes. It checks the pixel count, area and sample inside every cell, and that the cell the camera follows is one of the counted pieces with a single seat in the DNA.
3. `node --test scripts/shot.test.mjs` checks the one-cell shot without a browser: the lens never jumps on seven screen shapes, the cell clears every bond on its way down and ends in the open one, any page layout maps onto the film and back, and no shader runs a ramp backwards, which GLSL leaves undefined.
4. `node scripts/render-melt.mjs` renders both 35-second films and the matching WebP stills into `public/video`. It requires Playwright Chromium and ffmpeg with libx264. Each frame blends nine exposures over half the frame, like a film shutter. Optional arguments are a folder, width, height, modes and a soundtrack. The renderer runs on a fixed clock and follows the same take as Watch the melt.
5. Run `npm run build`, serve `out` on loopback and set `READER_URL` to that origin for `node --test scripts/*.test.mjs`. The browser tests inspect the rendered colors, loose particles, direction of travel, return path and costume switch. `scripts/stage.test.mjs` covers the page around the film: caption contrast and fades, the masthead, the still versions, and what is left behind when the film closes.

### From source pixels to cells

`room/body.mjs` constructs the body in sections with a separate raised arm and pack for Day. `scripts/art/cells.mjs` finds the front surface at the coordinates of each costume, then partitions its silhouette using a fixed set of jittered Voronoi seeds. Each pixel with alpha of at least 16 belongs to one cell. The cell stores its own source pixel, surface depth, area and variations. The eyes release last. Each pixel carries the same cell identity as its moving counterpart.

`room/figure.js` opens each region when its cell leaves. `room/pour.js` follows that same cell in 3D from its original color to a permanent place on a red or blue strand or one of 49 white bonds. The release order drives the vertical descent in `room/vertical.mjs`. Reversing the scroll runs the same paths in reverse. Neither film loads the older facial simulation.

### One cell

Between the melt and the anatomy passage the camera stays on a single cell for 660 hundredths of a viewport. There are no cuts. `room/take.mjs` holds the marks and the timing that the page, the renderer, the films and the tests share. `src/lib/reel.ts` reads where each passage really starts on this screen, so the heights in CSS can change without moving the words off the picture. `room/pieces.mjs` takes the piece under his eye out of the pour: it is the cell the camera follows, counted once and seated once. `room/shot.mjs` turns a scroll position into the clock, the camera and the cell's place, so the shot runs backward too.

1. The lens closes on the skin under his eye, from ten units to three thousandths of one. The three closer photographs take over as they are needed. Pieces that leave keep their exact outline and the photograph they were cut from.
2. `room/cell.js` draws the living skin: about 330 cells pressed against their real neighbours, with fibres, a nucleus and melanin gathered over it. That cap is real. It shades the DNA from the sun.
3. The lens passes the membrane and the melanin to the DNA folded in the nucleus. One human cell holds about six feet of it.
4. The cell tears loose, hangs as a drop and falls down the open groove of the helix, a quarter turn from every bond it passes. It lands in bond 28, which was left open. Nothing dyes it, so it stays the colour of his skin.
5. `room/lens.js` is the glass: focus that falls off with distance, light that bleeds and streams through gaps, and a film grade for each mode. It runs only during the shot. Devices without float targets get the same take without it.

The shaders compile while the reader is still on the first passage. On an Apple M5 Pro the slowest frame costs 4.6 ms at 1560 pixels wide and 1.4 ms at phone size. The renderer lowers its resolution when frames run long.

## Scenes (public/scenes)
Generated with Gemini image generation, then measured by `scenes.py`. `src/lib/depth.ts` draws all of them through one WebGL context and frees the ones that scroll away.

President McNulty uses the approved fictional portrait only. The older portrait in the repository resembles a real person and must not be used.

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

## The melt (public/relief/melt.bin)
`order.py` decides when each part of the face warms up: the jaw first, the eyes last. `melt.py` runs a viscoplastic material point simulation in Taichi on a Mac GPU, a thin warm layer over a hidden core, about 350,000 particles. Skin points ride the flow. `vat.py` stores their paths as 40 frames (28 on phones). `room/relief.js` plays them back against the scroll position and turns moving skin to gold.

## Scenes (public/scenes)
Generated with Gemini image generation, then measured by `scenes.py`. `src/lib/depth.ts` draws all of them through one WebGL context and frees the ones that scroll away.

President McNulty uses the approved fictional portrait only. The older portrait in the repository resembles a real person and must not be used.

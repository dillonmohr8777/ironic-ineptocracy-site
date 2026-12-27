# Two browser stories

This is the browser adaptation of Dillon Mohr's December 12 game. The new missions, characters, atmospheric maps, props, code and writing are original to this project or drawn from the author's existing work. The brickwork and weathered texture atlases were generated for these episodes. Sky lighting uses two offline CUDA probes and one Metal probe.

Run npm run build in next-daylight. The game is packaged into public/playable/worlds.html before the static export. It can also run as a standalone file. The source is here so the renderer, saves, interaction model and story are reviewed alongside the website. Do not check the generated HTML into Git.

The 3D code uses Three.js under the MIT license. Its notice is included in the exported HTML. The character heads use [MakeHuman Community](https://github.com/makehumancommunity/makehuman) HM08 topology and sparse expression targets under [CC0](MAKEHUMAN-LICENSE.md). The little-endian geometry file consists of unsigned 16-bit triangle indices, eight signed 16-bit position sets and four signed 16-bit sparse target buffers. The JSON file records the counts and facial landmarks.

## Faces

The people are fictional. On December 26, 2026 the GPT image tool in Codex made flat, evenly lit skin captures of Darnell and Javon from their approved portraits, and of eight supporting faces. They are fitted to the landmarks of the head mesh in one 1536 pixel atlas, `surfaces/faces.webp`. Darnell's curls come from the same capture. [Prompts](FACES.md).

`eyes.js` fits lids, lashes and a shared gaze to each head. `skin-light.js` gives the face, neck and hands one response to light, so shade keeps its warmth and a close lamp does not bleach anyone.

## Surface credits

[Poly Haven](https://polyhaven.com/license) provides the following CC0 materials.

| Surface | Poly Haven source | Data used |
|---|---|---|
| road | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Diffuse and OpenGL normal |
| wall | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | Diffuse and OpenGL normal |
| paver | [Pavement 03](https://polyhaven.com/a/pavement_03) | Diffuse and OpenGL normal |
| border | [Red Brick Pavers](https://polyhaven.com/a/red_brick_pavers) | Diffuse and OpenGL normal |
| bark | [Bark Platanus](https://polyhaven.com/a/bark_platanus) | Diffuse and OpenGL normal |
| turf | [Grass Ground](https://polyhaven.com/a/grass_ground) | Diffuse and OpenGL normal |
| leaves | [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Leaf diffuse and alpha |
| spray | [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | Leaf diffuse and alpha |
| courtyard | [Evening Museum Courtyard](https://polyhaven.com/a/evening_museum_courtyard) | 1K HDR illumination |

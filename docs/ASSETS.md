# Assets

The demo level is built from primitives so the template boots with zero binary
assets. The moment you want a real model, this is the path.

## The pipeline

```
Blender (or any DCC)
   └─ export .glb ──► assets-source/          committed, high-quality source
                          │  npm run assets:optimize
                          ▼
                      public/models/*.glb     served, meshopt-compressed
                          │  register in src/game/assets.ts
                          ▼
                      useModel('hero')        cloned scene graph, BVH-ready
```

## 1. Model it

Whatever you like — Blender is the usual choice for this stack, and the Blender
MCP addon lets an agent drive it (create meshes, apply modifiers, export) without
you clicking. Nothing in this template depends on Blender; it only depends on
glTF coming out the other end.

Blender export settings that matter:

- **File → Export → glTF 2.0**, format **.glb**, include only the selected object
- **+Y up: on**, **Apply Modifiers: on**
- **Apply transforms** first (`Ctrl+A → All Transforms`) so scale is 1 and
  rotations are baked — non-uniform scale on a rigged mesh is a classic
  invisible-bug generator
- **Draco: off** (meshopt handles compression better for our loader)
- one material per logical surface; textures ≤ 1024px unless you have a reason
- name things (`Player_Hero`, `Env_Temple`) — the names survive into the glTF
  node graph and make runtime lookups possible

Keep static level geometry and characters in separate files; you will reload them
on different schedules.

## 2. Optimise it

```bash
npm run assets:optimize              # everything in assets-source/
npm run assets:optimize -- hero.glb  # just one file
```

The script runs glTF Transform:

| Step | Effect |
| --- | --- |
| `dedup` | collapses duplicate accessors, materials, textures |
| `prune` | drops unused nodes, images, samplers |
| `weld` | merges identical vertices (big win on exported primitives) |
| `flatten` | bakes node transforms into mesh data |
| `join` | merges meshes sharing a material → fewer draw calls |
| `meshopt` | quantises and compresses geometry and animation tracks |

Typical result on a Blender export: 40-90% smaller, and fewer draw calls. The
script prints before/after sizes and warns above 4 MB — a model that big is
usually a decimation problem, not a compression problem.

Lossless-only? Drop the `meshopt(...)` line from `scripts/optimize-assets.mjs`.

## 3. Register and load it

```ts
// src/game/assets.ts
export const MODELS = {
  hero: { url: '/models/hero.glb', bvh: true },
  temple: { url: '/models/temple.glb', scale: 1.5 },
}
```

```tsx
const { scene } = useModel('hero')
return <primitive object={scene} position={[0, 0, 0]} />
```

`useModel` clones the parsed scene (via `SkeletonUtils`, so skinned meshes work),
applies the optional scale, and computes a BVH when `bvh: true`. Loading is
cached by `useGLTF`, so spawning twenty pandas costs one download. `preloadModels()`
is called on boot to warm the cache while the title screen is up.

## Why BVH

Plain three.js raycasting is a linear triangle test per mesh. On a 200k-triangle
temple that is the difference between a 60 fps game and a slide show as soon as
you raycast from the ground check, a decal projector or a bullet. `enableBVH()`
swaps in `three-mesh-bvh`, which turns the test into a log-n tree walk. Costs
memory proportional to triangle count, so apply it to what you cast against, not
everything.

## Textures

`textureCompress()` needs the `sharp` encoder, which is not installed by
default. When you need it:

```bash
npm i -D sharp
```

```js
import sharp from 'sharp'
import { textureCompress } from '@gltf-transform/functions'
// inside the transform chain:
textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024] }),
```

WebP over PNG for colour maps, keep PNG for masks/normals if you see artefacts.

## Meshopt at runtime

drei's `useGLTF` decodes meshopt by default, fetching the decoder from a CDN.
That is fine for a jam game and bad for an offline build (a homelab PWA, a LAN
game). To self-host it:

```tsx
import { MeshoptDecoder } from 'meshoptimizer'
useGLTF.setDecoderPath('/decoders/') // or pass the decoder explicitly
```

Check the drei version's signature before changing it; the template ships with
drei 10 where the decoder is loaded lazily.

## Budgets

| Asset | Target | Why |
| --- | --- | --- |
| Whole initial payload | < 8 MB | the 3D runtime alone is ~1 MB gzipped |
| Single character | < 3 MB, < 60k tris | skinned meshes are vertex-bound |
| Level chunk | < 6 MB | you want to stream rooms, not worlds |
| Texture | ≤ 1024px, webp | 4 MB PNGs are the usual culprit |
| Draw calls | < 200 | each one is CPU-side overhead every frame |

Measure with `dist/assets/*.js` sizes after `npm run build`, and with the
browser's performance panel for draw calls.

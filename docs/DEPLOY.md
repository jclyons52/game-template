# Deploy

`npm run build` produces a static `dist/` — no server, no runtime env vars.

```bash
npm run check     # typecheck + tests + build
npm run preview   # serve dist/ locally on :4173
```

`vite.config.ts` sets `base: './'`, so the same build works at a domain root, a
sub-path (`/games/crystal/`) and as an offline file bundle.

## Hosts

| Host | Notes |
| --- | --- |
| Cloudflare Pages / Netlify / Vercel | build `npm run build`, publish `dist` |
| GitHub Pages | push `dist` (or use an action); `base: './'` already handles the repo sub-path |
| S3 / R2 + CDN | `index.html` no-cache, hashed assets `immutable` |
| Homelab nginx / CasaOS | copy `dist/` into the web root; no Node at runtime |
| itch.io | zip `dist/` and upload as an HTML5 game (works as-is) |

## Headers that matter

```
/index.html                  Cache-Control: no-cache
/assets/*                    Cache-Control: public, max-age=31536000, immutable
```

Everything in `assets/` is content-hashed by Vite, so long caching is safe and
the HTML revalidates to pick up new hashes.

## Wasm (Rapier)

`@react-three/rapier` ships its physics wasm inlined in the JS bundle, so there
is no extra file to serve or MIME-type to configure — and the physics chunk is
correspondingly large (~1 MB gzipped). It is lazy-loaded behind the title screen,
which is why first paint is fast. If you swap to the non-compat Rapier build you
must add `Content-Type: application/wasm` for the `.wasm` file.

## Before you publish

- Change the title in `index.html` and the copy in `src/ui/Menu.tsx`.
- Point `SAVE_KEY` in `src/game/save.ts` at something project-specific — two
  games on the same origin would otherwise share a save.
- Decide about analytics/`localStorage` consent if you have EU players.
- Bump `version` in `package.json`; it is not used at runtime but it is the only
  record of what is deployed.

## Local network play (homelab)

```bash
npm run preview -- --host 0.0.0.0 --port 4173
```

Then hit `http://<box>:4173/`. WebGL needs a real GPU or a decent software
rasteriser; on an N100 the `low` quality setting (auto-selected when the frame
rate sags) keeps it playable.

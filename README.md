# one-file

An infinite canvas for composing UI primitives — with a live, bidirectional code panel that renders them as a single-file [Lit](https://lit.dev) web component. Export the result as a self-contained `.html` file that runs in any browser, no build step required.

## Features

- **Infinite canvas** — pan, zoom, and place primitives (the `camera` + `render` systems).
- **Live code panel** — edit the generated Lit component source and see it reflected on the canvas, and vice-versa.
- **One-file export** — serialize the world to a standalone `.html` (Lit 3 + Tailwind via CDN). One file = full app.
- **ECS architecture** — a `world` store is the single source of truth; canvas and code panel are two views over it.

## Stack

- [SolidJS](https://www.solidjs.com) + [SolidStart](https://start.solidjs.com) (via [Vinxi](https://vinxi.dev))
- [Tailwind CSS v4](https://tailwindcss.com) (Vite plugin)
- [Lit](https://lit.dev) (target output / export format)
- TypeScript, [Biome](https://biomejs.dev) (lint + format)

## Development

Requires Node.js >= 20 and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # start the dev server
```

Other scripts:

```bash
pnpm build      # production build (vinxi build)
pnpm start      # run the production server
pnpm typecheck  # tsc --noEmit
```

## Project structure

```
src/
├── app.tsx              # router + providers
├── routes/index.tsx     # canvas + code panel layout
├── canvas/              # infinite camera, render loop, handles, toolbar
├── code/                # code panel, parser, Lit serializer
├── ecs/                 # world store, types, layout helpers
├── export/              # serialize world -> standalone .html
└── entry-client.tsx / entry-server.tsx
```

## License

Private.

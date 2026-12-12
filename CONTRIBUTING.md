# Contributing to GT Simulator

Thanks for helping. This page says how changes get into the game.

## How it works

- `main` is the live game. Every merge into `main` deploys to the website and the multiplayer server.
- Nobody pushes to `main` directly. Every change goes in through a pull request.
- Only the owner (@AnikethCheluva) can approve a pull request, and a pull request cannot be merged without that
  approval. The owner decides what is merged and when.
- `dev` is the owner's working branch. Leave it alone.
- The deployment setup (`vercel.json`, `render.yaml`, `tools/build.mjs`, `.github/`) is changed by the owner only.

## Making a change

1. Make a branch from `main` with a short name that says what it is: `fix/piedmont-sidewalk`,
   `feature/frisbee-golf`, `perf/fewer-tree-draws`.
2. Make your change. Keep one change per pull request; small ones get reviewed faster.
3. Check it:
   - `npm test` passes.
   - Look at what you changed in the game (`npm run serve`, then `http://localhost:5173/`), on a computer and at a
     phone size. Attach a screenshot or two to the pull request for anything visible.
   - Stay inside the budgets in [AGENTS.md](AGENTS.md) ("Frame and memory budgets"): draw calls, triangles,
     memory and the size of the JavaScript loaded at start.
4. Push the branch and open a pull request into `main`. Fill in the template.
5. The tests run on your pull request. The owner reviews it, may ask for changes, and merges it or closes it.

If you plan something big (a new area of the map, a new minigame, a new system), open an issue first so we can
agree on it before you spend the time.

## Rules for the game

- Original work only. No logos, seals or brand marks (no Georgia Tech seal, no team badges, no sponsor logos, no
  shields on road signs). Names and colours as plain text and plain paint are fine.
- No real people, no copied photos, textures, models, music or fonts from elsewhere. Procedural and canvas textures
  are fine.
- Minigames are original designs, work for one player and for a party, and work on phones.
- Buildings and streets follow OpenStreetMap and what is really there.
- No analytics, trackers or third-party services, and nothing that asks players for personal data.
- Never commit secrets, tokens or `.env` files.

## Code

[AGENTS.md](AGENTS.md) is the guide to the code: the `ctx` object, materials, the ground, collision, input, the
UI, and the testing tools (`tools/snap.mjs`). Match the style of the code around you, and write comments in plain
prose.

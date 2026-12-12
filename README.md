# GT Simulator

A browser game of Georgia Tech and Atlanta (Midtown, Downtown and the east side), built with three.js from
OpenStreetMap data. Fly as Buzz, drive, ride the trike, play minigames, and play them together online.

Play: https://ramblin-ten.vercel.app

## Run it locally

```
npm install
npm run serve        # http://localhost:5173/
npm test             # unit tests
npm run server       # the multiplayer server, if you need it (http://localhost:2567)
```

There is no build step in development: the page loads the ES modules directly. `npm run build` makes the production
bundle in `dist/`.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). In short: work on a branch, open a pull request into `main`, and the owner
decides what gets merged. `main` is what is live.

## Docs

- [DESIGN.md](DESIGN.md): what the game is, its look and its mechanics.
- [AGENTS.md](AGENTS.md): how the code fits together, the `ctx` contracts, testing tools and the performance budgets.
- [server/README.md](server/README.md): the multiplayer server.

Map data (c) OpenStreetMap contributors, ODbL. This is a fan project, not affiliated with Georgia Tech.
